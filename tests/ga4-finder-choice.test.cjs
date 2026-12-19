const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{test}=require('node:test');
const app=fs.readFileSync('app.js','utf8'),track=fs.readFileSync('ops-tracking.js','utf8'),ga=fs.readFileSync('ga4/程式碼.gs','utf8'),core=require('../ops-core.js');
function simulation(origin='https://renmotor-tw.github.io'){
 const events=[],g={};
 g.window={RenMotorOpsCore:core,gtag:(...args)=>events.push(args)};
 g.location={origin,href:origin+'/'};g.URL=URL;g.document={referrer:'',readyState:'complete',querySelectorAll:()=>[],addEventListener(){}};
 g.sessionStorage={getItem:()=>null};g.analyticsEnabled=true;g.analyticsId='fake';
 g.filterForm={addEventListener:(_kind,fn)=>{g.apply=()=>fn({preventDefault(){}})}};
 Object.assign(g,{filterDrawer:{open:false,close(){this.open=false;}},finderRequest:0,finderCatalog:{},finderCatalogStatus:'',finderPurpose:'',finderBudget:'',riderFit:{},fitGroup:'all',activeFilters:{},draft:{},drawerSnapshot:null,drawerReset:false,drawerApplied:false,inventoryReady:false,onFinderChoice(){},paintFinderStatus(){},paintFinderChoices(){},$(){return {scrollIntoView(){}}},readFilters:()=>g.draft});
 vm.createContext(g);vm.runInContext(track,g);g.RenMotorOpsTracking=g.window.RenMotorOpsTracking;
 const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
 vm.runInContext([slice('const trackFinder=','function paintFinderStatus'),slice("filterForm.addEventListener('submit', event",'function inventoryBrand'),slice('async function chooseFinderPurpose',"for(const button of $('quickFind').querySelectorAll('[data-purpose]')")].join('\n'),g);
 return {g,events,choices:()=>events.filter(x=>x[1]==='ren_filter_choice').map(([, , j])=>[j.selection_kind,j.selection_value])};
}
test('通勤和 4–5 萬在首頁生效時各回報一次；重選和不限不加次',async()=>{
 const {g,choices}=simulation();
 await g.chooseFinderPurpose('commute');g.chooseFinderBudget('40to50');
 await g.chooseFinderPurpose('commute');g.chooseFinderBudget('40to50');
 await g.chooseFinderPurpose('');g.chooseFinderBudget('');
 assert.deepEqual(choices(),[['purpose','commute'],['budget','40to50']]);
});
test('側欄草稿不回報；取消無資料，只有套用後計一次',async()=>{
 const {g,choices}=simulation();
 g.filterDrawer.open=true;g.drawerSnapshot={purpose:'',budget:''};await g.chooseFinderPurpose('two');g.chooseFinderBudget('40to50');assert.deepEqual(choices(),[]);
 // Model the existing close handler's verified rollback to snapshot values, then reopen.
 g.finderPurpose='';g.finderBudget='';g.filterDrawer.open=false;g.drawerSnapshot=null;assert.deepEqual(choices(),[]);
 g.filterDrawer.open=true;g.drawerSnapshot={purpose:'',budget:''};await g.chooseFinderPurpose('tour');g.chooseFinderBudget('60to80');g.apply();
 assert.deepEqual(choices(),[['purpose','tour'],['budget','60to80']]);
});
test('KTM、BRIXTON 走同一統計，套用不重算未變的品牌，報表不丟棄',()=>{
 const {g,choices}=simulation();
 g.draft={brandFilter:'KTM'};g.apply();g.apply();g.draft={brandFilter:'BRIXTON'};g.apply();g.apply();g.draft={brandFilter:'TEST-private'};g.apply();
 assert.deepEqual(choices(),[['brand','KTM'],['brand','BRIXTON']]);
 const cfg=ga.match(/const allowed=([^\n;]+);/);assert.ok(cfg);const allowed=vm.runInNewContext('('+cfg[1]+')');
 assert.ok(allowed.brand.includes('KTM')&&allowed.brand.includes('BRIXTON'));assert.ok(allowed.purpose.includes('commute')&&allowed.budget.includes('40to50'));
 assert.match(ga,/\['customEvent:selection_kind','customEvent:selection_value'\],'eventCount',\['ren_filter_choice'\]/);
});
test('不送身高或自由搜尋詞；Vercel／預覽不送標準事件',async()=>{
 const x=simulation();x.g.chooseFinderHeight('short');x.g.draft={search:'TEST-private plate'};x.g.apply();
 assert.ok(!JSON.stringify(x.events).includes('TEST-private'));assert.ok(!JSON.stringify(x.events).includes('short'));
 const y=simulation('https://renmotor-tw.vercel.app');await y.g.chooseFinderPurpose('commute');y.g.chooseFinderBudget('40to50');
 y.g.draft={brandFilter:'BRIXTON'};y.g.apply();assert.deepEqual(y.choices(),[]);
});
test('同一份標準事件可產生後台需求明細，未增加查詢或讀取表單文字',async()=>{
 const sim=simulation();await sim.g.chooseFinderPurpose('commute');sim.g.chooseFinderBudget('40to50');
 sim.g.draft={brandFilter:'KTM'};sim.g.apply();
 sim.g.draft={brandFilter:'BRIXTON'};sim.g.apply();
 const actual=sim.choices(), requests=[];
 const ctx=vm.createContext({AnalyticsData:{Properties:{
  getMetadata:()=>({dimensions:['selection_kind','selection_value','vehicle_store','vehicle_stock_number'].map(k=>({apiName:'customEvent:'+k}))}),
  runReport:req=>{requests.push(req);const d=req.dimensions.map(x=>x.name);
   const rows=d[0]==='customEvent:selection_kind'?actual.map(pair=>({dimensionValues:pair.map(value=>({value})),metricValues:[{value:'1'}]})):[];
   return {rowCount:rows.length,rows,metadata:{timeZone:'Asia/Taipei'},propertyQuota:{}};
  }
 }}});
 vm.runInContext(ga,ctx);
 const res=ctx.buildRenMotorOps_('2026-12-18',{'7':'2026-12-12','30':'2026-11-19',month:'2026-12-01'});
 for(const p of Object.values(res.periods)){
  assert.equal(p.states.choices,'ok');
  assert.deepEqual(JSON.parse(JSON.stringify(p.choices)),actual.map(x=>[...x,1]));
 }
 assert.equal(requests.filter(x=>x.dimensions[0]?.name==='customEvent:selection_kind').length,3);
 assert.ok(res.queryCount<=18);
});
