// V4.5.2–4.5.7: append to the existing GA4 Apps Script. No new trigger or writer token.
function buildRenMotorOps_(today,windows) {
 const out={schema:'renmotor-ops-v1',status:'ok',periods:{},queryCount:0};
 const channels=['threads','instagram','google','direct','other','unknown'];
 const keys=['discount_20270120','gift_20270131'];
 const events=['vehicle_detail_view','line_inquiry_click','ren_favorite_add','ren_compare_add','ren_filter_choice','ren_campaign_exposure','ren_campaign_click'];
 const allowed={brand:['YAMAHA','SYM','KYMCO','HONDA','SUZUKI','KAWASAKI','GOGORO','AEON','BMW','HARTFORD','PGO','VESPA','LAMBRETTA','CFMOTO','APRILIA'],category:['electric','green-50','up-to-125','126-150','151-249','heavy','white-manual','vespa'],warranty:['warranty','as-is'],budget:['under','30to40','40to50','50to60','60to80','high'],purpose:['commute','sport','tour','two','manual'],search:['used']};
 const channel=s=>{s=String(s||'').toLowerCase();if(/^(?:threads(?:\.net|\.com)?|(?:l|www)\.threads\.(?:net|com))$/.test(s))return 'threads';if(/^(?:ig|instagram(?:\.com)?|(?:l|www)\.instagram\.com)$/.test(s))return 'instagram';if(/^google(?:\.[a-z.]{2,15})?$/.test(s))return 'google';if(s==='(direct)'||s==='direct')return 'direct';if(!s||['(not set)','(none)','unknown','(other)'].includes(s))return 'unknown';return 'other'};
 let dims=new Set();try{const meta=AnalyticsData.Properties.getMetadata('properties/'+RENMOTOR_PROPERTY_ID+'/metadata');dims=new Set((meta.dimensions||[]).map(d=>d.apiName))}catch(e){out.status='metadata_unavailable';return out}
 let stopped=false;
 function run(start,dimensions,metric,names,limit=200){
  if(stopped||out.queryCount>=18)return {status:'budget_stop',rows:[]};
  const filters=[{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:RENMOTOR_HOST,caseSensitive:false}}}];
  if(names?.length)filters.push({filter:{fieldName:'eventName',inListFilter:{values:names,caseSensitive:true}}});
  const req={dateRanges:[{startDate:start,endDate:today}],dimensions:dimensions.map(name=>({name})),metrics:[{name:metric}],dimensionFilter:filters.length===1?filters[0]:{andGroup:{expressions:filters}},limit:String(limit),orderBys:[{metric:{metricName:metric},desc:true}],returnPropertyQuota:true};
  try{out.queryCount++;const r=AnalyticsData.Properties.runReport(req,'properties/'+RENMOTOR_PROPERTY_ID);const m=r.metadata||{},q=r.propertyQuota||{};if(m.timeZone!==RENMOTOR_TZ)throw Error('timeZone');const rows=(r.rows||[]).map(row=>({d:(row.dimensionValues||[]).map(x=>String(x.value||'')),n:Number(row.metricValues[0].value)}));if(rows.some(x=>!Number.isSafeInteger(x.n)||x.n<0))throw Error('metric');if([q.tokensPerDay,q.tokensPerHour,q.tokensPerProjectPerHour].some(v=>typeof v?.remaining==='number'&&v.remaining<1000))stopped=true;
  return {status:((r.rowCount||0)>rows.length||m.subjectToThresholding||m.dataLossFromOtherRow||m.samplingMetadatas?.length||m.dataTruncationReasons?.length)?'limited':'ok',rows};
  }catch(e){stopped=true;return {status:'error',rows:[]}}
 }
 function sums(r){if(!['ok','limited'].includes(r.status))return null;const v=Object.fromEntries(channels.map(c=>[c,0]));for(const x of r.rows)v[channel(x.d[0])]+=x.n;return v}
 function status(r){return r.status}
 function modelRows(r,name){return r.rows.filter(x=>x.d[0]===name&&x.d[1]&&!['(not set)','(other)'].includes(x.d[1])).slice(0,10).map(x=>[x.d[1].slice(0,100),x.n])}
 for(const [k,start] of Object.entries(windows)){
 const session=run(start,['sessionSource'],'sessions'),click=run(start,['sessionSource'],'eventCount',['line_inquiry_click']);
 const tally=run(start,['eventName'],'eventCount',events,30);
 const model=dims.has('customEvent:vehicle_model')?run(start,['eventName','customEvent:vehicle_model'],'eventCount',events.slice(0,4),200):{status:'dimension_pending',rows:[]};
 const choice=dims.has('customEvent:selection_kind')&&dims.has('customEvent:selection_value')?run(start,['customEvent:selection_kind','customEvent:selection_value'],'eventCount',['ren_filter_choice'],100):{status:'dimension_pending',rows:[]};
 const camp=dims.has('customEvent:campaign_id')?run(start,['eventName','customEvent:campaign_id'],'eventCount',events.slice(5),30):{status:'dimension_pending',rows:[]};
 const count=Object.fromEntries(tally.rows.filter(x=>events.includes(x.d[0])).map(x=>[x.d[0],x.n]));
 const ranks={views:modelRows(model,'vehicle_detail_view'),line:modelRows(model,'line_inquiry_click'),favorites:modelRows(model,'ren_favorite_add'),compare:modelRows(model,'ren_compare_add')};
 const choices=choice.rows.filter(x=>allowed[x.d[0]]?.includes(x.d[1])).slice(0,20).map(x=>[x.d[0],x.d[1],x.n]);
 const campaigns=Object.fromEntries(keys.map(id=>[id,{exposure:camp.rows.find(x=>x.d[0]==='ren_campaign_exposure'&&x.d[1]===id)?.n??null,click:camp.rows.find(x=>x.d[0]==='ren_campaign_click'&&x.d[1]===id)?.n??null}]));
 out.periods[k]={sessions:sums(session),lineClicks:sums(click),count,ranks,choices,campaigns,states:{sessions:status(session),lineClicks:status(click),events:status(tally),ranks:status(model),choices:status(choice),campaigns:status(camp)}};
 }
 if(stopped)out.status='partial';return out;
}