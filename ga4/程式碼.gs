const RENMOTOR_PROPERTY_ID = '565362970';
const RENMOTOR_HOST = 'renmotor-tw.github.io';
const RENMOTOR_TZ = 'Asia/Taipei';
const GA4_RPC = 'https://yjvknovselnvljpeqpyl.supabase.co/rest/v1/rpc/renmotor_put_ga4';
const GA4_PUBLIC_KEY = 'sb_publishable_l3B3fmkiXeEPRYTiQo1MeQ_XBtgrUfK';

function taipeiToday_() {
  return Utilities.formatDate(new Date(), RENMOTOR_TZ, 'yyyy-MM-dd');
}
function shiftDate_(day, offset) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

// Install once; the cursor survives retries and reinstallations.
function setupRenMotorGA4() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = PropertiesService.getScriptProperties();
    const token = p.getProperty('GA4_WRITER') || Utilities.getUuid() + Utilities.getUuid();
    p.setProperty('GA4_WRITER', token);
    if (!p.getProperty('GA4_NEXT')) p.setProperty('GA4_NEXT', taipeiToday_());
    const triggers = ScriptApp.getProjectTriggers();
    if (!triggers.some(t => t.getHandlerFunction() === 'syncRenMotorGA4')) {
      ScriptApp.newTrigger('syncRenMotorGA4').timeBased().everyHours(1).create();
    }
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token);
    console.log('GA4 配對碼 ' + digest.map(b => (b & 255).toString(16).padStart(2,'0')).join(''));
  } finally { lock.releaseLock(); }
}

function syncRenMotorGA4() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const p = PropertiesService.getScriptProperties();
    const today = taipeiToday_();
    const day = p.getProperty('GA4_NEXT');
    const token = p.getProperty('GA4_WRITER');
    if (!day || !token) throw Error('請先執行 setupRenMotorGA4');
    if (day > today) return;
    if (day === today && Number(Utilities.formatDate(new Date(), RENMOTOR_TZ, 'H')) < 8) return;
    let featured=null;
    const rankToken=day===today ? p.getProperty('GA4_FEATURED_GITHUB_TOKEN') : null;
    const cleanSince=day===today ? p.getProperty('GA4_FEATURED_CLEAN_SINCE') : null;
    const report = buildRenMotorSnapshot_(day,rankToken&&renFeaturedDate_(cleanSince)&&cleanSince<=shiftDate_(day,-7)? value=>featured=value : null);
    const response = UrlFetchApp.fetch(GA4_RPC, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: {apikey: GA4_PUBLIC_KEY},
      payload: JSON.stringify({writer_token: token, report})
    });
    const status = response.getResponseCode();
    if (status < 200 || status >= 300) throw Error('後台寫入失敗 HTTP ' + status + '，請檢查配對與連線');
    p.setProperty('GA4_NEXT', shiftDate_(day, 1));
    console.log('已寫入報表 ' + day);
    // Side output only, after the original report writes and advances its cursor.
    if(rankToken&&featured&&featured.status==='ok'){
      try{renFeaturedPublish_(rankToken,featured);}
      catch(_){console.log('阿人精選未更新；原報表已正常入庫。');}
    }
  } finally { lock.releaseLock(); }
}

// Preserve the original manual report export.
function exportRenMotorSnapshot() {
  const snapshot = buildRenMotorSnapshot_(taipeiToday_());
  console.log(JSON.stringify(snapshot));
  return snapshot;
}

function buildRenMotorSnapshot_(today,onFeatured) {
  const windows = {'7': shiftDate_(today,-6), '30': shiftDate_(today,-29), month: today.slice(0,7)+'-01'};
  const snapshot = {schema:'renmotor-ga4-aggregate-v1',host:RENMOTOR_HOST,
    timezone:RENMOTOR_TZ,generatedAt:new Date().toISOString(),periods:{}};
  function run(start, dimensions, metric, event) {
    const filters = [{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:RENMOTOR_HOST,caseSensitive:false}}}];
    if (event) filters.push({filter:{fieldName:'eventName',stringFilter:{matchType:'EXACT',value:event,caseSensitive:true}}});
    const request = {dateRanges:[{startDate:start,endDate:today}],dimensions:dimensions.map(name=>({name})),
      metrics:[{name:metric}],dimensionFilter:filters.length===1?filters[0]:{andGroup:{expressions:filters}},
      limit:'100',returnPropertyQuota:true};
    const response = AnalyticsData.Properties.runReport(request,'properties/'+RENMOTOR_PROPERTY_ID);
    const meta = response.metadata || {};
    if (meta.timeZone !== RENMOTOR_TZ) throw Error('GA4 資源時區不符');
    const rows = response.rows || [];
    if ((response.rowCount || 0)>rows.length) throw Error('報表未完整回傳');
    const limited = !!(meta.subjectToThresholding || meta.dataLossFromOtherRow ||
      meta.samplingMetadatas?.length || meta.dataTruncationReasons?.length);
    return {limited,rows:rows.map(row=>{
      const value = Number(row.metricValues[0].value);
      if (!Number.isSafeInteger(value) || value<0) throw Error('數值格式錯誤');
      return {date:dimensions.length?row.dimensionValues[0].value:null,value};
    })};
  }
  for (const [key,start] of Object.entries(windows)) {
    const users = run(start,[],'activeUsers');
    const viewers = run(start,[],'totalUsers','vehicle_detail_view');
    const line = run(start,[],'totalUsers','line_inquiry_click');
    const daily = run(start,['date'],'activeUsers');
    const dailyView = run(start,['date'],'totalUsers','vehicle_detail_view');
    const dailyMap = new Map(daily.rows.map(r=>[r.date,r.value]));
    const viewMap = new Map(dailyView.rows.map(r=>[r.date,r.value]));
    const days = [];
    for (let date=start;date<=today;date=shiftDate_(date,1)) {
      const k=date.replace(/-/g,'');
      days.push({date,users:dailyMap.get(k)??null,viewers:viewMap.get(k)??null});
    }
    snapshot.periods[key]={start,end:today,users:users.rows[0]?.value??null,
      viewers:viewers.rows[0]?.value??null,line:line.rows[0]?.value??null,days,
      limited:[users,viewers,line,daily,dailyView].some(r=>r.limited)};
  }
  try {
    if(PropertiesService.getScriptProperties().getProperty('GA4_OPS_ENABLED')!=='1') return snapshot;
    snapshot.ops=buildRenMotorOps_(today,windows,onFeatured);
    if(Utilities.newBlob(JSON.stringify(snapshot)).getBytes().length>42000)
      snapshot.ops={schema:'renmotor-ops-v1',status:'payload_limit',periods:{}};
  } catch(e) { snapshot.ops={schema:'renmotor-ops-v1',status:'unavailable',periods:{}}; }
  return snapshot;
}

// V4.5.2–4.5.7: append to the existing GA4 Apps Script. No new trigger or writer token.
function buildRenMotorOps_(today,windows,onFeatured) {
 const out={schema:'renmotor-ops-v1',status:'ok',periods:{},queryCount:0};
 const channels=['threads','instagram','google','direct','other','unknown'];
 const keys=['discount_20270120','gift_20270131'];
 const events=['vehicle_detail_view','line_inquiry_click','ren_favorite_add','ren_compare_add','ren_filter_choice','ren_campaign_exposure','ren_campaign_click'];
 const allowed={brand:['YAMAHA','SYM','KYMCO','HONDA','SUZUKI','KAWASAKI','GOGORO','AEON','BMW','HARTFORD','PGO','VESPA','LAMBRETTA','CFMOTO','APRILIA','KTM','BRIXTON'],category:['electric','green-50','up-to-125','126-150','151-249','heavy','white-manual','vespa'],warranty:['warranty','as-is'],budget:['under','30to40','40to50','50to60','60to80','high'],purpose:['commute','sport','tour','two','manual'],search:['used']};
 const channel=s=>{s=String(s||'').toLowerCase();if(/^(?:threads(?:\.net|\.com)?|(?:l|www)\.threads\.(?:net|com))$/.test(s))return 'threads';if(/^(?:ig|instagram(?:\.com)?|(?:l|www)\.instagram\.com)$/.test(s))return 'instagram';if(/^google(?:\.[a-z.]{2,15})?$/.test(s))return 'google';if(s==='(direct)'||s==='direct')return 'direct';if(!s||['(not set)','(none)','unknown','(other)'].includes(s))return 'unknown';return 'other'};
 let dims=new Set();try{const meta=AnalyticsData.Properties.getMetadata('properties/'+RENMOTOR_PROPERTY_ID+'/metadata');dims=new Set((meta.dimensions||[]).map(d=>d.apiName))}catch(e){out.status='metadata_unavailable';return out}
 let stopped=false;
 function run(start,dimensions,metric,names,limit=200){
  if(stopped||out.queryCount>=18)return {status:'budget_stop',rows:[]};
  const filters=[{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:RENMOTOR_HOST,caseSensitive:false}}}];
  if(names?.length)filters.push({filter:{fieldName:'eventName',inListFilter:{values:names,caseSensitive:true}}});
  const req={dateRanges:[{startDate:start,endDate:today}],dimensions:dimensions.map(name=>({name})),metrics:[{name:metric}],dimensionFilter:filters.length===1?filters[0]:{andGroup:{expressions:filters}},limit:String(limit),orderBys:[{metric:{metricName:metric},desc:true}],returnPropertyQuota:true};
  try{out.queryCount++;const r=AnalyticsData.Properties.runReport(req,'properties/'+RENMOTOR_PROPERTY_ID);const m=r.metadata||{},q=r.propertyQuota||{};if(m.timeZone!==RENMOTOR_TZ)throw Error('timeZone');const rows=(r.rows||[]).map(row=>({d:(row.dimensionValues||[]).map(x=>String(x.value||'')),n:Number(row.metricValues[0].value)}));if(rows.some(x=>!Number.isSafeInteger(x.n)||x.n<0))throw Error('metric');if([q.tokensPerDay,q.tokensPerHour,q.tokensPerProjectPerHour].some(v=>v?.remaining!=null&&Number(v.remaining)<1000))stopped=true;
  return {status:((r.rowCount||0)>rows.length||m.subjectToThresholding||m.dataLossFromOtherRow||m.samplingMetadatas?.length||m.dataTruncationReasons?.length)?'limited':'ok',rows};
  }catch(e){stopped=true;return {status:'error',rows:[]}}
 }
 function sums(r){if(!['ok','limited'].includes(r.status))return null;const v=Object.fromEntries(channels.map(c=>[c,r.status==='ok'&&r.rows.length?0:null]));for(const x of r.rows){const c=channel(x.d[0]);v[c]=(v[c]??0)+x.n}return v}
 function status(r){return r.status}
 function modelRows(r,name){return r.rows.filter(x=>x.d[0]===name&&x.d[1]&&!['(not set)','(other)'].includes(x.d[1])).slice(0,10).map(x=>[x.d[1].slice(0,100),x.n])}
 let stockReport;
 const stockDimensions=['customEvent:vehicle_store','customEvent:vehicle_stock_number'];
 function stockRowsFor(start){
  if(stockReport.status!=='ok')return [];
  const min=start.replace(/-/g,''),max=today.replace(/-/g,''), byVehicle=new Map();
  for(const row of stockReport.rows){
   const [date,rawStore,rawStock]=row.d;
   const store=String(rawStore||'').trim(),code=String(rawStock||'').trim();
   if(!/^\d{8}$/.test(date)||date<min||date>max||!/^[\p{Script=Han}]{2,12}店$/u.test(store)||!/^\d{3,8}$/.test(code)||row.n<=0)continue;
   const key=JSON.stringify([store,code]);
   const count=(byVehicle.get(key)?.[2]||0)+row.n;
   if(!Number.isSafeInteger(count))return null;
   byVehicle.set(key,[store,code,count]);
  }
  return [...byVehicle.values()].sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0],'zh-TW')||a[1].localeCompare(b[1])).slice(0,10);
 }
 const windowEntries=Object.entries(windows);
 const optional=(remainingCore,start,dimensions,metric,names,limit)=>{
  if(out.queryCount>=18-remainingCore){out.status='partial';return {status:'budget_stop',rows:[]};}
  return run(start,dimensions,metric,names,limit);
 };
 for(const [index,[k,start]] of windowEntries.entries()){
 const remainingCore=(windowEntries.length-index-1)*3;
 const session=run(start,['sessionSource'],'sessions'),click=run(start,['sessionSource'],'eventCount',['line_inquiry_click']);
 const tally=run(start,['eventName'],'eventCount',events,30);
 if(!stockReport){stockReport=stockDimensions.every(d=>dims.has(d))?
  run(windowEntries.map(([,date])=>date).sort()[0],['date',...stockDimensions],'eventCount',['vehicle_detail_view'],10000):
  {status:'dimension_pending',rows:[]};}
 const stockViews=stockRowsFor(start);
 const model=dims.has('customEvent:vehicle_model')?optional(remainingCore,start,['eventName','customEvent:vehicle_model'],'eventCount',events.slice(0,4),200):{status:'dimension_pending',rows:[]};
 const choice=dims.has('customEvent:selection_kind')&&dims.has('customEvent:selection_value')?optional(remainingCore,start,['customEvent:selection_kind','customEvent:selection_value'],'eventCount',['ren_filter_choice'],100):{status:'dimension_pending',rows:[]};
 const camp=dims.has('customEvent:campaign_id')?optional(remainingCore,start,['eventName','customEvent:campaign_id'],'eventCount',events.slice(5),30):{status:'dimension_pending',rows:[]};
 const count=Object.fromEntries(tally.rows.filter(x=>events.includes(x.d[0])).map(x=>[x.d[0],x.n]));
 const ranks={views:modelRows(model,'vehicle_detail_view'),line:modelRows(model,'line_inquiry_click'),favorites:modelRows(model,'ren_favorite_add'),compare:modelRows(model,'ren_compare_add')};
 const choices=choice.rows.filter(x=>allowed[x.d[0]]?.includes(x.d[1])).slice(0,20).map(x=>[x.d[0],x.d[1],x.n]);
 const campaigns=Object.fromEntries(keys.map(id=>[id,{exposure:camp.rows.find(x=>x.d[0]==='ren_campaign_exposure'&&x.d[1]===id)?.n??null,click:camp.rows.find(x=>x.d[0]==='ren_campaign_click'&&x.d[1]===id)?.n??null}]));
 out.periods[k]={sessions:sums(session),lineClicks:sums(click),count,ranks,stockViews:stockViews||[],choices,campaigns,states:{stockViews:stockViews===null?'error':status(stockReport),sessions:status(session),lineClicks:status(click),events:status(tally),ranks:status(model),choices:status(choice),campaigns:status(camp)}};
 }
 if(typeof onFeatured==='function')onFeatured(renFeaturedClosed_(today,stockReport));
 if(stopped)out.status='partial';return out;
}

// Read-only preflight: no write RPC, no trigger changes, no credentials in logs.
function previewRenMotorOpsReport(){
 const today=taipeiToday_(),windows={'7':shiftDate_(today,-6),'30':shiftDate_(today,-29),month:today.slice(0,7)+'-01'};
 const result=buildRenMotorOps_(today,windows);
 console.log(JSON.stringify({status:result.status,queries:result.queryCount,rankedRows:Object.fromEntries(Object.entries(result.periods).map(([key,p])=>[key,p.stockViews?.length||0])),periods:Object.fromEntries(Object.entries(result.periods).map(([key,p])=>[key,p.states]))}));
 return result;
}
// Run manually only after the first scheduled run and read-only preflight pass.
function enableRenMotorOps(){PropertiesService.getScriptProperties().setProperty('GA4_OPS_ENABLED','1');console.log('已啟用擴充報表；沿用現有排程，無新增觸發器。')}
function disableRenMotorOps(){PropertiesService.getScriptProperties().deleteProperty('GA4_OPS_ENABLED');console.log('已停用擴充，保留原 GA4 基本報表。')}


// Homepage weekly picks. No extra GA4 report, trigger, or fields in the private report.
function renFeaturedDate_(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  try{return shiftDate_(s,0)===s;}catch(_){return false;}
}
function renFeaturedKey_(store,stock){
  store=String(store??'').trim().normalize('NFKC');
  stock=String(stock??'').trim().normalize('NFKC');
  if(store==='新莊三重門市'||store==='新莊三重店')store='新北新莊店';
  return /^[\p{Script=Han}]{2,12}店$/u.test(store)&&/^\d{3,8}$/.test(stock)?JSON.stringify([store,stock]):'';
}
function renFeaturedClosed_(today,report){
  const start=shiftDate_(today,-7),end=shiftDate_(today,-1);
  if(report?.status!=='ok'||!Array.isArray(report.rows))return {status:'unavailable',start,end};
  const from=start.replace(/-/g,''),to=end.replace(/-/g,''),totals=new Map(),seen=new Set();
  for(const row of report.rows){
    const [date,store,stock]=row.d;
    if(!/^\d{8}$/.test(date)||date<from||date>to)continue;
    const key=renFeaturedKey_(store,stock);
    if(!key||row.n===0)continue;
    const group=JSON.stringify([date,key]);
    if(!Number.isSafeInteger(row.n)||row.n<0||seen.has(group))return {status:'unavailable',start,end};
    seen.add(group);
    const next=(totals.get(key)||0)+row.n;
    if(!Number.isSafeInteger(next))return {status:'unavailable',start,end};
    totals.set(key,next);
  }
  return {status:'ok',start,end,ranked:[...totals].filter(x=>x[1]>=3).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).map(x=>x[0])};
}
function renFeaturedProject_(rank,inventory){
  if(rank.status!=='ok'||!Array.isArray(inventory)||!inventory.length||!Array.isArray(rank.ranked))throw Error('invalid input');
  const available=new Map(),identity=new Map(),ambiguous=new Set(),used=new Set();
  for(const v of inventory){
    if(!v)continue;
    const k=renFeaturedKey_(v.store,v.stock_number),p=String(v.source_product_id??'');
    if(!k)continue;
    if(identity.has(k)&&identity.get(k)!==p)ambiguous.add(k);
    else identity.set(k,p);
    if(!v.model||!/^\d{5,18}$/.test(p)||!/^https:\/\/cdn\.store-assets\.com\/s\/1336053\/i\/[^\s?#]+(?:[?#].*)?$/.test(v.image_url||''))continue;
    if(available.has(k)&&available.get(k)!==p)ambiguous.add(k);
    else available.set(k,p);
  }
  const ids=[];
  for(const k of rank.ranked){
    const p=available.get(k);
    if(p&&!ambiguous.has(k)&&!used.has(p)){ids.push(p);used.add(p);}
    if(ids.length===24)break;
  }
  return {schema:'renmotor-featured-v1',start:rank.start,end:rank.end,ids};
}
function renFeaturedPublish_(token,rank){
  if(rank.end!==shiftDate_(taipeiToday_(),-1))return;
  const inv=UrlFetchApp.fetch('https://renmotor-tw.github.io/vehicles.json',{muteHttpExceptions:true});
  if(inv.getResponseCode()!==200)throw Error('inventory');
  const payload=JSON.stringify(renFeaturedProject_(rank,JSON.parse(inv.getContentText())))+'\n';
  const url='https://api.github.com/repos/renmotor-tw/renmotor-tw.github.io/contents/home-featured.json';
  const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
  const prev=UrlFetchApp.fetch(url+'?ref=main',{headers,muteHttpExceptions:true});
  // Require the release to seed its own empty feed before allowing automated writes.
  if(prev.getResponseCode()!==200)throw Error('feed not ready');
  const row=JSON.parse(prev.getContentText());
  if(row.type!=='file'||row.path!=='home-featured.json'||!row.sha||row.encoding!=='base64'||typeof row.content!=='string')throw Error('not a feed');
  const oldText=Utilities.newBlob(Utilities.base64Decode(row.content.replace(/\s/g,''))).getDataAsString();
  const old=JSON.parse(oldText);
  if(old.schema!=='renmotor-featured-v1'||(renFeaturedDate_(old.end)&&old.end>rank.end))throw Error('unexpected feed');
  if(oldText===payload)return;
  const result=UrlFetchApp.fetch(url,{method:'put',headers,contentType:'application/json',muteHttpExceptions:true,
    payload:JSON.stringify({branch:'main',message:'更新阿人精選七日榜',sha:row.sha,content:Utilities.base64Encode(payload)})});
  if(result.getResponseCode()!==200)throw Error('feed not written');
  console.log('阿人精選已更新 '+rank.end);
}
// Read-only preflight: no publish, no property writes, no stock IDs/counts in execution logs.
function previewRenMotorFeatured(){
  const today=taipeiToday_(),start=shiftDate_(today,-7),end=shiftDate_(today,-1);
  const configured=PropertiesService.getScriptProperties().getProperty('GA4_FEATURED_CLEAN_SINCE');
  const wins={'7':shiftDate_(today,-6),'30':shiftDate_(today,-29),month:today.slice(0,7)+'-01'};
  let rank=null;
  const ops=buildRenMotorOps_(today,wins,r=>rank=r);
  const inv=UrlFetchApp.fetch('https://renmotor-tw.github.io/vehicles.json',{muteHttpExceptions:true});
  const matched=rank?.status==='ok'&&inv.getResponseCode()===200?renFeaturedProject_(rank,JSON.parse(inv.getContentText())).ids.length:null;
  console.log(JSON.stringify({start,end,stockStatus:rank?.status||'unavailable',matched,queries:ops.queryCount,eligible:renFeaturedDate_(configured)&&configured<=start}));
}
