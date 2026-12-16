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
    vehicle_stock_number: bike.stock_number,
    vehicle_model: bike.model.slice(0, 100),
    vehicle_store: bike.store
  });
}

const PAGE_SIZE = 50;
const VEHICLE_HASH_PREFIX = '#vehicle/';
let bikes = [];
let currentPage = 1;
let inventoryReady = false;
let offersOnly = false;
const $ = id => document.getElementById(id);
const LINE_URL = $('lineAddFriend').href;
const LINE_ID = new URL(LINE_URL).pathname.split('/').at(-1);
const LINE_INQUIRY = '您好，我是從阿人車庫看到這台車，想詢問車輛資訊。';
const LINE_CONTACT_MESSAGE = RenMotorOpsTracking.appendSource([
  '您好，我是從外部網站-阿人車庫搜尋看見您們的線上車庫！',
  '在麻煩您們介紹及建議我車輛的部分😊'
].join('\n'));

function createVehicleInquiryMessage(b, vehicleUrl) {
  const store = String(b.store || '門市待確認').trim() || '門市待確認';
  const prefix = `【${store}】`;
  const originalName = String(b.original_name || b.model || '車款待確認').trim();
  let name = originalName.startsWith(prefix) ? originalName.slice(prefix.length).trim() : originalName;
  const stockNumber = String(b.stock_number || '').trim().replace(/^[#＃]\s*/, '');
  const hasStockNumber = [...name.matchAll(/[#＃]\s*([A-Za-z0-9_-]+)/g)]
    .some(match => match[1] === stockNumber);
  if (stockNumber && !hasStockNumber) name += ` #${stockNumber}`;

  return RenMotorOpsTracking.appendSource([
    LINE_INQUIRY,
    ...(vehicleUrl ? [vehicleUrl] : []),
    '',
    `車款：${name}`,
    `門市：${store}`,
    '來源：阿人車庫-業務阿人介紹'
  ].join('\n'));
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
    matchesSearch(b) &&
    (!store || b.store === store) &&
    (!brand || b.brand === brand) &&
    (!category || b.categories.includes(category))
  );
  if(sort==='low')result.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
  if(sort==='high')result.sort((a,b)=>(b.price??-1)-(a.price??-1));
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
  const result = categoryResults[selected] ?? matches;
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
  $('empty').textContent = categoryCopy
    ? `目前沒有符合條件的${categoryCopy.title}。`
    : '沒有符合條件的車款，試試調整搜尋條件。';
  $('cards').innerHTML=pageBikes.map(b=>{
    const image=imageUrl(b.image_url);
    const img=image?`<img src="${escapeHTML(image)}" alt="${escapeHTML(b.model)} 車輛照片" loading="lazy">`:'<div class="no-image">暫無照片</div>';
    return `<article class="bike-card" data-id="${escapeHTML(b.id)}">
    <div class="bike-img">${img}${vehicleBadge(b)}</div>
    <div class="card-body"><div class="store-name">${escapeHTML(b.store||'門市待確認')}</div><div class="card-title">${escapeHTML(b.original_name||b.model)}</div>
    <div class="specs"><span>${b.year??'年份未提供'} 年</span><span>編號 ${escapeHTML(b.stock_number||'未提供')}</span></div>
    <div class="price-row"><div class="price">${money(b.price)}</div><button type="button" class="details-link">查看車輛 ↗</button></div><div class="garage-card-actions">${garageUI.actionHtml(b,'favorites','garage-action')}${garageUI.actionHtml(b,'compare','garage-action')}</div></div></article>`;
  }).join('');
  $('cards').querySelectorAll('.bike-card').forEach(el=>el.addEventListener('click',()=>openDetail(el.dataset.id)));
  garageUI.sync();
  renderPages(totalPages,result.length);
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

// The homepage has no rider profile. Use the same catalog for model-family
// purposes, and give general tryout advice rather than a personalized fit claim.
const homeAdvicePurposes = Object.freeze({
  commute:'日常通勤', sport:'運動操控', tour:'舒適跑旅', two:'雙載實用', manual:'街車／仿賽'
});
let homeAdviceCatalog;
function loadHomeAdviceCatalog() {
  if (!homeAdviceCatalog) {
    homeAdviceCatalog = fetch('./assets/vehicle-knowledge/catalog.txt', {cache:'no-cache'})
      .then(r => { if (!r.ok) throw new Error('Catalog unavailable'); return r.json(); })
      .then(catalog => window.RenMotorKnowledge.build(catalog))
      .catch(() => { homeAdviceCatalog = null; return null; });
  }
  return homeAdviceCatalog;
}
function updateHomeAdvice(b) {
  const card = $('modalContent').querySelector('[data-home-advice]');
  loadHomeAdviceCatalog().then(index => {
    if (!card?.isConnected || activeVehicle !== b) return;
    const purposes = index?.research(b)?.family
      ? Object.entries(homeAdvicePurposes).map(([key,label]) => [label,index.recommendation(b,key).level])
        .filter(([,level]) => level > 0).sort((a,b) => b[1] - a[1])
      : [];
    if (purposes.length) {
      card.querySelector('[data-home-advice-use]').innerHTML =
        '<div class="advice-label">適合用途（車系參考）</div><div class="knowledge-chips">' +
        purposes.map(([label]) => '<span class="knowledge-chip">'+escapeHTML(label)+'</span>').join('') + '</div>';
    }
    card.dataset.adviceState = index ? 'ready' : 'unavailable';
  });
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
  <div class="price">${money(b.price)}</div>
  <div class="garage-card-actions">${garageUI.actionHtml(b,'favorites','garage-action')}${garageUI.actionHtml(b,'compare','garage-action')}</div>
  <div class="detail-grid">
    <div class="detail-cell"><small>年份</small><strong>${b.year??'未提供'}</strong></div>
    <div class="detail-cell"><small>車輛編號</small><strong>${escapeHTML(b.stock_number||'未提供')}</strong></div>
    <div class="detail-cell"><small>門市</small><strong>${escapeHTML(b.store||'待確認')}</strong></div>
    <div class="detail-cell"><small>里程</small><strong>${escapeHTML(b.mileage || '未提供')}</strong></div>
    ${vehicleDateCell('官方上架時間', b.sourcePublishedAt)}
    ${b.sourceUpdatedAt === b.sourcePublishedAt ? '' : vehicleDateCell('官方更新時間', b.sourceUpdatedAt)}
  </div>
  <section class="vehicle-knowledge compact-advice" data-home-advice>
    <h3>💡 阿人選車建議</h3>
    <div data-home-advice-use><p>目前沒有可確認的試坐資料，建議到店試坐。</p></div>
    <div class="advice-fit"><div class="advice-label">📏 身形適配</div>
      <p>建議到店試坐確認落腳及操控感受。</p><p>男女皆可，依個人身形評估。</p>
    </div>
    <p class="knowledge-disclaimer">車系建議與參考規格不代表實車配備；落腳及操控因人而異，請現場試坐確認。</p>
  </section>
  </div>
  <section class="vehicle-contact" aria-labelledby="vehicleContactTitle">
    <h3 id="vehicleContactTitle">看中這台車了嗎？</h3>
    <p>透過阿人車庫找到喜歡的車款後，歡迎使用貳輪嶼官方 LINE 進行諮詢，我們將協助您確認車輛資訊、安排賞車及後續購車事宜。</p>
    <button class="line-btn line-action" id="openVehicleLineDialog" type="button" aria-haspopup="dialog" aria-controls="vehicleLineDialog">透過貳輪嶼官方 LINE 詢問</button>
    <p class="vehicle-contact-note">※ 點擊後將導向貳輪嶼全公司官方 LINE，建議提供車輛名稱或截圖，並告知客服『從阿人車庫 RenMotor_ 看到此車』。</p>
  </section>`;
  modal.classList.add('open');
  garageUI.sync();
  updateHomeAdvice(b);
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
  trackVehicleEvent('vehicle_detail_view', b);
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
  for(const [kind,id] of [['brand','brandFilter'],['category','categoryFilter'],['warranty','warrantyFilter']]) RenMotorOpsTracking.choice(kind,activeFilters[id]);
  if(activeFilters.search.trim())RenMotorOpsTracking.choice('search','used');
  refreshInventory();
});
$('resetBtn').addEventListener('click', () => {
  filterForm.reset();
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
async function loadVehicles() {
  try {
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
    const modified = updated.dateTime || response.headers.get('Last-Modified');
    const timestamp = modified ? Date.parse(modified) : NaN;
    if (Number.isFinite(timestamp)) {
      const date = new Date(timestamp);
      updated.dateTime = date.toISOString();
      updated.textContent = new Intl.DateTimeFormat('zh-TW', {
        timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).format(date);
    }
    updateFilters();render(true);
    $('syncStatus').textContent=`已載入 ${bikes.length} 筆公開商品資料。資料為定期更新，非即時庫存。`;
    inventoryReady = true;
    garageUI.sync();
    for (const button of inventoryCategoryButtons.values()) button.disabled = false;
    syncVehicleDetail();
  } catch(error) {
    $('syncStatus').textContent='目前無法讀取車庫資料，請確認 vehicles.json 已上傳及自動同步流程正常。';
    $('empty').hidden = false;
    $('empty').textContent = '車庫資料尚未準備完成。';
    console.error('RenMotor load error:',error);
  }
}
const garageUI=window.RenGarageUI({
  bikes:()=>bikes,ready:()=>inventoryReady,escape:escapeHTML,image:imageUrl,money,
  detail:openDetail,url:b=>vehicleHash(b)?'https://renmotor-tw.github.io/'+vehicleHash(b):'',
  line:(message,opener)=>{dismissVehicleDetail();lineInquiry.open({
    url:createLineChatUrl(message),message,profileUrl:LINE_URL,opener,title:'透過官方 LINE 詢問選取車款'
  });}
});
$('pageSize').textContent = PAGE_SIZE;
loadVehicles();
