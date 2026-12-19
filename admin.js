'use strict';
const $ = id => document.getElementById(id);
const table = 'renmotor_crm_leads';
const defaults = '阿人車庫-業務阿人介紹';
const taipeiDate = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let db=null, records=[], editing=null, busy=false, schemaReady=false, stockChoices=[];
const baseFields=['id','inquiry_date','customer_code','vehicle','stock_number','store','source','status','sale_date','recognition','recognized_date','note'];
const extraFields=['line_identifier','customer_area','paid_date','paid_amount','line_chat_url','inquiry_type','last_contact_date','followup_date'];
const leadForm=$('leadForm');
const mfaLabel='阿人車庫 CRM';

 // DGPA 2026/2027 official calendars; no automatic claim for unpublished years.
 const holiday23 = new Set(('2026-01-01 2026-02-16 2026-02-17 2026-02-18 2026-02-19 2026-02-20 2026-02-27 2026-04-03 2026-04-06 2026-05-01 2026-06-19 2026-09-25 2026-09-28 2026-10-09 2026-10-26 2026-12-25 2027-01-01 2027-02-04 2027-02-05 2027-02-08 2027-02-09 2027-02-10 2027-03-01 2027-04-05 2027-04-06 2027-04-30 2027-06-09 2027-09-15 2027-09-28 2027-10-11 2027-10-25 2027-12-24 2027-12-31').split(' '));
 function monthShift23(m,delta){if(!/^\d{4}-\d{2}$/.test(m||''))return '';const [y,mo]=m.split('-').map(Number);return new Date(Date.UTC(y,mo-1+delta,1)).toISOString().slice(0,7)}
 function payout23(recognized){const m=monthShift23((recognized||'').slice(0,7),1);if(!m)return {date:'',verified:false};const d=new Date(m+'-10T00:00:00Z');while([0,6].includes(d.getUTCDay())||holiday23.has(d.toISOString().slice(0,10)))d.setUTCDate(d.getUTCDate()-1);return {date:d.toISOString().slice(0,10),verified:['2026','2027'].includes(m.slice(0,4))}}
 function rate23(n){return n>=5?1500:1000}
 function recognized23(m){return records.filter(r=>r.status==='已成交'&&r.recognition==='已認列'&&matchesMonth(r.recognized_date,m))}
 function cash23(n){return 'NT$ '+n.toLocaleString('zh-TW')}
 function expected23(date){const p=payout23(date);return p.date?(p.date+(p.verified?'':'（國定假日尚待核對）')):'—'}
 function recognitionDate24(month,sale,old,today){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||!sale||sale>today||month<sale.slice(0,7)||month>today.slice(0,7))return null;if(old?.recognized_date?.slice(0,7)===month)return old.recognized_date>=sale&&old.recognized_date<=today?old.recognized_date:null;return month===today.slice(0,7)?today:(sale.slice(0,7)===month?sale:month+'-01')}
 function syncRecognition24(){const e=leadForm.elements,yes=e.recognition.value==='已認列',m=e.recognized_month; $('recognitionMonth24').hidden=!yes;m.disabled=!yes;m.required=yes;m.max=taipeiDate().slice(0,7);m.min=e.sale_date.value?e.sale_date.value.slice(0,7):'';if(yes&&!m.value)m.value=taipeiDate().slice(0,7)}
 function status23(r,today=taipeiDate()){if(r.recognition==='未認列')return '🔴 未認列';if(r.recognition!=='已認列')return '⚪ 待認列';if(r.paid_date)return r.paid_amount==null?'🟠 已入帳・金額待補':'🟢 已入帳';const p=payout23(r.recognized_date);return p.date&&p.date<=today?(p.verified?'🟠 待確認入帳':'🟠 發放日待核對'):'🟡 待發放'}
 function bonusPreview23(){syncRecognition24();const e=leadForm.elements,m=e.recognized_month.value,old=records.find(r=>r.id===editing),valid=e.recognition.value==='已認列'&&e.status.value==='已簽約'&&e.sale_date.value&&recognitionDate24(m,e.sale_date.value,old,taipeiDate()),n=recognized23(m).filter(r=>r.id!==editing).length+1;const state=status23({recognition:e.recognition.value,recognized_date:valid||'',paid_date:old?.paid_date,paid_amount:old?.paid_amount});$('bonusPreview23').textContent=valid?'當月認列 '+n+' 台｜本案預估 '+cash23(rate23(n))+'｜預計發放 '+expected23(valid)+'｜'+state:e.recognition.value==='已認列'?'請先選擇已簽約並填寫有效的成交日期與認列月份。':state+'｜完成公司認列後自動計算。';if(old?.paid_date)$('bonusPreview23').textContent+='｜實際 '+old.paid_date+' / '+(old.paid_amount==null?'金額待補':cash23(old.paid_amount))}
 function bonusList23(el,rows){el.replaceChildren();if(!rows.length){el.textContent='目前沒有案件。';return}for(const r of rows){const p=document.createElement('p'),b=document.createElement('button');b.type='button';b.dataset.mutation='true';b.disabled=busy||!schemaReady;b.textContent=r.customer_code+' · '+r.vehicle+' · '+status23(r);b.onclick=()=>edit(r);const note=document.createElement('small');note.textContent='　預估 '+cash23(rate23(recognized23(r.recognized_date.slice(0,7)).length))+'｜預計 '+expected23(r.recognized_date)+(r.paid_date?'｜實際 '+r.paid_date+' / '+(r.paid_amount==null?'待補':cash23(r.paid_amount)):'');p.append(b,note);el.append(p)}}
 function payoutBatch23(m){const prev=monthShift23(m,-1),all=recognized23(prev);return {prev,all,pending:all.filter(r=>!r.paid_date&&r.paid_amount==null),rate:rate23(all.length)}}
 function renderPayout23(){const m=$('month').value,b=payoutBatch23(m),p=payout23(b.prev+'-01');$('paySummary23').textContent=b.prev?b.prev+' 認列批次｜預計 '+expected23(b.prev+'-01')+'｜共 '+b.all.length+' 台｜待確認 '+b.pending.length+' 台／'+cash23(b.pending.length*b.rate):'請選擇月份。';$('bDue24').textContent=cash23(b.all.length*b.rate);$('bUnpaid24').textContent=cash23(b.pending.length*b.rate);$('bDate24').textContent=expected23(b.prev+'-01');if(b.all.some(r=>r.paid_date&&r.paid_amount==null))$('paySummary23').textContent+='｜部分已入帳金額待補';const btn=$('batchPay23');btn.dataset.eligible=String(Boolean(m&&p.verified&&b.pending.length));btn.disabled=busy||!schemaReady||btn.dataset.eligible!=='true';bonusList23($('payCases23'),b.all)}
 async function confirmBatch23(){if(busy||!db||!schemaReady)return;const m=$('month').value,actual=$('batchDate23').value,b=payoutBatch23(m);if(!b.pending.length||!payout23(b.prev+'-01').verified)return;if(!actual||actual>taipeiDate()||b.pending.some(r=>actual<r.recognized_date)){ $('payResult23').textContent='請選擇有效的實際入帳日期（認列後、今天以前或今天）。';return}const ids=b.pending.map(r=>r.id);if(!confirm('確認已實際收到 '+b.prev+' 認列批次剩餘 '+ids.length+' 台獎金，共 '+cash23(ids.length*b.rate)+'？實際入帳日 '+actual+'。既有入帳資料不會覆蓋。'))return;setBusy(true);try{await load();const fresh=payoutBatch23(m);if(fresh.rate!==b.rate||fresh.all.length!==b.all.length||fresh.pending.length!==ids.length||fresh.pending.some(r=>!ids.includes(r.id)||r.recognized_date>actual))throw Error('認列或入帳資料已有變動，請重新確認。');const result=await db.from(table).update({paid_date:actual,paid_amount:b.rate}).in('id',ids).eq('status','已成交').eq('recognition','已認列').gte('recognized_date',b.prev+'-01').lt('recognized_date',m+'-01').is('paid_date',null).is('paid_amount',null).select('id');if(result.error)throw result.error;await load();if(result.data?.length!==ids.length)throw Error('部分案件狀態已變動，請核對目前入帳紀錄，不要重複登錄。');$('payResult23').textContent='已確認入帳 '+ids.length+' 台／'+cash23(ids.length*b.rate)+'。';notify('獎金入帳紀錄已儲存。')}catch(err){$('payResult23').textContent=err.message||'入帳確認失敗，請重新整理核對。';notify($('payResult23').textContent,true)}finally{setBusy(false)}}

const typeMeta22={"車輛詢問":["🏍️","已有特定想詢問的車款或庫存車輛。"],"分期諮詢":["💳","主要想了解分期資格、利率、付款方式或每月應繳。"],"活動優惠":["🎁","因限時折價、贈品或促銷活動而聯繫。"],"購車諮詢":["🛒","有購車需求，但尚未決定購買哪一款車。"],"車輛收購":["🔄","想出售舊車或詢問車輛估價。"],"其他詢問":["💬","不屬於上述分類的其他需求。"],"未分類":["📋","暫時無法確認首次詢問的類型，待補登。"]};
function typeLabel22(k){return (typeMeta22[k]||typeMeta22['未分類'])[0]+' '+(typeMeta22[k]?k:'未分類')}
function typeHint22(){const k=leadForm.elements.inquiry_type.value;$('typeHint22').textContent='ⓘ '+(typeMeta22[k]||typeMeta22['未分類'])[1]+' 以首次詢問需求為準。'}
leadForm.elements.inquiry_type.addEventListener('change',typeHint22);
function notify(msg,fail=false){$('notice').textContent=msg;$('notice').className=fail?'error':'ok'}
function setBusy(flag){busy=flag;document.querySelectorAll('button').forEach(b=>b.disabled=flag||(!schemaReady&&(b.closest('#leadForm')||b.dataset.mutation==='true'))||(b.id==='batchPay23'&&b.dataset.eligible!=='true'))}
function validPublicKey(key){if(key.startsWith('sb_publishable_'))return true;try{const token=key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(token)).role==='anon'}catch{return false}}
function safeChatUrl(value){if(!value)return '';try{const u=new URL(value);if(!/^https:\/\/(chat\.line\.biz|manager\.line\.biz)(\/|$)/.test(value)||u.protocol!=='https:'||!['chat.line.biz','manager.line.biz'].includes(u.hostname)||u.username||u.password||u.port||u.pathname==='/')return '';return u.href}catch{return ''}}
function resetForm(){editing=null;leadForm.reset();leadForm.elements.inquiry_date.value=taipeiDate();leadForm.elements.recognized_month.value='';leadForm.elements.source.value=defaults;$('formTitle').textContent='新增詢問／成交案件';$('stockNotice').textContent='';$('matchesLabel').hidden=true;stockChoices=[];$('msg2').value='';$('parseNotice2').textContent='';$('dup2').replaceChildren();leadForm.elements.inquiry_type.value='其他詢問';typeHint22();mode2(true);$('manualPay23').open=false;bonusPreview23()}
function clearMfa(){
  $('mfa').hidden=true;
  $('mfaSetup').hidden=true;
  $('mfaQr').removeAttribute('src');
  $('mfaSecret').textContent='';
  $('mfaSecret').parentElement.open=false;
  $('mfaFactors').replaceChildren();
  $('mfaCode').value='';
}
// Fit the same-origin editor to its content, without changing the editor's access gate.
const socialFrame=$('socialFrame');
const vehiclePostFrame=$('vehiclePostFrame');
window.renmotorIgRequest=async function(caller,operation,draft){
 if(caller!==vehiclePostFrame?.contentWindow||$('dashboard').hidden||$('vehiclePost2').hidden||!db||!['check','publish','threads-status','threads-publish'].includes(operation))throw Error('請從已登入的私人後台開啟貼網址發車。');
 const {data,error}=await db.auth.getSession();
 if(error||!data?.session?.access_token)throw Error('後台登入已失效。請在原頁重新登入。');
 const res=await fetch('https://renmotor-ig-gateway-erlg52gz.blissfulcourt1.chatgpt.site/api/'+operation,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
 headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify(draft||{})});
 const j=await res.json();
 if(!res.ok){
  if(operation==='threads-publish')return {ok:false,error:typeof j?.error==='string'?j.error:'目前沒有收到 Threads 發布結果。',retrySafe:j?.retrySafe===true&&j?.unknown!==true,unknown:j?.unknown===true};
  throw Error(j.error||'目前無法連到發文系統。');
 }
 return j;
};

let vehiclePostSizer=null;
const vehiclePostSrc='./vehicle-post.html?editor=20261219-threads1';
function detachVehiclePostSizer(){vehiclePostSizer?.disconnect();vehiclePostSizer=null;}
function resetVehiclePost(){detachVehiclePostSizer();vehiclePostFrame.src='about:blank';vehiclePostFrame.style.removeProperty('height');}
function openVehiclePost(){
 if($('dashboard').hidden||$('vehiclePost2').hidden)return;
 if(vehiclePostFrame.getAttribute('src')!==vehiclePostSrc)vehiclePostFrame.src=vehiclePostSrc;
}
vehiclePostFrame.addEventListener('load',()=>{
 detachVehiclePostSizer();
 if($('dashboard').hidden||vehiclePostFrame.getAttribute('src')!==vehiclePostSrc)return;
 try{
  const doc=vehiclePostFrame.contentDocument;
  if(!doc?.getElementById('form'))return;
  const fit=()=>{if(!$('vehiclePost2').hidden&&vehiclePostFrame.contentDocument===doc){
    const height=Math.max(440,Math.ceil(doc.body.getBoundingClientRect().height)+2);
    if(vehiclePostFrame.style.height!==height+'px')vehiclePostFrame.style.height=height+'px';
  }};
  fit();
  if(typeof ResizeObserver==='function'){vehiclePostSizer=new ResizeObserver(fit);vehiclePostSizer.observe(doc.body);}
 }catch{/* static app never receives private admin data */}
});
let socialSizer=null,socialFit=null,socialLoading=false;
const socialEditorSrc='./social.html?editor=4656';
function socialEditorDocument(){try{const doc=socialFrame.contentDocument;return doc?.URL===new URL(socialEditorSrc,location.href).href&&doc.getElementById('editor')?doc:null}catch{return null}}
function detachSocialSizer(){socialSizer?.disconnect();socialSizer=null;socialFit=null;socialFrame.style.removeProperty('height')}
function openSocialEditor(){
 if($('dashboard').hidden||$('social2').hidden)return;
 if(socialEditorDocument()){socialFit?.();requestAnimationFrame(()=>socialFit?.());return;}
 if(socialLoading)return;
 socialLoading=true;socialFrame.src=socialEditorSrc;
}
socialFrame.addEventListener('load',()=>{
 detachSocialSizer();
 const doc=socialEditorDocument();
 if(!doc&&socialLoading&&socialFrame.contentDocument?.URL==='about:blank')return;
 socialLoading=false;
 if($('dashboard').hidden||!doc?.body)return;
 doc.body.style.background='transparent';
 doc.documentElement.style.overflow='hidden';
 const header=doc.getElementById('socialHeader');
 if(header)header.hidden=true;
 const fit=socialFit=()=>{
  if($('dashboard').hidden||$('social2').hidden||socialFrame.contentDocument!==doc)return;
  const height=Math.max(1,Math.ceil(doc.body.getBoundingClientRect().height));
  if(socialFrame.style.height!==height+'px')socialFrame.style.height=height+'px';
 };
 socialSizer=new ResizeObserver(fit);
 socialSizer.observe(doc.body);
 fit();
});
window.addEventListener('pageshow',openSocialEditor);
function clearPrivate(){window.RenMotorOps?.clear();clearMfa();records=[];editing=null;schemaReady=false;resetForm();$('ranking').replaceChildren();$('paidNote').textContent='';$('rows').replaceChildren();$('dashboard').hidden=true;detachSocialSizer();socialLoading=false;socialFrame.src='about:blank';resetVehiclePost();$('logout').hidden=true;$('login').hidden=false;$('password').value='';$('search').value='';$('typeFilter2').value='';render2();page2('overview2');['leads','signed','sold','approved','bonus','paidCount','paidTotal'].forEach(id=>$(id).textContent='0')}
$('month').value=taipeiDate().slice(0,7);
$('batchDate23').value=taipeiDate();$('batchDate23').max=taipeiDate();$('batchPay23').onclick=confirmBatch23;for(const k of ['status','sale_date','recognition','recognized_month'])leadForm.elements[k].addEventListener('change',bonusPreview23);
resetForm();
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;setBusy(true);try{
const url=new URL('https://yjvknovselnvljpeqpyl.supabase.co');const key='sb_publishable_l3B3fmkiXeEPRYTiQo1MeQ_XBtgrUfK';
if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')||url.pathname!=='/'||url.username||url.password||url.search||url.hash)throw Error('請輸入正確的 Supabase Project URL。');
if(!validPublicKey(key))throw Error('只接受 Publishable key 或 legacy anon key。不要使用 secret/service_role 金鑰。');
if(!window.supabase)throw Error('登入元件尚未載入，請重新整理。');
db=window.supabase.createClient(url.origin,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;
const check=await db.rpc('renmotor_is_crm_admin');if(check.error||check.data!==true)throw Error('此帳號沒有 CRM 管理權限，請先完成 SQL 設定。');
$('password').value='';
await showMfa();
}catch(err){await endLogin();notify(err.message||'登入失敗',true)}finally{setBusy(false);if(!$('mfa').hidden)$('mfaCode').focus()}});

async function showMfa(){
  const {data,error}=await db.auth.mfa.listFactors();
  if(error)throw error;
  let factors=data.totp;
  if(!factors.length){
    for(const factor of data.all){
      if(factor.factor_type==='totp'&&factor.status==='unverified'&&factor.friendly_name===mfaLabel){
        const removed=await db.auth.mfa.unenroll({factorId:factor.id});
        if(removed.error)throw removed.error;
      }
    }
    const enrolled=await db.auth.mfa.enroll({factorType:'totp',friendlyName:mfaLabel});
    if(enrolled.error)throw enrolled.error;
    const {totp,id}=enrolled.data;
    const svgUrl=totp.qr_code;
    if(svgUrl.startsWith('data:image/svg+xml;utf-8,')){
      $('mfaQr').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgUrl.slice('data:image/svg+xml;utf-8,'.length));
    }else if(svgUrl.startsWith('<svg')){
      $('mfaQr').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgUrl);
    }else{
      $('mfaQr').removeAttribute('src');
    }
    $('mfaQr').hidden=!$('mfaQr').hasAttribute('src');
    $('mfaSecret').textContent=totp.secret;
    $('mfaSetup').hidden=false;
    factors=[{id,friendly_name:mfaLabel}];
  }
  factors.forEach(({id,friendly_name},index)=>{
    $('mfaFactors').add(new Option(friendly_name||('驗證器 '+(index+1)),id));
  });
  $('mfaFactorsLabel').hidden=factors.length<2;
  $('login').hidden=true;
  $('mfa').hidden=false;
  notify('');
}

async function endLogin(){
  const client=db;
  db=null;
  clearPrivate();
  if(client)await client.auth.signOut({scope:'local'}).catch(()=>{});
}

$('mfaForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy||!db)return;
  setBusy(true);
  const code=$('mfaCode').value;
  $('mfaCode').value='';
  try{
    const {error}=await db.auth.mfa.challengeAndVerify({factorId:$('mfaFactors').value,code});
    if(error){
      notify('驗證失敗，請確認驗證器代碼並重試。',true);
      return;
    }
    clearMfa();
    await load();
    $('dashboard').hidden=false;
    if(location.hash==='#vehicle-post')page2('vehiclePost2');else if(location.hash==='#social')page2('social2');else if(location.hash==='#analytics')page2('traffic2');else if(location.hash==='#audit')page2('audit2');
    $('logout').hidden=false;
    void loadSyncMonitor();
    notify(schemaReady?'已登入私人後台。':'已登入，請先完成資料庫升級。');
  }catch(err){
    await endLogin();
    notify(err.message||'登入失敗',true);
  }finally{
    setBusy(false);
    if(!$('mfa').hidden)$('mfaCode').focus();
  }
});

$('mfaCancel').addEventListener('click',async()=>{
  if(busy)return;
  setBusy(true);
  try{await endLogin();notify('已取消登入。')}finally{setBusy(false)}
});

$('logout').addEventListener('click',async()=>{
  if(busy)return;
  setBusy(true);
  try{await endLogin();notify('已登出。')}finally{setBusy(false)}
});
async function load(){if(!db)throw Error('請先登入');const probe=await db.from(table).select(extraFields.join(',')).limit(1);if(probe.error&&!['42703','PGRST204'].includes(probe.error.code))throw probe.error;schemaReady=!probe.error;$('upgradeNotice').hidden=schemaReady;const all=[];const fields=schemaReady?[...baseFields,...extraFields]:baseFields;for(let from=0;;from+=500){const {data,error}=await db.from(table).select(fields.join(',')).order('inquiry_date',{ascending:false}).order('id',{ascending:true}).range(from,from+499);if(error)throw error;all.push(...data);if(data.length<500)break}records=all;render()}
// UI uses three stages; retain the existing database states for recognition and payment compatibility.
function displayStatus(status){if(status==='已簽約'||status==='已成交')return '已簽約';if(status==='未成交'||status==='未簽約')return '未簽約';return '詢問中'}
function storedStatus(status,saleDate){if(status==='已簽約')return saleDate?'已成交':'已簽約';if(status==='未簽約')return '未成交';return '詢問中'}
function matchesMonth(date,m){return Boolean(date&&m&&date.slice(0,7)===m)}
function selectedRows(){const m=$('month').value,s=$('search').value.trim().toLowerCase(),status=$('statusFilter').value;return records.filter(r=>(!$('typeFilter2').value||(r.inquiry_type||'未分類')===$('typeFilter2').value)&&($('scope').value==='all'||[r.inquiry_date,r.sale_date,r.recognized_date,r.paid_date].some(d=>matchesMonth(d,m)))&&(!status||displayStatus(r.status)===status)&&(!s||[r.customer_code,r.line_identifier,r.customer_area,r.vehicle,r.stock_number,r.store,RenMotorStores.label(r.store)].join(' ').toLowerCase().includes(s)))}
function render(){const m=$('month').value;const leads=records.filter(r=>matchesMonth(r.inquiry_date,m));const approved=records.filter(r=>r.status==='已成交'&&r.recognition==='已認列'&&matchesMonth(r.recognized_date,m)).length;$('leads').textContent=leads.length;$('signed').textContent=leads.filter(r=>r.status==='已簽約').length;$('sold').textContent=records.filter(r=>r.status==='已成交'&&matchesMonth(r.sale_date,m)).length+' 台';$('approved').textContent=approved+' 台';$('bonus').textContent='NT$ '+(approved*rate23(approved)).toLocaleString('zh-TW');
const paid=records.filter(r=>matchesMonth(r.paid_date,m));$('paidCount').textContent=paid.length;$('paidTotal').textContent='NT$ '+paid.reduce((sum,r)=>sum+(r.paid_amount??0),0).toLocaleString('zh-TW');$('paidNote').textContent=paid.some(r=>r.paid_amount==null)?'部分已發放案件未填金額，合計尚不完整。':'實發依發放日期統計，與認列月份不同。';const rank=new Map();for(const r of records){if(r.status==='已成交'&&matchesMonth(r.sale_date,m)){const store=RenMotorStores.label(r.store);rank.set(store,(rank.get(store)||0)+1)}}$('ranking').replaceChildren();for(const [store,count] of [...rank].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh-TW'))){const p=document.createElement('p');p.textContent=store+'　'+count+' 台';$('ranking').append(p)}if(!rank.size)$('ranking').textContent='本月尚無成交案件。';
const rows=selectedRows();$('rowCount').textContent='顯示 '+rows.length+' 筆／共 '+records.length+' 筆';const tbody=$('rows');tbody.replaceChildren();
for(const r of rows){const tr=document.createElement('tr');for(const val of [r.inquiry_date,r.customer_code+(r.line_identifier?' / '+r.line_identifier:''),r.customer_area||'—',r.vehicle+(r.stock_number?' #'+r.stock_number:''),RenMotorStores.label(r.store),typeLabel22(r.inquiry_type),r.followup_date||'—',displayStatus(r.status),r.recognition,(r.sale_date||'—')+' / '+(r.recognized_date?.slice(0,7)||'—'),r.paid_date?r.paid_date+' / '+(r.paid_amount==null?'金額未填':'NT$ '+r.paid_amount.toLocaleString('zh-TW')):status23(r)]){const td=document.createElement('td');td.textContent=val;tr.append(td)}const chat=safeChatUrl(r.line_chat_url);if(chat){const a=document.createElement('a');a.href=chat;a.target='_blank';a.rel='noopener noreferrer';a.textContent='開啟 LINE 對話 ↗';tr.children[1].append(document.createElement('br'),a)}const td=document.createElement('td'),btn=document.createElement('button');btn.type='button';btn.textContent='編輯';btn.dataset.mutation='true';btn.disabled=busy||!schemaReady;btn.addEventListener('click',()=>edit(r));const del=document.createElement('button');del.type='button';del.textContent='刪除';del.dataset.mutation='true';del.disabled=busy||!schemaReady;del.addEventListener('click',()=>removeCase(r));td.append(btn,del);tr.append(td);tbody.append(tr);for(const i of [7,8]){const cell=tr.children[i];if(cell){const val=cell.textContent;cell.replaceChildren(pill21(val))}}}render2()}
function edit(r){if(!schemaReady||busy)return;resetForm();editing=r.id;for(const name of [...baseFields.filter(f=>f!=='id'&&f!=='recognized_date'),...extraFields])leadForm.elements[name].value=name==='status'?displayStatus(r.status):name==='store'?RenMotorStores.key(r.store):(r[name]??'');leadForm.elements.recognized_month.value=r.recognized_date?.slice(0,7)||'';$('formTitle').textContent='編輯案件：'+r.customer_code;if(r.vehicle==='尚未選定')leadForm.elements.vehicle.value='';if(r.store==='其他／待確認')leadForm.elements.store.value='';typeHint22();mode2(false);bonusPreview23();page2('form2');dup2();leadForm.scrollIntoView({behavior:'smooth',block:'start'})}
leadForm.addEventListener('submit',async e=>{e.preventDefault();if(busy||!db||!schemaReady)return;const obj=Object.fromEntries(new FormData(leadForm));for(const k in obj)obj[k]=obj[k].trim();obj.sale_date=obj.sale_date||null;const old=records.find(r=>r.id===editing);obj.recognized_date=obj.recognition==='已認列'?recognitionDate24(obj.recognized_month,obj.sale_date,old,taipeiDate()):null;delete obj.recognized_month;obj.paid_date=obj.paid_date||null;obj.paid_amount=obj.paid_amount===''?null:Number(obj.paid_amount);delete obj.customer_code;obj.stock_number=obj.stock_number.replace(/^[#＃]\s*/,'');
if(obj.line_chat_url){const chat=safeChatUrl(obj.line_chat_url);if(!chat||chat.length>2048){notify('請輸入有效的 LINE 官方帳號後台對話網址。',true);return}obj.line_chat_url=chat}
obj.vehicle=obj.vehicle||'尚未選定';obj.store=obj.store||'其他／待確認';obj.last_contact_date=obj.last_contact_date||null;obj.followup_date=obj.followup_date||null;if(!obj.source){notify('請核對來源。',true);return}if(obj.line_chat_url&&records.some(r=>r.id!==editing&&safeChatUrl(r.line_chat_url)===obj.line_chat_url)){dup2();notify('同一 LINE 對話已存在，請編輯原案件。',true);return}
if(!['詢問中','未簽約','已簽約'].includes(obj.status)){notify('請選擇有效的成交進度。',true);return}
if(obj.status!=='已簽約'&&obj.sale_date){notify('未簽約或詢問中的案件請先清空成交日期。',true);return}
obj.status=storedStatus(obj.status,obj.sale_date);
if(obj.recognition==='已認列'&&(obj.status!=='已成交'||!obj.recognized_date||!obj.sale_date)){notify('公司已認列必須選擇已簽約、填寫有效成交日期及認列月份（不得早於成交月份或晚於當月）。',true);return}
if(old?.paid_date&&(obj.recognition!=='已認列'||obj.recognized_date!==old.recognized_date)){notify('此案件已有入帳紀錄。若需更正認列月份，請先核對並透過手動調整清除錯誤入帳紀錄。',true);return}
if((obj.paid_date||obj.paid_amount!==null)&&(obj.recognition!=='已認列'||obj.status!=='已成交'||!obj.paid_date)){notify('發放紀錄需先選擇已簽約、填寫成交日期並完成公司認列，再填寫發放日期。',true);return}if(obj.paid_amount!==null&&(!Number.isSafeInteger(obj.paid_amount)||obj.paid_amount<0||obj.paid_amount>10000000)){notify('請填寫有效的實發金額。',true);return}if(obj.recognition!=='已認列')obj.recognized_date=null;
if(obj.paid_date&&(obj.paid_date>taipeiDate()||obj.paid_date<obj.recognized_date)){notify('實際入帳日期不得晚於今天或早於認列日期。',true);return}if(!$('manualPay23').open){delete obj.paid_date;delete obj.paid_amount;}
if(obj.status!=='已成交')obj.sale_date=null;
if(!editing&&obj.line_identifier&&records.some(r=>r.line_identifier===obj.line_identifier&&r.vehicle===obj.vehicle&&r.stock_number===obj.stock_number&&displayStatus(r.status)!=='未簽約')&&!confirm('已有相同 LINE 識別與車款案件。確認另建一筆？'))return;
setBusy(true);try{const query=editing?db.from(table).update(obj).eq('id',editing):db.from(table).insert(obj);const {data,error}=await query.select('id,customer_code').single();if(error||!data)throw error||Error('儲存未完成');resetForm();try{await load();notify('已儲存案件：'+data.customer_code)}catch(err){notify('案件已儲存，但重新讀取失敗，請點重新整理。',true)}}catch(err){notify(err.message||'儲存失敗',true)}finally{setBusy(false)}});
async function removeCase(r){if(busy||!db||!schemaReady)return;if(!confirm('確定永久刪除 '+r.customer_code+'？此操作無法復原。'))return;setBusy(true);try{const {data,error}=await db.from(table).delete().eq('id',r.id).select('id').single();if(error||!data)throw error||Error('刪除未完成');if(editing===r.id)resetForm();try{await load();notify('已刪除 '+r.customer_code)}catch{notify('已刪除，請重新整理資料。',true)}}catch(err){notify(err.message||'刪除失敗',true)}finally{setBusy(false)}}
function stockKey(v){return String(v??'').trim().replace(/^[#＃]\s*/,'').toUpperCase()}
function applyStock(b){if(!b)return;const store=RenMotorStores.key(b.store);let name=RenMotorStores.stripPrefix(b.original_name||b.model,store);const match=name.match(/\s*[#＃]\s*([A-Za-z0-9_-]+)\s*$/);if(match&&stockKey(match[1])===stockKey(b.stock_number))name=name.slice(0,match.index).trim();leadForm.elements.vehicle.value=name.slice(0,200);leadForm.elements.stock_number.value=String(b.stock_number||'');leadForm.elements.store.value=[...leadForm.elements.store.options].some(o=>o.value===store)?store:'其他／待確認';$('stockNotice').textContent='已帶入庫存中的車款與門市；請核對實際成交門市。';$('matchesLabel').hidden=true}
$('lookup').addEventListener('click',async()=>{if(busy||!schemaReady)return;const requested=stockKey(leadForm.elements.stock_number.value);if(!requested){$('stockNotice').textContent='請先輸入車輛編號。';return}setBusy(true);$('stockNotice').textContent='正在查詢車庫…';$('matchesLabel').hidden=true;try{const res=await fetch('./vehicles.json',{cache:'no-store'});if(!res.ok)throw Error('庫存讀取失敗');const inventory=await res.json();if(!Array.isArray(inventory))throw Error('庫存格式錯誤');if(stockKey(leadForm.elements.stock_number.value)!==requested){$('stockNotice').textContent='編號已更改，請重新查詢。';return}stockChoices=inventory.filter(b=>stockKey(b.stock_number)===requested);if(stockChoices.length===1)applyStock(stockChoices[0]);else if(stockChoices.length>1){const select=$('stockMatches');select.replaceChildren(new Option('請選擇車輛',''));stockChoices.forEach((b,i)=>select.append(new Option(RenMotorStores.title(b.original_name||b.model)+' / '+RenMotorStores.label(b.store),String(i))));$('matchesLabel').hidden=false;$('stockNotice').textContent='找到多筆相符車輛，請確認是哪一台。'}else $('stockNotice').textContent='目前庫存找不到此編號，可能已售出或下架；請手動填寫車款與門市。'}catch(err){$('stockNotice').textContent='查詢失敗，請手動填寫車款與門市。'}finally{setBusy(false)}});
$('stockMatches').addEventListener('change',()=>{const v=$('stockMatches').value;if(v!=='')applyStock(stockChoices[Number(v)])});leadForm.elements.stock_number.addEventListener('input',()=>{$('matchesLabel').hidden=true;stockChoices=[];$('stockNotice').textContent=''});
$('cancel').addEventListener('click',resetForm);
for(const id of ['month','statusFilter','scope','typeFilter2'])$(id).addEventListener('change',render);$('search').addEventListener('input',render);
$('refresh').addEventListener('click',async()=>{if(busy)return;setBusy(true);try{await load();notify('資料已重新整理。')}catch(err){notify(err.message,true)}finally{setBusy(false)}});
async function loadSyncMonitor(){
  $('syncHealth').textContent='讀取同步紀錄中…';
  try{
    const res=await fetch('./sync-status.json?ts='+Date.now(),{cache:'no-store'});
    if(!res.ok)throw Error('尚無成功同步紀錄');
    const d=await res.json();const last=Date.parse(d.last_success);
    if(!Number.isFinite(last)||!Number.isInteger(d.total))throw Error('同步紀錄格式錯誤');
    const elapsed=Math.max(0,Math.floor((Date.now()-last)/60000));
    const stale=elapsed>35;
    $('syncHealth').textContent=stale?'同步可能延遲：距上次成功 '+elapsed+' 分鐘':d.state==='warning'?'上次同步成功（有異常商品）':'上次同步成功';
    $('syncHealth').className=stale?'error':d.state==='warning'?'muted':'ok';
    for(const [id,key] of [['syncTotal','total'],['syncAdded','added'],['syncRemoved','removed'],['syncWarnings','warning_count']])$(id).textContent=Number.isInteger(d[key])?String(d[key]):'—';
    const fmt=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'short',timeStyle:'short'});
    $('syncLast').textContent='最後成功同步：'+fmt.format(last)+(d.excluded_old?'；另有 '+d.excluded_old+' 筆舊車因異常暫不顯示':'');
    const now=Date.now(), interval=900000, offset=300000;
    $('syncNext').textContent='下次主排程目標：'+fmt.format(Math.floor((now-offset)/interval)*interval+offset+interval)+'（實際時間可能延遲）';
    $('syncIssues').replaceChildren();
    for(const issue of Array.isArray(d.warnings)?d.warnings:[]){const p=document.createElement('p');p.textContent='商品 '+String(issue.id)+'：'+String(issue.reason)+(issue.retained?'（保留舊資料）':'');$('syncIssues').append(p)}
    if(!d.warning_count)$('syncIssues').textContent='無異常商品。';
  }catch(err){$('syncHealth').textContent='尚無可讀取的同步紀錄，請查看 GitHub 執行紀錄。';$('syncHealth').className='error';for(const id of ['syncTotal','syncAdded','syncRemoved','syncWarnings'])$(id).textContent='—';$('syncLast').textContent='';$('syncNext').textContent='';$('syncIssues').replaceChildren();}
}
$('syncRefresh').addEventListener('click',loadSyncMonitor);
function csvCell(value){let s=String(value??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
$('export').addEventListener('click',()=>{const fields=['inquiry_date','customer_code','line_identifier','customer_area','vehicle','stock_number','store','source','status','sale_date','recognition','recognized_date','paid_date','paid_amount','inquiry_type','last_contact_date','followup_date','note'];const labels=['詢問日期','客戶代號','LINE 客戶識別','所在地','車款','編號','門市','來源','狀態','成交日期','認列狀態','認列日期','實際發放日期','實際發放金額','首次詢問類型','最後聯繫日期','下次追蹤日期','備註'];const csv=[labels,...selectedRows().map(r=>fields.map(f=>f==='status'?displayStatus(r.status):r[f]))].map(row=>row.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='renmotor-crm-'+($('month').value||'all')+'.csv';a.click();URL.revokeObjectURL(url)});

function page2(id){const audit=$('auditFrame');const auditSrc=id==='audit2'&&!$('dashboard').hidden?'./assets/vehicle-knowledge/audit.html':'about:blank';if(audit.getAttribute('src')!==auditSrc)audit.setAttribute('src',auditSrc);document.querySelectorAll('.page2').forEach(e=>e.hidden=e.id!==id);if(id==='social2')openSocialEditor();if(id==='vehiclePost2')openVehiclePost();document.querySelectorAll('#nav2 button').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);if(b.dataset.page===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('pageTitle21').textContent=({overview2:'業績總覽',form2:'快速建檔',cases2:'案件管理',bonus2:'獎金管理',traffic2:'營運數據中心',social2:'社群文案',vehiclePost2:'貼網址發車',audit2:'車款資訊盤點',syncMonitor:'系統監控'})[id]||'業績總覽'}
function mode2(smart){$('quick2').hidden=!smart;$('smart2').classList.toggle('primary',smart);$('manual2').classList.toggle('primary',!smart)}
function dup2(){const u=safeChatUrl(leadForm.elements.line_chat_url.value.trim()),found=u&&records.find(r=>r.id!==editing&&safeChatUrl(r.line_chat_url)===u);$('dup2').replaceChildren();if(found){const b=document.createElement('button');b.type='button';b.textContent='已有相同 LINE 對話：'+found.customer_code+'，編輯原案件';b.onclick=()=>edit(found);$('dup2').append(b)}}
function key2(r){return safeChatUrl(r.line_chat_url)||r.customer_code||r.id}
function first2(){const map=new Map();for(const r of [...records].sort((a,b)=>a.inquiry_date.localeCompare(b.inquiry_date)||a.customer_code.localeCompare(b.customer_code))){const k=key2(r);if(!map.has(k))map.set(k,r)}return [...map.values()]}
function list2(el,rows){el.replaceChildren();if(!rows.length){el.textContent='目前沒有案件。';return}for(const r of rows){const p=document.createElement('p'),b=document.createElement('button');b.type='button';b.textContent=r.customer_code+' · '+typeLabel22(r.inquiry_type)+' · '+r.vehicle+(r.followup_date?' · 追蹤 '+r.followup_date:'');b.onclick=()=>edit(r);p.append(b);el.append(p)}}
function types2(el,rows){el.replaceChildren();for(const type of ['車輛詢問','分期諮詢','活動優惠','購車諮詢','車輛收購','其他詢問','未分類']){const n=rows.filter(r=>(r.inquiry_type||'未分類')===type).length;const p=document.createElement('p');p.className='typeLine21';const name=document.createElement('span'),amount=document.createElement('small');name.textContent=typeLabel22(type);amount.textContent=n+' 人 ('+(rows.length?(n/rows.length*100).toFixed(1):'0')+'%)';p.append(name,amount);const d=document.createElement('div');d.className='bar2';const i=document.createElement('i');i.style.width=(rows.length?n/rows.length*100:0)+'%';d.append(i);el.append(p,d)}const total=document.createElement('p');total.className='muted typeTotal22';total.textContent='共 '+rows.length+' 位有效陌生開發客戶';el.append(total)}
function sim2(){const n=Math.max(0,Math.min(999,Math.floor(Number($('sim2').value)||0)));$('simResult2').textContent='預估 NT$ '+(n*rate23(n)).toLocaleString('zh-TW')}
function render2(){const m=$('month').value,first=first2(),cohort=first.filter(r=>matchesMonth(r.inquiry_date,m)),sold=records.filter(r=>r.status==='已成交'&&r.sale_date),keys=new Set(sold.map(key2)),due=records.filter(r=>r.status==='詢問中'&&r.followup_date&&r.followup_date<=taipeiDate());$('unique2').textContent=cohort.length+' 人';$('rate2').textContent=cohort.length?(cohort.filter(r=>keys.has(key2(r))).length/cohort.length*100).toFixed(1)+'%':'—';$('due2').textContent=due.length+' 筆';recent21();list2($('follow2'),due);types2($('types2'),cohort);types2($('tTypes2'),cohort);const y=$('year2').value||taipeiDate().slice(0,4),vals=Array.from({length:12},(_,i)=>{const mo=y+'-'+String(i+1).padStart(2,'0');return [first.filter(r=>matchesMonth(r.inquiry_date,mo)).length,sold.filter(r=>matchesMonth(r.sale_date,mo)).length]});const max=Math.max(1,...vals.flat());$('chart2').replaceChildren();vals.forEach(([a,b],i)=>{const col=document.createElement('div');col.className='col2';col.title=(i+1)+'月：開發 '+a+'／成交 '+b;const bars=document.createElement('div');bars.className='bars2';for(const v of [a,b]){const bar=document.createElement('i');bar.style.height=v/max*100+'%';bars.append(bar)}const label=document.createElement('small');label.textContent=(i+1)+'月';col.append(bars,label);$('chart2').append(col)});$('yearTotal2').textContent='年度累計開發 '+vals.reduce((s,v)=>s+v[0],0)+' 人／成交 '+vals.reduce((s,v)=>s+v[1],0)+' 台';const approved=sold.filter(r=>r.recognition==='已認列'&&matchesMonth(r.recognized_date,m)),n=approved.length,money=v=>'NT$ '+v.toLocaleString('zh-TW');$('bCount2').textContent=n+' 台';$('bMoney2').textContent=money(n*rate23(n));$('bPaid2').textContent=money(records.filter(r=>matchesMonth(r.paid_date,m)).reduce((s,r)=>s+(r.paid_amount??0),0));$('goal2').textContent=n>=5?'已達標：'+n+' 台':'距離 5 台門檻還差 '+(5-n)+' 台';$('progress2').style.width=Math.min(100,n*20)+'%';$('sim2').value=n;sim2();list2($('pending2'),sold.filter(r=>r.recognition==='待核對'));bonusList23($('recognized2'),approved);renderPayout23();bonusPreview23();$('tLead2').textContent=cohort.length;$('tSale2').textContent=sold.filter(r=>matchesMonth(r.sale_date,m)).length;window.RenMotorOps?.refreshCrm()}
function parse2(){const s=$('msg2').value.trim();if(!s){$('parseNotice2').textContent='請先貼上詢問內容。';return}const v=s.match(/(?:^|\n)\s*(?:車款|車輛名稱|車型)\s*[:：]\s*([^\r\n]+)/),st=s.match(/(?:^|\n)\s*(?:門市|接待門市|店別)\s*[:：]\s*([^\r\n]+)/);const type=v||/車輛資訊|車況|看到這台車/.test(s)?'車輛詢問':/分期|月付|期數|頭期|利率/.test(s)?'分期諮詢':/優惠|折價|活動|禮券|贈品/.test(s)?'活動優惠':/收購|賣車|估價/.test(s)?'車輛收購':/購車|買車|找.*車|代步/.test(s)?'購車諮詢':'其他詢問';leadForm.elements.inquiry_type.value=type;typeHint22();if(window.RenMotorOpsCore&&/阿人車庫|RENMOTOR/i.test(s))leadForm.elements.source.value=RenMotorOpsCore.tagSource(leadForm.elements.source.value,s);if(v){const name=v[1].trim(),stock=name.match(/[#＃]\s*([A-Za-z0-9_-]+)\s*$/);leadForm.elements.vehicle.value=(stock?name.slice(0,stock.index).trim():name).slice(0,200);if(stock)leadForm.elements.stock_number.value=stock[1].slice(0,50)}if(st){const name=RenMotorStores.key(st[1]);leadForm.elements.store.value=[...leadForm.elements.store.options].some(o=>o.value===name)?name:'其他／待確認'}$('parseNotice2').textContent='已辨識：'+type+'。'+(/阿人車庫|RENMOTOR/i.test(s)?'訊息包含阿人車庫來源。':'未辨識來源，請人工核對。')+' 請確認欄位後儲存。';$('msg2').value=''}
$('year2').value=taipeiDate().slice(0,4);$('year2').onchange=render2;$('sim2').oninput=sim2;$('smart2').onclick=()=>mode2(true);$('manual2').onclick=()=>mode2(false);$('parse2').onclick=parse2;leadForm.elements.line_chat_url.oninput=dup2;document.querySelectorAll('#nav2 button').forEach(b=>b.onclick=()=>page2(b.dataset.page));page2('overview2');

function pill21(value){const el=document.createElement('span');el.className='pill21';el.dataset.state=value;el.textContent=value;return el}
function recent21(){const tbody=$('recent21');tbody.replaceChildren();const rows=[...records].sort((a,b)=>b.inquiry_date.localeCompare(a.inquiry_date)||b.customer_code.localeCompare(a.customer_code)).slice(0,5);if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.textContent='目前尚無案件。';tr.append(td);tbody.append(tr);return}for(const r of rows){const tr=document.createElement('tr');const cell=(value,sub)=>{const td=document.createElement('td');td.textContent=value||'—';if(sub){const small=document.createElement('small');small.style.display='block';small.textContent=sub;td.append(small)}tr.append(td);return td};cell(r.customer_code+(r.line_identifier?' / '+r.line_identifier:''),r.inquiry_date);cell(typeLabel22(r.inquiry_type));cell(r.vehicle+(r.stock_number?' #'+r.stock_number:''),RenMotorStores.label(r.store));cell('').replaceChildren(pill21(displayStatus(r.status)));const date=cell(r.followup_date);if(r.status==='詢問中'&&r.followup_date&&r.followup_date<=taipeiDate())date.className='warn2';cell('').replaceChildren(pill21(r.recognition));const td=cell(''),b=document.createElement('button');b.type='button';b.textContent='編輯';b.dataset.mutation='true';b.disabled=busy||!schemaReady;b.onclick=()=>edit(r);td.replaceChildren(b);tbody.append(tr)}}
$('new21').onclick=()=>{if(busy||!schemaReady)return;resetForm();page2('form2')};$('all21').onclick=()=>page2('cases2');
