(function(){'use strict';
const C=window.RenMotorOpsCore;if(!C)return;const enabled=location.origin==='https://renmotor-tw.github.io';const campaignEnds={discount_20270120:'2027-01-20',gift_20270131:'2027-01-31'};
function emit(name,params){if(!enabled||typeof window.gtag!=='function')return;window.gtag('event',name,{send_to:'G-HZRLCDXY6P',...params})}
function currentSource(){try{const q=new URL(location.href),explicit=q.searchParams.get('utm_source');let v=explicit?C.channel(explicit):null;if(!v&&document.referrer){const ref=new URL(document.referrer);if(ref.origin!==location.origin)v=C.channel(ref.hostname)}if(v&&v!=='unknown'){try{sessionStorage.setItem('renmotor:ops:source',JSON.stringify({v,at:Date.now()}))}catch{}return v}try{const stored=JSON.parse(sessionStorage.getItem('renmotor:ops:source')||'null');if(stored&&C.channels.includes(stored.v)&&Date.now()-stored.at<1800000)return stored.v}catch{}return 'unknown'}catch{return 'unknown'}}
const source=currentSource();
function appendSource(message,campaign){return String(message)+(source!=='unknown'?'\n導流來源：'+C.labels[source]:'')+(C.campaigns.includes(campaign)?'\n活動識別：'+campaign:'')}
function choice(kind,value){if(C.allowed[kind]?.includes(value))emit('ren_filter_choice',{selection_kind:kind,selection_value:value})}
function vehicle(name,b){if(!['ren_favorite_add','ren_compare_add'].includes(name)||!b||typeof b.model!=='string'||!b.model)return;emit(name,{vehicle_model:b.model.slice(0,100),vehicle_store:String(b.store||'').slice(0,80),vehicle_stock_number:String(b.stock_number||'').slice(0,30)})}
function campaign(name,id){if(!['ren_campaign_exposure','ren_campaign_click'].includes(name)||!C.campaigns.includes(id)||Date.now()>=Date.parse(campaignEnds[id]+'T00:00:00+08:00')+86400000)return;emit(name,{campaign_id:id})}
function bindCampaigns(){
  if(!enabled)return;
  const seen=new Set();
  if(typeof IntersectionObserver==='function'){
    const observer=new IntersectionObserver(entries=>{
      for(const x of entries){
        const id=x.target.dataset.opsBanner;
        if(x.isIntersecting&&x.intersectionRatio>=.5&&!document.hidden&&!seen.has(id)){
          seen.add(id);
          campaign('ren_campaign_exposure',id);
        }
      }
    },{threshold:.5});
    for(const bar of document.querySelectorAll('[data-ops-banner]'))observer.observe(bar);
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('a[data-ops-campaign]');
    if(button&&button.getAttribute('aria-disabled')!=='true')campaign('ren_campaign_click',button.dataset.opsCampaign);
  },true);
}
window.RenMotorOpsTracking={appendSource,choice,vehicle,campaign,bindCampaigns};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindCampaigns,{once:true});else bindCampaigns();})();