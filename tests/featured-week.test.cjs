const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('ga4/程式碼.gs','utf8'), home=fs.readFileSync('home-rails.js','utf8');
const day='2026-12-18', now=new Date('2026-12-18T03:00:00Z');
const make=(date,store,code,n)=>({d:[date,store,code],n});
const sourceRows=[
 make('20261210','台南店','0321',93),make('20261211','台南店','0321',3),make('20261217','台南店','0321',4),
 make('20261218','台南店','0999',90),make('20261217','台中太平店','0321',9),make('20261216','台南店','(not set)',95),
 make('20261217','台南店','0555',10),make('20261217','台南店','1234',50),make('20261217','新北新莊店','0888',8)
];
const invBike=(store,code,id)=>({store,stock_number:code,source_product_id:id,model:'Sample mock',image_url:'https://cdn.store-assets.com/s/1336053/i/sample.jpg'});
const inv=[invBike('台南店','0321',10001),invBike('台中太平店','0321',10002),invBike('台南店','0999',10003),invBike('台南店','0555',10004),invBike('台南店','0555',10005),invBike('新莊三重門市','0888',10006)];
const simple=x=>JSON.parse(JSON.stringify(x));
const functions=()=>{
 const c=vm.createContext({});
 vm.runInContext(source,c);
 return c;
};
const page=()=>{
 const c=vm.createContext({URL,Date,Intl,document:{querySelectorAll:()=>[]},matchMedia:()=>({})});
 const block=home.slice(0,home.indexOf('  // Visually checked'));
 vm.runInContext(block+'globalThis.pageApi={readFeatured,select};})();',c);
 return c.pageApi;
};
test('rolling window: yesterday to seven days ago, same stock number in different stores stays separate',()=>{
 const x=functions().renFeaturedClosed_(day,{status:'ok',rows:sourceRows});
 a.equal(x.start,'2026-12-11');a.equal(x.end,'2026-12-17');
 a.ok(!x.ranked.some(s=>s.includes('0999')));
 a.ok(x.ranked.indexOf('["台中太平店","0321"]')<x.ranked.indexOf('["台南店","0321"]'));
});
test('limited data and duplicate GA4 day keys never publish',()=>{
 const c=functions();
 a.equal(c.renFeaturedClosed_(day,{status:'limited',rows:sourceRows}).status,'unavailable');
 a.equal(c.renFeaturedClosed_(day,{status:'ok',rows:[...sourceRows,sourceRows[1]]}).status,'unavailable');
});
test('projection removes absent and ambiguous stock; publishes only ordered public product IDs',()=>{
 const c=functions();
 const rank=c.renFeaturedClosed_(day,{status:'ok',rows:sourceRows});
 const payload=c.renFeaturedProject_(rank,inv);
 a.deepEqual(simple(payload),{schema:'renmotor-featured-v1',start:'2026-12-11',end:'2026-12-17',ids:['10002','10006','10001']});
});
test('reader rejects stale, current-day, duplicate, malformed or overlong lists',()=>{
 const p=page(),built={schema:'renmotor-featured-v1',start:'2026-12-11',end:'2026-12-17',ids:['10002']};
 a.deepEqual(simple(p.readFeatured(built,now)),['10002']);
 for(const overrides of [{start:'2026-12-12'},{end:'2026-12-18'},{ids:['10002','10002']},{ids:[10002]},{ids:Array(25).fill('10002')},{schema:'preview'}]){
  a.deepEqual(simple(p.readFeatured({...built,...overrides},now)),[]);
 }
 a.deepEqual(simple(p.readFeatured(null,now)),[]);
 const midnight=new Date('2026-12-17T16:00:00Z');
 a.deepEqual(simple(p.readFeatured(built,midnight)),['10002']);
});
test('end to end: front page rechecks live stock; badges only on ranked, newest unaffected',()=>{
 const c=functions(),p=page();
 const output=c.renFeaturedProject_(c.renFeaturedClosed_(day,{status:'ok',rows:sourceRows}),inv);
 const wall=Date.now();
 const cars=[...inv,...Array.from({length:15},(_,i)=>invBike('台南店',String(6000+i),11000+i))]
  .map((v,i)=>({store:v.store,stockNumber:v.stock_number,productId:String(v.source_product_id),slug:'s-'+v.source_product_id,model:v.model,image_url:v.image_url,sourcePublishedAt:wall-i*3600000}))
  .filter(v=>v.productId!=='10006');
 const fallback=p.select(cars,[]), ranked=p.select(cars,p.readFeatured(output,now));
 a.deepEqual(simple(ranked.new),simple(fallback.new));
 a.equal(ranked.picks.length,12);
 a.deepEqual(simple(ranked.picks.filter(b=>b.weeklyHot).map(b=>b.productId)),['10002','10001']);
 a.equal(fallback.picks.filter(b=>b.weeklyHot).length,0);
 a.equal(new Set(ranked.picks.map(v=>v.slug)).size,12);
});
test('publisher writes only seeded file; failures and existing data do not bypass SHA',()=>{
 const mock=(status,obj)=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(obj)});
 const seed={schema:'renmotor-featured-v1',start:null,end:null,ids:[]};
 const seedRow={type:'file',path:'home-featured.json',encoding:'base64',sha:'current-sha',content:Buffer.from(JSON.stringify(seed)).toString('base64')};
 const c=functions(),calls=[];
 c.taipeiToday_=()=>day;
 c.Utilities={base64Decode:s=>Buffer.from(s,'base64'),newBlob:b=>({getDataAsString:()=>b.toString()}),base64Encode:s=>Buffer.from(s).toString('base64')};
 c.UrlFetchApp={fetch:(url,args)=>{calls.push({url,method:args.method,payload:args.payload??null});
  if(url.endsWith('vehicles.json'))return mock(200,inv);
  if(url.endsWith('?ref=main'))return mock(200,seedRow);
  return mock(409,{});
 }};
 const ranks=c.renFeaturedClosed_(day,{status:'ok',rows:sourceRows});
 a.throws(()=>c.renFeaturedPublish_('fake-local-test',ranks),/not written/);
 a.equal(calls.length,3);
 a.equal(calls[2].url,'https://api.github.com/repos/renmotor-tw/renmotor-tw.github.io/contents/home-featured.json');
 const body=JSON.parse(calls[2].payload);
 a.equal(body.sha,'current-sha');a.equal(body.branch,'main');
 a.deepEqual(Object.keys(JSON.parse(Buffer.from(body.content,'base64').toString())),['schema','start','end','ids']);
 calls.length=0;
 c.taipeiToday_=()=>'2026-12-19';
 c.renFeaturedPublish_('fake-local-test',ranks);
 a.equal(calls.length,0);
});
test('nightly path stays off by default; on publish error the base writer cursor is still advanced',()=>{
 const c=functions(),calls=[],props=new Map([['GA4_NEXT',day],['GA4_WRITER','mock-base-writer']]);
 c.taipeiToday_=()=>day;
 c.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})};
 c.Utilities={formatDate:()=>11};
 c.PropertiesService={getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})};
 c.UrlFetchApp={fetch:()=>({getResponseCode:()=>200})};
 c.buildRenMotorSnapshot_=(d,output)=>{calls.push(Boolean(output));if(output)output({status:'ok'});return {};};
 c.renFeaturedPublish_=()=>{calls.push('publish');throw Error('mock conflict');};
 c.syncRenMotorGA4();a.deepEqual(calls,[false]);a.equal(props.get('GA4_NEXT'),'2026-12-19');
 props.set('GA4_NEXT',day);props.set('GA4_FEATURED_CLEAN_SINCE','2026-12-11');props.set('GA4_FEATURED_GITHUB_TOKEN','fake-local-test');
 c.syncRenMotorGA4();a.deepEqual(calls,[false,true,'publish']);a.equal(props.get('GA4_NEXT'),'2026-12-19');
});
test('recommendations rotate on Monday in Taipei, not on reload or with source reordering',()=>{
 const p=page(), cars=Array.from({length:30},(_,i)=>({...invBike('台南店',String(5000+i),12000+i),productId:String(12000+i),slug:'bike-'+i,sourcePublishedAt:Date.UTC(2026,11,1)-i}));
 const at=(stamp,list=cars)=>p.select(list,[],new Date(stamp)).picks.map(b=>b.productId);
 const sunday=at('2026-12-20T15:59:59Z'), monday=at('2026-12-20T16:00:00Z');
 a.notDeepEqual(simple(sunday),simple(monday));
 a.deepEqual(simple(monday),simple(at('2026-12-22T01:00:00Z',[...cars].reverse())));
 a.equal(sunday.filter(id=>monday.includes(id)).length,0);
});

test('threshold requires three events during the seven complete Taipei days; one or two never get a badge',()=>{
 const c=functions();
 const result=c.renFeaturedClosed_(day,{status:'ok',rows:[
 make('20261211','台南店','1001',1), make('20261217','台南店','1001',2),
 make('20261217','台南店','1002',2), make('20261217','台南店','1003',1),
 make('20261210','台南店','1002',20), make('20261218','台南店','1003',20),
 make('20261216','台南店','1004',5)
 ]});
 a.deepEqual(simple(result.ranked),['["台南店","1004"]','["台南店","1001"]']);
});
test('ambiguous stock remains excluded even when its second current listing lacks a usable image',()=>{
 const c=functions(),rank=c.renFeaturedClosed_(day,{status:'ok',rows:[make('20261217','台南店','1001',5)]});
 const cars=[invBike('台南店','1001',12345),{...invBike('台南店','1001',12346),image_url:''}];
 a.deepEqual(simple(c.renFeaturedProject_(rank,cars).ids),[]);
});
test('more than 12 qualified vehicles: highest 12 only, no fake badge',()=>{
 const c=functions(),p=page(), inv=Array.from({length:16},(_,i)=>invBike('台南店',String(5000+i),13000+i));
 const rank=c.renFeaturedClosed_(day,{status:'ok',rows:inv.map((v,i)=>make('20261217',v.store,v.stock_number,i+3))});
 const output=c.renFeaturedProject_(rank,inv);
 const cars=inv.map(v=>({...v,productId:String(v.source_product_id),slug:'s-'+v.source_product_id,sourcePublishedAt:Date.UTC(2026,11,1)}));
 const rendered=p.select(cars,p.readFeatured(output,now),now);
 a.deepEqual(simple(rendered.picks.map(b=>b.productId)),inv.slice(4).reverse().map(v=>String(v.source_product_id)));
 a.equal(rendered.picks.filter(b=>b.weeklyHot).length,12);
});
