import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync, existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const path = p=>new URL('../'+p,import.meta.url);
const read = p=>readFileSync(path(p),'utf8');
const require=createRequire(import.meta.url);
const stock=(n)=>({id:'https://shop.2motor.tw/products/demo-'+n,productId:String(n),model:'Test model '+n,store:'Test store',price:25000+n,stock_number:String(n)});
test('canonical homepage loads production shortlist and ops assets without changing inventory and campaigns',()=>{
 const html=read('index.html'),app=read('app.js');
 assert.match(html,/name="renmotor-release" content="V4\.6\.50"/);
 const scripts=['ops-core.js','ops-tracking.js','garage-list.js','garage-ui.js','app.js'].map(f=>html.indexOf('./'+f));
 assert(scripts.every((n,i)=>n>=0&&(!i||n>scripts[i-1])));
 assert.match(html,/id="garageDialog"/);assert.match(app,/garageUI\.actionHtml/);
 assert.match(html,/purchaseCampaign/);assert.match(app,/fetch\('\.\/vehicles\.json/);
 assert(!/homepage-preview|ops-demo|noindex|renmotor-language-preview\.html/.test(html));
 assert.match(html,/assets\/vehicle-knowledge\/engine\.js/);
 assert.match(html,/href="#quickFind"/);
 assert.equal((html.match(/id="inventory"/g)||[]).length,1);
 assert.equal((html.match(/id="filterForm"/g)||[]).length,1);
 assert.match(html,/id="drawerBudgetSelect"/);
 assert.match(html,/\.\/home-rails\.js\?v=4642/);
 assert.match(read("smart-fit.html"),/\.\/renmotor-fit-controls\.js\?v=4650/);
 assert.match(read("renmotor-fit-controls.js"),/location\.replace\(dest\.href\)/);
 assert.match(app,/data-home-advice/);
 for(const f of ['ops-demo.html','ops-demo.js','homepage-preview.html','homepage-preview-popularity.json'])assert(!existsSync(path(f)));
});
test('favorites persist after reload and comparison is limited to five with separate state',()=>{
 const g=require('../garage-list.js'); const data=new Map(), storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 let a=g.create(storage);
 assert.equal(a.toggle('favorites',stock(1)),'added');
 for(let n=1;n<=5;n++)assert.equal(a.toggle('compare',stock(n)),'added');
 assert.equal(a.toggle('compare',stock(6)),'limit');
 a=g.create(storage);assert.equal(a.state.favorites.length,1);assert.equal(a.state.compare.length,5);
 assert.deepEqual(a.rows('compare',[stock(1)],true).map(x=>x.status),['available','missing','missing','missing','missing']);
 a.clear('compare');assert.equal(a.state.favorites.length,1);
});
test('new GA4 events are canonical-host only, allowlisted and campaign events end on expiry',()=>{
 const source=read('ops-tracking.js'),core=require('../ops-core.js');
 const run=(origin,now='2026-12-16T13:45:00+08:00')=>{const track=[],ctx={location:new URL(origin+'/?utm_source=threads'),URL,Date:class extends Date{static now(){return Date.parse(now)}},document:{referrer:'',readyState:'complete',querySelectorAll:()=>[],addEventListener(){}},sessionStorage:{getItem:()=>null,setItem(){}},window:{RenMotorOpsCore:core,gtag:(...x)=>track.push(x)}};vm.runInNewContext(source,ctx);return [track,ctx.window.RenMotorOpsTracking];};
 const [events,api]=run('https://renmotor-tw.github.io');
 api.choice('search','TEST-private');api.choice('search','used');api.vehicle('ren_favorite_add',stock(2));api.vehicle('ren_compare_add',stock(3));
 assert.deepEqual(events.map(x=>x[1]),['ren_filter_choice','ren_favorite_add','ren_compare_add']);
 assert(!JSON.stringify(events).includes('TEST-private'));assert.match(api.appendSource('hello'),/Threads/);assert(!api.appendSource('hello','bad').includes('bad'));
 api.campaign('ren_campaign_click','gift_20270131');assert.equal(events.at(-1)[1],'ren_campaign_click');
 const [expired,e]=run('https://renmotor-tw.github.io','2027-02-01T00:00:00+08:00');e.campaign('ren_campaign_click','gift_20270131');assert.equal(expired.length,0);
 const [staging,p]=run('https://local.invalid');p.choice('search','used');assert.equal(staging.length,0);
});
test('CRM preserves unknown attribution; verified cohort sales differ from website click counts',()=>{
 const c=require('../ops-core.js'),period=c.period('2026-12-16','7');
 const tagged=c.tagSource('阿人車庫','導流來源：Instagram\n活動識別：gift_20270131');
 const rows=[{id:'a',source:tagged,inquiry_date:'2026-12-12',sale_date:'2026-12-15',status:'已成交'},{id:'b',source:'Unverified',inquiry_date:'2026-12-11',status:'詢問中'}];
 const o=c.crm(rows,period,x=>x.id);assert.equal(o.byChannel.instagram.converted,1);assert.equal(o.byChannel.unknown.leads,1);assert.equal(o.byCampaign.gift_20270131.leads,1);
});
test('authenticated dashboard uses real GA4 and never loads a demo fallback',()=>{
 const h=read('admin.html'),j=read('admin-ops.js'),g=read('admin-ga4.js');
 assert.match(h,/id="opsCenter"/);assert.match(g,/renmotor_ga4_daily/);assert.match(g,/dashboard'\)\.hidden/);
 assert.match(j,/renmotor-ops-v1/);assert(!/RE(N)?MOTOR_OPS_DEMO|dataset\.demo/.test(j+h));assert.match(j,/尚未收到完整報表/);
});
test('Apps Script retains production defaults; additional quota calls capped with early stop',()=>{
 const source=read('ga4/程式碼.gs'),keys=['7','30','month'];
 assert.match(source,/GA4_OPS_ENABLED'\)!=='1'/);assert.match(source,/42000/);
 for(const remaining of [5,10000]){
  let queries=0,metadata=0;
  const ctx={AnalyticsData:{Properties:{getMetadata(){metadata++;return {dimensions:['vehicle_model','selection_kind','selection_value','campaign_id'].map(x=>({apiName:'customEvent:'+x}))}},runReport(r){queries++;assert.equal(r.returnPropertyQuota,true);return {metadata:{timeZone:'Asia/Taipei'},propertyQuota:{tokensPerDay:{remaining}},rows:[]}}}}};
  vm.runInNewContext(source,ctx);const report=ctx.buildRenMotorOps_('2026-12-16',Object.fromEntries(keys.map(k=>[k,'2026-12-10'])));
  assert.equal(metadata,1);assert.equal(queries,remaining===5?1:18);assert.equal(report.queryCount,queries);
 }
});
