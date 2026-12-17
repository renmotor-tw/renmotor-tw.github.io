import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx={};
try {runInNewContext(read('store-names.js'),ctx);} catch(e){if(e.code!=='ENOENT')throw e;}
const branch=()=>{assert.ok(ctx.RenMotorStores,'需要門市名稱對照');return ctx.RenMotorStores};
test('新舊門市同一個庫存與 GA4 識別，不改其他門市',()=>{
 const b=branch(), names=['新北新莊店','新北新莊門市','新莊店','新莊三重店','新莊三重門市'];
 assert.equal(new Set(names.map(b.key)).size,1);
 for(const n of names)assert.equal(b.label(n),'新莊三重門市');
 assert.equal(b.key('新莊三重門市'),'新北新莊店');
 assert.equal(b.label('新北樹林店'),'新北樹林店');assert.equal(b.label('三重店'),'三重店');
});
test('商品標題不重複門市標籤，保留促銷、車名及庫存編號',()=>{
 const b=branch();
 assert.equal(b.title('優惠 【新北新莊店】【新莊三重店】 2021 JET SR #0075'),'優惠 【新莊三重門市】 2021 JET SR #0075');
 assert.equal(b.title('【新北中和店】其他車 #0075'),'【新北中和店】其他車 #0075');
 assert.equal(b.stripPrefix('【新北新莊店】【新莊三重店】 2021 JET SR #0075','新北新莊店'),'2021 JET SR #0075');
});
test('新版與舊版的查找詞都歸同一門市，三語顯示給客人',()=>{
 const b=branch();
 for(const term of ['新北','新莊','三重','新莊三重','新北新莊店','新莊三重門市'])assert.ok(b.keywords('新北新莊店').includes(term));
 assert.equal(b.label('新北新莊店','en'),'Xinzhuang–Sanchong store');
 assert.equal(b.label('新北新莊店','vi'),'Cửa hàng Tân Trang – Tam Trọng');
});
test('套用到實際庫存快照仍只有一間且不改車輛身份',()=>{
 const b=branch(), cars=JSON.parse(read('vehicles.json'));
 const shop=cars.filter(x=>b.key(x.store)==='新北新莊店');
 assert.ok(shop.length>0);
 const actual=new Set(cars.map(x=>b.key(x.store))), visible=new Set(cars.map(x=>b.label(x.store)));
 assert.equal(actual.size,visible.size);
 assert.ok(!visible.has('新北新莊店'));
 for(const x of shop){
   assert.doesNotMatch(b.title(x.original_name),/【新北新莊店】|【新莊三重店】|【新莊三重門市】\s*【新莊三重門市】/);
 }
 const html=read('index.html'),app=read('app.js'),admin=read('admin.html'),social=read('assets/social-2.js');
 assert.ok(html.indexOf('./store-names.js')<html.indexOf('./app.js'));
 assert.match(app,/vehicle_store: bike\.store/);
 assert.match(app,/store = RenMotorStores\.key\(b\.store/);
 assert.match(admin,/<option value="新北新莊店">新莊三重門市<\/option>/);
 assert.match(social,/STORES\[Number\(v\)-1\]/);
});
