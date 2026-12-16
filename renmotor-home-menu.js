(() => {
  const header=document.querySelector('.ren-home-header');
  if(!header)return;
  const toggle=header.querySelector('#homeMenuToggle'), nav=header.querySelector('#homeSiteNav');
  const mobile=matchMedia('(max-width:650px)');
  const labels={zh:['展開選單','收起選單'],en:['Open menu','Close menu'],vi:['Mở menu','Đóng menu']};
  const refresh=()=>{const lang=document.documentElement.lang.split('-')[0];const words=labels[lang]||labels.zh;toggle.setAttribute('aria-label',words[Number(toggle.getAttribute('aria-expanded')==='true')]);};
  function set(open){
    header.classList.toggle('home-menu-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    refresh();
  }
  toggle.addEventListener('click',()=>set(toggle.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',e=>{if(e.target.closest('a')&&mobile.matches)set(false);});
  header.querySelector('.nav-actions').addEventListener('click',e=>{if(e.target.closest('#openFilters,#garageNav')&&mobile.matches)set(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&header.classList.contains('home-menu-open')){set(false);toggle.focus();}});
  mobile.addEventListener('change',()=>set(false));
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  set(false);
})();
