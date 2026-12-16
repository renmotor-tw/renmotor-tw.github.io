(()=>{"use strict";
 if(location.pathname.endsWith('/smart-fit.html')){
   const dest=new URL('./',location.href);
   dest.search=location.search;
   dest.hash=location.hash||'#quickFind';
   location.replace(dest.href);return;
 }
 const fold=document.getElementById("fitFold"),summary=document.getElementById("fitFoldSummary");
 if(!fold||!summary)return;
 const locale={
   zh:["阿人智慧選車","展開選車","收起選車","依用途和預算找車，身高可以不填。"],
   en:["RenMotor smart finder","Expand","Collapse","Choose a purpose and budget. Height is optional."],
   vi:["Chọn xe cùng RenMotor","Mở bộ lọc","Thu gọn","Chọn nhu cầu và ngân sách. Không bắt buộc nhập chiều cao."]
 };
 function lang(){const key=document.documentElement.lang.toLowerCase().split("-")[0];["fitFoldTitle","fitFoldExpand","fitFoldCollapse","fitFoldIntro"].forEach((id,i)=>{document.getElementById(id).textContent=(locale[key]||locale.zh)[i]});}
 function direct(){if(location.hash==="#quickFind")fold.open=true;}
 document.querySelectorAll('a[href="#quickFind"]').forEach(a=>a.addEventListener("click",()=>{fold.open=true;}));
 window.addEventListener("hashchange",direct);
 new MutationObserver(lang).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 lang();direct();
})();
