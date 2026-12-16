(() => {
  const el = id => document.getElementById(id);
  const langs = {
    zh: ['GA4 流量報表','期間','活躍使用者','看車人數','LINE 點擊人數','近 7 天','近 30 天','本月','統計至','寫入時間','尚未收到報表','讀取失敗，請重新開啟引流分析','配對 Apps Script','請輸入執行記錄中的 64 位配對碼','配對完成','配對失敗','資料受限'],
    en: ['GA4 traffic report','Period','Active users','Vehicle viewers','LINE clickers','Last 7 days','Last 30 days','This month','Through','Saved','Awaiting first report','Read failed. Reopen traffic analysis.','Pair Apps Script','Enter the 64-character pairing code from the execution log','Paired','Pairing failed','Limited data'],
    vi: ['Báo cáo GA4','Kỳ','Người dùng hoạt động','Người xem xe','Người nhấn LINE','7 ngày qua','30 ngày qua','Tháng này','Đến ngày','Đã lưu','Chưa nhận báo cáo','Đọc thất bại. Hãy mở lại mục lưu lượng.','Ghép nối Apps Script','Nhập mã 64 ký tự từ nhật ký thực thi','Đã ghép nối','Ghép nối thất bại','Dữ liệu bị giới hạn']
  };
  const words = () => langs[document.documentElement.lang.split('-')[0]] || langs.zh;
  const message = el('ga4Message');
  const table = el('ga4Table');
  let revision = 0;
  async function render() {
    const current = ++revision;
    table.replaceChildren();
    message.textContent = '';
    const w = words();
    el('ga4Heading').textContent = w[0];
    el('ga4Pair').textContent = w[12];
    if (!db || el('dashboard').hidden || el('traffic2').hidden) { window.RenMotorOps?.clear(); return; }
    try {
      const {data,error} = await db.from('renmotor_ga4_daily').select('report_date,received_at,snapshot')
        .order('report_date',{ascending:false}).limit(1).maybeSingle();
      if (current !== revision) return;
      if (error) throw error;
      if (!data) { message.textContent = w[10]; window.RenMotorOps?.update(null); return; }
      window.RenMotorOps?.update(data.snapshot,data.report_date,data.received_at);
      message.textContent = w[8]+' '+data.report_date+' · '+w[9]+' '+new Date(data.received_at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+' (Asia/Taipei)';
      const header = table.createTHead().insertRow();
      for (const label of w.slice(1,5)) {
        const th = document.createElement('th');
        th.textContent = label;
        header.append(th);
      }
      const body = table.createTBody();
      ['7','30','month'].forEach((key,index) => {
        const period = data.snapshot.periods[key];
        const row = body.insertRow();
        for (const value of [w[5+index]+(period.limited?' · '+w[16]:''),period.users,period.viewers,period.line]) {
          row.insertCell().textContent = value ?? '—';
        }
      });
    } catch { if (current === revision) { message.textContent = w[11]; window.RenMotorOps?.update(null,null,null,true); } }
  }
  el('ga4Pair').onclick = async () => {
    const w = words();
    const code = window.prompt(w[13]);
    if (code === null) return;
    if (!/^[0-9a-f]{64}$/.test(code.trim())) { message.textContent = w[13]; return; }
    const client = db;
    try {
      const {error} = await client.rpc('renmotor_pair_ga4',{fingerprint_input:code.trim()});
      if (error) throw error;
      if (client===db) message.textContent = w[14];
    } catch { if (client===db) message.textContent = w[15]; }
  };
  const observer = new MutationObserver(render);
  for (const target of [el('dashboard'),el('traffic2')]) observer.observe(target,{attributes:true,attributeFilter:['hidden']});
  el('refresh').addEventListener('click',render);
  render();
})();