(() => {
'use strict';
const map = new Map(Object.entries(window.RenMotorTranslations || {}).map(([key,value])=>[key.trim().replace(/\s+/g,' '),value]));
for(const [key,value] of Object.entries({
  "先收藏喜歡的車，再挑選最多 5 台比較。": [
    "Save your favorites, then compare up to 5 vehicles.",
    "Lưu xe yêu thích rồi chọn tối đa 5 xe để so sánh."
  ],
  "最多比較 5 台，請先移除一台。": [
    "Compare up to 5 vehicles. Remove one first.",
    "Chỉ so sánh tối đa 5 xe. Hãy xóa một xe trước."
  ],
  "最多比較 5 台車；未在最新庫存的車款不會列入 LINE 詢問。": [
    "Compare up to 5. Unlisted vehicles are excluded from LINE inquiries.",
    "So sánh tối đa 5 xe. Xe không có trong danh sách hiện tại sẽ không được hỏi qua LINE."
  ],

  "我的收藏": [
    "Favorites",
    "Yêu thích"
  ],
  "我的選車清單": [
    "My shortlist",
    "Danh sách xe của tôi"
  ],
  "車輛比較": [
    "Compare vehicles",
    "So sánh xe"
  ],
  "先收藏喜歡的車，再挑選最多 3 台比較。": [
    "Save your favorites, then compare up to 3 vehicles.",
    "Lưu xe yêu thích rồi chọn tối đa 3 xe để so sánh."
  ],
  "關閉選車清單": [
    "Close the shortlist",
    "Đóng danh sách xe"
  ],
  "選車清單分類": [
    "Shortlist tabs",
    "Các mục trong danh sách xe"
  ],
  "♡ 我的收藏": [
    "♡ Favorites",
    "♡ Yêu thích"
  ],
  "⚖ 車輛比較": [
    "⚖ Compare vehicles",
    "⚖ So sánh xe"
  ],
  "一鍵清除收藏": [
    "Clear favorites",
    "Xóa mục yêu thích"
  ],
  "一鍵清除比較": [
    "Clear comparison",
    "Xóa danh sách so sánh"
  ],
  "繼續找車": [
    "Keep browsing",
    "Tiếp tục tìm xe"
  ],
  "透過官方 LINE 詢問選取車款": [
    "Ask about selected vehicles on LINE",
    "Hỏi về xe đã chọn qua LINE"
  ],
  "清單儲存在此瀏覽器，無須登入；庫存及價格以門市確認為準。": [
    "Saved in this browser without signing in. Confirm availability and prices with the store.",
    "Lưu trong trình duyệt này, không cần đăng nhập. Vui lòng xác nhận xe còn hàng và giá với cửa hàng."
  ],
  "收藏": [
    "Save",
    "Lưu"
  ],
  "已收藏": [
    "Saved",
    "Đã lưu"
  ],
  "加入比較": [
    "Add to compare",
    "Thêm để so sánh"
  ],
  "已加入比較": [
    "Added to comparison",
    "Đã thêm vào danh sách so sánh"
  ],
  "已移除比較": [
    "Removed from comparison",
    "Đã xóa khỏi danh sách so sánh"
  ],
  "已取消收藏": [
    "Removed from favorites",
    "Đã xóa khỏi mục yêu thích"
  ],
  "最多比較 3 台，請先移除一台。": [
    "Compare up to 3 vehicles. Remove one first.",
    "Chỉ so sánh tối đa 3 xe. Hãy xóa một xe trước."
  ],
  "收藏清單已達上限。": [
    "Your favorites list is full.",
    "Danh sách yêu thích đã đầy."
  ],
  "庫存清單中": [
    "Listed in inventory",
    "Có trong danh sách xe"
  ],
  "目前未在庫存（可能已下架）": [
    "Not in current inventory (may be delisted)",
    "Không có trong danh sách hiện tại (có thể đã gỡ)"
  ],
  "庫存待確認": [
    "Availability unconfirmed",
    "Chưa xác nhận còn hàng"
  ],
  "移除車款": [
    "Remove vehicle",
    "Xóa xe"
  ],
  "車輛比較表": [
    "Vehicle comparison table",
    "Bảng so sánh xe"
  ],
  "比較項目": [
    "Specifications",
    "Thông số"
  ],
  "保固類型": [
    "Warranty type",
    "Loại bảo hành"
  ],
  "所在門市": [
    "Store",
    "Cửa hàng"
  ],
  "此瀏覽器無法儲存清單，關閉頁面後可能遺失。": [
    "This browser cannot save your list. It may be lost when closed.",
    "Trình duyệt không thể lưu danh sách. Dữ liệu có thể mất khi đóng trang."
  ],
  "最多比較 3 台車；未在最新庫存的車款不會列入 LINE 詢問。": [
    "Compare up to 3. Unlisted vehicles are excluded from LINE inquiries.",
    "So sánh tối đa 3 xe. Xe không có trong danh sách hiện tại sẽ không được hỏi qua LINE."
  ],
  "收藏可保留車款，未在最新庫存的車會保留紀錄。": [
    "Favorites keep a record even after a vehicle is delisted.",
    "Mục yêu thích vẫn lưu xe đã gỡ khỏi danh sách."
  ],
  "還沒有收藏車款": [
    "No favorites yet",
    "Chưa có xe yêu thích"
  ],
  "還沒有比較車款": [
    "No vehicles selected",
    "Chưa chọn xe để so sánh"
  ],
  "回到車庫，點選車卡上的收藏或加入比較。": [
    "Use Save or Add to compare on any listing.",
    "Chọn Lưu hoặc Thêm để so sánh ngay trên tin đăng."
  ],
  "手機可左右滑動比較。未提供的規格請向門市確認。": [
    "Swipe sideways on a phone. Ask the store about missing details.",
    "Vuốt ngang trên điện thoại. Hỏi cửa hàng về thông số còn thiếu."
  ],
  "已清除全部收藏": [
    "Favorites cleared",
    "Đã xóa toàn bộ mục yêu thích"
  ],
  "已清除全部比較": [
    "Comparison cleared",
    "Đã xóa toàn bộ danh sách so sánh"
  ]
})) map.set(key,value);
const key = 'renmotor-language-v1';
let lang = 'zh-Hant';
try { const saved=localStorage.getItem(key); if(['zh-Hant','en','vi'].includes(saved))lang=saved; } catch {}
const langIndex=()=>lang==='vi'?1:0;
const pair=(en,vi)=>lang==='vi'?vi:en;
const lookup=s=>map.get(s.trim().replace(/\s+/g,' '))?.[langIndex()];
const cities={'新北':['New Taipei','Tân Bắc'],'台南':['Tainan','Đài Nam'],'臺南':['Tainan','Đài Nam'],'新竹':['Hsinchu','Tân Trúc'],'桃園':['Taoyuan','Đào Viên'],'花蓮':['Hualien','Hoa Liên'],'台中':['Taichung','Đài Trung'],'臺中':['Taichung','Đài Trung'],'高雄':['Kaohsiung','Cao Hùng'],'新莊':['Xinzhuang','Tân Trang'],'中和':['Zhonghe','Trung Hòa'],'樹林':['Shulin','Thụ Lâm'],'南台中':['South Taichung','Nam Đài Trung'],'太平':['Taiping','Thái Bình'],'旗艦':['Flagship','Cửa hàng chính'],'台中旗艦':['Taichung flagship','Cửa hàng chính Đài Trung']};
const brands=/^(YAMAHA|SYM|KYMCO|HONDA|SUZUKI|KAWASAKI|GOGORO|AEON|HARTFORD|PGO|VESPA|BMW|Lambretta|CFMOTO|Aprilia|BRIXTON)(?:\s+[\u3400-\u9fff／]+)$/;
function tr(input) {
  const raw=String(input??'');
  if(lang==='zh-Hant'||!(/[\u3400-\u9fff]/.test(raw)))return raw;
  const s=raw.trim().replace(/\s+/g,' ');
  const storeName=window.RenMotorStores?.label(s,lang);
  if(storeName&&storeName!==s)return raw.replace(raw.trim(),storeName);
  let v=lookup(s),m;
  if(v!==undefined)return raw.replace(raw.trim(),v);
  if((m=s.match(/^查看全部\s*(\d+)\s*張$/)))v=pair('View all '+m[1]+(m[1]==='1'?' photo':' photos'),'Xem tất cả '+m[1]+' ảnh');
  else if((m=s.match(/^(\d+)\s*期$/)))v=pair(m[1]+' installments',m[1]+' kỳ');
  else if((m=s.match(/^第\s*(\d+)\s*[～–-]\s*(\d+)\s*期(?:每期\s*(NT\$\s*[\d,]+))?$/)))v=pair('Installments '+m[1]+'–'+m[2]+(m[3]?' · '+m[3]+' each':''),'Kỳ '+m[1]+'–'+m[2]+(m[3]?' · '+m[3]+'/kỳ':''));
  else if((m=s.match(/^第\s*(\d+)\s*期$/)))v=pair('Installment '+m[1],'Kỳ '+m[1]);
  else if((m=s.match(/^前\s*(\d+)\s*期每月$/)))v=pair('Each of the first '+m[1]+' installments','Mỗi tháng trong '+m[1]+' kỳ đầu');
  else if((m=s.match(/^(\d+)\s*個表列方案（非核貸結果）$/)))v=pair(m[1]+' listed plans (not loan approval)',m[1]+' gói trả góp theo bảng (không phải kết quả xét duyệt khoản vay)');
  else if((m=s.match(/^(\d{4})\s*年$/)))v=m[1];
  else if((m=s.match(/^第\s*([—\d]+)\s*\/\s*([—\d]+)\s*頁$/)))v=pair('Page '+m[1]+' / '+m[2],'Trang '+m[1]+' / '+m[2]);
  else if((m=s.match(/^已載入\s*(\d+)\s*筆公開商品資料。資料為定期更新，非即時庫存。$/)))v=pair('Loaded '+m[1]+' public listings. Inventory updates periodically, not in real time.','Đã tải '+m[1]+' tin đăng. Dữ liệu cập nhật định kỳ, không theo thời gian thực.');
  else if((m=s.match(/^目前沒有符合條件的(.+)。$/)))v=pair('No matching '+tr(m[1])+'.','Không có '+tr(m[1])+' phù hợp.');
  else if((m=s.match(/^資料整理\s*(.+)$/)))v=pair('Data compiled '+m[1],'Tổng hợp '+m[1]);
  else if((m=s.match(/^交車費\s+(.+)$/)))v=pair('Delivery fee '+m[1],'Phí giao xe '+m[1]);
  else if((m=s.match(/^資料版本：(.+)$/)))v=pair('Payment table version: '+m[1],'Phiên bản bảng trả góp: '+m[1]);
  else if((m=s.match(/^編號\s*(.+)$/)))v=m[1]==='未提供'?pair('Stock number: not provided','Mã xe: chưa cung cấp'):pair('Stock #'+tr(m[1]),'Mã xe '+tr(m[1]));
  else if((m=s.match(/^約\s*(.+)\s*公里$/)))v=pair('Approx. '+m[1]+' km','Khoảng '+m[1]+' km');
  else if((m=s.match(/^([\d,.]+)\s*公里$/)))v=m[1]+' km';
  else if((m=s.match(/^查看第\s*(\d+)\s*張照片$/)))v=pair('View photo '+m[1],'Xem ảnh '+m[1]);
  else if((m=s.match(/^(.+)\s+第\s*(\d+)\s*張照片$/)))v=pair(m[1]+' — photo '+m[2],m[1]+' — ảnh '+m[2]);
  else if((m=s.match(/^(.+)\s+車輛照片$/)))v=pair(m[1]+' — vehicle photos',m[1]+' — ảnh xe');
  else if((m=s.match(/^查看\s+(.+)$/)))v=pair('View '+m[1],'Xem '+m[1]);
  else if((m=s.match(brands)))v=m[1];
  else if((m=s.match(/^(.+?)(門市|店)$/))&&cities[m[1]])v=pair(cities[m[1]][0]+(m[1].includes('旗艦')?'':' store'),cities[m[1]][1].startsWith('Cửa hàng')?cities[m[1]][1]:'Cửa hàng '+cities[m[1]][1]);
  else if(cities[s])v=cities[s][langIndex()];
  else if((m=s.match(/^([🧮📜📌💰🏍️🎁✅]+)\s*(.+)$/u))) {const t=tr(m[2]); if(t!==m[2])v=m[1]+' '+t;}
  if(v===undefined && s.includes(' · ')) {const pieces=s.split(' · '), translated=pieces.map(tr);if(translated.some((p,i)=>p!==pieces[i]))v=translated.join(' · ');}
  if(v===undefined && s.includes('｜')) {const pieces=s.split('｜'), translated=pieces.map(tr);if(translated.some((p,i)=>p!==pieces[i]))v=translated.join(' · ');}
  if(v===undefined && (m=s.match(/^([^：]+)：非表列金額；可查 (.+) 或 (.+)，不自動進位。$/))) {
    const title=m[1].replace(/^(東元|裕富|長鴻)\s+(.+)$/,(x,c,p)=>tr(c)+' '+tr(p));
    v=title+pair(': Loan amount not listed; try '+m[2]+' or '+m[3]+'. The calculator does not round the loan amount automatically.',': Số tiền vay không có trong bảng; có thể tra cứu '+m[2]+' hoặc '+m[3]+'. Công cụ không tự động làm tròn số tiền vay.');
  }
  if(v===undefined)return raw;
  return raw.replace(raw.trim(),v);
}
function translateQuote(s){
  if(lang==='zh-Hant')return s;
  return String(s).split('\n').map(line=>{
    let m=line.match(/^【(.+)】$/);if(m)return '【'+tr(m[1])+'】';
    let pos=line.indexOf('：');if(pos<0)return tr(line);
    let label=tr(line.slice(0,pos)),value=line.slice(pos+1);
    const tail=value.match(/^(.*?)（(.+)）$/);
    if(tail)value=tr(tail[1])+' ('+tr(tail[2])+')';
    else value=tr(value);
    return label+': '+value;
  }).join('\n');
}
window.RenMotorI18n={translate:tr,translateQuote,get language(){return lang;}};
const originalText=new WeakMap(),originalAttr=new WeakMap();
const ignore='script,style,textarea,[data-ren-lang],[data-ren-original],[contenteditable="true"]';
const attrs=['placeholder','aria-label','title','alt'];
function localizeNode(n){
  const p=n.parentElement;
  if(!p||p.closest(ignore))return;
  const current=n.nodeValue, stored=originalText.get(n);
  const original=stored&&stored.last===current?stored.original:current;
  let out=tr(original);
  // Add word spacing around inline text fragments originally written without spaces in Chinese.
  if(lang!=='zh-Hant' && out!==original && p.tagName!=='OPTION' && p.tagName!=='TITLE') {
    const prev=n.previousSibling, next=n.nextSibling;
    if(prev && /[\p{L}\p{N}]$/u.test((prev.textContent||'').trimEnd()) && /^[\p{L}\p{N}]/u.test(out))out=' '+out;
    if(next && /[\p{L}\p{N}]$/u.test(out) && /^[\p{L}\p{N}]/u.test((next.textContent||'').trimStart()))out+=' ';
  }
  // Select values without explicit value attributes must stay in the source language.
  if(p.tagName==='OPTION'&&!p.hasAttribute('value')&&out!==current)p.setAttribute('value',p.value);
  if(out!==current)n.nodeValue=out;
  if(out!==original||stored)originalText.set(n,{original,last:out});
}
function localizeAttrs(el){
  if(el.closest(ignore))return;
  let states=originalAttr.get(el);
  if(!states){states={};originalAttr.set(el,states);}
  for(const name of attrs){
    if(!el.hasAttribute(name))continue;
    const current=el.getAttribute(name),stored=states[name];
    const original=stored&&stored.last===current?stored.original:current;
    const out=tr(original);
    if(out!==current)el.setAttribute(name,out);
    if(out!==original||stored)states[name]={original,last:out};
  }
}
let titleOriginal=document.title;
function apply(){
  document.documentElement.lang=lang;
  document.title=tr(titleOriginal);
  document.querySelectorAll('[data-ren-contract-original-note]').forEach(el=>{const hide=lang==='zh-Hant';if(el.hidden!==hide)el.hidden=hide;});
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode()))localizeNode(node);
  document.body.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(localizeAttrs);
  document.querySelectorAll('[data-ren-lang-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.renLangButton===lang)));
}
const star=(cx,cy,r,inner=r*.382)=>Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,d=i%2?inner:r;return (cx+Math.cos(a)*d).toFixed(2)+','+(cy+Math.sin(a)*d).toFixed(2);}).join(' ');
function flag(id){
  if(id==='zh-Hant'){
    const rays=Array.from({length:24},(_,i)=>{const a=-Math.PI/2+i*Math.PI/12,r=i%2?4.7:8;return (15+Math.cos(a)*r).toFixed(2)+','+(10+Math.sin(a)*r).toFixed(2);}).join(' ');
    return '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#fe0000"/><rect width="30" height="20" fill="#000095"/><polygon points="'+rays+'" fill="#fff"/><circle cx="15" cy="10" r="4.45" fill="#000095"/><circle cx="15" cy="10" r="3.9" fill="#fff"/></svg>';
  }
  if(id==='vi')return '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#da251d"/><polygon points="'+star(30,20,12)+'" fill="#ff0"/></svg>';
  const stripes=Array.from({length:7},(_,i)=>'<rect y="'+(i*6.154).toFixed(3)+'" width="76" height="3.077" fill="#b31942"/>').join('');
  const stars=Array.from({length:9},(_,i)=>Array.from({length:i%2?5:6},(_,j)=>'<polygon points="'+star((i%2?5.1:2.6)+j*4.8,2.1+i*2.12,1.15)+'" fill="#fff"/>').join('')).join('');
  return '<svg viewBox="0 0 76 40" aria-hidden="true"><rect width="76" height="40" fill="#fff"/>'+stripes+'<rect width="30.4" height="21.54" fill="#0a3161"/>'+stars+'</svg>';
}
const root=document.getElementById('ren-language-root');
if(root){
  root.setAttribute('data-ren-lang','');
  const choices=[['zh-Hant','繁體中文'],['en','English'],['vi','Tiếng Việt']];
  const controls=document.createElement('div');controls.className='ren-language-switch';controls.setAttribute('role','group');controls.setAttribute('aria-label','Language / Ngôn ngữ / 語言');
  for(const [id,label] of choices){
    const b=document.createElement('button');b.type='button';b.dataset.renLangButton=id;b.lang=id;b.innerHTML=flag(id)+'<span>'+label+'</span>';
    b.addEventListener('click',()=>{lang=id;try{localStorage.setItem(key,id);}catch{}apply();});controls.append(b);
  }
  root.append(controls);
}
apply();
let queued=false;
const observer=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;apply();});});
observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
window.addEventListener('storage',event=>{if(event.key===key&&['zh-Hant','en','vi'].includes(event.newValue)){lang=event.newValue;apply();}});
})();