(() => {
  // 每月活動設定。endsOn 是活動在台灣的最後一天。
  const campaign = {
    title: '限時購車優惠',
    discount: 2000,
    passphrase: '戴蒙0120',
    endsOn: '2027-01-20'
  };

  const dayMs = 24 * 60 * 60 * 1000;
  const expiresAt = Date.parse(`${campaign.endsOn}T00:00:00+08:00`) + dayMs;
  const storageKey = `renmotor:purchase-campaign:${campaign.endsOn}:last-auto-open`;
  const banner = document.getElementById('purchaseCampaign');
  const dialog = document.getElementById('purchaseCampaignDialog');
  const passphrase = document.getElementById('purchasePassphrase');
  const fromQr = new URLSearchParams(location.search).get('purchase-line') === campaign.endsOn;
  const copyField = fromQr ? document.getElementById('purchaseLineDraft') : passphrase;
  const defaultCopyLabel = fromQr ? '複製活動訊息' : '複製密語';
  const copyButton = document.getElementById('copyPurchasePassphrase');
  const copyLabel = copyButton.querySelector('span');
  const copyStatus = document.getElementById('purchaseCopyStatus');
  const joinLink = document.getElementById('joinPurchaseCampaign');
  let expiryTimer;
  let openedFromBanner = false;

  function checkExpiry() {
    window.clearTimeout(expiryTimer);
    const remaining = expiresAt - Date.now();
    if (!(remaining > 0)) {
      banner.hidden = true;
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

  const discount = campaign.discount.toLocaleString('zh-TW');
  for (const title of document.querySelectorAll('[data-campaign-title]')) {
    title.textContent = campaign.title;
  }
  for (const amount of document.querySelectorAll('[data-campaign-discount]')) {
    amount.textContent = discount;
  }
  for (const date of document.querySelectorAll('[data-campaign-date]')) {
    date.dateTime = campaign.endsOn;
    date.textContent = campaign.endsOn.replaceAll('-', '/');
  }
  passphrase.value = campaign.passphrase;
  document.getElementById('purchaseSubtitleDiscount').textContent = `$${discount}`;

  const message = `阿人車庫看見，我要參加${campaign.title}活動：${campaign.passphrase}`;
  const url = createLineChatUrl(message);
  joinLink.addEventListener('click', event => {
    if (!checkExpiry()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  });

  if (fromQr) {
    const label = document.getElementById('purchaseCopyFieldLabel');
    label.htmlFor = copyField.id;
    label.textContent = 'LINE 活動訊息';
    passphrase.hidden = true;
    copyField.value = message;
    copyField.hidden = false;
    dialog.classList.add('purchase-dialog--line');
    dialog.querySelector('.purchase-rules h3').hidden = true;
    document.getElementById('purchaseCampaignRules').textContent =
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

  function openDialog() {
    if (checkExpiry() || dialog.open) return;
    copyLabel.textContent = defaultCopyLabel;
    copyStatus.classList.add('visually-hidden');
    copyStatus.textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function openAutomatically() {
    // 讓單車分享連結及訪客已開啟的對話框優先顯示。
    if (openedFromBanner || location.hash.startsWith('#vehicle/') ||
        document.querySelector('dialog[open], #modal.open') || checkExpiry()) return;

    const now = Date.now();
    try {
      const lastShown = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(lastShown) && lastShown > 0 && now - lastShown < dayMs) return;
      localStorage.setItem(storageKey, String(now));
    } catch {
      // 無法記錄時間時，活動仍可從橫幅開啟。
      return;
    }
    openDialog();
  }

  banner.querySelector('button').addEventListener('click', () => {
    openedFromBanner = true;
    openDialog();
  });
  document.getElementById('closePurchaseCampaign').addEventListener('click', () => dialog.close());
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
  window.setTimeout(() => {
    // 多個分頁同時開啟時，依序檢查並記錄顯示時間。
    if (navigator.locks) {
      navigator.locks.request(storageKey, openAutomatically).catch(openAutomatically);
    } else {
      openAutomatically();
    }
  }, 1000);
})();
