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
  giftBanner.style.marginTop = '10px';
  originalBanner.after(giftBanner);
  originalDialog.after(giftDialog);

  // 共用活動注意事項：有活動才顯示，僅剩一項時不再顯示二選一提醒。
  const campaignNotice = document.createElement('div');
  campaignNotice.className = 'wrap purchase-campaign';
  campaignNotice.id = 'purchaseCampaignNotice';
  campaignNotice.hidden = true;
  const noticeText = document.createElement('p');
  noticeText.style.cssText = 'margin:10px 0 0;padding:0 4px;color:#b9beb4;font-size:.875rem;line-height:1.7;';
  const purchaseOnly = document.createElement('span');
  purchaseOnly.style.cssText = 'display:block;color:#a3ff12;font-weight:750;';
  const exclusive = document.createElement('strong');
  exclusive.style.cssText = 'display:block;color:#a3ff12;font-weight:750;';
  exclusive.textContent = '・兩項優惠不能同時使用，一台車選其中一項！！';
  noticeText.append(purchaseOnly, exclusive);
  campaignNotice.append(noticeText);
  giftBanner.after(campaignNotice);

  function updateCampaignNotice() {
    const activeCount = Number(!originalBanner.hidden) + Number(!giftBanner.hidden);
    campaignNotice.hidden = activeCount === 0;
    purchaseOnly.textContent = activeCount === 2
      ? '※兩項優惠活動只適用購車，不適用販售車輛(收購車輛)'
      : '※本優惠活動只適用購車，不適用販售車輛(收購車輛)';
    exclusive.hidden = activeCount !== 2;
    exclusive.style.display = activeCount === 2 ? 'block' : 'none';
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
  if (qrCampaign || campaign !== autoCampaign) return;
  window.setTimeout(() => {
    // 多個分頁同時開啟時，依序檢查並記錄顯示時間。
    if (navigator.locks) {
      navigator.locks.request(storageKey, openAutomatically).catch(openAutomatically);
    } else {
      openAutomatically();
    }
  }, 1000);
  }
})();
