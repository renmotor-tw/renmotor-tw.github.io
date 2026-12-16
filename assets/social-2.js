const $=id=>document.getElementById(id);
const parse=id=>JSON.parse($(id).textContent);
const snapshot=parse('fixture'), catalog=RenMotorKnowledge.build(parse('catalog'));
const types=parse('taxonomy').flatMap(([brand,name,group,style,pattern])=>{try{return [{brand,name,group,style,re:new RegExp(pattern,'i')}] }catch{return []}});
const PURPOSES={a:'不限用途',c:'通勤代步',l:'輕巧好牽',s:'運動速克達',d:'常雙載',t:'舒服跑旅',g:'載貨工作',m:'檔車專區',r:'檔車・仿賽',e:'檔車・街車'};
const MODES={normal:'按條件選車',new:'近 7 天新上架',hot:'近 7 天熱門'};
const BUDGETS=[0,30000,40000,50000,70000,100000];
const WEEK=7*86400000;
const HOT={views:'GA4 車系瀏覽',clicks:'GA4 LINE 點擊',inquiries:'CRM 實際詢問'};
const HOME='https://renmotor-tw.github.io/';
const STORES=snapshot.stores;
const q=new URLSearchParams(location.search);
const hosted=location.protocol==='https:'||location.hostname==='localhost';
const customer=q.get('v')==='1';
function editorAllowed(){try{return window.parent!==window&&window.parent.location.origin===location.origin&&window.parent.location.pathname.endsWith('/admin.html')&&window.frameElement?.id==='socialFrame'&&window.parent.document.getElementById('dashboard')?.hidden===false;}catch{return false;}}
const canOpen=customer||editorAllowed();
if(!canOpen)location.replace('./admin.html#social');
if(canOpen)$('socialHeader').hidden=false;
let inventory=snapshot, freshness='正在讀取公開庫存', edited=false, stale=false, shown=9;
function validURL(text,host){try{const u=new URL(text);return u.protocol==='https:'&&u.hostname===host?u:null}catch{return null}}
function typeOf(b){return types.find(t=>t.brand===String(b.brand||'').toUpperCase()&&t.re.test(String(b.model||'').normalize('NFKC')))||null}
const kindCache=new WeakMap();
function kinds(b){
 if(kindCache.has(b))return kindCache.get(b);
 const id=catalog.identify(b), score=catalog.score(b), t=typeOf(b);
 const style=t?.style||'', family=t?.name||id?.name||'';
 const manual=Boolean(score.manual||b.categories?.includes('white-manual')||/檔車|街車|仿賽|越野/.test(style));
 const replica=manual&&/仿賽/.test(style), street=manual&&!replica&&/街車/.test(style);
 const familyLabel=String(family).toUpperCase();
 const out={
  family:family||b.model,
  c:Boolean(score.commute||t?.group==='通勤代步'),
  l:Boolean(!manual&&(t?.group==='輕巧車款'||['CLBCU','LIMI','JOG','MANY','JBUBU'].includes(familyLabel))),
  s:Boolean(!manual&&(score.sport||t?.group==='運動車款')),
  d:Boolean(score.two||/雙載/.test(style)),
  t:Boolean(score.tour||t?.group==='旅跑車款'),
  g:Boolean(t?.group==='載物工作'||familyLabel==='DOLLAR'||/^SUPER CUB PRO(?: |$)/.test(String(b.model||'').toUpperCase().replace(/^本田\s*/,''))),
  m:manual,r:replica,e:street
 };
 kindCache.set(b,out);return out
}
function numberBudget(v){if(v==='')return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=0&&n<=99999999?n:null}
function unpack(params){
 const v=params.get('s');
 const s=v==='0'?'':v&&STORES[Number(v)-1]?STORES[Number(v)-1]:'台南店';
 const p=params.get('u')||'c';const a=numberBudget(params.get('b')??'50000');
 const m=params.get('n')==='1'?'new':'normal';
 return {store:s,purpose:Object.hasOwn(PURPOSES,p)?p:'c',budget:a===null?50000:a,platform:params.get('i')==='1'?'instagram':'threads',mode:m}
}
const initial=unpack(q);
function stamp(s){let d=new Date(s);return Number.isNaN(+d)?'':new Intl.DateTimeFormat('zh-TW',{dateStyle:'short',timeStyle:'short',hour12:false,timeZone:'Asia/Taipei'}).format(d)}
function saneDate(x){if(typeof x!=='string'||!x)return NaN;const t=Date.parse(x);return Number.isFinite(t)?t:NaN}
function filtered(s,now=Date.now(),dataset=inventory.items){
 if(s.mode==='hot'||s.budget===null)return {rows:[],unknown:0};
 const seen=new Set(),unknown=new Set(),r=[];
 for(const b of dataset){
  if(!b||!validURL(b.source_url,'shop.2motor.tw')?.pathname.includes('/products/')||!Number.isFinite(b.price)||b.price<=0||s.budget&&b.price>s.budget||s.store&&b.store!==s.store||s.purpose!=='a'&&!kinds(b)[s.purpose]||seen.has(b.source_url))continue;
  const p=saneDate(b.source_published_at);
  if(s.mode==='new'){
   if(!Number.isFinite(p)){unknown.add(b.source_url);continue}
   if(p<now-WEEK||p>now)continue;
  }
  seen.add(b.source_url);unknown.delete(b.source_url);r.push({b,p});
 }
 r.sort((x,y)=>s.mode==='new'?(y.p-x.p||x.b.price-y.b.price):(x.b.price-y.b.price||String(x.b.model).localeCompare(String(y.b.model),'zh-Hant')));
 return {rows:r.map(x=>x.b),unknown:unknown.size}
}
function fmt(n){return n.toLocaleString('zh-TW')}
function title(s){return (s.store||'全台門市')+'｜'+PURPOSES[s.purpose]+(s.budget?'・NT$ '+fmt(s.budget)+' 內':'・不限預算')+(s.mode==='new'?'｜'+MODES.new:'')}
const STYLES=[
 ['門市聊天',(s,p)=>p==='不限用途'?'最近在找一台順手的車嗎？這幾台可以先看看。':'最近在找適合'+p+'的車嗎？我先挑了幾台給你看。','有喜歡的車，跟我說是哪一台，我幫你確認。','你比較喜歡哪一台？回我聊聊。'],
 ['快速車單',()=> '先看車名和價格，喜歡的再比車況。','有想比較的兩台，直接把車名傳給我。','想看哪台？回我車名就好。'],
 ['提問開場',(s,p)=>p==='不限用途'?'如果現在要換車，你比較在意預算、車況，還是騎起來順不順？':'挑'+p+'的車，你最在意哪一點？先拿這幾台當比較。','跟我說你平常怎麼騎，我再幫你縮小範圍。','你最在意的是什麼？可以跟我說。'],
 ['賞車邀約',()=> '先看照片。有喜歡的車，建議留點時間到店試坐。','想安排賞車，可以先問庫存和門市時間。','看中了？出發前先跟我確認庫存。'],
 ['預算找車',s=>s.budget?'預算抓 '+fmt(s.budget)+' 元內的話，這幾台可以放進比較清單。':'還沒定預算的話，可以先把這幾台放在一起比。','除了車價，你也可以跟我說希望的總預算。','有預算上限嗎？回我，我幫你找。']
];
const rotKey='renmotor-social-rotation-v4610';
let mixCache={day:null,batches:{},styles:{}};
const taipeiDay=(ms=Date.now())=>Math.floor((ms+28800000)/86400000);
const mod=(n,m)=>((n%m)+m)%m;
const offset=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const carKey=s=>JSON.stringify([s.store,s.purpose,s.budget,s.mode]);
const toneKey=s=>JSON.stringify([carKey(s),s.platform]);
function mixOn(day){
 if(mixCache.day===day)return mixCache;
 try{const v=JSON.parse(localStorage.getItem(rotKey)||'null');if(v?.day===day&&v.batches&&v.styles){mixCache=v;return mixCache}}catch{}
 return mixCache={day,batches:{},styles:{}};
}
function saveMix(){try{localStorage.setItem(rotKey,JSON.stringify(mixCache))}catch{}}
function toneFor(s,day){return mod(day+offset(mixOn(day).styles[toneKey(s)]),STYLES.length)}
function batchStride(size,n){return size>=n*2?n:1}
function dailyPick(pool,n,day,manual=0){
 if(pool.length<=n)return pool.slice();
 const start=mod(day*batchStride(pool.length,n)+offset(manual),pool.length);
 return Array.from({length:n},(_,i)=>pool[(start+i)%pool.length]);
}
function fmtCaption(s,chosen,tone){
 if(!chosen.length)return '';
 const [label,lead,end,ig]=STYLES[tone], head=title(s), purpose=PURPOSES[s.purpose];
 const cars=chosen.map(x=>'・'+x.model+'｜$'+fmt(x.price));
 const fresh=s.mode==='new'?['車單只選近 7 天新上架。']:[];
 if(s.platform==='instagram')return [head,lead(s,purpose),...cars.slice(0,2),ig].join('\n');
 return [head,'',lead(s,purpose),...fresh,...cars,'',end,'實際車況、價格以門市確認為準。'].join('\n');
}
function sample(rows,limit=5){const keys=new Set(),out=[];for(const b of rows){let k=kinds(b).family||b.model;k=String(k).trim().toUpperCase();if(keys.has(k))continue;keys.add(k);out.push(b);if(out.length===limit)break}return out}
function landingLink(s){
 const u=new URL('social.html',HOME);
 u.searchParams.set('v','1');
 if(s.store!=='台南店')u.searchParams.set('s',s.store?String(STORES.indexOf(s.store)+1):'0');
 if(s.purpose!=='c')u.searchParams.set('u',s.purpose);
 if(s.budget!==50000)u.searchParams.set('b',String(s.budget));
 if(s.mode==='new')u.searchParams.set('n','1');
 if(s.platform==='instagram')u.searchParams.set('i','1');
 return u.href
}
function selected(){
 const v=$('budget').value; const quantity=[5,6,7].includes(Number($('quantity').value))?Number($('quantity').value):5;
 return {quantity,store:$('store').value,purpose:$('purpose').value,budget:numberBudget(v==='custom'?$('customBudget').value:v),platform:$('platform').value,mode:$('mode').value}
}
function image(b){return validURL(b.image_url,'cdn.store-assets.com')}
function detail(b,s){
 const x=validURL(b.source_url,'shop.2motor.tw'),slug=x.pathname.replace(/[/]$/,'').split('/').at(-1);let clean;
 try{clean=decodeURIComponent(slug)}catch{clean=slug}
 return HOME+'?utm_source='+s.platform+'&utm_medium=social#vehicle/'+encodeURIComponent(clean)
}
function line(b){return 'https://line.me/R/oaMessage/%40motor1688/?'+encodeURIComponent('您好，我從阿人車庫看到「'+b.model+(b.stock_number?' #'+b.stock_number:'')+'」，想詢問 '+b.store+' 庫存與安排試坐。')}
function e(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x}
function a(label,href){const x=e('a','',label);x.href=href;x.target='_blank';x.rel='noopener noreferrer';return x}
function card(b,s){
 const n=e('article','bike'), p=e('div','img','照片請看原車資料'), body=e('div','bike-body');const src=image(b);
 if(src){const img=e('img');img.alt=b.model;img.src=src.href;img.loading='lazy';img.addEventListener('error',()=>img.remove(),{once:true});p.append(img)}
 body.append(e('strong','',b.model),e('span','',b.store+'｜NT$ '+fmt(b.price)+(b.stock_number?'｜#'+b.stock_number:'')));
 if(s.mode==='new')body.append(e('span','', '上架 '+stamp(b.source_published_at)));
 body.append(a(customer?'看原車資料 ↗':'看車圖與原車資料 ↗',detail(b,s)));if(customer)body.append(a('LINE 問車 ↗',line(b)));
 n.dataset.store=b.store;n.dataset.price=b.price;n.append(p,body);return n
}
function note(x){$('hint').textContent=x}
function labelFresh(){return freshness+(inventory.stamp?'｜同步 '+stamp(inventory.stamp):'')+'｜出稿前請確認庫存與價格。'}
let generated=null;
function knobs(){$('hotBox').hidden=$('mode').value!=='hot';$('customWrap').hidden=$('budget').value!=='custom'}
function update(){
 knobs();const s=selected();const {rows,unknown}=filtered(s);const pool=sample(rows,Infinity),day=taipeiDay(),mix=mixOn(day),tone=toneFor(s,day);
 const chosen=dailyPick(pool,s.quantity,day,offset(mix.batches[carKey(s)]));const url=s.mode==='hot'||s.budget===null?'':landingLink(s);
 $('fresh').textContent=labelFresh();$('draft').value=fmtCaption(s,chosen,tone);
 $('targetUrl').value=hosted&&rows.length?url:'';
 $('customerLink').href=url;$('customerLink').hidden=!rows.length;
 $('copyLink').disabled=!hosted||!rows.length;$('copyDraft').disabled=!rows.length;$('includeLink').disabled=!hosted||!rows.length;
 $('cars').replaceChildren(...chosen.map(b=>card(b,s)));
 if(s.mode==='hot'){
  $('resultCount').textContent='本週熱門｜待串接 '+HOT[$('hotMetric').value]+' 的近 7 天資料。';
  $('cars').append(e('p','empty','目前不製作人氣文案，不用價格、年份、最新上架或虛構數字冒充熱門。'));
 }else if(s.budget===null){
  $('resultCount').textContent='請輸入正整數的自訂預算。';
 }else{
  $('resultCount').textContent=title(s)+'｜符合 '+rows.length+' 台，出稿 '+chosen.length+' 台'+(s.mode==='new'&&unknown?'；另有 '+unknown+' 台無上架時間未列入':'')+'。';
  if(!rows.length)$('cars').append(e('p','empty','沒有符合的車款。可切門市、調整用途或預算。'));
 }
 note(s.mode==='hot'?'LINE 點擊不等於客人詢問，兩種資料分開看。':hosted&&rows.length?'草稿預設不附連結，可另外複製。':'可改文字再複製；本機版不附線上連結。');
 generated={s,rows:rows.length,url,chosen,pool,day,tone};edited=false;stale=false;showMixInfo();if(typeof refreshKit==='function')refreshKit()
}
function showMixInfo(){
 const active=!stale&&!!generated?.chosen.length;
 $('rewrite').disabled=!active;$('reroll').disabled=!active||generated.pool.length<=generated.s.quantity;
 $('mixInfo').textContent=!active?'':STYLES[generated.tone][0]+'｜台灣日期每日換稿'+(generated.pool.length<=generated.s.quantity?'｜符合條件的不同車系已全部列出。':'');
}
function confirmReplace(){return !edited||confirm('這會取代你手動編輯的草稿，確定繼續？')}
function rewrite(){
 if(stale||!generated?.chosen.length||!confirmReplace())return;
 const p=generated,mix=mixOn(p.day),key=toneKey(p.s);
 mix.styles[key]=offset(mix.styles[key])+1;saveMix();
 const tone=toneFor(p.s,p.day);generated={...p,tone};$('draft').value=fmtCaption(p.s,p.chosen,tone);
 edited=false;showMixInfo();note('只換寫法，車款、照片和順序都保留。');
}
function reroll(){
 if(stale||!generated?.chosen.length||generated.pool.length<=generated.s.quantity||!confirmReplace())return;
 const p=generated,day=taipeiDay(),mix=mixOn(day),key=carKey(p.s);
 mix.batches[key]=offset(mix.batches[key])+batchStride(p.pool.length,p.s.quantity);
 if(day!==p.day)mix.styles[toneKey(p.s)]=mod(p.tone-day,STYLES.length);
 saveMix();update();note('已換一批車，保留目前寫法；文案和圖檔已對齊。');
}
function paintCustomer(){const {rows,unknown}=filtered(initial);$('landingTitle').textContent=title(initial);$('landingCopy').textContent='這頁沿用貼文的門市、用途和預算，不用重新篩。車系用途供參考，仍以實車為準。';$('landingCount').textContent='符合 '+rows.length+' 台';$('landingFresh').textContent=labelFresh()+(initial.mode==='new'&&unknown?' 上架時間未提供的車不計入本週新上架。':'');$('landingCars').replaceChildren(...rows.slice(0,shown).map(b=>card(b,initial)));$('landingEmpty').hidden=rows.length>0;$('more').hidden=rows.length<=shown;}
async function copy(v,label){if(!v)return;try{await navigator.clipboard.writeText(v);note('已複製'+label);}catch{const el=$('copyBuffer');el.value=v;el.hidden=false;el.select();note('已選取'+label+'，請按 Ctrl+C 或手機長按複製。')}}
$('editor').hidden=customer||!canOpen;$('customer').hidden=!customer||!canOpen;
if(customer){
 $('goBack').href=HOME;$('more').onclick=()=>{shown+=9;paintCustomer()};paintCustomer();
}else if(canOpen){
 const store=$('store');store.replaceChildren(new Option('全台 '+STORES.length+' 間門市',''),...STORES.map(s=>new Option(s,s)));store.value=initial.store;
 $('purpose').replaceChildren(...Object.entries(PURPOSES).map(([k,v])=>new Option(v,k)));$('purpose').value=initial.purpose;
 $('budget').value=BUDGETS.includes(initial.budget)?String(initial.budget):'custom';if($('budget').value==='custom')$('customBudget').value=String(initial.budget);$('platform').value=initial.platform;$('mode').value=initial.mode;
 $('generate').onclick=()=>{if(confirmReplace())update()};$('rewrite').onclick=rewrite;$('reroll').onclick=reroll;$('draft').oninput=()=>{edited=true};
 for(const id of ['store','budget','purpose','platform','mode','customBudget','hotMetric','quantity'])$(id).onchange=()=>{knobs();stale=true;$('copyLink').disabled=true;$('copyDraft').disabled=true;$('customerLink').hidden=true;showMixInfo();if(typeof refreshKit==='function')refreshKit();note('條件有變更，按「產生文案」更新。');};
 $('copyDraft').onclick=()=>{if(stale||!generated?.rows)return;const txt=$('draft').value.trim();const add=$('includeLink').checked&&hosted;if(txt) copy(add?txt+'\n'+generated.url:txt,add?'文案＋連結':'文案')};
 $('copyLink').onclick=()=>{if(!stale&&hosted&&generated?.rows)copy(generated.url,'連結')};
 update();
}
async function refresh(){
 if(!hosted||!canOpen)return;
 try{
  const [r,status]=await Promise.all([fetch('./vehicles.json',{cache:'no-store'}),fetch('./sync-status.json',{cache:'no-store'}).then(x=>x.ok?x.json():null).catch(()=>null)]);
  if(!r.ok)throw Error();const items=await r.json();if(!Array.isArray(items)||!items.some(x=>x?.source_url&&x?.store))throw Error();
  inventory={items,stores:STORES,stamp:status?.last_success||null};freshness='已讀取公開庫存';
 }catch{freshness='未連上公開庫存，請稍後重試';}
 if(customer)paintCustomer();else{$('fresh').textContent=labelFresh();if(!edited&&!stale)update();}
}
refresh();
