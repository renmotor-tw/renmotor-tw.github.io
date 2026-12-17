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
  if(!b||!validURL(b.source_url,'shop.2motor.tw')?.pathname.includes('/products/')||!Number.isFinite(b.price)||b.price<=0||s.budget&&b.price>s.budget||s.store&&RenMotorStores.key(b.store)!==s.store||s.purpose!=='a'&&!kinds(b)[s.purpose]||seen.has(b.source_url))continue;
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
function title(s){return (RenMotorStores.label(s.store)||'全台門市')+'｜'+PURPOSES[s.purpose]+(s.budget?'・NT$ '+fmt(s.budget)+' 內':'・不限預算')+(s.mode==='new'?'｜'+MODES.new:'')}
const STYLES=['通勤路線','預算怎麼抓','兩台一起比','門市選車','第一次買中古','好不好牽','平常雙載','安全帽放哪','保固怎麼問','照片先看哪裡','車價與里程','滑圖看車'];
const rotKey='renmotor-social-rotation-v4656';
let mixCache={day:null,batches:{},styles:{}};
const taipeiDay=(ms=Date.now())=>Math.floor((ms+28800000)/86400000);
const mod=(n,m)=>((n%m)+m)%m;
const offset=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000?n:0;
const carKey=s=>JSON.stringify([s.store,s.purpose,s.budget,s.mode]);
const toneKey=s=>JSON.stringify([carKey(s),s.platform]);
function mixOn(day){
 if(mixCache.day===day)return mixCache;
 try{const v=JSON.parse(localStorage.getItem(rotKey)||'null');if(v?.day===day&&v.batches&&v.styles){mixCache=v;return mixCache}}catch{}
 return mixCache={day,batches:{},styles:{}};
}
function saveMix(){try{localStorage.setItem(rotKey,JSON.stringify(mixCache))}catch{}}
function toneFor(s,day){const storeOffset=s.store?Math.max(0,STORES.indexOf(s.store))+1:0;const order=Object.keys(PURPOSES).indexOf(s.purpose);return mod(day+storeOffset+order+offset(mixOn(day).styles[toneKey(s)]),STYLES.length)}
function listingGroups(rows,s){
 const groups=new Map();
 for(const b of rows){
  const key=String(kinds(b).family||b.model).trim().toUpperCase();
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(b);
 }
 const pool=[...groups.entries()];
 if(s.mode!=='new'){
  const hash=x=>{let h=2166136261;for(const c of x)h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0};
  const order=k=>hash(k+'|'+carKey(s));
  pool.sort((a,b)=>order(a[0])-order(b[0])||a[0].localeCompare(b[0]));
 }
 return pool.map(x=>x[1]);
}
function dailyPick(pool,n,day,round=0){
 if(!pool.length)return [];
 const size=Math.min(n,pool.length);
 const step=offset(round);
 if(pool.length<=n)return pool.map(group=>group[mod(day+step,group.length)]);
 const start=(day+step)*size;
 return Array.from({length:size},(_,i)=>{
  const pos=start+i,group=pool[mod(pos,pool.length)];
  return group[mod(Math.floor(pos/pool.length),group.length)];
 });
}
function fmtCaption(s,chosen,tone){
 if(!chosen.length)return '';
 const story=s.platform==='instagram';
 // Stories show this same pair on page one; never mention a bike from a later slide.
 const shown=story?chosen.slice(0,2):chosen;
 const region=RenMotorStores.label(s.store)||(new Set(shown.map(b=>RenMotorStores.key(b.store))).size===1?RenMotorStores.label(shown[0].store):'不同門市');
 const scene={a:'日常騎',c:'每天通勤',l:'好停、好牽',s:'想找運動型速克達',d:'常要載人',t:'週末會跑遠一點',g:'平常要載東西',m:'想找檔車',r:'想找仿賽',e:'想找街車'}[s.purpose]||'日常騎';
 const price=b=>'$'+fmt(b.price);
 const model=b=>String(b.model||'').replace(/\s*[(（].*$/,'').trim()||String(b.model||'');
 const first=shown[mod(tone,shown.length)], second=shown.length>1?shown[mod(tone+1,shown.length)]:null;
 const where=b=>region==='不同門市'?'（'+RenMotorStores.label(b.store)+'）':'';
 const pick=b=>model(b)+' '+price(b)+where(b);
 const few=shown.length===1?'這台':'這組';
 const budget=s.budget?'車價 '+fmt(s.budget)+' 元內':'還沒抓好預算';
 const nearest=region==='不同門市'?'先看哪間你方便過去':'要過來前可以先找我';
 const pairs=[
  [
   region+'｜'+scene+'，你一趟大概都騎多久？',
   '像是住家到公司十幾分鐘，跟每天還要接人、跑一趟賣場，挑車的重點就不太一樣。'+few+'先看圖，'+pick(first)+' 也在裡面。',
   '你把平常的路線跟我說一下，我比較好幫你挑。'
  ],
  [
   s.budget?budget+'，先看你想留多少錢給其他費用。':'還沒抓預算，可以先看這篇的車價。',
   '像 '+pick(first)+'，這是車價。如果你手上的預算是含過戶、規費一起算，跟我說總額，我再幫你確認。',
   '預算直接報一個數字就好，不用先選好車。'
  ],
  [
   second?'這兩台你會先看哪台？':'這台有在你的名單裡嗎？',
   second?pick(first)+'，跟 '+pick(second)+'。同樣是在看中古，不同年份、里程或車況都會差，先挑你在意的比。':'圖裡這台是 '+pick(first)+'。如果你手上有另一台在猶豫，也可以拿來一起看。',
   '丟車名給我，我幫你把兩台的資訊放在一起。'
  ],
  [
   region==='不同門市'?'今天這組不在同一家，先別跑錯門市。':region+'想看中古車的，可以先滑一下這組圖。',
   '像 '+model(first)+' 在'+RenMotorStores.label(first.store)+'，標價 '+price(first)+'。'+(second&&RenMotorStores.key(second.store)!==RenMotorStores.key(first.store)?model(second)+' 則在'+RenMotorStores.label(second.store)+'。':'你想看哪個角度也可以先問。'),
   nearest+'，我幫你確認在庫。'
  ],
  [
   '第一次看中古車，先問有沒有需要整理的地方。',
   '價格當然要看，但輪胎、煞車和這台的保固條件也可以一起問。圖裡像 '+pick(first)+'，有興趣就直接問這一台，不用把整份規格先背起來。',
   '看不懂車況照的地方，也可以截圖傳給我。'
  ],
  [
   '家裡停車位很窄的話，我會先試牽一下。',
   '車騎起來跟熄火往後拉是兩回事。像 '+pick(first)+'，如果你把它放進候選，到店可以自己牽一次，也試一下立中柱。',
   '跟我說你平常停哪種車位，我們挑幾台來試。'
  ],
  [
   '平常會載人的話，有空就兩個人一起來看車。',
   '後座腿有沒有地方放、上下車會不會卡，一個人看照片很難感覺。'+pick(first)+' 是這組其中一台，可以先從你喜歡的看起。',
   '主要是自己騎，還是會固定載人？你可以直接跟我說。'
  ],
  [
   '你那頂安全帽，買車當天可以一起帶來。',
   '就算都叫全罩，帽型不一樣，放不放得進去還是要試。圖裡 '+pick(first)+'，你如果有興趣，現場放自己的帽子最準。',
   '雨衣、包包也常放車廂的話，記得一起算進去。'
  ],
  [
   '看中古車，順手問一下這台是保固車還是現況車。',
   '拿圖裡的 '+pick(first)+' 當例子，要問的是「這台保哪些、怎麼算」，不要只看到兩個字就當成每台都一樣。',
   '你傳車名或截圖，我再照那台的資料跟你說。'
  ],
  [
   '滑車照的時候，別只停在第一張。',
   '像這組的 '+pick(first)+'，想看腳踏板、座墊或車殼近一點，都可以直接問。你介意哪個地方，也可以先說。',
   '先看清楚再決定要不要跑一趟，省時間。'
  ],
  [
   '年份一樣，價格還是可能差一截。',
   second?'像這組的 '+pick(first)+' 跟 '+pick(second)+'，先別急著只比數字；各自的里程、車況和保固條件都可以問。':'拿 '+pick(first)+' 來說，可以把里程、車況跟你原本在看的車一起比。',
   '有一台別處看到的也沒關係，把你在意的差別丟給我。'
  ],
  [
   region+'｜'+(s.budget?budget+'的幾個選擇':'中古機車先看這組'),
   '今天車照直接放圖裡。想先看 '+model(first)+' 的，這台 '+price(first)+'，車在'+RenMotorStores.label(first.store)+'。',
   '有喜歡的就回車名給我，我是阿人 🙌'
  ]
 ];
 const [open,body,close]=pairs[tone]||pairs[0];
 const fresh=s.mode==='new'?'這篇只放近 7 天上架的車。':'';
 if(story)return [open,pick(first),fresh,close].filter(Boolean).join('\n');
 return [open,body,fresh,close].filter(Boolean).join('\n\n');
}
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
function line(b){return 'https://line.me/R/oaMessage/%40motor1688/?'+encodeURIComponent('您好，我從阿人車庫看到「'+b.model+(b.stock_number?' #'+b.stock_number:'')+'」，想詢問 '+RenMotorStores.label(b.store)+' 庫存與安排試坐。')}
function e(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x}
function a(label,href){const x=e('a','',label);x.href=href;x.target='_blank';x.rel='noopener noreferrer';return x}
function card(b,s){
 const n=e('article','bike'), p=e('div','img','照片請看原車資料'), body=e('div','bike-body');const src=image(b);
 if(src){const img=e('img');img.alt=b.model;img.src=src.href;img.loading='lazy';img.addEventListener('error',()=>img.remove(),{once:true});p.append(img)}
 body.append(e('strong','',b.model),e('span','',RenMotorStores.label(b.store)+'｜NT$ '+fmt(b.price)+(b.stock_number?'｜#'+b.stock_number:'')));
 if(s.mode==='new')body.append(e('span','', '上架 '+stamp(b.source_published_at)));
 body.append(a(customer?'看原車資料 ↗':'看車圖與原車資料 ↗',detail(b,s)));if(customer)body.append(a('LINE 問車 ↗',line(b)));
 n.dataset.store=b.store;n.dataset.price=b.price;n.append(p,body);return n
}
function note(x){$('hint').textContent=x}
function labelFresh(){return freshness+(inventory.stamp?'｜同步 '+stamp(inventory.stamp):'')+'｜出稿前請確認庫存與價格。'}
let generated=null;
function knobs(){$('hotBox').hidden=$('mode').value!=='hot';$('customWrap').hidden=$('budget').value!=='custom'}
function update(){
 knobs();const s=selected();const {rows,unknown}=filtered(s);const pool=listingGroups(rows,s),day=taipeiDay(),mix=mixOn(day),tone=toneFor(s,day);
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
 $('rewrite').disabled=!active;$('reroll').disabled=!active||generated.rows<=generated.chosen.length;
 $('mixInfo').textContent=!active?'':STYLES[generated.tone]+'｜'+generated.rows+' 台・'+generated.pool.length+' 個車系'+(generated.rows<=generated.chosen.length?'｜已列出所有符合車輛。':generated.pool.length<generated.s.quantity*2?'｜車系較少，換批時可能重複車系。':'｜換批優先不重複車系。');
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
 if(stale||!generated?.chosen.length||generated.rows<=generated.chosen.length||!confirmReplace())return;
 const p=generated,day=taipeiDay(),mix=mixOn(day),key=carKey(p.s);
 mix.batches[key]=offset(mix.batches[key])+1;
 if(day!==p.day){const k=toneKey(p.s);mix.styles[k]=mod(p.tone-toneFor(p.s,day)+offset(mix.styles[k]),STYLES.length);}
 saveMix();update();note('已換一批車，保留目前寫法；文案和圖檔已對齊。');
}
function paintCustomer(){const {rows,unknown}=filtered(initial);$('landingTitle').textContent=title(initial);$('landingCopy').textContent='這頁沿用貼文的門市、用途和預算，不用重新篩。車系用途供參考，仍以實車為準。';$('landingCount').textContent='符合 '+rows.length+' 台';$('landingFresh').textContent=labelFresh()+(initial.mode==='new'&&unknown?' 上架時間未提供的車不計入本週新上架。':'');$('landingCars').replaceChildren(...rows.slice(0,shown).map(b=>card(b,initial)));$('landingEmpty').hidden=rows.length>0;$('more').hidden=rows.length<=shown;}
async function copy(v,label){if(!v)return;try{await navigator.clipboard.writeText(v);note('已複製'+label);}catch{const el=$('copyBuffer');el.value=v;el.hidden=false;el.select();note('已選取'+label+'，請按 Ctrl+C 或手機長按複製。')}}
$('editor').hidden=customer||!canOpen;$('customer').hidden=!customer||!canOpen;
if(customer){
 $('goBack').href=HOME;$('more').onclick=()=>{shown+=9;paintCustomer()};paintCustomer();
}else if(canOpen){
 const store=$('store');store.replaceChildren(new Option('全台 '+STORES.length+' 間門市',''),...STORES.map(s=>new Option(RenMotorStores.label(s),s)));store.value=initial.store;
 $('purpose').replaceChildren(...Object.entries(PURPOSES).map(([k,v])=>new Option(v,k)));$('purpose').value=initial.purpose;
 $('budget').value=BUDGETS.includes(initial.budget)?String(initial.budget):'custom';if($('budget').value==='custom')$('customBudget').value=String(initial.budget);$('platform').value=initial.platform;$('mode').value=initial.mode;
 $('generate').onclick=()=>{if(!stale&&generated?.chosen.length){rewrite();return;}if(confirmReplace())update()};$('rewrite').onclick=rewrite;$('reroll').onclick=reroll;$('draft').oninput=()=>{edited=true};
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
