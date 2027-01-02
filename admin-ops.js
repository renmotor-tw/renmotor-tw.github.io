(function(){'use strict';
const C=window.RenMotorOpsCore,$=id=>document.getElementById(id),root=$('opsCenter');if(!root||!C)return;
let snapshot=null,day=null,received=null,period='7',rank='stock',readError=false;
const dict={
zh:['營運數據中心','近7日','近30日','本月','活躍使用者','看車人數','LINE點擊人數','有效開發客戶','期間成交台數','網站流量趨勢','來源成效','來源','工作階段','LINE點擊事件','開發客戶','同批成交客戶','車款熱度','瀏覽','LINE點擊','CRM詢問','收藏新增','比較新增','車款','次數／人數','選車需求','類別','選項','事件數','活動成效','活動','曝光事件','點擊事件','詢問客戶','同批成交客戶','資料來源與更新','尚未收到完整報表','待自訂維度／事件資料','部分資料或配額受限','讀取失敗，請重新整理','資料日期','寫入時間','來源未確認的案件不推算歸因。網站點擊不等於有效詢問；成交率只計同期間首次開發、截至期末已成交的客戶。','活動詢問／成交為 CRM 已標註來源的案件，不代表優惠已兌換。','車款排行為報表中的車型名稱；CRM 詢問為首次案件目前登記車款。收藏／比較統計為新增事件，不是收藏總數。','僅統計明確選項，不傳送自由輸入的搜尋文字。','日資料缺值不視為零；期間人數由 GA4 獨立去重。','資料較舊（超過1日）','尚待隔日排程驗收','示意資料，非正式報表','來源分享連結','複製','已複製','尚未同步擴充報表','同批成交率','無已回傳資料','其他','未知','直接','購車折價','手機支架','品牌','車種','保固','預算','用途','使用搜尋'],
en:['Operations center','7 days','30 days','This month','Active users','Vehicle viewers','LINE clickers','New lead customers','Sales units','Traffic trend','Acquisition performance','Source','Sessions','LINE click events','New customers','Converted cohort','Vehicle popularity','Views','LINE clicks','CRM inquiries','Favorite adds','Compare adds','Model','Events / customers','Vehicle demand','Category','Choice','Events','Campaign performance','Campaign','Impressions','Clicks','Inquiry customers','Converted cohort','Sources and freshness','Awaiting report','Custom dimensions / events pending','Partial or quota-limited data','Read failed; refresh','Report date','Received','Unknown sources are not inferred. Clicks are not inquiries; conversion uses first leads in the period converted by its end.','Tagged CRM cases do not prove a promotion was redeemed.','Model names as reported; CRM inquiries use the currently recorded model of the first case. Favorite/compare additions are events, not list totals.','Only controlled options; no raw search text.','Missing daily values are not zeros; period users are deduplicated independently.','Data older than one day','Next-day scheduled run pending verification','Illustrative data, not a live report','Source share links','Copy','Copied','Extended report pending','Cohort conversion rate','No returned data','Other','Unknown','Direct','Purchase discount','Phone holder','Brand','Category','Warranty','Budget','Purpose','Used search'],
vi:['Trung tâm vận hành','7 ngày','30 ngày','Tháng này','Người dùng hoạt động','Người xem xe','Người nhấn LINE','Khách mới','Xe đã bán','Xu hướng lưu lượng','Hiệu quả nguồn','Nguồn','Phiên','Lượt nhấn LINE','Khách mới','Khách đã mua','Xe phổ biến','Lượt xem','Nhấn LINE','Hỏi qua CRM','Thêm yêu thích','Thêm so sánh','Mẫu xe','Lượt / khách','Nhu cầu chọn xe','Loại','Lựa chọn','Lượt','Hiệu quả ưu đãi','Ưu đãi','Lượt hiển thị','Lượt nhấn','Khách hỏi','Khách đã mua','Nguồn và cập nhật','Chờ báo cáo','Chờ chiều dữ liệu / sự kiện','Dữ liệu một phần hoặc giới hạn','Đọc lỗi; hãy tải lại','Ngày báo cáo','Đã nhận','Không suy đoán nguồn chưa rõ. Nhấn không phải là hỏi; tỷ lệ tính theo khách mới đã mua đến cuối kỳ.','Hồ sơ gắn ưu đãi không chứng minh đã đổi ưu đãi.','Tên mẫu xe theo báo cáo; hỏi CRM dùng xe đang ghi trong hồ sơ đầu tiên. Thêm yêu thích/so sánh là lượt, không phải tổng danh sách.','Chỉ lựa chọn cố định, không gửi nội dung tìm kiếm tự do.','Thiếu dữ liệu ngày không phải số 0; người dùng cả kỳ được tính riêng.','Dữ liệu cũ hơn một ngày','Chờ kiểm tra lịch ngày tiếp theo','Dữ liệu minh họa, không phải báo cáo thật','Liên kết chia sẻ nguồn','Sao chép','Đã sao chép','Chờ báo cáo mở rộng','Tỷ lệ mua cùng nhóm','Không có dữ liệu trả về','Khác','Không rõ','Trực tiếp','Giảm giá xe','Giá đỡ điện thoại','Hãng','Loại xe','Bảo hành','Ngân sách','Mục đích','Có tìm kiếm']};
const stockCopy={
 zh:['單台車點閱','門市','庫存編號','詳情點閱次數','按門市與庫存編號合計手機和桌機。排除未標記車輛；這是點閱次數，不是人數或成交。'],
 en:['Individual vehicle views','Store','Stock number','Detail views','Mobile and desktop are combined by store and stock number. Unidentified vehicles are excluded. Views are not visitors or sales.'],
 vi:['Lượt xem từng xe','Cửa hàng','Mã xe','Lượt xem chi tiết','Gộp lượt xem từ điện thoại và máy tính theo cửa hàng và mã xe. Không tính xe thiếu mã. Đây không phải số khách hay số xe bán.']
};
const stockText=()=>stockCopy[document.documentElement.lang.split('-')[0]]||stockCopy.zh;
const lineTypeCopy={
 zh:['LINE詢問意圖','類型','點擊次數','詢問車款','詢問此車款分期','LINE總點擊事件','細分自新版開始記錄，舊點擊不回推；點擊不代表訊息已送出。真正詢問與成交請以 CRM 為準。'],
 en:['LINE inquiry intent','Type','Click events','Vehicle inquiry','Vehicle finance inquiry','Total LINE click events','Breakdown starts with the new release; earlier clicks are not inferred. A click is not a sent message. Use CRM for actual inquiries and sales.'],
 vi:['Ý định hỏi qua LINE','Loại','Lượt nhấn','Hỏi về xe','Hỏi trả góp xe','Tổng lượt nhấn LINE','Phân loại từ bản mới; không suy đoán lượt cũ. Nhấn không phải gửi tin nhắn. Xem CRM để biết lượt hỏi và giao dịch thật.']
};
const lineTypeText=()=>lineTypeCopy[document.documentElement.lang.split('-')[0]]||lineTypeCopy.zh;
const w=i=>(dict[document.documentElement.lang.split('-')[0]]||dict.zh)[i];const n=x=>Number.isSafeInteger(x)&&x>=0?x.toLocaleString():'—';
const make=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cls)x.className=cls;return x};
function button(txt,active,fn){const b=make('button',txt);b.type='button';b.setAttribute('aria-pressed',String(active));b.onclick=fn;return b}
function panel(title){const p=make('div',null,'ops-panel');p.append(make('h4',title));return p}
function note(s){return make('p',s,'ops-note')}
function table(cols,rows){const out=make('div',null,'ops-table'),t=make('table'),head=make('thead'),tr=make('tr');cols.forEach(x=>tr.append(make('th',x)));head.append(tr);t.append(head);const body=make('tbody');for(const row of rows){const rr=make('tr');row.forEach(x=>rr.append(make('td',x==null?'—':String(x))));body.append(rr)}t.append(body);out.append(t);return out}
function empty(s=w(54)){return make('div',s,'ops-empty')}
function state(s){return s==='limited'||s==='budget_stop'||s==='error'?w(37):s==='dimension_pending'?w(36):s==='ok'?w(54):w(52)}
function channelLabel(c){return c==='other'?w(55):c==='unknown'?w(56):c==='direct'?w(57):C.labels[c]}
function campaignLabel(c){return c===C.campaigns[0]?w(58):w(59)}
function choiceLabel(k){return w(({brand:60,category:61,warranty:62,budget:63,purpose:64,search:65})[k]??61)}
function refresh(){root.replaceChildren();const h=make('div',null,'ops-top');h.append(make('h3','📈 '+w(0)));const tabs=make('div',null,'ops-tabs');['7','30','month'].forEach((k,i)=>tabs.append(button(w(1+i),period===k,()=>{period=k;refresh()})));h.append(tabs);root.append(h);
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const p=snapshot?.periods?.[period]||null;const valid=p&&C.period(p.end,period)?.start===p.start;const base=valid?p:null,range=base||C.period(today,period);const ext=valid&&snapshot?.ops?.schema==='renmotor-ops-v1'?snapshot.ops.periods?.[period]:null;
 const crm=typeof records!=='undefined'&&typeof db!=='undefined'&&db&& !$('dashboard').hidden?C.crm(records,range,key2):null;
 if(range)root.append(note(range.start+' — '+range.end+' · Asia/Taipei'));
 const cards=make('div',null,'ops-kpis');[base?.users,base?.viewers,base?.line,crm?.leads,crm?.sales].forEach((v,i)=>{const d=make('div',null,'ops-kpi');d.append(make('span',w(4+i)),make('strong',n(v)));cards.append(d)});root.append(cards);
 const grid=()=>make('div',null,'ops-grid');

 const g=grid(),trend=panel('📊 '+w(9));trend.classList.add('ops-trend-panel');
 if(base&&Array.isArray(base.days)&&base.days.length){
  const legend=make('div',null,'ops-legend');
  legend.append(make('span',w(4),'ops-legend-users'),make('span',w(5),'ops-legend-viewers'));
  const t=make('div',null,'ops-trend'),days=base.days;
  t.tabIndex=0;t.setAttribute('role','region');t.setAttribute('aria-label',w(9));
  const max=Math.max(1,...days.flatMap(r=>[r.users||0,r.viewers||0]));
  const step=days.length>21?5:days.length>12?3:1;
  days.forEach((r,i)=>{
   const c=make('div',null,'ops-col'),bars=make('div',null,'ops-bars');
   for(const [v,label] of [[r.users,w(4)],[r.viewers,w(5)]]){
    const b=make('i');b.style.height=(Number.isSafeInteger(v)&&v>=0?Math.min(100,v/max*100):0)+'%';
    b.title=r.date+' '+label+' '+n(v);bars.append(b);
   }
   const last=days.length-1;
   const tick=i===0||i===last||i%step===0&&last-i>=Math.max(1,Math.ceil(step*.65));
   const date=make('small',String(r.date).slice(5),tick?'ops-date ops-tick':'ops-date');
   c.append(bars,date);t.append(c);
  });
  trend.append(legend,t,note(w(45)));
 }else trend.append(empty(w(35)));
 const src=panel('📱 '+w(10));src.append(table([w(11),w(12),w(13),w(14),w(15)],C.channels.map(c=>[channelLabel(c),n(ext?.sessions?.[c]),n(ext?.lineClicks?.[c]),n(crm?.byChannel?.[c]?.leads),n(crm?.byChannel?.[c]?.converted)])),note(w(41)));if(!ext?.sessions||!ext?.lineClicks)src.append(note(state(ext?.states?.sessions)));if(crm)src.append(note(w(53)+'：'+(crm.leads?(100*crm.converted/crm.leads).toFixed(1)+'%':'—')));g.append(trend,src);root.append(g);
 const [lineTitle,lineKind,lineCount,lineVehicle,lineFinance,lineTotal,lineDisclaimer]=lineTypeText();
 const linePanel=panel('💬 '+lineTitle);
 const lineCounts=ext?.states?.events==='ok'?ext.count:null;
 linePanel.append(table([lineKind,lineCount],[[lineTotal,n(lineCounts?.line_inquiry_click)],[lineVehicle,n(lineCounts?.ren_line_vehicle_click)],[lineFinance,n(lineCounts?.ren_line_finance_click)]]),note(lineDisclaimer));
 root.append(linePanel);
 const g2=grid(),popular=panel('🔥 '+w(16)),rt=make('div',null,'ops-tabs ops-rank-tabs');['views','line','inquiries','favorites','compare'].forEach((k,i)=>rt.append(button(w(17+i),rank===k,()=>{rank=k;refresh()})));rt.prepend(button(stockText()[0],rank==='stock',()=>{rank='stock';refresh()}));popular.append(rt);
 if(rank==='stock'){
  const [,storeName,codeName,countName,caption]=stockText();
  const rows=ext?.states?.stockViews==='ok'&&Array.isArray(ext.stockViews)?ext.stockViews:[];
  popular.append(rows.length?table([storeName,codeName,countName],rows.slice(0,10).map(([store,code,count])=>[store,code,n(count)])):empty(state(ext?.states?.stockViews)),note(caption));
 }else{ const list=rank==='inquiries'?crm?.inquiries:ext?.ranks?.[rank];const event={views:'vehicle_detail_view',line:'line_inquiry_click',favorites:'ren_favorite_add',compare:'ren_compare_add'}[rank];popular.append(note(w(23)+'：'+n(rank==='inquiries'?null:ext?.count?.[event])));popular.append(Array.isArray(list)&&list.length?table([w(22),w(23)],list.slice(0,10).map(r=>[String(r[0]).slice(0,200),n(r[1])])):empty(rank==='inquiries'?w(54):state(ext?.states?.ranks)),note(w(43)));}
 const demand=panel('🔎 '+w(24));demand.append(ext?.choices?.length?table([w(25),w(26),w(27)],ext.choices.filter(r=>C.allowed[r[0]]?.includes(r[1])).map(r=>[choiceLabel(r[0]),r[1],n(r[2])])):empty(state(ext?.states?.choices)),note(w(44)));g2.append(popular,demand);root.append(g2);
 const g3=grid(),campaign=panel('🎁 '+w(28));campaign.append(table([w(29),w(30),w(31),w(32),w(33)],C.campaigns.map(c=>[campaignLabel(c),n(ext?.campaigns?.[c]?.exposure),n(ext?.campaigns?.[c]?.click),n(crm?.byCampaign?.[c]?.leads),n(crm?.byCampaign?.[c]?.converted)])),note(w(42)));
 const share=panel('🔗 '+w(49));for(const c of ['threads','instagram']){const url='https://renmotor-tw.github.io/?utm_source='+c+'&utm_medium='+'social'+'#inventory';const r=make('div',null,'ops-link-row'),a=make('a',C.labels[c],'ops-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const copy=button(w(50),false,async()=>{try{await navigator.clipboard.writeText(url);copy.textContent=w(51)}catch{copy.textContent=url}});r.append(a,copy);share.append(r)}g3.append(campaign,share);root.append(g3);
 const statusPanel=panel('⚙ '+w(34));statusPanel.append(note(readError?w(38):day?w(39)+' '+day+' · '+w(40)+' '+(received?new Date(received).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'—'):w(35)));
 if(day&&C.period(today,'7')&&Date.parse(today)-Date.parse(day)>86400000)statusPanel.append(make('div',w(46),'ops-warning'));if(base?.limited||ext&&Object.values(ext.states||{}).some(x=>['limited','budget_stop','error'].includes(x)))statusPanel.append(make('div',w(37),'ops-warning'));if(!ext)statusPanel.append(note(w(52)));statusPanel.append(note(w(47)));root.append(statusPanel)}
function update(s,d,r,error=false){snapshot=s||null;day=d||null;received=r||null;readError=error;refresh()}
function clear(){snapshot=null;day=null;received=null;readError=false;root.replaceChildren()}
window.RenMotorOps={update,clear,refreshCrm:()=>{if($('traffic2')&&!$('traffic2').hidden&&!$('dashboard').hidden)refresh()}};
clear();
})();
