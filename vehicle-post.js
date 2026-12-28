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
  out.push('','📌 補充說明','⭐ 可約時間看車、試騎','⭐ 車況透明、如實說明','⭐ 過戶流程可協助','🔴 買賣履約保證','🔴 車換車補價差，提供線上估價服務','🔴 可無卡分期全額貸款',...(ev?['⭐電池資費方案可私訊詢問']:[]),'','📌 想找更多車款可搜尋：','阿人車庫 RenMotor｜中古機車查詢與購車諮詢','https://renmotor-tw.github.io/','','#二手機車 #中古車買賣 #阿人車庫'+(ev?' #電動機車':''));
  return out.join('\n');
}
// Store the original bytes without resampling or re-encoding the photos.
function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});
function zipOriginals(files){
  const local=[],central=[];
  const enc=new TextEncoder();
  const hdr=(n,magic)=>{
    const b=new Uint8Array(n),d=new DataView(b.buffer);
    const u16=(p,v)=>d.setUint16(p,v,true),u32=(p,v)=>d.setUint32(p,v,true);
    u32(0,magic);return {b,u16,u32};
  };
  let offset=0,csize=0;
  for(const {name,bytes} of files){
    const n=enc.encode(name),size=bytes.length,crc=crc32(bytes);
    const l=hdr(30,0x04034b50),c=hdr(46,0x02014b50);
    l.u16(4,20);l.u16(6,0x800);l.u16(12,0x21);l.u32(14,crc);l.u32(18,size);l.u32(22,size);l.u16(26,n.length);
    c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,0x21);c.u32(16,crc);c.u32(20,size);c.u32(24,size);c.u16(28,n.length);c.u32(42,offset);
    local.push(l.b,n,bytes);central.push(c.b,n);
    offset+=l.b.length+n.length+size;csize+=c.b.length+n.length;
  }
  const end=hdr(22,0x06054b50);
  end.u16(8,files.length);end.u16(10,files.length);end.u32(12,csize);end.u32(16,offset);
  return new Blob([...local,...central,end.b],{type:'application/zip'});
}
if(typeof module!=='undefined'&&module.exports){module.exports={city,slug,find,details,mileage,photos,draft,modeError,zipOriginals};return;}
// Direct links go through the existing private-admin sign-in. No private data is passed to this frame.
try {
  if (window.top===window || !window.parent.document.getElementById('dashboard') || window.parent.document.getElementById('dashboard').hidden) {
    window.location.replace('./admin.html#vehicle-post');return;
  }
} catch {window.location.replace('./admin.html#vehicle-post');return;}
const $=id=>document.getElementById(id);
const buttonList=[...document.querySelectorAll('[data-kind]')];
let row=null, mode='', current=0, media=[], request=0, rendered='', stockDate=null, downloading=false;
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
let igBusy=false;
// image_urls is the ordered 2motor product gallery; media is mutable for downloads only.
function igPhotos(item){
  if(!Array.isArray(item?.image_urls))return [];
  const ordered=item.image_urls.slice(0,10).map(raw=>{
    try{
      const u=new URL(raw);
      return u.origin==='https://cdn.store-assets.com'&&!u.username&&!u.password&&/^\/s\/1336053\/i\/[a-z0-9_.-]+\.jpe?g$/i.test(u.pathname)?u.href:'';
    }catch{return '';}
  });
  return ordered.every(Boolean)&&new Set(ordered).size===ordered.length?ordered:[];
}
function updateIgPhotoCount(){
  if(!row){$('igPhotoCount').textContent='';return;}
  const count=igPhotos(row).length;
  $('igPhotoCount').textContent=count?'IG 依貳輪嶼商品頁原順序帶入 '+count+' 張；下載首圖的設定不影響發文。':'無法確認原圖順序或包含不支援的格式，暫不發文。';
}

let cropIndex=0,cropPositions=[],cropChoice='square';
const layoutLang=(()=>{try{return (localStorage.getItem('renmotor-lang')||document.documentElement.lang||'zh').toLowerCase().slice(0,2);}catch{return 'zh';}})();
const lt=(zh,en,vi)=>layoutLang==='en'?en:layoutLang==='vi'?vi:zh;
const layoutName=()=>cropChoice==='square'?lt('1:1 方形滿版','1:1 square','Khung vuông 1:1'):lt('保留原圖','Original photos','Giữ ảnh gốc');
for(const [id,labels] of Object.entries({
 layoutLegend:['發文照片版型','Post photo layout','Bố cục ảnh bài đăng'],
 squareLabel:['1:1 方形滿版（預設）','1:1 square (default)','Khung vuông 1:1 (mặc định)'],
 originalLabel:['保留原圖','Original photos','Giữ ảnh gốc'],
 layoutHelp:['按箭頭逐張看裁切，不需逐張勾選。','Use the arrows to review crops. No per-photo confirmation.','Dùng mũi tên để xem ảnh cắt. Không cần xác nhận từng ảnh.'],
 offsetLabel:['裁切位置','Crop position','Vị trí cắt'],
 cropFallback:['會裁到，整組改回原圖','Restore all originals','Khôi phục tất cả ảnh gốc']
}))$(id).textContent=lt(...labels);
$('cropPrev').setAttribute('aria-label',lt('上一張裁切預覽','Previous photo','Ảnh trước'));
$('cropNext').setAttribute('aria-label',lt('下一張裁切預覽','Next photo','Ảnh tiếp theo'));
$('cropImage').alt=lt('發文裁切預覽','Post crop preview','Xem trước ảnh cắt');
function cropArgs(photos){
 return cropChoice==='square'?{crop:Object.freeze(photos.map((_,i)=>cropPositions[i]??50))}:{};
}
function cropConfirmation(){
 return cropChoice==='square'?lt('請先確認裁切沒有遮到車身或傷痕。','Check that the crop preserves the bike and any damage.','Hãy kiểm tra để ảnh không cắt mất thân xe hoặc vết trầy.'):'';
}
function showCrop(){
 const photos=igPhotos(row),image=$('cropImage'),url=photos[cropIndex]||'',position=cropPositions[cropIndex]??50;
 $('cropPanel').hidden=cropChoice!=='square'||!photos.length;
 if(url&&image.getAttribute('src')!==url)image.src=url;
 if(!url&&image.hasAttribute('src'))image.removeAttribute('src');
 const ratio=image.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:0;
 image.style.objectPosition=ratio>1?position+'% 50%':'50% '+position+'%';
 $('cropCount').textContent=photos.length?(cropIndex+1)+' / '+photos.length:'';
 $('cropOffset').value=position;
 const locked=igBusy||!!combinedSeen.get(slug(row?.source_url));
 $('layoutSquare').disabled=$('layoutOriginal').disabled=$('cropOffset').disabled=$('cropFallback').disabled=locked;
 $('cropPrev').disabled=locked||cropIndex<=0;
 $('cropNext').disabled=locked||cropIndex+1>=photos.length;
}
function setCropChoice(choice,notice=true){
 cropChoice=choice;$('layoutSquare').checked=choice==='square';$('layoutOriginal').checked=choice==='original';
 $('cropStatus').textContent=notice&&choice==='original'?lt('已切回整組原圖，順序不變。','All original photos restored in the same order.','Đã khôi phục ảnh gốc theo đúng thứ tự.'):'';
 showCrop();
}
$('layoutSquare').onchange=()=>setCropChoice('square');
$('layoutOriginal').onchange=$('cropFallback').onclick=()=>setCropChoice('original');
$('cropPrev').onclick=()=>{if(cropIndex>0){cropIndex--;showCrop();}};
$('cropNext').onclick=()=>{if(cropIndex+1<igPhotos(row).length){cropIndex++;showCrop();}};
$('cropOffset').oninput=()=>{cropPositions[cropIndex]=Number($('cropOffset').value);showCrop();};
$('cropImage').onload=()=>{$('cropStatus').textContent='';showCrop();};
$('cropImage').onerror=()=>{$('cropStatus').textContent=lt('這張照片預覽不完整，可改回整組原圖。','This preview did not load. You can restore all originals.','Không tải được ảnh xem trước. Có thể khôi phục toàn bộ ảnh gốc.');};
let threadsEdited=false,retryBody=null;
const combinedSeen=new Map();
const threadLength=()=>Array.from($('threadsDraft').value.trim()).length;
function refreshThreads(){
 const on=$('threadsToggle').checked, prior=combinedSeen.get(slug(row?.source_url)), n=threadLength();
 $('threadsEditor').hidden=!on;
 $('threadsCount').textContent=n+' / 500';
 $('threadsCount').classList.toggle('limitExceeded',n>500);
 $('threadsDraft').disabled=$('threadsToggle').disabled=$('threadsReset').disabled=igBusy||!!prior;
 $('threadsReset').hidden=!threadsEdited;
 $('igPublish').textContent=on?'發布到 IG＋Threads':'發布到 IG';
 $('threadsRetry').hidden=!retryBody;
 $('threadsRetry').disabled=igBusy||!retryBody;
}
function showThreadsResult(key,message){
 $('dualResults').hidden=false;
 $(key+'DualStatus').textContent=message;
}
function threadsLink(value){
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['threads.net','www.threads.net','threads.com','www.threads.com'].includes(u.hostname)&&/^\/@renmotor_\/post\/[A-Za-z\d_-]+\/?$/.test(u.pathname) ? u.origin+u.pathname : '';
 }catch{return '';}
}
function showDualLink(key,url){
 const el=$(key+'DualLink');
 el.hidden=!url;
 if(url)el.href=url;else el.removeAttribute('href');
}
function clearDualResults(){
 $('dualResults').hidden=true;
 $('igDualStatus').textContent=$('threadsDualStatus').textContent='';
 showDualLink('ig','');showDualLink('threads','');
}
function showPriorResult(prior){
 if(!prior)return;
 showThreadsResult('ig',prior.ig.message);
 showThreadsResult('threads',prior.threads.message);
 showDualLink('ig',prior.ig.link||'');showDualLink('threads',prior.threads.link||'');
 retryBody=prior.threads.retry?prior.body:null;
 refreshIgLink();
}
const igLink=value=>typeof value==='string'&&/^https:\/\/www\.instagram\.com\/p\/[A-Za-z0-9_-]+\/?$/.test(value)?value:'';
async function sendDual(key,body,prior){
 const state=prior[key];
 state.message='正在發布，請勿關閉頁面…';state.link='';state.retry=false;
 if(row&&combinedSeen.get(slug(row.source_url))===prior)showPriorResult(prior);
 try{
  const sender=window.parent.renmotorIgRequest;
  if(typeof sender!=='function')throw Error('請重新整理後台以載入同頁發文。');
  const j=await sender(window,key==='ig'?'publish':'threads-publish',body);
  if(j?.ok===true||j?.alreadyPublished===true){
   state.message=j.alreadyPublished?'已經發布過，沒有重複發文。':'已發布到 @renmotor_。';
   state.link=(key==='ig'?igLink:threadsLink)(j.permalink);
  }else{
   state.retry=key==='threads'&&j?.retrySafe===true&&j?.unknown!==true;
   state.message=state.retry?(j.error||'Threads 發布失敗，可以單獨重試。'):(j?.error||'發布結果待確認，請到對應平台檢查。');
  }
 }catch{
  state.message='沒有收到確認結果，請先到'+(key==='ig'?' IG':' Threads')+'查看，不要重複發文。';
 }
 if(row&&combinedSeen.get(slug(row.source_url))===prior)showPriorResult(prior);
}
async function publishBoth(item,caption,photos){
 const count=threadLength(),threadCaption=$('threadsDraft').value.trim();
 if(count<1||count>500){note('Threads 文案請保留 1～500 字。可分開修改，IG 文案不受影響。');$('threadsDraft').focus();return;}
 if(!window.confirm('確定將「'+clean(item.model)+' #'+clean(item.stock_number)+'」和同一批 '+photos.length+' 張照片公開發布到 IG 與 Threads 的 @renmotor_？版型：'+layoutName()+'。'+cropConfirmation()+'請核對兩份文案、車況和照片使用權。'))return;
 const shared=Object.freeze(photos.slice()), base={url:item.source_url,photos:shared,confirm:true,...cropArgs(photos)};
 const prior={ig:{message:'準備發布…'},threads:{message:'準備發布…'},body:Object.freeze({...base,caption:threadCaption})};
 combinedSeen.set(slug(item.source_url),prior);
 igBusy=true;retryBody=null;$('igResult').hidden=true;refreshIgLink();showPriorResult(prior);
 note('正在發布 IG 與 Threads，兩邊會分開顯示結果。');
 try{await Promise.all([sendDual('ig',Object.freeze({...base,caption}),prior),sendDual('threads',prior.body,prior)]);}
 finally{
  igBusy=false;refreshIgLink();
  if(row&&combinedSeen.get(slug(row.source_url))===prior){showPriorResult(prior);note('已收到發布結果，請查看下方各平台狀態。');}
 }
}
$('threadsRetry').onclick=async()=>{
 const prior=combinedSeen.get(slug(row?.source_url));
 if(igBusy||!prior?.threads.retry||!retryBody)return;
 if(!window.confirm('只重試 Threads，繼續使用剛才確認的文案與照片。IG 不會重發。確定嗎？'))return;
 const body=retryBody;
 igBusy=true;retryBody=null;refreshIgLink();
 try{await sendDual('threads',body,prior);}
 finally{igBusy=false;refreshIgLink();if(row&&combinedSeen.get(slug(row.source_url))===prior)showPriorResult(prior);}
};
$('threadsToggle').onchange=()=>{if(!threadsEdited)$('threadsDraft').value=$('draft').value;refreshIgLink();};
$('threadsDraft').oninput=()=>{threadsEdited=true;refreshThreads();};
$('threadsReset').onclick=()=>{threadsEdited=false;$('threadsDraft').value=$('draft').value;refreshThreads();};
function refreshIgLink(){
  $('igPublish').disabled=igBusy||!row||!slug($('url').value)||combinedSeen.has(slug(row?.source_url));
  refreshThreads();showCrop();
}
$('igPublish').onclick=async()=>{
 if(!row||igBusy||combinedSeen.has(slug(row.source_url)))return;
 const item=row, caption=$('draft').value.trim();
 const photos=igPhotos(item);
 if(!caption||Array.from(caption).length>2200){note('請確認 IG 文案長度在 1～2,200 字。');return;}
 if(!photos.length){note('無法依商品頁原順序帶入 JPEG 照片，沒有發出貼文。');return;}
 if($('threadsToggle').checked){await publishBoth(item,caption,photos);return;}
 if(!window.confirm('確定將「'+clean(item.model)+' #'+clean(item.stock_number)+'」及 '+photos.length+' 張照片公開發布到 @renmotor_？版型：'+layoutName()+'。'+cropConfirmation()+'請先確認文案、車況和照片使用權。'))return;
 igBusy=true;refreshIgLink();$('igResult').hidden=true;note('正在上傳照片與發布，請不要關閉或重複點擊。');
 try{
  const send=window.parent.renmotorIgRequest;
  if(typeof send!=='function')throw Error('請重新整理後台以載入同頁發文。');
  const j=await send(window,'publish',{url:item.source_url,caption,photos,confirm:true,...cropArgs(photos)});
  note(j.ok?'已發布到 @renmotor_。':(j.error||'尚未確認發布結果，請先到 IG 查看。'));
  if(j.permalink&&/^https:\/\/www\.instagram\.com\/p\/[A-Za-z0-9_-]+\/?$/.test(j.permalink)){$('igResult').href=j.permalink;$('igResult').hidden=false;}
 }catch(e){note(e instanceof TypeError?'目前沒有收到結果。請先到 IG 查看，不要連按重發。':e.message);}
 finally{igBusy=false;refreshIgLink();}
};
function showText(){ $('caption').textContent=$('draft').value; if(!threadsEdited)$('threadsDraft').value=$('draft').value; refreshIgLink(); }
function downloadControls(){
  $('downloadOne').disabled=$('downloadFive').disabled=$('downloadAll').disabled=!media.length||downloading;
  $('photo').setAttribute('aria-disabled',String(!media.length||downloading));
}
function showPhoto(){
  const p=$('photo'),u=media[current];
  $('counter').textContent=media.length?(current+1)+' / '+media.length:'';
  $('emptyPhoto').hidden=!!u;
  p.hidden=!u;
  if(u){p.onerror=()=>{p.hidden=true;$('emptyPhoto').hidden=false};p.src=u;}else p.removeAttribute('src');
  $('prev').disabled=$('next').disabled=media.length<2;$('cover').disabled=media.length<2;
  updateIgPhotoCount();downloadControls();$('photoLink').hidden=!u;if(u)$('photoLink').href=u;else $('photoLink').removeAttribute('href');
}
function reset(){
  threadsEdited=false;retryBody=null;$('threadsToggle').checked=false;clearDualResults();
  clearPhotoFiles();$('photoStatus').textContent='';$('igResult').hidden=true;
  row=null;media=[];current=0;cropIndex=0;cropPositions=[];setCropChoice('square',false);updateIgPhotoCount();rendered='';$('result').hidden=true;$('extra').value='';$('draft').value='';showText();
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
    showPriorResult(combinedSeen.get(slug(row.source_url)));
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
$('cover').onclick=()=>{if(media.length>1){media.unshift(media.splice(current,1)[0]);current=0;showPhoto();refreshIgLink();note('下載首圖已調整，IG 發文順序不變。');}};
function saveBlob(blob,name){
  const u=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=u;a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function clearPhotoFiles(){
  const box=$('photoFiles');
  for(const a of box.querySelectorAll('a'))setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  box.replaceChildren();
  box.hidden=true;
}
function saveSeparatePhotos(files){
  clearPhotoFiles();
  const box=$('photoFiles');
  const links=files.map(({name,bytes,type},i)=>{
    const a=document.createElement('a');
    a.className='link';
    a.href=URL.createObjectURL(new Blob([bytes],{type}));
    a.download=name;
    a.textContent='下載第 '+(i+1)+' 張';
    box.append(a);
    return a;
  });
  box.hidden=false;
  for(const link of links)link.click();
}
async function downloadPhotos(kind){
  const multiple=kind!=='one';
  if(downloading||!media[current]||!row)return;
  downloading=true;downloadControls();
  const ticket=request, state=$('photoStatus');
  const targets=multiple?media.slice(0,kind==='five'?5:media.length).map((url,index)=>({url,index})):[{url:media[current],index:current}];
  const stem=[row.model,row.stock_number].map(x=>clean(x).replace(/[<>:"/\\|?*]/g,'-').slice(0,60)).filter(Boolean).join('-')||'車輛原圖';
  const cap=80*1024*1024;let total=0;
  try{
    const files=[];
    for(const {url,index} of targets){
      if(ticket!==request)return;
      state.textContent=multiple?'正在整理原圖 '+(files.length+1)+' / '+targets.length+'…':'正在下載原圖…';
      const response=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(20000):undefined});
      const type=(response.headers.get('content-type')||'').split(';')[0];
      if(!response.ok||!/^image\/(?:jpeg|png|webp|avif)$/i.test(type))throw Error('image');
      if(Number(response.headers.get('content-length'))>cap-total)throw Error('size');
      const bytes=new Uint8Array(await response.arrayBuffer());
      total+=bytes.length;
      if(!bytes.length)throw Error('image');
      if(total>cap)throw Error('size');
      const ext=type.toLowerCase().split('/')[1].replace('jpeg','jpg');
      files.push({name:String(index+1).padStart(2,'0')+'-'+stem+'.'+ext,bytes,type});
    }
    if(ticket!==request)return;
    if(kind==='five'){
      saveSeparatePhotos(files);
      state.textContent='已送出 '+files.length+' 張獨立原圖下載。若瀏覽器擋住多檔下載，可以點下方逐張補下載。';
    } else if(kind==='all'){
      saveBlob(zipOriginals(files),stem+'-原圖.zip');
      state.textContent='已送出 '+files.length+' 張原圖的 ZIP 下載。';
    } else {
      saveBlob(new Blob([files[0].bytes],{type:files[0].type}),files[0].name);
      state.textContent='已送出這張原圖的下載。';
    }
  }catch(e){
    if(ticket===request)state.textContent=e.message==='size'?'照片檔案太大，請改用「下載這張」或「開啟原圖」。':'暫時無法下載原圖，請稍後重試，或直接開啟原圖儲存。';
  }finally{downloading=false;downloadControls();}
}
$('downloadOne').onclick=()=>downloadPhotos('one');
$('downloadFive').onclick=()=>downloadPhotos('five');
$('downloadAll').onclick=()=>downloadPhotos('all');
$('photo').onclick=()=>{if(performance.now()-lastSwipe>350)downloadPhotos('one');};
$('photo').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();downloadPhotos('one');}});
let start=null, lastSwipe=-Infinity;
$('stage').addEventListener('touchstart',e=>{start=e.changedTouches[0].clientX;},{passive:true});
$('stage').addEventListener('touchend',e=>{if(start===null)return;const dx=e.changedTouches[0].clientX-start;start=null;if(Math.abs(dx)>38){lastSwipe=performance.now();move(dx<0?1:-1);}},{passive:true});
})();
