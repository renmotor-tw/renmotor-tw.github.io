'use strict';
(function(){
const city=Object.freeze({'台南店':'台南市東區','新竹店':'新竹市東區','新北中和店':'新北市中和區','新北樹林店':'新北市樹林區','桃園中壢店':'桃園市中壢區','台中旗艦店':'台中市北屯區','南台中店':'台中市南區','台中太平店':'台中市太平區','高雄店':'高雄市大寮區','花蓮店':'花蓮縣花蓮市','新北新莊店':'新北市三重區','新莊三重店':'新北市三重區','新北新莊三重店':'新北市三重區'});
const label=Object.freeze({warranty:'保固車',asIs:'現況車',electric:'電動車'});
const clean=s=>String(s??'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim();
function slug(raw){
  try{
    const u=new URL(String(raw).trim());
    if(u.origin!=='https://shop.2motor.tw'||u.username||u.password)return '';
    const m=u.pathname.match(/^\/(?:collections\/[^/]+\/)?products\/([^/]+)\/?$/);
    if(!m)return '';
    const v=decodeURIComponent(m[1]).normalize('NFC').toLowerCase();
    return v&&!/[\/\\\x00-\x1f\x7f]/.test(v)?v:'';
  }catch{return '';}
}
function find(list,raw){
  const id=slug(raw);
  if(!id)return {error:'請貼上貳輪嶼線上車庫的商品網址，不是門市列表。'};
  const rows=list.filter(v=>slug(v?.source_url)===id);
  if(rows.length!==1)return {error:rows.length?'同步庫存出現重複網址，先到原商品頁核對。':'最新同步庫存找不到這台，可能尚未同步或已下架。請先核對原商品頁。'};
  return {row:rows[0]};
}
function details(row){
  const electric=row.categories?.includes('electric')||/\bGOGORO\b|睿能|電動(?:機車|車|速克達)/i.test(clean(row.brand)+' '+clean(row.model));
  const warranty=row.warranty===true&&row.as_is===false?'yes':row.warranty===false&&row.as_is===true?'no':'unknown';
  return {electric:!!electric,warranty,region:Object.prototype.hasOwnProperty.call(city,clean(row.store))?city[clean(row.store)]:'',
    recommended:electric?'electric':warranty==='yes'?'warranty':'asIs'};
}
function mileage(value){
  const v=clean(value);
  return /[0-9]/.test(v)&&/^(?:約\s*)?[0-9Xx,，.\s]+(?:公\s*里|[Kk][Mm])?$/.test(v)
    ?v.replace(/\s*(?:公\s*里|[Kk][Mm])$/,'')+' km':'';
}
function photos(row){
  return [...new Set([row.image_url,...(Array.isArray(row.image_urls)?row.image_urls:[])].map(raw=>{
    try{
      const u=new URL(raw);
      return u.origin==='https://cdn.store-assets.com'&&!u.username&&!u.password&&/^\/s\/1336053\/i\/[a-z0-9_.-]+\.(?:jpe?g|png|webp|avif)$/i.test(u.pathname)?u.href:'';
    }catch{return '';}
  }).filter(Boolean))];
}
function draft(row,mode,extra){
  const d=details(row);
  const ev=d.electric;
  const title=d.warranty==='yes'?'保固車款':d.warranty==='no'?(ev?'特價車款｜無保固':'現況車款'):'車款';
  const out=['【出售－'+title+'】',(ev?'🛵':'🏍')+' 車輛名稱：'+clean(row.model)+' #'+clean(row.stock_number)];
  if(Number.isInteger(row.year)&&row.year>=1900&&row.year<=2100)out.push('📅 出廠年份：'+row.year);
  const km=mileage(row.mileage);if(km)out.push('🛣 使用里程：'+km);
  if(d.region)out.push('📍 看車地點：'+d.region);
  if(Number.isSafeInteger(row.price)&&row.price>0)out.push('💰 預售金額：$'+row.price.toLocaleString('en-US')+'〔規費另計〕');
  if(d.warranty==='yes')out.push('📌 本車有保固，保固內容依門市條款。','⭐️歡迎到店看車、確認車況');
  if(d.warranty==='no')out.push(ev?'📌 本車為特價電動車，不提供車輛保固。':'📌 本車以現況出售，不提供車輛保固。','⭐️歡迎到店看車、確認車況');
  out.push('','📩 聯絡方式、預約賞車：','私訊告知姓名、電話','預計前往日期、時間即可 👍','','🔧 車況補充');
  if(!ev)out.push('✔ 引擎順、無異音');
  out.push('✔ 無重大事故、無泡水、非 AB 車');
  if(d.warranty==='yes')out.push(ev?'✔ 保固：項目與期限依門市保固條款':'✔ 保固：引擎 12 個月、消耗品 1 個月（依門市保固條款）');
  if(extra?.trim())out.push('','🔧 個別車況／改裝配件',extra.trim());
  out.push('','📌 補充說明','⭐ 過戶流程可協助；'+(ev?'電池資費方案可私訊詢問':'車換車、分期方案可詢問'),'','📌 想找更多車款可搜尋：','阿人車庫 RenMotor｜中古機車查詢與購車諮詢','','#二手機車 #中古車買賣 #阿人車庫'+(ev?' #電動機車':''));
  return out.join('\n');
}
if(typeof module!=='undefined'&&module.exports){module.exports={city,slug,find,details,mileage,photos,draft,modeError};return;}
// Direct links go through the existing private-admin sign-in. No private data is passed to this frame.
try {
  if (window.top===window || !window.parent.document.getElementById('dashboard') || window.parent.document.getElementById('dashboard').hidden) {
    window.location.replace('./admin.html#vehicle-post');return;
  }
} catch {window.location.replace('./admin.html#vehicle-post');return;}
const $=id=>document.getElementById(id);
const buttonList=[...document.querySelectorAll('[data-kind]')];
let row=null, mode='', current=0, media=[], request=0, rendered='', stockDate=null;
function note(t){$('status').textContent=t;}
function modeError(d,k){
  if(k==='electric'&&!d.electric)return '這台在庫存中不是電動車，請用目前的建議模板。';
  if(k==='asIs'&&d.warranty==='yes')return '這台庫存標示為保固車，不能切成現況車文案。請用保固車模板。';
  if(k==='warranty'&&d.warranty==='no')return '這台庫存標示為無保固，不能切成保固車文案。';
  if(k==='warranty'&&d.warranty==='unknown')return '這台的保固狀態未確認，請先核對原商品頁。';
  return '';
}
function setMode(k,fromUser){
  if(!row||!label[k])return;
  const d=details(row), blocked=modeError(d,k);
  if(blocked){note(blocked);return;}
  if(fromUser&&$('draft').value!==rendered&&!window.confirm('切換模板會重新產生草稿，要繼續嗎？'))return;
  mode=k;for(const b of buttonList)b.setAttribute('aria-pressed',String(b.dataset.kind===k));
  const missing=[];
  if(!d.region)missing.push('看車地點待確認');
  if(!row.price)missing.push('價格待確認');
  if(d.warranty==='unknown')missing.push('保固待確認');
  const keepReason=k!==d.recommended?'你選了不同模板；保固仍依庫存記載。 ':'';
  $('review').textContent=keepReason+'發文前請核對庫存、實際車況及車照使用權；同步資料不代表現場檢測結果。'+(missing.length?' '+missing.join('、')+'。':'')+(stockDate?' 庫存更新：'+stockDate+'。':'');
  $('draft').value=rendered=draft(row,mode,$('extra').value);
  showText();
  if(fromUser)note('已切換文案模板。');
}
function showText(){ $('caption').textContent=$('draft').value; }
function showPhoto(){
  const p=$('photo'),u=media[current];
  $('counter').textContent=media.length?(current+1)+' / '+media.length:'';
  $('emptyPhoto').hidden=!!u;
  p.hidden=!u;
  if(u){p.onerror=()=>{p.hidden=true;$('emptyPhoto').hidden=false};p.src=u;}else p.removeAttribute('src');
  $('prev').disabled=$('next').disabled=media.length<2;$('cover').disabled=media.length<2;
  $('photoLink').hidden=!u;if(u)$('photoLink').href=u;else $('photoLink').removeAttribute('href');
}
function reset(){
  row=null;media=[];current=0;rendered='';$('result').hidden=true;$('extra').value='';$('draft').value='';showText();
  $('photo').removeAttribute('src');$('photoLink').removeAttribute('href');
  for(const b of buttonList){b.disabled=true;b.setAttribute('aria-pressed','false');}
}
async function lookup(value){
  const ticket=++request;
  $('submit').disabled=true;reset();stockDate=null;
  if(!slug(value)){$('submit').disabled=false;note('請貼上貳輪嶼線上車庫的商品網址。');return;}
  note('正在核對同步庫存…');
  try{
    const f=(path)=>fetch(new URL(path,document.baseURI),{cache:'no-store',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('inventory');return r.json()});
    const [stock,date]=await Promise.all([f('./vehicles.json'),f('./sync-status.json').catch(()=>null)]);
    if(ticket!==request)return;
    if(!Array.isArray(stock))throw Error('inventory');
    const m=find(stock,value);
    if(m.error){note(m.error);return;}
    row=m.row;
    const dt=new Date(date?.last_success??'');
    if(Number.isFinite(dt.getTime()))stockDate=new Intl.DateTimeFormat('zh-TW',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Taipei'}).format(dt);
    const d=details(row);
    media=photos(row);current=0;
    for(const b of buttonList)b.disabled=false;
    $('result').hidden=false;showPhoto();setMode(d.recommended,false);
    $('source').href=new URL(value).href;
    note('已帶入 '+clean(row.model)+' #'+clean(row.stock_number)+'。');
  }catch{if(ticket===request)note('這次沒有讀到同步庫存，請稍後再試。');}
  finally{if(ticket===request)$('submit').disabled=false;}
}
$('form').addEventListener('submit',e=>{e.preventDefault();lookup($('url').value);});
$('url').addEventListener('input',()=>{request++;$('submit').disabled=false;reset();note('');});
buttonList.forEach(b=>b.addEventListener('click',()=>{if(mode!==b.dataset.kind)setMode(b.dataset.kind,true);}));
$('extra').addEventListener('change',()=>{if(row&&$('draft').value===rendered)setMode(mode,false);});
$('draft').addEventListener('input',showText);
$('copy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText($('draft').value);note('已複製文案。');}
  catch{$('draft').focus();$('draft').select();note('文案已選取，請手動複製。');}
});
function move(by){if(media.length>1){current=(current+by+media.length)%media.length;showPhoto();}}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('cover').onclick=()=>{if(media.length>1){media.unshift(media.splice(current,1)[0]);current=0;showPhoto();note('首圖已調整。');}};
let start=null;
$('stage').addEventListener('touchstart',e=>{start=e.changedTouches[0].clientX;},{passive:true});
$('stage').addEventListener('touchend',e=>{if(start===null)return;const dx=e.changedTouches[0].clientX-start;start=null;if(Math.abs(dx)>38)move(dx<0?1:-1);},{passive:true});
})();
