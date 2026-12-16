
(() => {
  "use strict";
  const text={
    zh:{pause:"暫停",play:"播放",prev:"往左看一台",next:"往右看一台",empty:"目前沒有符合的車款。",snapshot:"暫未讀到公開庫存，請稍後重新整理。",noPhoto:"車照暫無法載入",priceNA:"價格請洽門市",searchHint:"搜尋車款、品牌或車輛編號"},
    en:{banner:"HOME PREVIEW · LIVE SITE UNCHANGED",hello:"Hi, I’m Ren 👋",job:"Used motorcycle sales",lead:"Buying or selling a bike? Not sure where to start?",leadFollow:"Tell me how you ride and I’ll help you find a fit.",line:"Chat with Ren ↗",search:"Search",searchHint:"Search model, brand or stock number",newTitle:"New arrivals",newDesc:"Sorted by original listing time",picksTitle:"Ren’s picks",picksDesc:"Commuting, two-up riding, sport and manual bikes",all:"See all bikes ↘",reviewTitle:"Customer reviews from our stores",reviewIntro:"Read the latest feedback here. No star filter or store labels.",reviewGo:"Original Google Maps reviews ↗",reviewCardBadge:"Layout sample",reviewOrder:"Newest first",reviewNotice:"Layout preview. The ratings and text are placeholders, not customer reviews.",reviewBody:"The original review goes here",reviewName:"Customer display name",reviewDate:"Review date",reviewMore:"See more reviews ↓",reviewLess:"Show fewer reviews ↑",reviewSource:"Customer feedback will appear here with consent. Google reviews are separate.",about:"About RenMotor",aboutA:"RenMotor is independently built and is not 2Motor’s official site.",aboutB:"The homepage’s chat-with-Ren button opens RenMotor’s LINE. Other inquiry links and the QR code still open 2Motor’s official LINE.",pause:"Pause",play:"Play",prev:"Previous bike",next:"Next bike",loading:"Loading public listings…",empty:"No matching listings.",snapshot:"Saved inventory preview; confirm availability with the store.",noPhoto:"Photo unavailable",priceNA:"Ask for price"},
    vi:{banner:"BẢN XEM TRƯỚC · TRANG CHÍNH KHÔNG ĐỔI",hello:"Chào bạn, mình là Ren 👋",job:"Tư vấn xe máy đã qua sử dụng",lead:"Bạn muốn mua, bán xe hoặc chưa biết chọn xe nào?",leadFollow:"Mình có thể tư vấn theo nhu cầu và ngân sách của bạn.",line:"Trò chuyện với Ren ↗",search:"Tìm xe",searchHint:"Tìm theo mẫu xe, hãng hoặc mã xe",newTitle:"Xe mới đăng",newDesc:"Sắp theo thời điểm đăng",picksTitle:"Xe Ren chọn",picksDesc:"Xe đi làm, chở hai người, xe thể thao và xe côn tay",all:"Xem tất cả xe ↘",reviewTitle:"Đánh giá thật của khách hàng tại các cửa hàng",reviewIntro:"Xem nhận xét mới nhất ngay tại đây. Không lọc theo sao hay ghi tên chi nhánh.",reviewGo:"Đánh giá gốc trên Google Maps ↗",reviewCardBadge:"Mẫu bố cục",reviewOrder:"Mới nhất",reviewNotice:"Bản xem trước bố cục. Số sao và nội dung chỉ để minh họa, không phải đánh giá thật.",reviewBody:"Nội dung đánh giá sẽ hiển thị tại đây",reviewName:"Tên hiển thị của khách",reviewDate:"Ngày đánh giá",reviewMore:"Xem thêm đánh giá ↓",reviewLess:"Thu gọn đánh giá ↑",reviewSource:"Chỉ hiển thị phản hồi khi khách đồng ý công khai. Đánh giá Google được xem riêng.",about:"Về RenMotor",aboutA:"RenMotor là trang giới thiệu xe độc lập, không phải trang chính thức của 2Motor.",aboutB:"Nút trò chuyện với Ren trên trang chủ mở LINE của RenMotor. Các liên kết hỏi xe khác và mã QR vẫn mở LINE chính thức của 2Motor.",pause:"Tạm dừng",play:"Tiếp tục",prev:"Xe trước",next:"Xe tiếp theo",loading:"Đang tải danh sách xe…",empty:"Không có xe phù hợp.",snapshot:"Đang hiển thị dữ liệu đã lưu; vui lòng xác nhận xe với cửa hàng.",noPhoto:"Không có ảnh",priceNA:"Hỏi giá"}
  };
  document.querySelectorAll("[data-hpt]").forEach(el=>{text.zh[el.dataset.hpt] ||= el.textContent;});
  Object.assign(text.zh,{smartFit:"智慧選車 ↗",saved:"收藏｜比較",find:"找車"});Object.assign(text.en,{smartFit:"Smart finder ↗",saved:"Saved / Compare",find:"Find"});Object.assign(text.vi,{smartFit:"Chọn xe ↗",saved:"Đã lưu / So sánh",find:"Tìm xe"});
  const tr=k=>text[document.documentElement.lang]?.[k]||text.zh[k]||"";
  const pickIds=["17853245","17776419","17951510","17936099","17957095","17964144","17938874","17661572"];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function photo(s){try{const u=new URL(s);return u.origin==="https://cdn.store-assets.com"&&u.pathname.startsWith("/s/1336053/i/")?u.href:"";}catch{return "";}}
  const distinct=ls=>[...new Map(ls.map(v=>[v.slug,v])).values()];
  function select(data){
    const usable=data.filter(b=>b.model&&b.slug&&photo(b.image_url));
    return {new:distinct(usable.filter(b=>Number.isFinite(b.sourcePublishedAt)&&b.sourcePublishedAt<=Date.now()).sort((a,b)=>b.sourcePublishedAt-a.sourcePublishedAt)).slice(0,10),
      picks:distinct(pickIds.map(id=>usable.find(b=>b.productId===id)).filter(Boolean))};
  }
  function buildCard(b,clone){
    const a=document.createElement("a");a.className="hp-card";a.href="#vehicle/"+encodeURIComponent(b.slug);
    if(clone){a.tabIndex=-1;a.setAttribute("aria-hidden","true");}
    const frame=document.createElement("div");frame.className="hp-photo";
    const img=document.createElement("img");img.alt=b.model;img.src=photo(b.image_url);img.loading="lazy";img.decoding="async";
    img.addEventListener("error",()=>{const label=document.createElement("span");label.dataset.hpt="noPhoto";label.textContent=tr("noPhoto");frame.replaceChildren(label);},{once:true});frame.append(img);
    const body=document.createElement("span");body.className="hp-body";
    const meta=document.createElement("small");meta.textContent=[b.store,b.year].filter(Boolean).join(" · ");
    const title=document.createElement("strong");title.textContent=b.model;title.title=b.model;
    const price=document.createElement("b");if(b.price>0)price.textContent="NT$ "+b.price.toLocaleString("zh-TW");else{price.dataset.hpt="priceNA";price.textContent=tr("priceNA");}
    body.append(meta,title,price);a.append(frame,body);return a;
  }
  const rails=[...document.querySelectorAll("[data-hp-rail]")].map(section=>{
    const track=section.querySelector(".hp-track"),prev=section.querySelector("[data-hp-prev]"),next=section.querySelector("[data-hp-next]"),toggle=section.querySelector("[data-hp-toggle]");
    let count=0,paused=reduced.matches,hover=false,focused=false,visible=false,touch=false,holdUntil=0,last=0,carry=0;
    const stepWidth=()=>count>1?track.children[1].offsetLeft-track.children[0].offsetLeft:0;
    const cycle=()=>stepWidth()*count;
    function controls(){
      const overflow=cycle()>track.clientWidth+10;
      prev.disabled=next.disabled=toggle.disabled=!overflow;
      track.querySelectorAll(".hp-card[aria-hidden]").forEach(el=>el.hidden=!overflow);
      prev.setAttribute("aria-label",tr("prev"));next.setAttribute("aria-label",tr("next"));
      toggle.textContent=tr(paused?"play":"pause");toggle.setAttribute("aria-pressed",String(paused));
    }
    function paint(list){
      count=list.length;
      track.replaceChildren(...list.map(b=>buildCard(b,false)),...list.map(b=>buildCard(b,true)));
      if(!count){const p=document.createElement("p");p.className="hp-empty";p.dataset.hpt="empty";p.textContent=tr("empty");track.append(p);}
      track.scrollLeft=0;controls();
    }
    function move(x){const length=cycle();if(length>0)track.scrollLeft=((x%length)+length)%length;}
    const hold=()=>{holdUntil=performance.now()+3500;};
    prev.addEventListener("click",()=>{hold();move(track.scrollLeft-stepWidth());});
    next.addEventListener("click",()=>{hold();move(track.scrollLeft+stepWidth());});
    toggle.addEventListener("click",()=>{paused=!paused;holdUntil=0;controls();});
    track.addEventListener("focusin",()=>focused=true);
    track.addEventListener("focusout",e=>{focused=track.contains(e.relatedTarget);hold();});
    track.addEventListener("pointerenter",e=>{hover=e.pointerType!=="touch";});
    track.addEventListener("pointerleave",()=>hover=false);
    track.addEventListener("touchstart",()=>{touch=true;hold();},{passive:true});
    for(const ev of ["touchend","touchcancel"])track.addEventListener(ev,()=>{touch=false;hold();},{passive:true});
    track.addEventListener("wheel",hold,{passive:true});track.addEventListener("keydown",hold);
    track.addEventListener("scroll",()=>{if(touch||performance.now()<holdUntil)hold();},{passive:true});
    reduced.addEventListener("change",e=>{if(e.matches){paused=true;controls();}});
    new ResizeObserver(controls).observe(track);
    new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(track);
    function frame(now){
      const dt=Math.min(48,now-(last||now));last=now;
      if(visible&&!document.hidden&&!paused&&!hover&&!focused&&!touch&&now>=holdUntil&&!toggle.disabled){
        carry+=dt*(section.dataset.hpRail==="new"?.032:.027);
        if(carry>=1){const px=Math.floor(carry);carry-=px;move(track.scrollLeft+px);}
      }else carry=0;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);return {key:section.dataset.hpRail,paint,controls};
  });
  function translated(){
    document.querySelectorAll("[data-hpt]").forEach(el=>{const s=tr(el.dataset.hpt);if(s&&el.textContent!==s)el.textContent=s;});
    const entry=document.getElementById("hp-query");entry.placeholder=tr("searchHint");entry.setAttribute("aria-label",tr("searchHint"));rails.forEach(r=>r.controls());
  }
  new MutationObserver(translated).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});translated();
  document.getElementById("hp-search").addEventListener("submit",e=>{
    e.preventDefault();
    const value=document.getElementById("hp-query").value.trim();if(!value)return;
    document.getElementById("search").value=value;document.getElementById("filterForm").requestSubmit();
    document.getElementById("inventory").scrollIntoView();
  });
  function use(data,unavailable){
    const rows=select(data);rails.forEach(r=>r.paint(rows[r.key]));
    const status=document.getElementById("hp-unavailable");status.hidden=!unavailable;status.dataset.hpt="snapshot";status.textContent=tr("snapshot");
  }
  const started=performance.now();let shown=false;
  const poll=setInterval(()=>{
    if(typeof inventoryReady!=="undefined"&&inventoryReady&&Array.isArray(bikes)){use(bikes,false);clearInterval(poll);}
    else if(!shown&&performance.now()-started>2700){use([],true);shown=true;}
    else if(performance.now()-started>18000)clearInterval(poll);
  },100);
})();
