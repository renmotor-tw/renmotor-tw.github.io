
(() => {
  "use strict";
  const text={
    zh:{pause:"暫停",play:"播放",prev:"往左看一台",next:"往右看一台",empty:"目前沒有符合的車款。",snapshot:"暫未讀到公開庫存，請稍後重新整理。",noPhoto:"車照暫無法載入",priceNA:"價格請洽門市",searchHint:"搜尋車款、品牌或車輛編號"},
    en:{hello:"Hi, I’m Ren 👋",job:"Used motorcycle sales",lead:"Buying or selling a bike? Not sure where to start?",leadFollow:"Tell me how you ride and I’ll help you find a fit.",line:"Chat with Ren ↗",search:"Search",searchHint:"Search model, brand or stock number",newTitle:"New arrivals",newDesc:"Sorted by original listing time",picksTitle:"Ren’s picks",picksDesc:"Commuting, two-up riding, sport and manual bikes",all:"See all bikes ↘",about:"About RenMotor",aboutA:"RenMotor is independently built and is not 2Motor’s official site.",aboutB:"The homepage’s chat-with-Ren button opens RenMotor’s LINE. Other inquiry links and the QR code still open 2Motor’s official LINE.",pause:"Pause",play:"Play",prev:"Previous bike",next:"Next bike",loading:"Loading public listings…",empty:"No matching listings.",snapshot:"Saved inventory preview; confirm availability with the store.",noPhoto:"Photo unavailable",priceNA:"Ask for price"},
    vi:{hello:"Chào bạn, mình là Ren 👋",job:"Tư vấn xe máy đã qua sử dụng",lead:"Bạn muốn mua, bán xe hoặc chưa biết chọn xe nào?",leadFollow:"Mình có thể tư vấn theo nhu cầu và ngân sách của bạn.",line:"Trò chuyện với Ren ↗",search:"Tìm xe",searchHint:"Tìm theo mẫu xe, hãng hoặc mã xe",newTitle:"Xe mới đăng",newDesc:"Sắp theo thời điểm đăng",picksTitle:"Xe Ren chọn",picksDesc:"Xe đi làm, chở hai người, xe thể thao và xe côn tay",all:"Xem tất cả xe ↘",about:"Về RenMotor",aboutA:"RenMotor là trang giới thiệu xe độc lập, không phải trang chính thức của 2Motor.",aboutB:"Nút trò chuyện với Ren trên trang chủ mở LINE của RenMotor. Các liên kết hỏi xe khác và mã QR vẫn mở LINE chính thức của 2Motor.",pause:"Tạm dừng",play:"Tiếp tục",prev:"Xe trước",next:"Xe tiếp theo",loading:"Đang tải danh sách xe…",empty:"Không có xe phù hợp.",snapshot:"Đang hiển thị dữ liệu đã lưu; vui lòng xác nhận xe với cửa hàng.",noPhoto:"Không có ảnh",priceNA:"Hỏi giá"}
  };
  document.querySelectorAll("[data-hpt]").forEach(el=>{text.zh[el.dataset.hpt] ||= el.textContent;});
  Object.assign(text.zh,{smartFit:"智慧選車 ↗",saved:"收藏｜比較",find:"找車"});Object.assign(text.en,{smartFit:"Smart finder ↗",saved:"Saved / Compare",find:"Find"});Object.assign(text.vi,{smartFit:"Chọn xe ↗",saved:"Đã lưu / So sánh",find:"Tìm xe"});
  text.zh.weeklyHot="本週熱門";text.en.weeklyHot="Popular this week";text.vi.weeklyHot="Nổi bật tuần này";
  const tr=k=>text[document.documentElement.lang]?.[k]||text.zh[k]||"";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const desktopRail=matchMedia("(min-width: 851px)");
  function photo(s){try{const u=new URL(s);return u.origin==="https://cdn.store-assets.com"&&u.pathname.startsWith("/s/1336053/i/")?u.href:"";}catch{return "";}}
  const distinct=ls=>[...new Map(ls.map(v=>[v.slug,v])).values()];
  function taipeiDay(now){
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const part=name=>parts.find(p=>p.type===name)?.value;
    return Date.parse(part("year")+"-"+part("month")+"-"+part("day")+"T00:00:00Z");
  }
  function readFeatured(data,now=new Date()){
    const today=taipeiDay(now);
    const shift=offset=>new Date(today+offset*86400000).toISOString().slice(0,10);
    if(data?.schema!=="renmotor-featured-v1"||data.start!==shift(-7)||data.end!==shift(-1)||!Array.isArray(data.ids)||data.ids.length>24)return [];
    if(data.ids.some(id=>typeof id!=="string"||!/^\d{5,18}$/.test(id))||new Set(data.ids).size!==data.ids.length)return [];
    return data.ids;
  }
  function weeklyRecommendations(cars,now){
    const pool=distinct(cars).sort((a,b)=>a.slug<b.slug?-1:a.slug>b.slug?1:0);
    if(pool.length<2)return pool;
    // The anchor is a Monday. Use Taipei calendar days, not the visitor’s time zone.
    const week=Math.floor((taipeiDay(now)-Date.UTC(2026,11,21))/604800000);
    const step=pool.length>=24?12:1;
    const offset=((week*step%pool.length)+pool.length)%pool.length;
    return pool.slice(offset).concat(pool.slice(0,offset));
  }
  function select(data,featured=[],now=new Date()){
    const usable=data.filter(b=>b.model&&b.slug&&photo(b.image_url));
    const newest=distinct(usable.filter(b=>Number.isFinite(b.sourcePublishedAt)&&b.sourcePublishedAt<=now.getTime()).sort((a,b)=>b.sourcePublishedAt-a.sourcePublishedAt));
    const matched=new Map(),ambiguous=new Set();
    for(const b of usable){
      const id=String(b.productId);
      if(matched.has(id)&&matched.get(id).slug!==b.slug)ambiguous.add(id);
      else matched.set(id,b);
    }
    const hot=featured.filter(id=>matched.has(id)&&!ambiguous.has(id)).map(id=>({...matched.get(id),weeklyHot:true}));
    const hotSlugs=new Set(hot.map(b=>b.slug));
    const fallback=weeklyRecommendations(usable,now).filter(b=>!hotSlugs.has(b.slug));
    const picks=distinct(hot).concat(fallback).slice(0,12);
    return {new:newest.slice(0,10),picks};
  }
  // Visually checked 1108×1477 source photos. Unreviewed photos stay uncropped.
  const squareCropByPhoto=Object.freeze({"/s/1336053/i/115038053.jpeg":50,"/s/1336053/i/115038024.jpeg":50,"/s/1336053/i/114164117.jpeg":50,"/s/1336053/i/113570373.jpeg":61,"/s/1336053/i/114971444.jpeg":50,"/s/1336053/i/114811089.jpeg":62,"/s/1336053/i/112551491.jpeg":35,"/s/1336053/i/115036089.jpeg":81,"/s/1336053/i/114893225.jpeg":74,"/s/1336053/i/114783139.jpeg":63});
  // Taller subject reaches both ends in the original two covers: square the outside without cropping it.
  const squareEdgeOnly=new Set(["/s/1336053/i/114188542.jpeg"]);
  function squareWithOriginalEdges(frame,img,w,h){
    const side=Math.floor((h-w)/2);
    const canvas=document.createElement("canvas");
    canvas.className="hp-square-compose";
    canvas.setAttribute("aria-hidden","true");
    canvas.width=canvas.height=h;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    // Extend only the outermost original columns; no scaling of the subject.
    ctx.drawImage(img,0,0,1,h,0,0,side+1,h);
    ctx.drawImage(img,w-1,0,1,h,side+w-1,0,h-side-w+1,h);
    ctx.drawImage(img,side,0);
    frame.prepend(canvas);
    frame.classList.add("has-square-compose");
  }
  function buildCard(b,clone){
    const a=document.createElement("a");a.className="hp-card";a.href="#vehicle/"+encodeURIComponent(b.slug);
    if(clone){a.tabIndex=-1;a.setAttribute("aria-hidden","true");}
    const frame=document.createElement("div");frame.className="hp-photo";
    const src=photo(b.image_url);
    const img=document.createElement("img");img.className="hp-subject";img.alt=b.model;img.loading="lazy";img.decoding="async";
    img.addEventListener("load",()=>{
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h||w===h)return;
      frame.classList.add(w<h?"is-portrait":"is-landscape");
      const path=new URL(src).pathname;
      if(w===1108&&h===1477&&squareEdgeOnly.has(path)){
        try{squareWithOriginalEdges(frame,img,w,h);}catch{}
        return;
      }
      const position=squareCropByPhoto[path];
      if(w===1108&&h===1477&&Number.isFinite(position)){
        img.style.objectPosition="50% "+position+"%";
        frame.classList.add("is-square-crop");
        return;
      }
    },{once:true});
    img.addEventListener("error",()=>{const label=document.createElement("span");label.dataset.hpt="noPhoto";label.textContent=tr("noPhoto");frame.replaceChildren(label);},{once:true});frame.append(img);img.src=src;
    const body=document.createElement("span");body.className="hp-body";
    const meta=document.createElement("small");const branch=document.createElement("span");branch.textContent=RenMotorStores.label(b.store);meta.append(branch);if(b.year)meta.append((branch.textContent?" · ":"")+b.year);
    const title=document.createElement("strong");title.textContent=b.model;title.title=b.model;
    const price=document.createElement("b");if(b.price>0)price.textContent="NT$ "+b.price.toLocaleString("zh-TW");else{price.dataset.hpt="priceNA";price.textContent=tr("priceNA");}
    body.append(meta,title);
    if(b.weeklyHot){
      const flag=document.createElement("small");flag.className="hp-weekly-hot";flag.dataset.hpt="weeklyHot";flag.textContent=tr("weeklyHot");
      body.append(flag);
    }
    body.append(price);a.append(frame,body);return a;
  }
  const rails=[...document.querySelectorAll("[data-hp-rail]")].map(section=>{
    const track=section.querySelector(".hp-track"),prev=section.querySelector("[data-hp-prev]"),next=section.querySelector("[data-hp-next]"),toggle=section.querySelector("[data-hp-toggle]");
    let count=0,paused=reduced.matches,hover=false,focused=false,visible=false,touch=false,holdUntil=0,advanceAt=0,lastFrame=0,carry=0;
    const stepWidth=()=>count>1?track.children[1].offsetLeft-track.children[0].offsetLeft:0;
    let cards=[], desktopCycle=0;
    function desktopCopies(){
      if(!desktopRail.matches||count<2)return 1;
      const first=track.children[0], second=track.children[1];
      const period=(second.getBoundingClientRect().left-first.getBoundingClientRect().left)*count;
      if(period<=0)return 1;
      desktopCycle=period;
      // Leave a whole viewport of repeated cards beyond the loop seam.
      const gap=parseFloat(getComputedStyle(track).columnGap)||0;
      return Math.max(1,Math.ceil((track.clientWidth+gap+2)/period));
    }
    const advanceDelay=section.dataset.hpRail==='new'?4100:4700;
    function controls(){
      const lastCard=track.children[count-1];
      const first=track.children[0];
      desktopCycle=0;
      const copies=desktopCopies(), total=count*(1+copies);
      const overflow=Boolean(count>1&&(desktopCycle>0||lastCard.offsetLeft+lastCard.offsetWidth-first.offsetLeft>track.clientWidth+1));
      if(count){
        if(desktopCycle&&track.scrollLeft>desktopCycle)track.scrollLeft%=desktopCycle;
        while(track.children.length>total)track.lastElementChild.remove();
        if(track.children.length<total){
          const extra=document.createDocumentFragment();
          for(let i=track.children.length;i<total;i++)extra.append(buildCard(cards[i%count],true));
          track.append(extra);
        }
        for(let i=count;i<track.children.length;i++)track.children[i].hidden=!overflow;
      }
      prev.disabled=next.disabled=toggle.disabled=!overflow;
      prev.setAttribute("aria-label",tr("prev"));next.setAttribute("aria-label",tr("next"));
      toggle.textContent=tr(paused?"play":"pause");toggle.setAttribute("aria-pressed",String(paused));
    }
    function paint(list){
      cards=list;count=list.length;
      track.replaceChildren(...list.map(b=>buildCard(b,false)));
      if(!count){const p=document.createElement("p");p.className="hp-empty";p.dataset.hpt="empty";p.textContent=tr("empty");track.append(p);}
      track.scrollLeft=0;advanceAt=performance.now()+advanceDelay;controls();
    }
    function step(direction){
      const width=stepWidth();if(!width||!count)return;
      const index=Math.round(track.scrollLeft/width);
      const normalized=((index%count)+count)%count;
      if(index!==normalized)track.scrollTo({left:normalized*width,behavior:"instant"});
      const dest=normalized+direction;
      track.scrollTo({left:(dest<0?count-1:dest)*width,behavior:reduced.matches||dest<0?"instant":"smooth"});
    }
    const hold=()=>{holdUntil=performance.now()+3500;advanceAt=holdUntil+advanceDelay;};
    prev.addEventListener("click",()=>{hold();step(-1);});
    next.addEventListener("click",()=>{hold();step(1);});
    toggle.addEventListener("click",()=>{paused=!paused;holdUntil=0;advanceAt=performance.now()+advanceDelay;controls();});
    track.addEventListener("focusin",()=>focused=true);
    track.addEventListener("focusout",e=>{focused=track.contains(e.relatedTarget);hold();});
    track.addEventListener("pointerenter",e=>{hover=e.pointerType!=="touch";});
    track.addEventListener("pointerleave",()=>hover=false);
    track.addEventListener("touchstart",()=>{touch=true;hold();},{passive:true});
    for(const ev of ["touchend","touchcancel"])track.addEventListener(ev,()=>{touch=false;hold();},{passive:true});
    track.addEventListener("wheel",hold,{passive:true});track.addEventListener("keydown",hold);
    track.addEventListener("scroll",()=>{if(touch||performance.now()<holdUntil)hold();},{passive:true});
    reduced.addEventListener("change",e=>{if(e.matches){paused=true;controls();}});
    desktopRail.addEventListener("change",controls);
    new ResizeObserver(controls).observe(track);
    new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(track);
    function frame(now){
      const dt=lastFrame?Math.min(48,now-lastFrame):0;
      lastFrame=now;
      if(!visible||document.hidden||paused||hover||focused||touch||now<holdUntil||toggle.disabled){
        advanceAt=Math.max(advanceAt,now+advanceDelay);
        carry=0;
      }else if(desktopRail.matches&&!reduced.matches){
        const length=desktopCycle;
        carry+=dt*(section.dataset.hpRail==="new"?.023:.019);
        if(length>0&&carry>=1){
          const pixels=Math.floor(carry);carry-=pixels;
          track.scrollLeft=(track.scrollLeft+pixels)%length;
        }
      }else if(now>=advanceAt){
        step(1);advanceAt=now+advanceDelay;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);return {key:section.dataset.hpRail,paint,controls};
  });
  function translated(){
    document.querySelectorAll("[data-hpt]").forEach(el=>{const s=tr(el.dataset.hpt);if(s&&el.textContent!==s)el.textContent=s;});
    rails.forEach(r=>r.controls());
  }
  new MutationObserver(translated).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});translated();
  const rankController=new AbortController();
  const rankWait=setTimeout(()=>rankController.abort(),900);
  const featured=fetch("./home-featured.json",{signal:rankController.signal,cache:"no-cache",redirect:"error"})
    .then(r=>r.ok?r.text():"").then(raw=>raw&&raw.length<4096?readFeatured(JSON.parse(raw)):[]).catch(()=>[])
    .finally(()=>clearTimeout(rankWait));
  let renderRevision=0;
  function use(data,unavailable){
    const revision=++renderRevision;
    const rows=select(data);
    rails.find(r=>r.key==="new")?.paint(rows.new);
    if(unavailable)rails.find(r=>r.key==="picks")?.paint(rows.picks);
    else featured.then(ids=>{
      if(revision===renderRevision)rails.find(r=>r.key==="picks")?.paint(ids.length?select(data,ids).picks:rows.picks);
    });
    const status=document.getElementById("hp-unavailable");status.hidden=!unavailable;status.dataset.hpt="snapshot";status.textContent=tr("snapshot");
  }
  const started=performance.now();let shown=false;
  const poll=setInterval(()=>{
    if(typeof inventoryReady!=="undefined"&&inventoryReady&&Array.isArray(bikes)){use(bikes,false);clearInterval(poll);}
    else if(!shown&&performance.now()-started>2700){use([],true);shown=true;}
    else if(performance.now()-started>18000)clearInterval(poll);
  },100);
})();
