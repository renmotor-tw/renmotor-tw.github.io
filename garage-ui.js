(function(){'use strict';
window.RenGarageUI=function(d){
 const $=id=>document.getElementById(id),A=RenGarageList,E=d.escape;
 let storage=null;try{storage=window.localStorage}catch{}
 const list=A.create(storage),dialog=$('garageDialog');let tab='favorites',timer;
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 function button(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b}
 function liveRows(kind){return list.rows(kind,d.bikes(),d.ready()&&d.bikes().length>0)}
 function actionHtml(b,kind,cls){const k=A.key(b);if(!k)return '';const yes=list.has(kind,k),name=kind==='favorites'?(yes?'已收藏':'收藏'):(yes?'已加入比較':'加入比較');return '<button type="button" class="'+cls+'" data-garage-kind="'+kind+'" data-garage-key="'+E(k)+'" aria-label="'+name+'" aria-pressed="'+yes+'"><span aria-hidden="true">'+(kind==='favorites'?(yes?'♥':'♡'):'⚖')+'</span><span class="garage-action-text">'+name+'</span></button>'}
 function toast(s){const n=$('garageToast');n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{n.hidden=true},3000);if(dialog.open)$('garageNotice').textContent=s}
 function count(){const f=list.state.favorites.length,c=list.state.compare.length;for(const id of ['garageNavCount','garageTabFav'])$(id).textContent=f;for(const id of ['garageTabCompare','garageQuickCount'])$(id).textContent=c+'/'+A.LIMIT;$('garageQuickCompare').hidden=c===0}
 function syncButtons(){for(const b of document.querySelectorAll('[data-garage-kind]')){const k=b.dataset.garageKind,yes=list.has(k,b.dataset.garageKey),name=k==='favorites'?(yes?'已收藏':'收藏'):(yes?'已加入比較':'加入比較');b.setAttribute('aria-pressed',String(yes));b.setAttribute('aria-label',name);const label=b.querySelector('.garage-action-text');if(label&&label.dataset.garageLabel!==name){label.dataset.garageLabel=name;label.textContent=name}if(k==='favorites')b.firstElementChild.textContent=yes?'♥':'♡'}}
 function sync(){count();syncButtons();if(dialog.open)render()}
 function toggle(kind,b){const result=list.toggle(kind,b);if(result==='added')window.RenMotorOpsTracking?.vehicle(kind==='favorites'?'ren_favorite_add':'ren_compare_add',b);sync();if(result==='limit')toast(kind==='compare'?'最多比較 '+A.LIMIT+' 台，請先移除一台。':'收藏清單已達上限。');else if(result==='added')toast(kind==='compare'?'已加入比較':'已收藏');else if(result==='removed')toast(kind==='compare'?'已移除比較':'已取消收藏')}
 function rowName(r){return RenMotorStores.title(r.bike?.original_name||r.bike?.model||r.saved.name||'車款待確認')}
 function status(r){return r.status==='available'?'庫存清單中':r.status==='missing'?'目前未在庫存（可能已下架）':'庫存待確認'}
 function picture(r){const wrap=el('div','garage-picture'),url=d.image(r.bike?.image_url||r.saved.image);if(url){const img=el('img');img.src=url;img.alt=rowName(r);img.loading='lazy';img.addEventListener('error',()=>img.replaceWith(el('div','garage-no-image','暫無照片')));wrap.append(img)}else wrap.append(el('div','garage-no-image','暫無照片'));return wrap}
 function remove(kind,r){const b=button('×','garage-remove',()=>{list.remove(kind,r.saved.key);sync()});b.setAttribute('aria-label','移除車款');return b}
 function view(r){return button('查看車輛 ↗','garage-view',()=>{dialog.close();d.detail(r.bike.id)})}
 function card(r){const a=el('article','garage-saved'),pic=picture(r),body=el('div','garage-saved-body');pic.append(remove('favorites',r));body.append(el('small','garage-status '+r.status,status(r)),el('h3','',rowName(r)),el('p','garage-note',RenMotorStores.label(r.bike?.store||r.saved.store||'門市待確認')+' · #'+(r.bike?.stock_number||r.saved.stock||'—')),el('strong','garage-price',r.bike?d.money(r.bike.price):'價格待確認'));if(r.bike){body.append(view(r));const actions=el('div','garage-card-actions');actions.innerHTML=actionHtml(r.bike,'compare','garage-action');body.append(actions)}a.append(pic,body);return a}
 function warranty(b){return b?.warrantyStatus==='warranty'?'保固車':b?.warrantyStatus==='as-is'?'現況車':'待確認'}
 function comparePicture(r){
  const wrap=el('div','garage-picture garage-compare-picture');
  const fallback=el('div','garage-no-image','載入照片中…');
  const gallery=Array.isArray(r.bike?.image_urls)?r.bike.image_urls:[];
  const urls=[...new Set([r.bike?.image_url,...gallery,r.saved.image].map(src=>typeof src==='string'?d.image(src):'').filter(Boolean))];
  wrap.append(fallback);
  if(!urls.length){fallback.textContent='暫無照片';return wrap}
  const img=el('img');img.alt=rowName(r);img.loading='eager';img.hidden=true;
  let next=0;
  function loadNext(){
   if(next<urls.length)img.src=urls[next++];
   else {img.hidden=true;fallback.hidden=false;fallback.textContent='暫無照片'}
  }
  img.addEventListener('load',()=>{img.hidden=false;fallback.hidden=true});
  img.addEventListener('error',loadNext);
  wrap.append(img);loadNext();return wrap
 }
 function compare(rows){const outer=el('div','garage-table-scroll');outer.tabIndex=0;outer.setAttribute('aria-label','車輛比較表');const table=el('table','garage-table'),head=el('thead'),hr=el('tr'),label=el('th','','比較項目');label.scope='col';hr.append(label);
 for(const r of rows){const th=el('th');th.scope='col';const pic=comparePicture(r);pic.append(remove('compare',r));th.append(pic,el('strong','garage-table-name',rowName(r)),el('small','garage-status '+r.status,status(r)));if(r.bike)th.append(view(r));hr.append(th)}
 head.append(hr);table.append(head);
 const fields=[['售價',r=>r.bike?d.money(r.bike.price):'—'],['年份',r=>r.bike?.year??r.saved.year??'未提供'],['里程',r=>r.bike?.mileage||'未提供'],['保固類型',r=>warranty(r.bike)],['所在門市',r=>RenMotorStores.label(r.bike?.store||r.saved.store||'待確認')],['車輛編號',r=>r.bike?.stock_number||r.saved.stock||'未提供']];
 const body=el('tbody');for(const [title,get] of fields){const tr=el('tr'),th=el('th','',title);th.scope='row';tr.append(th);for(const r of rows)tr.append(el('td','',get(r)));body.append(tr)}table.append(body);outer.append(table);return outer}
 function render(){const rows=liveRows(tab),root=$('garageContent');for(const b of dialog.querySelectorAll('[data-garage-tab]'))b.setAttribute('aria-pressed',String(b.dataset.garageTab===tab));$('garageNotice').textContent=!list.persisted?'此瀏覽器無法儲存清單，關閉頁面後可能遺失。':tab==='compare'?'最多比較 '+A.LIMIT+' 台車；未在最新庫存的車款不會列入 LINE 詢問。':'收藏可保留車款，未在最新庫存的車會保留紀錄。';const clear=$('garageClearAll');clear.textContent=tab==='favorites'?'一鍵清除收藏':'一鍵清除比較';clear.disabled=!rows.length;root.replaceChildren();
 if(!rows.length){const empty=el('div','garage-empty');empty.append(el('strong','',tab==='favorites'?'還沒有收藏車款':'還沒有比較車款'),el('p','','回到車庫，點選車卡上的收藏或加入比較。'));root.append(empty)}else if(tab==='compare'){root.append(compare(rows),el('p','garage-note','手機可左右滑動比較。未提供的規格請向門市確認。'))}else{const grid=el('div','garage-saved-grid');for(const r of rows)grid.append(card(r));root.append(grid)}
 $('garageLine').hidden=tab!=='compare'||!rows.some(r=>r.status==='available');syncButtons()}
 function open(kind){tab=kind;count();if(!dialog.open){$('garageContent').replaceChildren();dialog.showModal()}render()}
 function inquiry(rows){const message=['您好，我是從阿人車庫看到以下車款，想比較並詢問車況及庫存。',...rows.map((r,i)=>{const b=r.bike,url=d.url(b);return ['第 '+(i+1)+' 台','車款：'+(b.original_name||b.model),'門市：'+RenMotorStores.label(b.store),'車輛編號：#'+(b.stock_number||'未提供'),'售價：'+d.money(b.price),...(url?['車輛連結：'+url]:[])].join('\n')}),'來源：阿人車庫-業務阿人介紹'].join('\n\n');return window.RenMotorOpsTracking?.appendSource(message)??message}
 function capture(e){const b=e.target.closest('[data-garage-kind]');if(!b)return;e.preventDefault();e.stopPropagation();const bike=d.bikes().find(v=>A.key(v)===b.dataset.garageKey);if(bike)toggle(b.dataset.garageKind,bike)}
 for(const id of ['cards','modalContent','garageContent'])$(id).addEventListener('click',capture,true);
 $('garageNav').onclick=()=>open('favorites');$('garageQuickCompare').onclick=()=>open('compare');$('garageClose').onclick=$('garageBack').onclick=()=>dialog.close();
 for(const b of dialog.querySelectorAll('[data-garage-tab]'))b.onclick=()=>{tab=b.dataset.garageTab;render()};
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 $('garageClearAll').onclick=()=>{const kind=tab;if(!list.state[kind].length)return;list.clear(kind);sync();toast(kind==='favorites'?'已清除全部收藏':'已清除全部比較')};
 $('garageLine').onclick=()=>{const rows=liveRows('compare').filter(r=>r.status==='available');if(!rows.length)return;const message=inquiry(rows);dialog.close();d.line(message,$('garageNav'))};
 window.addEventListener('storage',e=>{if(e.key===A.KEY||e.key===null){list.reload();sync()}});
 count();
 return {sync,actionHtml};
};
})();