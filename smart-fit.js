const analyticsId = 'G-HZRLCDXY6P';
const analyticsEnabled = window.location.origin === 'https://renmotor-tw.github.io';
if (analyticsEnabled) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', analyticsId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${analyticsId}`;
  document.head.appendChild(tag);
}

function trackVehicleEvent(event, bike) {
  if (!analyticsEnabled) return;
  window.gtag('event', event, {
    send_to: analyticsId,
    vehicle_id: bike.productId || bike.stock_number,
    vehicle_stock_number: bike.stock_number,
    vehicle_model: bike.model.slice(0, 100),
    vehicle_store: bike.store
  });
}

const PAGE_SIZE = 50;
const VEHICLE_HASH_PREFIX = '#vehicle/';
let bikes = [];
let previewPurpose='',previewBudget='';
let riderFit={band:'',preference:''},fitGroup='all';
const fitBandLabels={"":"不限身高","le150":"150 cm 以下","151-155":"151–155 cm","156-160":"156–160 cm","161-165":"161–165 cm","166-170":"166–170 cm","171-175":"171–175 cm","176-180":"176–180 cm","ge181":"181 cm 以上"},fitPreferenceLabels={"":"不限","flat":"希望雙腳平踩","slight":"可接受微踮腳","light":"輕巧好牽","space":"腿部空間寬敞"};
const previewPurposeNames={commute:'日常通勤',sport:'運動操控',tour:'舒適跑旅',two:'雙載實用',manual:'街車／仿賽'};
const previewBudgetNames={under:'未滿 3 萬','30to40':'3–4 萬','40to50':'4–5 萬','50to60':'5–6 萬','60to80':'6–8 萬',high:'8 萬以上'};
const previewBudgetRanges={under:[0,30000],'30to40':[30000,40000],'40to50':[40000,50000],'50to60':[50000,60000],'60to80':[60000,80000],high:[80000,Infinity]};
// V4.2.1: load independently versioned knowledge, no model is guessed when unavailable.
let knowledgeIndex=null;
async function loadKnowledge(){
 try{const r=await fetch('./assets/vehicle-knowledge/catalog.txt',{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);knowledgeIndex=RenMotorKnowledge.build(await r.json())}catch(error){console.warn('Knowledge catalog unavailable',error)}
}
function purposeScores(b){return knowledgeIndex?knowledgeIndex.score(b):{}}
function fitActive(){return Boolean(riderFit.band||riderFit.preference)}
function readFit(){}
function resetFit(){riderFit={band:'',preference:''};fitGroup='all'}
function fitAssessment(b){return RenRiderFit.classify(b,riderFit)}
function fitHint(group){
 const lang=document.documentElement.lang.toLowerCase().split('-')[0];
 const text={
 zh:{purpose:'符合所選用途',priority:'可優先到店試坐',consider:'可列入考慮，建議到店試坐',caution:'先到店確認騎乘感受',unknown:'身形資料待確認，建議到店試坐',default:'建議到店試坐確認騎乘感受'},
 en:{purpose:'Matches your riding needs',priority:'Shortlisted for an in-store tryout',consider:'Worth an in-store tryout',caution:'Check fit in person first',unknown:'Fit not verified; try it in store',default:'Try it in store to check fit'},
 vi:{purpose:'Phù hợp nhu cầu đã chọn',priority:'Ưu tiên thử xe tại cửa hàng',consider:'Có thể cân nhắc, nên thử tại cửa hàng',caution:'Nên kiểm tra độ phù hợp tại cửa hàng',unknown:'Chưa xác minh độ phù hợp, nên thử xe',default:'Nên thử xe tại cửa hàng'}
 };
 return (text[lang]||text.zh)[group]||text.zh.default;
}
function fitBadge(b){
 const group=fitActive()?fitAssessment(b).group:previewPurpose?'purpose':'';
 return group?'<div class="fit-badge fit-'+group+'">'+escapeHTML(fitHint(group))+'</div>':'';
}
function knowledgeDetail(b){
 const info=knowledgeIndex?knowledgeIndex.research(b):{family:null,exact:null},family=info.family,exact=info.exact;
 const purposes=family?Object.keys(previewPurposeNames).map(p=>[p,knowledgeIndex.recommendation(b,p)]).filter(([,r])=>r.level>0).sort((a,b)=>b[1].level-a[1].level):[];
 const chips=purposes.map(([p])=>'<span class="knowledge-chip">'+escapeHTML(previewPurposeNames[p])+'</span>').join('');
 const reasons=exact?purposes.filter(([,r])=>r.status==='reference'&&r.reason).slice(0,2).map(([,r])=>'<li>'+escapeHTML(r.reason)+'</li>').join(''):'';
 const fitText=fitHint(fitActive()?fitAssessment(b).group:'default');
 return '<section class="vehicle-knowledge compact-advice"><h3>💡 阿人選車建議</h3>'+(chips?'<div class="advice-label">適合用途（車系參考）</div><div class="knowledge-chips">'+chips+'</div>':'<p>歡迎洽詢適合的騎乘用途。</p>')+(reasons?'<div class="advice-label">選車重點</div><ul class="knowledge-reasons">'+reasons+'</ul>':'')+'<div class="advice-fit"><div class="advice-label">📏 身形適配</div>'+'<p>'+escapeHTML(fitText)+'</p><p>男女皆可，依個人身形評估。</p></div><p class="knowledge-disclaimer">車系建議與參考規格不代表實車配備；落腳及操控因人而異，請現場試坐確認。</p></section>';
}
function purposeTags(b){return Object.keys(purposeScores(b))}
function purposeScore(b,purpose){return purposeScores(b)[purpose]||0}
function previewMatches(b,purpose=previewPurpose,budget=previewBudget){
 const p=b.price, purposeMatch=!purpose||purposeTags(b).includes(purpose);
 const range=previewBudgetRanges[budget];
 const budgetMatch=!budget||Boolean(range&&Number.isFinite(p)&&p>0&&p>=range[0]&&p<range[1]);
 return purposeMatch&&budgetMatch;
}
let currentPage = 1;
let inventoryReady = false;
let offersOnly = false;
const $ = id => document.getElementById(id);
const LINE_URL = $('lineAddFriend').href;
const LINE_ID = new URL(LINE_URL).pathname.split('/').at(-1);
const LINE_INQUIRY = '您好，我是從阿人車庫看到這台車，想詢問車輛資訊。';
const LINE_CONTACT_MESSAGE = [
  '您好，我是從外部網站-阿人車庫搜尋看見您們的線上車庫！',
  '在麻煩您們介紹及建議我車輛的部分😊'
].join('\n');

function createVehicleInquiryMessage(b, vehicleUrl) {
  const store = String(b.store || '門市待確認').trim() || '門市待確認';
  const prefix = `【${store}】`;
  const originalName = String(b.original_name || b.model || '車款待確認').trim();
  let name = originalName.startsWith(prefix) ? originalName.slice(prefix.length).trim() : originalName;
  const stockNumber = String(b.stock_number || '').trim().replace(/^[#＃]\s*/, '');
  const hasStockNumber = [...name.matchAll(/[#＃]\s*([A-Za-z0-9_-]+)/g)]
    .some(match => match[1] === stockNumber);
  if (stockNumber && !hasStockNumber) name += ` #${stockNumber}`;

  return [
    LINE_INQUIRY,
    ...(vehicleUrl ? [vehicleUrl] : []),
    '',
    `車款：${name}`,
    `門市：${store}`,
    '來源：阿人車庫-業務阿人介紹'
  ].join('\n');
}

function createLineChatUrl(message) {
  const encodedMessage = encodeURIComponent(message).replace(/[!'()*]/g, char =>
    '%' + char.charCodeAt(0).toString(16).toUpperCase()
  );
  return `https://line.me/R/oaMessage/${LINE_ID}/?${encodedMessage}`;
}

const money = n => Number.isFinite(Number(n)) && n !== null ? "NT$ " + Number(n).toLocaleString("zh-TW") : "價格請洽詢";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function marketplaceUrl(value, origin) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.origin === origin && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}
const imageUrl = value => marketplaceUrl(value, 'https://cdn.store-assets.com');
function vehicleProductUrl(value) {
  const source = marketplaceUrl(value, 'https://shop.2motor.tw');
  if (!source) return '';
  const url = new URL(source);
  const product = url.pathname.match(/\/products\/[^/]+\/?$/);
  return product ? new URL(product[0], url.origin).href : '';
}
function decodeVehicleSlug(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return '';
  }
}
function vehicleHash(bike) {
  return bike.slug ? VEHICLE_HASH_PREFIX + encodeURIComponent(bike.slug) : '';
}
// Warranty verified against the original listings. Explicit as-is notices still take priority.
const confirmedWarrantyProducts = new Set([
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2023-%E4%B8%89%E9%99%BDsym-%E6%9B%BC%E5%B7%B4mmbcu-158-%E7%A2%9F%E7%85%9E-abs-tcs-2356',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2024-%E5%B1%B1%E8%91%89yamaha-mt-15-%E7%A2%9F%E7%85%9E-abs-6008',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2023-%E4%B8%89%E9%99%BDsym-%E9%87%8E%E7%8B%BC125-%E7%A2%9F%E7%85%9E-2176',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2023-%E4%B8%89%E9%99%BDsym-fiddle-125-%E7%A2%9F%E7%85%9E-1355',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2025-%E5%85%89%E9%99%BDkymco-%E5%A4%A7%E5%9C%B0%E5%90%8D%E6%B5%81125-%E9%BC%93%E7%85%9E-7319',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2025-%E4%B8%89%E9%99%BDstm-jet-sl-158-%E7%A2%9F%E7%85%9E-abs-tcs-5388',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2023-%E5%B1%B1%E8%91%89yamaha-mt-15-%E7%A2%9F%E7%85%9E-abs-8019',
  'https://shop.2motor.tw/products/-%E9%AB%98%E9%9B%84%E5%BA%97-2025-%E9%88%B4%E6%9C%A8suzuki-new-nex-125-%E7%A2%9F%E7%85%9E-3666',
  'https://shop.2motor.tw/products/2025-%E4%B8%89%E9%99%BDsym-mmbcu-158-%E5%B0%8F%E6%94%B9%E6%AC%BE-%E9%9D%9E%E9%9B%BB%E9%A9%85%E7%89%88%E6%9C%AC-9903',
]);
const brandLabels = new Map([...$('brandFilter').options].map(option => [option.value, option.text]));
const filterIds = ['search', 'storeFilter', 'brandFilter', 'categoryFilter', 'warrantyFilter', 'sortFilter'];
const filterForm = $('filterForm');
const filterDrawer = $('filterDrawer');
const filterToggle = $('openFilters');
const inventoryCategoryButtons = new Map(
  [...document.querySelectorAll('button[data-inventory-category]')]
    .map(button => [button.dataset.inventoryCategory, button])
);
const inventoryCategoryView = $('inventoryCategoryView');
const inventoryCategoryCopy = {
  warranty: { title: '保固車款', note: '含引擎與消耗品保固，期限依購車條款。' },
  'as-is': { title: '現況車款', note: '依現況售出，無售後保固。' },
  offers: { title: '優惠車款' }
};
const warrantyIcon = inventoryCategoryButtons.get('warranty').querySelector('svg').outerHTML;
const asIsIcon = inventoryCategoryButtons.get('as-is').querySelector('svg').outerHTML;
const readFilters = () => Object.fromEntries(filterIds.map(id => [id, $(id).value.trim()]));
const defaultFilters = readFilters();
let activeFilters = { ...defaultFilters };
function vehicleCategories(bike, brand, model) {
  if (Array.isArray(bike.categories) && bike.categories.length) return bike.categories;
  const groups = [];
  const cc = bike.cc;
  if (brand === 'GOGORO' || /\b(?:EC-?0[25]|EMOVING|IONEX|UR1|AI-?[134])\b|電動車/i.test(model)) {
    groups.push('electric');
  } else if (Number.isFinite(cc) && cc > 0) {
    groups.push(cc <= 50 ? 'green-50' : cc <= 125 ? 'up-to-125' : cc <= 150 ? '126-150' : cc < 250 ? '151-249' : 'heavy');
  }
  if (brand === 'VESPA') groups.push('vespa');
  return groups;
}
function setOptions(id, values, defaultLabel) {
  const el = $(id), old = el.value;
  el.replaceChildren(new Option(defaultLabel, ''));
  values.filter(Boolean).sort((a,b)=>a.localeCompare(b,'zh-Hant')).forEach(v => el.add(new Option(v,v)));
  if ([...el.options].some(o=>o.value===old)) el.value=old;
}
function updateFilters() {
  const stores = [...new Set(bikes.map(b => b.store))];
  setOptions('storeFilter', stores, '全部門市');
  updateStoreKeywords(stores);
}
function normalizeSearchText(text) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}
const storeCities = ['新北', '台南', '新竹', '桃園', '花蓮', '台中', '高雄'];
let storeKeywords = new Map();

function normalizeStoreText(text) {
  return normalizeSearchText(text).replace(/臺/g, '台');
}

function updateStoreKeywords(stores) {
  const keywords = new Map();
  for (const store of stores) {
    const name = normalizeStoreText(store);
    const city = storeCities.find(city => name.includes(city));
    const shortName = name.replace(/店$/, '');
    const branch = city && shortName.startsWith(city) ? shortName.slice(city.length) : '';
    for (const keyword of [name, shortName, city, branch, branch && branch + '店']) {
      if (!keyword || keyword === '門市待確認') continue;
      if (!keywords.has(keyword)) keywords.set(keyword, new Set());
      keywords.get(keyword).add(store);
    }
  }
  storeKeywords = new Map([...keywords].sort(([a], [b]) => b.length - a.length));
}

function createVehicleSearch(query) {
  const search = normalizeSearchText(query);
  const storeSearch = normalizeStoreText(query);
  for (const [keyword, stores] of storeKeywords) {
    if (!storeSearch.startsWith(keyword)) continue;
    const modelSearch = createModelSearch(search.slice(keyword.length).trim());
    return bike => stores.has(bike.store) && modelSearch(bike);
  }
  return createModelSearch(normalizeSearchText(query));
}

function createModelSearch(search) {
  const modelAndStock = search.match(/^([^#]+?)\s*#\s*([a-z0-9_-]+)$/);
  if (modelAndStock) {
    const matchesModel = createModelSearch(modelAndStock[1]);
    const stockNumber = modelAndStock[2];
    return bike => bike.stock_number.toLowerCase() === stockNumber && matchesModel(bike);
  }

  const modelCode = search.replace(/[\s\p{Pd}\u2212]/gu, '');
  if (!/^[a-z]+\d[a-z0-9]*$/.test(modelCode)) {
    return bike => bike.searchText.includes(search);
  }

  const separator = '[\\s\\p{Pd}\\u2212]*';
  let modelPattern = modelCode.match(/[a-z]|\d+/g).join(separator);
  if (/^r15(?:v4m?|mv4)$/.test(modelCode)) {
    // The inventory uses both R15M V4 and R15 V4M for the M trim.
    const version = `v${separator}4(?!\\d)`;
    const trims = [`m${separator}${version}`, `${version}${separator}m`];
    if (modelCode === 'r15v4') trims.push(version);
    modelPattern = `r${separator}15${separator}(?:${trims.join('|')})`;
  }

  // A model code starts at a word boundary, and its number cannot be a prefix of another number.
  const pattern = new RegExp(`(?:^|[^a-z0-9])${modelPattern}(?!\\d)`, 'u');
  return bike => pattern.test(bike.modelSearchText);
}
function filtered() {
  const matchesSearch = createVehicleSearch(activeFilters.search);
  const {storeFilter: store, brandFilter: brand, categoryFilter: category, sortFilter: sort} = activeFilters;
  const result = bikes.filter(b =>
    matchesSearch(b) && previewMatches(b) &&
    (!store || b.store === store) &&
    (!brand || b.brand === brand) &&
    (!category || b.categories.includes(category))
  );
  if(sort==='low')result.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
  if(sort==='high')result.sort((a,b)=>(b.price??-1)-(a.price??-1));
  if((previewPurpose||fitActive())&&sort==='newest')result.sort((a,b)=>(fitActive()?(fitAssessment(b).rank||0)-(fitAssessment(a).rank||0):0)||(previewPurpose?purposeScore(b,previewPurpose)-purposeScore(a,previewPurpose):0)||(Number.isFinite(b.sourcePublishedAt)?b.sourcePublishedAt:0)-(Number.isFinite(a.sourcePublishedAt)?a.sourcePublishedAt:0));
  return result;
}
function selectedInventoryCategory() {
  return offersOnly ? 'offers' : activeFilters.warrantyFilter;
}
function render(reset=false) {
  if(reset) currentPage=1;
  const matches = filtered();
  const warranty = activeFilters.warrantyFilter;
  const categoryResults = {
    warranty: matches.filter(bike => bike.warrantyStatus === 'warranty'),
    'as-is': matches.filter(bike => bike.warrantyStatus === 'as-is'),
    offers: matches.filter(bike => bike.isOffer && (!offersOnly || !warranty || bike.warrantyStatus === warranty))
  };
  const selected = selectedInventoryCategory();
  const baseResult = categoryResults[selected] ?? matches;
  const fitBuckets={priority:[],consider:[],caution:[],unknown:[]};
  if(fitActive())for(const b of baseResult)fitBuckets[fitAssessment(b).group].push(b);
  const result=fitActive()&&fitGroup!=='all'?fitBuckets[fitGroup==='recommended'?'priority':fitGroup]:baseResult;
  $('fitGroups').hidden=!fitActive();
  for(const [k,id] of [['priority','fitCountPriority'],['consider','fitCountConsider'],['caution','fitCountCaution'],['unknown','fitCountUnknown']])$(id).textContent=fitBuckets[k].length;
  for(const btn of document.querySelectorAll('[data-fit-group]'))btn.setAttribute('aria-pressed',String(btn.dataset.fitGroup===fitGroup));
  $('fitCountLabel').textContent=fitActive()&&fitGroup!=='all'?'台在這個分類':'台符合目前條件';
  const totalPages = Math.max(1, Math.ceil(result.length / PAGE_SIZE));
  currentPage=Math.min(currentPage,totalPages);
  const pageBikes=result.slice((currentPage-1)*PAGE_SIZE,currentPage*PAGE_SIZE);
  for (const [category, button] of inventoryCategoryButtons) {
    const pressed = category === selected;
    button.setAttribute('aria-pressed', String(pressed));
    button.querySelector('.inventory-stat-count').textContent = categoryResults[category].length;
    button.querySelector('.inventory-stat-action').textContent = pressed ? '已選取' : '查看車款';
  }
  const categoryCopy = inventoryCategoryCopy[selected];
  inventoryCategoryView.hidden = !categoryCopy;
  inventoryCategoryView.dataset.inventoryCategory = selected;
  $('inventoryCategoryTitle').textContent = categoryCopy?.title ?? '';
  const note = $('inventoryCategoryNote');
  note.textContent = categoryCopy?.note ?? '';
  note.hidden = !categoryCopy?.note;
  $('resultCount').textContent = result.length;
  $('pageInfo').textContent = `第 ${result.length ? currentPage : 0} / ${result.length ? totalPages : 0} 頁`;
  $('empty').hidden = result.length > 0;
  $('empty').textContent = fitActive() ? '此推薦分類暫無車款，請切換其他分類或調整條件。' : categoryCopy
    ? `目前沒有符合條件的${categoryCopy.title}。`
    : '沒有符合條件的車款，試試調整搜尋條件。';
  $('cards').innerHTML=pageBikes.map(b=>{
    const image=imageUrl(b.image_url);
    const img=image?`<img src="${escapeHTML(image)}" alt="${escapeHTML(b.model)} 車輛照片" loading="lazy">`:'<div class="no-image">暫無照片</div>';
    return `<article class="bike-card" data-id="${escapeHTML(b.id)}">
    <div class="bike-img">${img}${vehicleBadge(b)}</div>
    <div class="card-body"><div class="store-name">${escapeHTML(b.store||'門市待確認')}</div><div class="card-title">${escapeHTML(b.original_name||b.model)}</div>
    <div class="specs"><span>${b.year??'年份未提供'} 年</span><span>編號 ${escapeHTML(b.stock_number||'未提供')}</span></div>
    ${fitBadge(b)}<div class="price-row"><div class="price">${money(b.price)}</div><button type="button" class="garage-detail-link" aria-label="查看 ${escapeHTML(b.model)}">查看車輛 ↗</button></div><div class="garage-card-actions">${garageUI.actionHtml(b,'favorites','garage-action')}${garageUI.actionHtml(b,'compare','garage-action')}</div></div></article>`;
  }).join('');
  $('cards').querySelectorAll('.bike-card').forEach(el=>el.addEventListener('click',()=>openDetail(el.dataset.id)));
  garageUI.sync();
  renderPages(totalPages,result.length);
  previewUpdate(result.length);
  $('fitStatus').textContent=fitActive()?(fitBuckets.priority.length?'全部結果仍保留資料待確認的車款，可以用分類縮小範圍。':'目前沒有優先試坐候選，仍可瀏覽全部結果。'):' ';
}
function renderPages(total,count) {
  const holder=$('pagination');holder.replaceChildren();if(count<=PAGE_SIZE)return;
  function btn(label,page,disabled=false,active=false) {
    const el=document.createElement('button');el.textContent=label;el.disabled=disabled;el.className=active?'active':'';
    el.addEventListener('click',()=>{currentPage=page;render();$('inventory').scrollIntoView();});holder.appendChild(el);
  }
  btn('上一頁',currentPage-1,currentPage===1);
  const candidates=new Set([1,total,currentPage-2,currentPage-1,currentPage,currentPage+1,currentPage+2]);
  let prev=0;
  [...candidates].filter(n=>n>=1&&n<=total).sort((a,b)=>a-b).forEach(n=>{if(n-prev>1){const s=document.createElement('span');s.textContent='…';holder.appendChild(s)}btn(String(n),n,false,n===currentPage);prev=n});
  btn('下一頁',currentPage+1,currentPage===total);
}
function vehiclePreviewButton(className, preview, label) {
  return `<button type="button" class="vehicle-preview-trigger ${className}" data-vehicle-preview="${preview}" aria-expanded="false" aria-controls="vehiclePreview">${label}</button>`;
}
function vehicleBadge(bike, interactive = false) {
  if (!bike.warrantyStatus) return '';
  const asIs = bike.warrantyStatus === 'as-is';
  const className = asIs ? 'vehicle-badge as-is' : 'vehicle-badge';
  const label = `${asIs ? asIsIcon : warrantyIcon} ${asIs ? '現況車款' : '保固車款'}`;
  if (interactive) return vehiclePreviewButton(className, asIs ? 'asIsPreview' : 'warrantyPreview', label);
  return `<span class="${className}">${label}</span>`;
}

const modal = $('modal');
const modalBox = modal.querySelector('.modal-box');
const vehiclePreview = $('vehiclePreview');
const previewBackdrop = $('vehiclePreviewBackdrop');
const previewBody = $('vehiclePreviewBody');
const previewClose = $('closeVehiclePreview');
let modalOpener;
let activeVehicle;
let activePreview = null;
let previewCloseTimer;

function closeVehiclePreview(restoreFocus = false) {
  window.clearTimeout(previewCloseTimer);
  if (!activePreview) return false;
  const { trigger } = activePreview;
  activePreview = null;
  trigger.setAttribute('aria-expanded', 'false');
  vehiclePreview.hidden = true;
  previewBackdrop.hidden = true;
  if (restoreFocus) trigger.focus({ preventScroll: true });
  return true;
}
function positionVehiclePreview() {
  if (!activePreview || activePreview.centered) return;
  const { left, top, bottom } = activePreview.trigger.getBoundingClientRect();
  const box = modalBox.getBoundingClientRect();
  if (bottom <= box.top || top >= box.bottom) {
    closeVehiclePreview();
    return;
  }
  const edge = 12;
  const { clientWidth, clientHeight } = document.documentElement;
  const below = clientHeight - bottom - edge;
  const above = top - edge;
  vehiclePreview.style.removeProperty('--preview-room');
  const showBelow = below >= vehiclePreview.offsetHeight || below >= above;
  vehiclePreview.style.setProperty('--preview-left', `${Math.max(edge, Math.min(left, clientWidth - vehiclePreview.offsetWidth - edge))}px`);
  vehiclePreview.style.setProperty('--preview-top', showBelow ? `${bottom}px` : 'auto');
  vehiclePreview.style.setProperty('--preview-bottom', showBelow ? 'auto' : `${clientHeight - top}px`);
  vehiclePreview.style.setProperty('--preview-room', `${showBelow ? below : above}px`);
}
function showVehiclePreview(trigger, pinned = false, centered = false) {
  window.clearTimeout(previewCloseTimer);
  if (!pinned && activePreview?.pinned) return;
  const sameTrigger = activePreview?.trigger === trigger;
  if (sameTrigger) {
    if (!pinned) return;
    if (activePreview.pinned) {
      closeVehiclePreview(true);
      return;
    }
  } else {
    closeVehiclePreview();
    const template = $(trigger.dataset.vehiclePreview);
    $('vehiclePreviewTitle').textContent = template.dataset.heading;
    previewBody.replaceChildren(template.content.cloneNode(true));
    vehiclePreview.dataset.kind = template.id;
  }
  activePreview = { trigger, pinned, centered };
  trigger.setAttribute('aria-expanded', 'true');
  vehiclePreview.classList.toggle('is-anchored', !centered);
  previewBackdrop.hidden = !centered;
  vehiclePreview.hidden = false;
  if (centered) vehiclePreview.style.removeProperty('--preview-room');
  if (!sameTrigger) previewBody.scrollTop = 0;
  positionVehiclePreview();
  if (pinned) previewClose.focus({ preventScroll: true });
}
function scheduleVehiclePreviewClose(event) {
  if (event.pointerType !== 'mouse' || !activePreview || activePreview.pinned) return;
  window.clearTimeout(previewCloseTimer);
  previewCloseTimer = window.setTimeout(() => {
    if (!activePreview?.trigger.matches(':hover') && !vehiclePreview.matches(':hover') &&
        !vehiclePreview.contains(document.activeElement)) closeVehiclePreview();
  }, 180);
}
function setupVehiclePreviewTriggers() {
  for (const trigger of $('modalContent').querySelectorAll('[data-vehicle-preview]')) {
    trigger.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showVehiclePreview(trigger);
    });
    trigger.addEventListener('pointerleave', scheduleVehiclePreviewClose);
    trigger.addEventListener('click', event => {
      const centered = event.pointerType === 'touch' || event.pointerType === 'pen' ||
        (event.pointerType !== 'mouse' && window.matchMedia('(pointer: coarse)').matches);
      showVehiclePreview(trigger, true, centered);
    });
  }
}

previewClose.addEventListener('click', () => closeVehiclePreview(true));
previewBackdrop.addEventListener('click', () => closeVehiclePreview(true));
vehiclePreview.addEventListener('pointerenter', () => window.clearTimeout(previewCloseTimer));
vehiclePreview.addEventListener('pointerleave', scheduleVehiclePreviewClose);
modalBox.addEventListener('scroll', positionVehiclePreview);
window.addEventListener('resize', positionVehiclePreview);

function setupGallery(photos, model) {
  if (photos.length < 2) return;
  const gallery = $('modalContent').querySelector('.vehicle-gallery');
  const stage = gallery.querySelector('.gallery-stage');
  const thumbs = [...gallery.querySelectorAll('[data-photo]')];
  let index = 0;
  const toggle = gallery.querySelector('.gallery-thumbs-toggle');
  function scrollSelectedThumb() {
    const thumb = thumbs[index];
    const strip = thumb.parentElement;
    if (!strip.clientWidth) return;
    if (thumb.offsetLeft < strip.scrollLeft) strip.scrollLeft = thumb.offsetLeft;
    if (thumb.offsetLeft + thumb.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = thumb.offsetLeft + thumb.offsetWidth - strip.clientWidth;
    }
  }
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? '收起縮圖' : `查看全部 ${photos.length} 張`;
    gallery.classList.toggle('show-gallery-thumbs', expanded);
    if (expanded) scrollSelectedThumb();
  });
  function show(next) {
    index = (next + photos.length) % photos.length;
    const photo = document.createElement('img');
    photo.src = photos[index];
    photo.alt = `${model} 第 ${index + 1} 張照片`;
    stage.querySelector('.gallery-image').replaceChildren(photo);
    gallery.querySelector('.gallery-count').textContent = `${index + 1} / ${photos.length}`;
    thumbs.forEach((thumb, i) => thumb.setAttribute('aria-pressed', i === index));
    scrollSelectedThumb();
  }
  thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => show(i)));
  gallery.querySelector('.gallery-prev').addEventListener('click', () => show(index - 1));
  gallery.querySelector('.gallery-next').addEventListener('click', () => show(index + 1));
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });
}
const contactLineUrl = createLineChatUrl(LINE_CONTACT_MESSAGE);
for (const link of document.querySelectorAll('[data-line-contact]')) {
  lineInquiry.bind(link, { url: contactLineUrl, message: LINE_CONTACT_MESSAGE });
}

function openDetail(id) {
  const bike = bikes.find(vehicle => vehicle.id === id);
  if (!bike || activeVehicle === bike) return;
  const hash = vehicleHash(bike);
  if (hash) {
    if (window.location.hash.startsWith(VEHICLE_HASH_PREFIX)) {
      history.replaceState(history.state, '', hash);
    } else {
      history.pushState({ renmotorVehicle: true }, '', hash);
    }
  }
  showVehicleDetail(bike);
}

const vehicleDateFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'
});

function vehicleDateCell(label, timestamp) {
  if (!Number.isFinite(timestamp)) return '';
  const date = new Date(timestamp);
  return `<div class="detail-cell"><small>${label}</small><strong><time datetime="${date.toISOString()}">${vehicleDateFormat.format(date)}</time></strong></div>`;
}

function showVehicleDetail(b, opener = document.activeElement) {
  closeVehiclePreview();
  lineInquiry.close();
  if (!activeVehicle) modalOpener = opener;
  activeVehicle = b;
  const vehicleName = b.original_name || b.model;
  const hash = vehicleHash(b);
  const vehicleUrl = hash ? new URL(hash, 'https://renmotor-tw.github.io/').href : '';
  const lineMessage = createVehicleInquiryMessage(b, vehicleUrl);
  const lineChatUrl = createLineChatUrl(lineMessage);
  const photos = [...new Set(b.image_urls.map(imageUrl).filter(Boolean))];
  const cover = imageUrl(b.image_url);
  if (!photos.length && cover) photos.push(cover);
  const controls = photos.length > 1 ? `
    <button type="button" class="gallery-prev" aria-label="上一張照片">‹</button>
    <button type="button" class="gallery-next" aria-label="下一張照片">›</button>
    <span class="gallery-count" aria-live="polite">1 / ${photos.length}</span>
    <button type="button" class="gallery-thumbs-toggle" aria-controls="vehiclePhotoThumbs" aria-expanded="false">查看全部 ${photos.length} 張</button>` : '';
  const thumbnails = photos.length > 1 ? `<div class="gallery-thumbs" id="vehiclePhotoThumbs">${photos.map((url, i) =>
    `<button type="button" data-photo="${i}" aria-label="查看第 ${i + 1} 張照片" aria-pressed="${i === 0}"><img src="${escapeHTML(url)}" alt="" loading="lazy"></button>`).join('')}</div>` : '';
  $('modalContent').innerHTML=`<section class="vehicle-gallery" aria-label="車輛照片">
    <div class="gallery-stage"><div class="gallery-image">${photos.length ? `<img src="${escapeHTML(photos[0])}" alt="${escapeHTML(b.model)} 第 1 張照片">` : '<div class="no-image">暫無照片</div>'}</div>${controls}</div>
    ${thumbnails}
  </section>
  <div class="modal-info"><div class="eyebrow">${escapeHTML(b.store||'門市待確認')}</div><h2 id="modalTitle">${escapeHTML(vehicleName)}</h2>
  <div class="vehicle-preview-actions">
    ${vehicleBadge(b, true)}
    ${vehiclePreviewButton('contract-trigger services-preview-trigger', 'servicesPreview', '<svg class="services-trigger-icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2.4c1.35 1.05 2.82 1.6 4.5 1.72v3.05c0 2.17-1.55 4.15-4.5 5.74-2.95-1.59-4.5-3.57-4.5-5.74V4.12c1.68-.12 3.15-.67 4.5-1.72Z" fill="#5de99a" stroke="#17261d" stroke-width="1.15"/><path d="m11.95 7.65 1.35 1.35 2.65-2.85" fill="none" stroke="#17261d" stroke-width="1.2"/><path d="M5.2 15.35 7.5 14.2c.85-.42 1.67-.45 2.64-.12l4.3 1.4c.72.23 1.13.72 1.13 1.48l4.27-2.2a1.6 1.6 0 0 1 1.6 2.74l-5.36 3.14a3.65 3.65 0 0 1-2.67.48L5.2 19.5Z" fill="#eac69c" stroke="#332b23" stroke-width="1.18"/><path d="m10.55 17.44 3.37.71c.83.17 1.47-.29 1.64-1.19" fill="none" stroke="#332b23" stroke-width="1.05"/><path d="M2.1 14.45h3.1v6.7H2.1z" fill="#91c9fb" stroke="#253343" stroke-width="1.17"/></svg> 保障服務')}
    ${vehiclePreviewButton('contract-trigger', 'contractPreview', '<span aria-hidden="true">📜</span> 定型化契約預覽')}
  </div>
  <div class="price">${money(b.price)}</div><div class="garage-card-actions">${garageUI.actionHtml(b,'favorites','garage-action')}${garageUI.actionHtml(b,'compare','garage-action')}</div>
  <div class="detail-grid">
    <div class="detail-cell"><small>年份</small><strong>${b.year??'未提供'}</strong></div>
    <div class="detail-cell"><small>車輛編號</small><strong>${escapeHTML(b.stock_number||'未提供')}</strong></div>
    <div class="detail-cell"><small>門市</small><strong>${escapeHTML(b.store||'待確認')}</strong></div>
    <div class="detail-cell"><small>里程</small><strong>${escapeHTML(b.mileage || '未提供')}</strong></div>
    ${vehicleDateCell('官方上架時間', b.sourcePublishedAt)}
    ${b.sourceUpdatedAt === b.sourcePublishedAt ? '' : vehicleDateCell('官方更新時間', b.sourceUpdatedAt)}
  </div>
  ${knowledgeDetail(b)}
  </div>
  <section class="vehicle-contact" aria-labelledby="vehicleContactTitle">
    <h3 id="vehicleContactTitle">看中這台車了嗎？</h3>
    <p>透過阿人車庫找到喜歡的車款後，歡迎使用貳輪嶼官方 LINE 進行諮詢，我們將協助您確認車輛資訊、安排賞車及後續購車事宜。</p>
    <button class="line-btn line-action" id="openVehicleLineDialog" type="button" aria-haspopup="dialog" aria-controls="vehicleLineDialog">透過貳輪嶼官方 LINE 詢問</button>
    <p class="vehicle-contact-note">※ 點擊後將導向貳輪嶼全公司官方 LINE，建議提供車輛名稱或截圖，並告知客服『從阿人車庫 RenMotor_ 看到此車』。</p>
  </section>`;
  modal.classList.add('open');
  setupGallery(photos, b.model);
  setupVehiclePreviewTriggers();
  $('openVehicleLineDialog').addEventListener('click', event => {
    closeVehiclePreview();
    lineInquiry.open({
      url: lineChatUrl,
      message: lineMessage,
      profileUrl: LINE_URL,
      opener: event.currentTarget,
      title: '透過貳輪嶼官方 LINE 詢問這台車'
    });
    trackVehicleEvent('line_inquiry_click', b);
  });
  document.body.classList.add('modal-lock');
  modalBox.scrollTop = 0;
  $('closeModal').focus({ preventScroll: true });
  if(previewRecordView(b))trackVehicleEvent('vehicle_detail_view', b);
}
function dismissVehicleDetail() {
  if (!activeVehicle) return;
  closeVehiclePreview();
  lineInquiry.close();
  modal.classList.remove('open');
  document.body.classList.remove('modal-lock');
  modalOpener?.focus({ preventScroll: true });
  modalOpener = null;
  activeVehicle = null;
}

function closeModal() {
  if (!activeVehicle) return;
  dismissVehicleDetail();
  if (!window.location.hash.startsWith(VEHICLE_HASH_PREFIX)) return;
  if (history.state?.renmotorVehicle && history.length > 1) {
    history.back();
  } else {
    history.replaceState(null, '', '#inventory');
    $('inventory').scrollIntoView();
  }
}

function syncVehicleDetail() {
  if (!inventoryReady) return;
  const hash = window.location.hash;
  if (!hash.startsWith(VEHICLE_HASH_PREFIX)) {
    dismissVehicleDetail();
    return;
  }
  const slug = decodeVehicleSlug(hash.slice(VEHICLE_HASH_PREFIX.length));
  const bike = slug && bikes.find(vehicle => vehicle.slug === slug);
  if (!bike) {
    dismissVehicleDetail();
    history.replaceState(null, '', '#inventory');
    $('syncStatus').textContent = '這台車目前不在車庫，可能已售出或下架。';
    $('inventory').scrollIntoView();
    return;
  }
  if (activeVehicle === bike) return;
  const openedFromList = history.state?.renmotorVehicle;
  if (!openedFromList && !activeVehicle) $('inventory').scrollIntoView();
  showVehicleDetail(bike, openedFromList ? document.activeElement : filterToggle);
}
function showMissingImage(event) {
  if (!(event.target instanceof HTMLImageElement)) return;
  const empty = document.createElement('div');
  empty.className = 'no-image';
  empty.textContent = '暫無照片';
  event.target.replaceWith(empty);
}
$('cards').addEventListener('error', showMissingImage, true);
$('modalContent').addEventListener('error', showMissingImage, true);
$('closeModal').addEventListener('click',closeModal);
modal.addEventListener('click', event => {
  if (event.target.closest('#vehiclePreview, [data-vehicle-preview]')) return;
  if (!closeVehiclePreview() && event.target === modal) closeModal();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !modal.classList.contains('open') || lineInquiry.isOpen()) return;
  if (closeVehiclePreview(true)) event.preventDefault();
  else closeModal();
});
window.addEventListener('hashchange', syncVehicleDetail);

function refreshInventory() {
  const hasFilters = filterIds.some(id => activeFilters[id] !== defaultFilters[id]);
  filterToggle.classList.toggle('has-filters', hasFilters);
  filterToggle.setAttribute('aria-label', hasFilters ? '篩選車款，已套用條件' : '篩選車款');
  render(true);
  $('inventory').scrollIntoView();
}
function setInventoryCategory(category) {
  offersOnly = category === 'offers';
  activeFilters.warrantyFilter = offersOnly ? '' : category;
  refreshInventory();
}
for (const [category, button] of inventoryCategoryButtons) {
  button.addEventListener('click', () => {
    if (category === selectedInventoryCategory()) {
      setInventoryCategory(category === 'offers' ? activeFilters.warrantyFilter : '');
    } else {
      setInventoryCategory(category);
    }
  });
}
$('clearInventoryCategory').addEventListener('click', () => {
  const button = inventoryCategoryButtons.get(selectedInventoryCategory());
  setInventoryCategory('');
  button?.focus({ preventScroll: true });
});
filterToggle.addEventListener('click', () => {
  for (const id of filterIds) $(id).value = activeFilters[id];
  filterDrawer.showModal();
  filterToggle.setAttribute('aria-expanded', 'true');
});
$('closeFilters').addEventListener('click', () => filterDrawer.close());
$('search').addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  filterDrawer.close();
});
filterDrawer.addEventListener('click', event => {
  if (event.target === filterDrawer && event.clientX < filterDrawer.getBoundingClientRect().left) filterDrawer.close();
});
filterDrawer.addEventListener('close', () => {
  filterToggle.setAttribute('aria-expanded', 'false');
  filterToggle.focus({ preventScroll: true });
});
filterForm.addEventListener('submit', event => {
  event.preventDefault();
  filterDrawer.close();
  activeFilters = readFilters();
  refreshInventory();
});
$('resetBtn').addEventListener('click', () => {
  filterForm.reset();
  previewPurpose=''; previewBudget=''; resetFit(); previewUpdate();
  offersOnly = false;
  activeFilters = readFilters();
  refreshInventory();
});
function inventoryBrand(value, name, model) {
  const raw = String(value || '').normalize('NFKC').trim().toUpperCase();
  const listing = (name + ' ' + model).normalize('NFKC');
  if (/GOGORO|睿能/i.test(listing)) return 'GOGORO';
  const brandAliases = [
    ['KTM', /^KTM$/u, /(?:^|[^A-Z0-9])KTM(?=$|[^A-Z])/i],
    ['BRIXTON', /^(?:BRIXTON(?:\s*布里克斯頓)?|布里克斯頓)$/u, /布里克斯頓|(?:^|[^A-Z0-9])BRIXTON(?=$|[^A-Z])/i],
    ['APRILIA', /^(?:APRILIA(?:\s*(?:艾普利亞|阿普利亞))?|艾普利亞|阿普利亞)$/u, /艾普利亞|阿普利亞|(?:^|[^A-Z0-9])APRILIA(?=$|[^A-Z0-9])/i],
    ['LAMBRETTA', /^(?:LAMBRETTA(?:\s*蘭美達)?|蘭美達)$/u, /蘭美達|(?:^|[^A-Z0-9])LAMBRETTA(?=$|[^A-Z])/i],
    ['CFMOTO', /^(?:CF[\s-]*MOTO(?:\s*春風)?|春風)$/u, /春風|(?:^|[^A-Z0-9])CF[\s-]*MOTO(?=$|[^A-Z])/i],
  ];
  for (const [key, alias, listingAlias] of brandAliases) {
    if (alias.test(raw) || (!raw || raw === '其他') && listingAlias.test(listing)) return key;
  }
  return raw || '其他';
}
let previewInventoryLoading=false,previewLastLoad=0;
async function loadVehicles(refresh=false) {
  if(previewInventoryLoading)return;
  previewInventoryLoading=true;
  try {
    await loadKnowledge();
    const response=await fetch('./vehicles.json?ts='+Date.now(),{cache:'no-store'});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const data=await response.json();
    if(!Array.isArray(data))throw new Error('資料格式錯誤');
    bikes = data.map((b, i) => {
      const model = String(b.model || '');
      const name = String(b.original_name || model);
      const store = String(b.store || '門市待確認');
      const stockNumber = String(b.stock_number || '');
      const brand = inventoryBrand(b.brand, name, model);
      const asIs = b.as_is === true || `${name} ${model} ${b.description || ''}`.includes('現況');
      const price = Number.isFinite(b.price) ? b.price : null;
      const reducedPrice = price > 0 && [b.compare_at_price, b.previous_price]
        .some(reference => Number.isFinite(reference) && reference > price);
      const productUrl = vehicleProductUrl(b.source_url);
      const slug = productUrl ? decodeVehicleSlug(new URL(productUrl).pathname.replace(/\/$/, '').split('/').at(-1)) : '';
      const hasWarranty = b.warranty === true || confirmedWarrantyProducts.has(productUrl.replace(/\/$/, ''));
      let mileage = typeof b.mileage === 'string' ? b.mileage.trim() : '';
      if (!mileage && Number.isSafeInteger(b.km) && b.km >= 0) {
        mileage = `約 ${b.km.toLocaleString('zh-TW')} 公里`;
      }
      return {
        id: String(b.source_url || i),
        productId: /^\d+$/.test(String(b.source_product_id||''))?String(b.source_product_id):'',
        store, brand, model, original_name: name, stock_number: stockNumber,
        year: Number.isInteger(b.year) ? b.year : null,
        price,
        sourcePublishedAt: typeof b.source_published_at === 'string' ? Date.parse(b.source_published_at) : NaN,
        sourceUpdatedAt: typeof b.source_updated_at === 'string' ? Date.parse(b.source_updated_at) : NaN,
        isOffer: reducedPrice || /優惠|降價|特價/.test(name),
        mileage,
        slug,
        image_url: String(b.image_url || ''),
        image_urls: Array.isArray(b.image_urls) ? b.image_urls : [],
        categories: vehicleCategories(b, brand, model),
        warrantyStatus: asIs ? 'as-is' : hasWarranty ? 'warranty' : '',
        searchText: normalizeSearchText([name, model, stockNumber, brandLabels.get(brand) || brand, store].join(' ')),
        modelSearchText: normalizeSearchText(`${name} | ${model}`)
      };
    });
    const updated = $('inventoryUpdated');
    const modified = response.headers.get('Last-Modified') || updated.dateTime;
    const timestamp = modified ? Date.parse(modified) : NaN;
    if (Number.isFinite(timestamp)) {
      const date = new Date(timestamp);
      updated.dateTime = date.toISOString();
      updated.textContent = new Intl.DateTimeFormat('zh-TW', {
        timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).format(date);
    }
    previewLastLoad=Date.now();
    inventoryReady=true;
    updateFilters();render(!refresh); previewFeatured();
    const summary=$('previewKnowledgeSummary');if(summary){if(knowledgeIndex){const a=knowledgeIndex.audit(bikes);summary.textContent=a.matched+' / '+a.total;}else summary.textContent='—';}
    $('syncStatus').textContent=`已載入 ${bikes.length} 筆公開商品資料。資料為定期更新，非即時庫存。`;
    inventoryReady = true;
    for (const button of inventoryCategoryButtons.values()) button.disabled = false;
    if(!refresh)syncVehicleDetail();
  } catch(error) {
    if(refresh&&inventoryReady){$('syncStatus').textContent='更新暫時失敗，保留上次庫存資料。';return;}
    $('syncStatus').textContent='目前無法讀取車庫資料，請確認 vehicles.json 已上傳及自動同步流程正常。';
    $('empty').hidden = false;
    $('empty').textContent = '車庫資料尚未準備完成。';
    console.error('RenMotor load error:',error);
  } finally {previewInventoryLoading=false;}
}
const garageUI=window.RenGarageUI({
  bikes:()=>bikes,ready:()=>inventoryReady,escape:escapeHTML,image:imageUrl,money,
  detail:openDetail,url:b=>vehicleHash(b)?'https://renmotor-tw.github.io/'+vehicleHash(b):'',
  line:(message,opener)=>{dismissVehicleDetail();lineInquiry.open({
    url:createLineChatUrl(message),message,profileUrl:LINE_URL,opener,title:'透過官方 LINE 詢問選取車款'
  });}
});
const fitGarageCap=document.querySelector('#garageNav .fit-garage-label');
function fitGarageLang(){
  const lang=document.documentElement.lang.toLowerCase().split('-')[0];
  const label=({en:'Saved / Compare',vi:'Lưu / So sánh'})[lang]||'收藏｜比較';
  fitGarageCap.textContent=label;document.getElementById('garageNav').setAttribute('aria-label',label);
}
new MutationObserver(fitGarageLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
fitGarageLang();
$('pageSize').textContent = PAGE_SIZE;

function previewTrack(event,params={}){
 if(analyticsEnabled&&typeof window.gtag==='function')window.gtag('event',event,{send_to:analyticsId,...params});
}
function previewMessage(){
 const purpose=previewPurposeNames[previewPurpose]||'尚未決定',budget=previewBudgetNames[previewBudget]||'尚未決定';
 return ['您好，我是從阿人車庫的智慧選車看到車款，想請教選車建議。','主要用途：'+purpose,'購車預算：'+budget,...(riderFit.band?['身高：'+fitBandLabels[riderFit.band]]:[]),...(riderFit.preference?['騎乘偏好：'+fitPreferenceLabels[riderFit.preference]]:[]),...(activeFilters.search?['搜尋車款：'+activeFilters.search]:[]),...(activeFilters.storeFilter?['希望門市：'+activeFilters.storeFilter]:[]),'來源：阿人車庫-業務阿人介紹'].join('\n');
}
function previewUpdate(n){
 for(const b of document.querySelectorAll('[data-purpose]'))b.setAttribute('aria-pressed',String(b.dataset.purpose===previewPurpose));
 for(const b of document.querySelectorAll('[data-budget]'))b.setAttribute('aria-pressed',String(b.dataset.budget===previewBudget));
 for(const b of document.querySelectorAll('[data-height-band]'))b.setAttribute('aria-pressed',String(b.dataset.heightBand===riderFit.band));
 for(const b of document.querySelectorAll('[data-ride-fit]'))b.setAttribute('aria-pressed',String(b.dataset.rideFit===riderFit.preference));
 $('previewSelectedPurpose').textContent=previewPurposeNames[previewPurpose]||'不限用途';
 $('previewSelectedBudget').textContent=previewBudgetNames[previewBudget]||'不限預算';
 if(typeof n==='number')$('previewMatchesCount').textContent=n;
 $('previewNoResults').hidden=fitActive()||!(inventoryReady&&Number($('previewMatchesCount').textContent)===0);
 const labels=[previewPurposeNames[previewPurpose],previewBudgetNames[previewBudget],...(riderFit.band?[fitBandLabels[riderFit.band]]:[]),...(riderFit.preference?[fitPreferenceLabels[riderFit.preference]]:[]),activeFilters.search,activeFilters.storeFilter,activeFilters.brandFilter,activeFilters.categoryFilter&&$('categoryFilter').querySelector('option[value="'+CSS.escape(activeFilters.categoryFilter)+'"]')?.textContent,activeFilters.warrantyFilter&&inventoryCategoryCopy[activeFilters.warrantyFilter]?.title,offersOnly?'優惠車款':''].filter(Boolean);
 const hasFilters=Boolean(previewPurpose||previewBudget||fitActive()||offersOnly||filterIds.some(id=>activeFilters[id]!==defaultFilters[id]));
 filterToggle.classList.toggle('has-filters',hasFilters);
 filterToggle.setAttribute('aria-label',hasFilters?'篩選車款，已套用條件':'篩選車款');
 $('previewActiveWrap').hidden=!labels.length;
 $('previewActiveLabels').textContent=labels.join(' · ');
 $('previewSearch').value=activeFilters.search;
 $('previewLine').href=createLineChatUrl(previewMessage());
}
// Preview ONLY: browser-local rolling 7-day detail views. No GA4 or company traffic imported.
const previewViewKey='renmotor:homepage-preview:views:v2';
const previewWeek=7*86400000,previewCooldown=30*60000;
let previewViews={};
try{const saved=JSON.parse(localStorage.getItem(previewViewKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))previewViews=saved}catch{}
function previewRecordView(b){
 const key=b.id,now=Date.now(),old=Array.isArray(previewViews[key])?previewViews[key].filter(t=>Number.isFinite(t)&&t<=now&&t>now-previewWeek):[];
 if(old.length&&now-Math.max(...old)<previewCooldown)return false;
 previewViews[key]=[...old,now];
 for(const k of Object.keys(previewViews)){const a=Array.isArray(previewViews[k])?previewViews[k].filter(t=>Number.isFinite(t)&&t<=now&&t>now-previewWeek):[];if(a.length)previewViews[k]=a;else delete previewViews[k]}
 try{localStorage.setItem(previewViewKey,JSON.stringify(previewViews))}catch{}
 previewFeatured();return true;
}
function previewViewCount(b,now=Date.now()){return (Array.isArray(previewViews[b.id])?previewViews[b.id]:[]).filter(t=>Number.isFinite(t)&&t<=now&&t>now-previewWeek).length}
function previewNewest(list){return [...list].sort((a,b)=>(Number.isFinite(b.sourcePublishedAt)?b.sourcePublishedAt:-Infinity)-(Number.isFinite(a.sourcePublishedAt)?a.sourcePublishedAt:-Infinity))}
// Optional read-only aggregate snapshot; preview does not collect production GA4 events.
// No real ranking is shown unless the snapshot has a recent, valid own-site source.
let previewGlobalViews=null;
function readPopularitySnapshot(data,now=Date.now()){
 if(!data||data.source!=='renmotor-own-ga4'||data.windowDays!==7||!Array.isArray(data.vehicles))return null;
 const time=Date.parse(data.generatedAt);
 if(!Number.isFinite(time)||time>now+60000||now-time>3*86400000)return null;
 const map=new Map();
 for(const row of data.vehicles){const id=String(row.productId||''),count=row.views;if(/^\d+$/.test(id)&&Number.isSafeInteger(count)&&count>0)map.set(id,(map.get(id)||0)+count)}
 return map.size?map:null;
}
async function previewLoadPopularity(){
 try{const r=await fetch('./homepage-preview-popularity.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);previewGlobalViews=readPopularitySnapshot(await r.json())}catch{previewGlobalViews=null}
 if(inventoryReady)previewFeatured();
}
function previewPopularityCount(){return 0;}
const featureFailed=new Set();
function previewFeatureLists(photos,viewCount){
 const latest=photos.slice(0,10);
 const ranked=photos.filter(b=>viewCount(b)>0).sort((a,b)=>viewCount(b)-viewCount(a));
 const latestIds=new Set(latest.map(b=>b.id)),rankedIds=new Set(ranked.map(b=>b.id));
 // Prefer different inventory for fallback, but genuine local popularity takes precedence.
 const fallback=[...photos.filter(b=>!rankedIds.has(b.id)&&!latestIds.has(b.id)),...photos.filter(b=>!rankedIds.has(b.id)&&latestIds.has(b.id))];
 return {latest,popular:[...ranked,...fallback].slice(0,10)};
}
function makePreviewCarousel(mode){
 const el=name=>$(name+'-'+mode),root=el('previewCarousel'),img=el('previewHeroImage');
 let list=[],index=0,timer=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,hover=false,focus=false,touchX=null,touchY=null;
 const title=mode==='latest'?'最新上架':'阿人精選';
 function show(){
  const b=list[index];
  el('previewPrev').disabled=el('previewNext').disabled=list.length<2;
  if(!b){img.hidden=true;img.onerror=null;el('previewHeroName').textContent='目前無可展示車款';el('previewHeroStore').textContent='';el('previewHeroPrice').textContent='';el('previewHeroDetail').disabled=true;el('previewSlideCount').textContent='0 / 0';el('previewFeatureTag').textContent='暫無車款';return}
  img.onerror=()=>{if(!featureFailed.has(b.id)){featureFailed.add(b.id);previewFeatured()}};
  img.hidden=false;img.alt=b.model+' 實車照片';img.src=imageUrl(b.image_url);
  el('previewHeroStore').textContent=b.store+' · '+(b.year?b.year+' 年':'年份未提供');
  el('previewHeroName').textContent=b.model;el('previewHeroPrice').textContent=money(b.price);
  el('previewHeroDetail').disabled=false;el('previewHeroDetail').onclick=()=>openDetail(b.id);
  el('previewFeatureTag').textContent=mode==='latest'?'最新上架 · 實車展示':previewPopularityCount(b)>0?(previewGlobalViews?'近期人氣車款':'本機人氣測試'):'新上架車款補足';
  el('previewSlideCount').textContent=(index+1)+' / '+list.length;
 }
 function schedule(){clearTimeout(timer);if(!paused&&!hover&&!focus&&list.length>1)timer=setTimeout(()=>{if(!document.hidden&&!document.querySelector('dialog[open],#modal.open'))step(1);else schedule()},6000)}
 function step(n){if(list.length<2)return;index=(index+n+list.length)%list.length;show();schedule()}
 function pauseLabel(){el('previewPause').textContent=paused?'播放':'暫停';el('previewPause').setAttribute('aria-label',(paused?'播放':'暫停')+title+'輪播')}
 el('previewPrev').onclick=()=>step(-1);el('previewNext').onclick=()=>step(1);
 el('previewPause').onclick=()=>{paused=!paused;pauseLabel();schedule()};pauseLabel();
 root.addEventListener('mouseenter',()=>{hover=true;schedule()});root.addEventListener('mouseleave',()=>{hover=false;schedule()});
 root.addEventListener('focusin',()=>{focus=true;schedule()});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focus=false;schedule()}});
 root.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY},{passive:true});
 root.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;touchX=touchY=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))step(dx<0?1:-1)},{passive:true});
 root.addEventListener('touchcancel',()=>{touchX=touchY=null},{passive:true});
 return {setList(next){const current=list[index]?.id;list=next;index=Math.max(0,list.findIndex(b=>b.id===current));el('previewFeatureInfo').textContent=mode==='latest'?'依官方上架時間排序 · 最多 10 台':previewGlobalViews?'近 7 日阿人車庫瀏覽排行，不足以新車補足':list.some(b=>previewViewCount(b)>0)?'預覽：本機近 7 日查看紀錄，最新車款補足':'全站人氣尚未串接 · 以其他新上架車款補足';show();schedule()}};
}
const previewCarousels={latest:{setList(){}},popular:{setList(){}}};
function previewFeatured(){
 const photos=previewNewest(bikes.filter(b=>imageUrl(b.image_url)&&!featureFailed.has(b.id)));
 const lists=previewFeatureLists(photos,previewPopularityCount);
 previewCarousels.latest.setList(lists.latest);previewCarousels.popular.setList(lists.popular);
}
for(const b of document.querySelectorAll('[data-purpose]'))b.addEventListener('click',()=>{previewPurpose=b.dataset.purpose;previewTrack('finder_purpose_select',{purpose:previewPurpose||'all'});render(true)});
for(const b of document.querySelectorAll('[data-budget]'))b.addEventListener('click',()=>{previewBudget=b.dataset.budget;previewTrack('finder_budget_select',{budget:previewBudget||'all'});render(true)});
$('previewApply').onclick=()=>{readFit();previewTrack('finder_results_view',{purpose:previewPurpose||'all',budget:previewBudget||'all'});render(true);$('inventory').scrollIntoView()};
function previewResetAll(scroll=true){previewPurpose='';previewBudget='';resetFit();filterForm.reset();activeFilters=readFilters();offersOnly=false;if(scroll)refreshInventory();else render(true)}
for(const b of document.querySelectorAll('[data-height-band]'))b.onclick=()=>{riderFit.band=b.dataset.heightBand;fitGroup='all';render(true)};
for(const b of document.querySelectorAll('[data-ride-fit]'))b.onclick=()=>{riderFit.preference=b.dataset.rideFit;fitGroup='all';render(true)};
for(const b of document.querySelectorAll('[data-fit-group]'))b.onclick=()=>{fitGroup=b.dataset.fitGroup;render(true);$('inventory').scrollIntoView()};
$('previewReset').onclick=()=>previewResetAll(false);
$('previewClearAll').onclick=()=>previewResetAll();
$('previewBrowseAll').onclick=()=>previewResetAll(false);
$('previewRelaxBudget').onclick=()=>{previewBudget='';render(true)};
function previewSearchNow(){const q=$('previewSearch').value.trim();previewResetAll(false);$('search').value=q;activeFilters=readFilters();previewTrack('finder_quick_search',{has_query:Boolean(q)});refreshInventory()}
$('previewSearchBtn').onclick=previewSearchNow;
$('previewSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();previewSearchNow()}});
$('previewLine').addEventListener('click',e=>{
 previewTrack('finder_line_click',{purpose:previewPurpose||'all',budget:previewBudget||'all'});
 const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(mobile||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();lineInquiry.open({url:createLineChatUrl(previewMessage()),message:previewMessage(),profileUrl:LINE_URL,opener:$('previewLine')});
});
$('previewMenu').onclick=()=>{const open=$('previewMenu').getAttribute('aria-expanded')!=='true';$('previewMenu').setAttribute('aria-expanded',String(open));document.querySelector('.navlinks').classList.toggle('preview-nav-open',open)};
document.querySelector('.navlinks').addEventListener('click',()=>{$('previewMenu').setAttribute('aria-expanded','false');document.querySelector('.navlinks').classList.remove('preview-nav-open')});
previewUpdate();

loadVehicles();
// Refresh public inventory only while visible and not interacting with a modal.
setInterval(()=>{if(inventoryReady&&!document.hidden&&!document.querySelector('dialog[open],#modal.open')&&Date.now()-previewLastLoad>=15*60000){loadVehicles(true)}},60000);
document.addEventListener('visibilitychange',()=>{if(inventoryReady&&!document.hidden&&!document.querySelector('dialog[open],#modal.open')&&Date.now()-previewLastLoad>=15*60000){loadVehicles(true)}});

;
(() => {
  // 活動設定：endsOn 是台灣時間的最後一天。
  const campaigns = [
    {
      title: '限時購車優惠',
      discount: 2000,
      passphrase: '戴蒙0120',
      endsOn: '2027-01-20'
    },
    {
      title: '限時購車贈慢慢騎手機支架',
      bannerTitle: '限時購車贈好禮',
      gift: '慢慢騎手機支架',
      model: '麋路三代 SD-ML3',
      passphrase: 'BOX1110',
      endsOn: '2027-01-31',
      rules: '加入指定官方 LINE，輸入指定通關密語，購車時出示 LINE 對話紀錄即可核對贈品。亦可出示紙箱合作影片截圖或說出折扣碼 BOX1110，符合其一即可。每台車贈送一支慢慢騎手機支架（麋路三代）SD-ML3。'
    }
  ];
  const originalBanner = document.getElementById('purchaseCampaign');
  const originalDialog = document.getElementById('purchaseCampaignDialog');
  if (!originalBanner || !originalDialog) return;

  // 先複製未初始化的原版型，保留各自獨立的 LINE、QR Code 與複製按鈕。
  const giftBanner = originalBanner.cloneNode(true);
  const giftDialog = originalDialog.cloneNode(true);
  for (const root of [giftBanner, giftDialog]) {
    for (const el of [root, ...root.querySelectorAll('[id]')]) {
      el.id += '-box';
    }
    for (const el of [root, ...root.querySelectorAll('[for], [aria-controls], [aria-labelledby], [aria-describedby]')]) {
      for (const attr of ['for', 'aria-controls', 'aria-labelledby', 'aria-describedby']) {
        if (el.hasAttribute(attr)) {
          el.setAttribute(attr, el.getAttribute(attr).split(/\s+/).map(id => id + '-box').join(' '));
        }
      }
    }
  }
  // Preview: spacing is controlled by the compact promotion panel stylesheet.
  originalBanner.after(giftBanner);
  originalDialog.after(giftDialog);

  // 共用活動注意事項：有活動才顯示，僅剩一項時不再顯示二選一提醒。
  const campaignNotice = document.createElement('div');
  campaignNotice.className = 'purchase-campaign';
  campaignNotice.id = 'purchaseCampaignNotice';
  campaignNotice.hidden = true;
  const noticeText = document.createElement('p');
  noticeText.className = 'preview-promotion-notice';
  const purchaseOnly = document.createElement('span');
  purchaseOnly.className = 'preview-promotion-purchase-only';
  const exclusive = document.createElement('strong');
  exclusive.className = 'preview-promotion-exclusive';
  exclusive.textContent = '・兩項優惠不能同時使用，一台車選其中一項！！';
  noticeText.append(purchaseOnly, exclusive);
  campaignNotice.append(noticeText);
  giftBanner.after(campaignNotice);

  // 首頁共用活動總覽：桌機左右並排，手機上下排列。
  const overview = document.createElement('dialog');
  overview.id = 'purchaseCampaignOverview';
  overview.className = 'purchase-dialog purchase-overview';
  overview.setAttribute('aria-labelledby', 'purchaseOverviewTitle');
  overview.innerHTML = `
    <div class="purchase-dialog-inner">
      <div class="purchase-dialog-heading">
        <h2 id="purchaseOverviewTitle">限時購車活動</h2>
        <button type="button" class="purchase-dialog-close" aria-label="關閉活動" autofocus>×</button>
      </div>
      <p class="purchase-dialog-subtitle">兩大限時好康，選擇最適合你的購車優惠！</p>
      <div class="purchase-overview-grid"></div>
      <div class="purchase-overview-notice">
        <span></span>
        <strong>・兩項優惠不能同時使用，一台車選其中一項！！</strong>
      </div>
      <div class="purchase-dialog-actions purchase-overview-actions">
        <a class="purchase-browse" href="#inventory">先逛逛車輛</a>
      </div>
      <p class="purchase-dialog-note">本活動由貳輪嶼提供，依活動規範辦理。</p>
    </div>`;
  giftDialog.after(overview);
  const overviewGrid = overview.querySelector('.purchase-overview-grid');
  const overviewCards = campaigns.map((campaign, i) => {
    const card = document.createElement('article');
    card.className = 'purchase-overview-card';
    const isGift = Boolean(campaign.gift);
    const message = `阿人車庫看見，我要參加${campaign.title}活動：${campaign.passphrase}`;
    const url = createLineChatUrl(message);
    const qrUrl = new URL('./', location.href);
    qrUrl.searchParams.set('purchase-line', campaign.endsOn);
    qrUrl.searchParams.set('openExternalBrowser', '1');
    card.innerHTML = `
      <h3>${isGift ? '限時購車贈好禮' : '限時購車優惠'}</h3>
      <div class="purchase-overview-benefit">
        <strong class="${isGift ? 'purchase-overview-gift' : ''}">${isGift ? campaign.gift : 'NT$ ' + campaign.discount.toLocaleString('zh-TW')}</strong>
        <span>${isGift ? campaign.model + '｜每台車贈一支' : '購車現折'}</span>
        <time datetime="${campaign.endsOn}">活動至 ${campaign.endsOn.replaceAll('-', '/')}</time>
      </div>
      <div class="purchase-code">
        <div><label for="purchaseOverviewCode-${i}">LINE 通關密語</label><input id="purchaseOverviewCode-${i}" readonly spellcheck="false" value="${campaign.passphrase}"></div>
        <button type="button" class="purchase-copy">複製密語</button>
      </div>
      <p class="purchase-overview-rules">${isGift ? '加入指定官方 LINE，輸入通關密語，購車時出示 LINE 對話紀錄；亦可出示紙箱影片截圖或說出折扣碼 BOX1110，符合其一即可。' : '加入指定官方 LINE，輸入指定通關密語，購車時出示 LINE 對話紀錄即可核對優惠。'}</p>
      <div class="purchase-dialog-actions purchase-overview-actions"><a class="purchase-join" target="_blank" rel="noopener noreferrer" href="${LINE_URL}">立即參與活動 ↗</a></div>`;
    const copy = card.querySelector('button');
    const input = card.querySelector('input');
    copy.addEventListener('click', async () => {
      if (Date.now() >= Date.parse(campaign.endsOn + 'T00:00:00+08:00') + 86400000) return;
      let copied = false;
      try { await navigator.clipboard.writeText(input.value); copied = true; }
      catch {
        if (!overview.open) return;
        input.focus(); input.select();
        try { copied = document.execCommand('copy'); } catch {}
      }
      if (overview.open) copy.textContent = copied ? '已複製' : '請手動複製';
    });
    const join = card.querySelector('.purchase-join');
    join.addEventListener('click', event => {
      if (Date.now() < Date.parse(campaign.endsOn + 'T00:00:00+08:00') + 86400000) return;
      event.preventDefault(); event.stopImmediatePropagation();
    });
    lineInquiry.bind(join, {
      url, message, title: `${campaign.title} · 貳輪嶼 LINE`,
      qr: { url: qrUrl.href, prompt: '用手機掃碼開啟活動頁，再點「開啟貳輪嶼 LINE」。' }
    });
    overviewGrid.append(card);
    return card;
  });
  overview.querySelector('.purchase-dialog-close').addEventListener('click', () => overview.close());
  overview.querySelector('.purchase-browse').addEventListener('click', () => overview.close());
  overview.addEventListener('click', event => {
    if (event.target !== overview) return;
    const { left, top, right, bottom } = overview.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) overview.close();
  });
  function openOverview() {
    if (overview.open || document.querySelector('dialog[open], #modal.open')) return;
    overview.querySelectorAll('.purchase-copy').forEach(button => { button.textContent = '複製密語'; });
    overview.showModal();
    overview.scrollTop = 0;
  }
  let manuallyOpened = false;

  function updateCampaignNotice() {
    const activeCount = Number(!originalBanner.hidden) + Number(!giftBanner.hidden);
    campaignNotice.hidden = activeCount === 0;
    $('previewPromotion').hidden = activeCount === 0;
    purchaseOnly.textContent = activeCount === 2
      ? '※兩項優惠活動只適用購車，不適用販售車輛(收購車輛)'
      : '※本優惠活動只適用購車，不適用販售車輛(收購車輛)';
    exclusive.hidden = activeCount !== 2;
    exclusive.style.display = activeCount === 2 ? 'block' : 'none';
    overviewCards[0].hidden = originalBanner.hidden;
    overviewCards[1].hidden = giftBanner.hidden;
    overview.classList.toggle('purchase-overview--single', activeCount === 1);
    overview.querySelector('.purchase-overview-notice span').textContent = purchaseOnly.textContent;
    overview.querySelector('.purchase-overview-notice strong').hidden = activeCount !== 2;
    overview.querySelector('.purchase-dialog-subtitle').textContent = activeCount === 2
      ? '兩大限時好康，選擇最適合你的購車優惠！'
      : '把握限時購車好康！';
    if (!activeCount && overview.open) {
      lineInquiry.close();
      overview.close();
    }
  }

  // 一次只自動顯示一個有效活動；掃碼則直接進入對應活動。
  const qrCampaign = new URLSearchParams(location.search).get('purchase-line');
  const autoCampaign = campaigns.find(c => Date.now() < Date.parse(c.endsOn + 'T00:00:00+08:00') + 86400000);
  initCampaign(campaigns[0], originalBanner, originalDialog, '');
  initCampaign(campaigns[1], giftBanner, giftDialog, '-box');

  function initCampaign(campaign, banner, dialog, suffix) {
  const byId = id => document.getElementById(id + suffix);

  const dayMs = 24 * 60 * 60 * 1000;
  const expiresAt = Date.parse(`${campaign.endsOn}T00:00:00+08:00`) + dayMs;
  const storageKey = `renmotor:purchase-campaign:${campaign.endsOn}:last-auto-open`;
  const overviewStorageKey = 'renmotor:purchase-campaign:2027-01-dual:last-auto-open';
  const passphrase = byId('purchasePassphrase');
  const fromQr = qrCampaign === campaign.endsOn;
  const copyField = fromQr ? byId('purchaseLineDraft') : passphrase;
  const defaultCopyLabel = fromQr ? '複製活動訊息' : '複製密語';
  const copyButton = byId('copyPurchasePassphrase');
  const copyLabel = copyButton.querySelector('span');
  const copyStatus = byId('purchaseCopyStatus');
  const joinLink = byId('joinPurchaseCampaign');
  let expiryTimer;
  let openedFromBanner = false;

  function checkExpiry() {
    window.clearTimeout(expiryTimer);
    const remaining = expiresAt - Date.now();
    if (!(remaining > 0)) {
      banner.hidden = true;
      updateCampaignNotice();
      if (dialog.open) {
        lineInquiry.close();
        dialog.close();
      }
      return true;
    }
    // 活動還有數週時，分段安排計時，避免超過瀏覽器的計時上限。
    expiryTimer = window.setTimeout(checkExpiry, Math.min(remaining, 2_147_483_647));
    return false;
  }

  if (typeof dialog.showModal !== 'function' || checkExpiry()) return;

  const discount = campaign.discount?.toLocaleString('zh-TW');
  for (const root of [banner, dialog]) {
    root.querySelector('[data-campaign-title]').textContent =
      root === banner ? (campaign.bannerTitle || campaign.title) : campaign.title;
    const date = root.querySelector('[data-campaign-date]');
    date.dateTime = campaign.endsOn;
    date.textContent = campaign.endsOn.replaceAll('-', '/');
    const amount = root.querySelector('[data-campaign-discount]');
    if (campaign.gift) {
      amount.textContent = campaign.gift;
      amount.previousElementSibling.textContent = '贈';
      amount.style.fontSize = root === banner ? 'clamp(1rem, 2.2vw, 1.65rem)' : 'clamp(1.1rem, 5vw, 1.85rem)';
      amount.style.letterSpacing = '0';
      amount.parentElement.style.whiteSpace = 'normal';
      amount.parentElement.style.flexWrap = 'wrap';
      amount.parentElement.style.lineHeight = '1.25';
      amount.parentElement.style.minWidth = '0';
      root.querySelector('.purchase-ticket-icon svg').style.transform = 'none';
      for (const svg of root.querySelectorAll('.purchase-ticket-icon svg')) {
        svg.innerHTML = '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8.5A2.5 2.5 0 1 1 11 5.5L12 8Zm0 0h3.5A2.5 2.5 0 1 0 13 5.5L12 8Z"/>';
      }
    } else {
      amount.textContent = discount;
    }
  }
  passphrase.value = campaign.passphrase;
  if (campaign.gift) {
    const subtitle = byId('purchaseCampaignSubtitle');
    subtitle.textContent = '紙箱合作影片｜購車送 ' + campaign.model + '，每台車贈送一支';
    byId('purchaseCampaignRules').textContent = campaign.rules;
  } else {
    byId('purchaseSubtitleDiscount').textContent = `${discount}`;
  }

  const message = `阿人車庫看見，我要參加${campaign.title}活動：${campaign.passphrase}`;
  const url = createLineChatUrl(message);
  joinLink.addEventListener('click', event => {
    if (!checkExpiry()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  });

  if (fromQr) {
    const label = byId('purchaseCopyFieldLabel');
    label.htmlFor = copyField.id;
    label.textContent = 'LINE 活動訊息';
    passphrase.hidden = true;
    copyField.value = message;
    copyField.hidden = false;
    dialog.classList.add('purchase-dialog--line');
    dialog.querySelector('.purchase-rules h3').hidden = true;
    byId('purchaseCampaignRules').textContent =
      '若 LINE 輸入框空白，請複製上方活動訊息，再貼到聊天室。';
    joinLink.querySelector('span').textContent = '開啟貳輪嶼 LINE';
    joinLink.href = url;
    joinLink.removeAttribute('target');
  } else {
    const qrUrl = new URL('./', location.href);
    qrUrl.searchParams.set('purchase-line', campaign.endsOn);
    qrUrl.searchParams.set('openExternalBrowser', '1');
    joinLink.href = LINE_URL;
    lineInquiry.bind(joinLink, {
      url,
      message,
      title: `${campaign.title} · 貳輪嶼 LINE`,
      qr: { url: qrUrl.href, prompt: '用手機掃碼開啟活動頁，再點「開啟貳輪嶼 LINE」。' }
    });
  }
  banner.hidden = false;
  updateCampaignNotice();

  function openDialog() {
    if (checkExpiry() || dialog.open || document.querySelector('.purchase-dialog[open]')) return;
    copyLabel.textContent = defaultCopyLabel;
    copyStatus.classList.add('visually-hidden');
    copyStatus.textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function openAutomatically() {
    // 讓單車分享連結及訪客已開啟的對話框優先顯示。
    if (manuallyOpened || openedFromBanner || location.hash.startsWith('#vehicle/') ||
        document.querySelector('dialog[open], #modal.open') || checkExpiry()) return;

    const bothActive = !originalBanner.hidden && !giftBanner.hidden;
    const key = bothActive ? overviewStorageKey : storageKey;
    const now = Date.now();
    try {
      const lastShown = Number(localStorage.getItem(key));
      if (Number.isFinite(lastShown) && lastShown > 0 && now - lastShown < dayMs) return;
      localStorage.setItem(key, String(now));
    } catch {
      // 無法記錄時間時，活動仍可從橫幅開啟。
      return;
    }
    if (bothActive) openOverview();
    else openDialog();
  }

  banner.querySelector('button').addEventListener('click', () => {
    openedFromBanner = true;
    manuallyOpened = true;
    openDialog();
  });
  byId('closePurchaseCampaign').addEventListener('click', () => dialog.close());
  dialog.querySelector('.purchase-browse').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, top, right, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });
  copyButton.addEventListener('click', async () => {
    if (checkExpiry()) return;
    let copied = false;
    try {
      await navigator.clipboard.writeText(copyField.value);
      copied = true;
    } catch {
      if (!dialog.open) return;
      copyField.focus();
      copyField.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        // 保留選取狀態，方便訪客手動複製。
      }
      if (copied) copyButton.focus();
    }
    if (!dialog.open) return;
    copyLabel.textContent = copied ? '已複製' : defaultCopyLabel;
    copyStatus.classList.toggle('visually-hidden', copied);
    copyStatus.textContent = copied ? '已複製' : (fromQr ? '請手動複製活動訊息。' : '請手動複製通關密語。');
  });

  window.addEventListener('pageshow', checkExpiry);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkExpiry();
  });

  if (fromQr) {
    openDialog();
    return;
  }
  if (true) return; // Preview: banner-only entry, no automatic modal.
  window.setTimeout(() => {
    // 多個分頁同時開啟時，依序檢查並記錄顯示時間。
    if (navigator.locks) {
      navigator.locks.request(!originalBanner.hidden && !giftBanner.hidden ? overviewStorageKey : storageKey, openAutomatically).catch(openAutomatically);
    } else {
      openAutomatically();
    }
  }, 1000);
  }
})();

