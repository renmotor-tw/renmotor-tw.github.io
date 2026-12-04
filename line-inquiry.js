function drawLineQr(canvas, url) {
  if (typeof qrcode !== 'function') return false;
  const context = canvas.getContext('2d');
  if (!context) return false;
  const code = qrcode(0, 'M');
  code.addData(url);
  try {
    code.make();
  } catch (error) {
    console.warn('RenMotor LINE QR error:', error);
    return false;
  }

  const modules = code.getModuleCount();
  const quietZone = 4;
  const cell = 5;
  const size = (modules + 2 * quietZone) * cell;
  canvas.width = canvas.height = size;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, size, size);
  context.fillStyle = '#000';
  for (let row = 0; row < modules; row += 1) {
    for (let column = 0; column < modules; column += 1) {
      if (code.isDark(row, column)) {
        context.fillRect((column + quietZone) * cell, (row + quietZone) * cell, cell, cell);
      }
    }
  }
  return true;
}

const lineInquiry = (() => {
  document.body.insertAdjacentHTML('beforeend', `
    <dialog class="vehicle-line-dialog" id="vehicleLineDialog" aria-labelledby="vehicleLineTitle" aria-describedby="vehicleLineDescription">
      <div class="vehicle-line-dialog-body">
        <button class="vehicle-line-close" id="closeVehicleLineDialog" type="button" aria-label="關閉 LINE 詢問" autofocus>×</button>
        <h2 id="vehicleLineTitle">聯繫貳輪嶼官方 LINE</h2>
        <p id="vehicleLineDescription"></p>
        <canvas class="vehicle-line-qr" id="vehicleLineQr" role="img" aria-label="掃描 QR Code，在手機 LINE 帶入詢問內容" hidden></canvas>
        <a class="vehicle-line-open" id="vehicleLineChat" target="_blank" rel="noopener noreferrer" hidden>在手機開啟 LINE</a>
        <div class="vehicle-line-links">
          <a id="vehicleLineAddFriend" target="_blank" rel="noopener noreferrer">點擊開啟貳輪嶼帳號</a>
          <button type="button" id="copyVehicleLineDraft">複製詢問內容</button>
        </div>
        <span class="vehicle-line-status" id="vehicleLineStatus" role="status"></span>
        <textarea class="vehicle-line-draft" id="vehicleLineDraft" aria-label="LINE 詢問內容" rows="4" readonly hidden></textarea>
      </div>
    </dialog>
  `);

  const dialog = document.getElementById('vehicleLineDialog');
  const titleElement = document.getElementById('vehicleLineTitle');
  const description = document.getElementById('vehicleLineDescription');
  const canvas = document.getElementById('vehicleLineQr');
  const mobileLink = document.getElementById('vehicleLineChat');
  const profileLink = document.getElementById('vehicleLineAddFriend');
  const draft = document.getElementById('vehicleLineDraft');
  const status = document.getElementById('vehicleLineStatus');
  const supportsMobileLink = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let opener;

  function open({ url, message, profileUrl, opener: trigger, title = '聯繫貳輪嶼官方 LINE', qr }) {
    if (dialog.open) return;
    if (typeof dialog.showModal !== 'function') {
      window.open(supportsMobileLink ? url : profileUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    opener = trigger;
    titleElement.textContent = title;
    const hasQr = drawLineQr(canvas, qr?.url ?? url);
    canvas.hidden = !hasQr;
    canvas.setAttribute('aria-label', qr?.prompt ?? '掃描 QR Code，在手機 LINE 帶入詢問內容');
    const scanPrompt = qr?.prompt ?? '用手機掃碼即可帶入訊息。';
    const copyPrompt = '可以複製詢問內容，再貼到貳輪嶼的LINE聊天室。';
    description.textContent = hasQr ? `${scanPrompt}也${copyPrompt}` : copyPrompt;
    mobileLink.href = url;
    mobileLink.hidden = !supportsMobileLink;
    profileLink.href = profileUrl;
    draft.value = message;
    draft.hidden = true;
    status.textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function bind(link, options) {
    if (supportsMobileLink) {
      link.href = options.url;
      return;
    }
    if (typeof dialog.showModal !== 'function') return;

    const profileUrl = link.href;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      open({ ...options, profileUrl, opener: link });
    });
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  document.getElementById('closeVehicleLineDialog').addEventListener('click', close);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) opener?.focus({ preventScroll: true });
  });
  document.getElementById('copyVehicleLineDraft').addEventListener('click', async () => {
    const message = draft.value;
    let copied = false;
    try {
      await navigator.clipboard.writeText(message);
      copied = true;
    } catch {
      // Show a selectable draft when clipboard access is unavailable.
    }
    if (!dialog.open || draft.value !== message) return;
    draft.hidden = copied;
    status.textContent = copied ? '已複製，可貼到 LINE 聊天室。' : '請複製已選取的詢問內容。';
    if (!copied) {
      draft.focus();
      draft.select();
    }
  });

  return { bind, open, close, isOpen: () => dialog.open };
})();

for (const link of document.querySelectorAll('[data-line-chat]')) {
  const url = link.dataset.lineChat;
  lineInquiry.bind(link, { url, message: decodeURIComponent(new URL(url).search.slice(1)) });
}
