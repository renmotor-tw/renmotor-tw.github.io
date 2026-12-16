const RENMOTOR_PROPERTY_ID = '565362970';
const RENMOTOR_HOST = 'renmotor-tw.github.io';
const RENMOTOR_TZ = 'Asia/Taipei';
const GA4_RPC = 'https://yjvknovselnvljpeqpyl.supabase.co/rest/v1/rpc/renmotor_put_ga4';
const GA4_PUBLIC_KEY = 'sb_publishable_l3B3fmkiXeEPRYTiQo1MeQ_XBtgrUfK';

function taipeiToday_() {
  return Utilities.formatDate(new Date(), RENMOTOR_TZ, 'yyyy-MM-dd');
}
function shiftDate_(day, offset) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

// Install once; the cursor survives retries and reinstallations.
function setupRenMotorGA4() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = PropertiesService.getScriptProperties();
    const token = p.getProperty('GA4_WRITER') || Utilities.getUuid() + Utilities.getUuid();
    p.setProperty('GA4_WRITER', token);
    if (!p.getProperty('GA4_NEXT')) p.setProperty('GA4_NEXT', taipeiToday_());
    const triggers = ScriptApp.getProjectTriggers();
    if (!triggers.some(t => t.getHandlerFunction() === 'syncRenMotorGA4')) {
      ScriptApp.newTrigger('syncRenMotorGA4').timeBased().everyHours(1).create();
    }
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token);
    console.log('GA4 配對碼 ' + digest.map(b => (b & 255).toString(16).padStart(2,'0')).join(''));
  } finally { lock.releaseLock(); }
}

function syncRenMotorGA4() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const p = PropertiesService.getScriptProperties();
    const today = taipeiToday_();
    const day = p.getProperty('GA4_NEXT');
    const token = p.getProperty('GA4_WRITER');
    if (!day || !token) throw Error('請先執行 setupRenMotorGA4');
    if (day > today) return;
    if (day === today && Number(Utilities.formatDate(new Date(), RENMOTOR_TZ, 'H')) < 8) return;
    const report = buildRenMotorSnapshot_(day);
    const response = UrlFetchApp.fetch(GA4_RPC, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: {apikey: GA4_PUBLIC_KEY},
      payload: JSON.stringify({writer_token: token, report})
    });
    const status = response.getResponseCode();
    if (status < 200 || status >= 300) throw Error('後台寫入失敗 HTTP ' + status + '，請檢查配對與連線');
    p.setProperty('GA4_NEXT', shiftDate_(day, 1));
    console.log('已寫入報表 ' + day);
  } finally { lock.releaseLock(); }
}

// Preserve the original manual report export.
function exportRenMotorSnapshot() {
  const snapshot = buildRenMotorSnapshot_(taipeiToday_());
  console.log(JSON.stringify(snapshot));
  return snapshot;
}

function buildRenMotorSnapshot_(today) {
  const windows = {'7': shiftDate_(today,-6), '30': shiftDate_(today,-29), month: today.slice(0,7)+'-01'};
  const snapshot = {schema:'renmotor-ga4-aggregate-v1',host:RENMOTOR_HOST,
    timezone:RENMOTOR_TZ,generatedAt:new Date().toISOString(),periods:{}};
  function run(start, dimensions, metric, event) {
    const filters = [{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:RENMOTOR_HOST,caseSensitive:false}}}];
    if (event) filters.push({filter:{fieldName:'eventName',stringFilter:{matchType:'EXACT',value:event,caseSensitive:true}}});
    const request = {dateRanges:[{startDate:start,endDate:today}],dimensions:dimensions.map(name=>({name})),
      metrics:[{name:metric}],dimensionFilter:filters.length===1?filters[0]:{andGroup:{expressions:filters}},
      limit:'100',returnPropertyQuota:true};
    const response = AnalyticsData.Properties.runReport(request,'properties/'+RENMOTOR_PROPERTY_ID);
    const meta = response.metadata || {};
    if (meta.timeZone !== RENMOTOR_TZ) throw Error('GA4 資源時區不符');
    const rows = response.rows || [];
    if ((response.rowCount || 0)>rows.length) throw Error('報表未完整回傳');
    const limited = !!(meta.subjectToThresholding || meta.dataLossFromOtherRow ||
      meta.samplingMetadatas?.length || meta.dataTruncationReasons?.length);
    return {limited,rows:rows.map(row=>{
      const value = Number(row.metricValues[0].value);
      if (!Number.isSafeInteger(value) || value<0) throw Error('數值格式錯誤');
      return {date:dimensions.length?row.dimensionValues[0].value:null,value};
    })};
  }
  for (const [key,start] of Object.entries(windows)) {
    const users = run(start,[],'activeUsers');
    const viewers = run(start,[],'totalUsers','vehicle_detail_view');
    const line = run(start,[],'totalUsers','line_inquiry_click');
    const daily = run(start,['date'],'activeUsers');
    const dailyView = run(start,['date'],'totalUsers','vehicle_detail_view');
    const dailyMap = new Map(daily.rows.map(r=>[r.date,r.value]));
    const viewMap = new Map(dailyView.rows.map(r=>[r.date,r.value]));
    const days = [];
    for (let date=start;date<=today;date=shiftDate_(date,1)) {
      const k=date.replace(/-/g,'');
      days.push({date,users:dailyMap.get(k)??null,viewers:viewMap.get(k)??null});
    }
    snapshot.periods[key]={start,end:today,users:users.rows[0]?.value??null,
      viewers:viewers.rows[0]?.value??null,line:line.rows[0]?.value??null,days,
      limited:[users,viewers,line,daily,dailyView].some(r=>r.limited)};
  }
  return snapshot;
}
