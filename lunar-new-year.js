/* 2027 season: Taiwan time. No analytics, network, sound or persisted state. */
(function () {
  'use strict';
  const START = Date.parse('2027-01-01T00:00:00+08:00');
  const END = Date.parse('2027-02-11T00:00:00+08:00');
  const withinSeason = (now = Date.now()) => now >= START && now < END;
  if (!withinSeason()) return;
  const main = document.querySelector('main');
  if (!main) return;
  const ns = 'http://www.w3.org/2000/svg';
  const section = document.createElement('section');
  section.className = 'ren-lunar-banner';
  section.setAttribute('aria-label', '新春限定');
  // Inline SVGs are decorative: no external image source or layout impact.
  section.innerHTML = `
    <div class="ren-lunar-art" aria-hidden="true">
      <div class="ren-lunar-couplet">羊年如意</div>
      <svg viewBox="0 0 80 84" focusable="false">
        <path d="M47 8C30 12 30 23 27 32s-8 15-18 24" fill="none" stroke="#f1bc60" stroke-width="2.8" stroke-linecap="round"/>
        <g transform="rotate(20 31 29)"><rect x="23" y="15" width="15" height="26" rx="3" fill="#d33c30" stroke="#ffcf75" stroke-width="1.5"/><path d="M25 20h11M25 35h11" stroke="#ffcf75" stroke-width="3"/></g>
        <g transform="rotate(-11 39 48)"><rect x="31" y="33" width="15" height="26" rx="3" fill="#b82426" stroke="#ffcf75" stroke-width="1.5"/><path d="M33 39h11M33 53h11" stroke="#ffcf75" stroke-width="3"/></g>
        <g transform="rotate(32 20 58)"><rect x="13" y="46" width="15" height="28" rx="3" fill="#ea4b33" stroke="#ffcf75" stroke-width="1.5"/><path d="M15 52h11M15 67h11" stroke="#ffcf75" stroke-width="3"/></g>
        <path d="M58 28l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM59 63l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffdc8c"/>
        <circle cx="15" cy="15" r="2" fill="#ffdc8c"/>
      </svg>
    </div>
    <div class="ren-lunar-copy">
      <small lang="en">2027 · LUNAR NEW YEAR</small>
      <strong>羊年行大運</strong>
      <span>新春順騎・平安開運</span>
    </div>
    <div class="ren-lunar-art" aria-hidden="true">
      <svg viewBox="0 0 90 84" focusable="false">
        <path d="M18 23c-9-5-10-13-4-17 7-5 18 2 20 9M65 22c9-5 10-13 4-17-7-5-18 2-20 9" fill="#cf9e63" stroke="#69432e" stroke-width="2.2"/>
        <g fill="#fff3d6" stroke="#d5b784" stroke-width="1.5"><circle cx="26" cy="28" r="13"/><circle cx="41" cy="22" r="16"/><circle cx="57" cy="27" r="14"/><circle cx="22" cy="43" r="12"/><circle cx="62" cy="43" r="12"/></g>
        <ellipse cx="23" cy="40" rx="9" ry="5" fill="#edd4af" transform="rotate(-24 23 40)"/><ellipse cx="62" cy="40" rx="9" ry="5" fill="#edd4af" transform="rotate(24 62 40)"/>
        <rect x="27" y="29" width="31" height="39" rx="16" fill="#f4d4a9" stroke="#a17652" stroke-width="1.5"/>
        <circle cx="36" cy="44" r="2.5" fill="#39281d"/><circle cx="49" cy="44" r="2.5" fill="#39281d"/>
        <path d="M40 51q3-3 6 0-3 5-6 0M43 54q-4 5-8 1m8-1q4 5 8 1" fill="none" stroke="#6e4a36" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="33" cy="51" r="3.5" fill="#eea7a0" opacity=".75"/><circle cx="52" cy="51" r="3.5" fill="#eea7a0" opacity=".75"/>
        <path d="M16 71q16-13 27-4 15-9 29 4l-8 11H24Z" fill="#ecad36" stroke="#ffe096" stroke-width="1.5"/>
        <path d="M16 71q13 6 27-4 15 10 29 4l-8 11H24Z" fill="#b97720" stroke="#ffca66" stroke-width="1.2"/>
        <path d="M61 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffdf8d"/>
      </svg>
      <div class="ren-lunar-couplet">平安順騎</div>
    </div>`;
  main.prepend(section);
  // The decorations below are strictly presentation, never buttons, links or vehicle overlays.
  const decorations = [];
  const hiddenIcons = [];
  const icons = {
    ingot: '<path d="M2 11q3-7 10-5 7-2 10 5l-3 8H5Z" fill="#e6a736" stroke="#ffe090" stroke-width="1.1"/><path d="M2 11q5 4 10 0 5 4 10 0l-3 8H5Z" fill="#b77525" stroke="#f5ca62"/><path d="M11 3l1-2 1 2 2 1-2 1-1 2-1-2-2-1z" fill="#ffdc83"/>',
    lantern: '<path d="M12 1v3m0 15v3m-3 0h6" stroke="#f3cd77" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="12" cy="12" rx="8" ry="8" fill="#c2342c" stroke="#f6c975"/><ellipse cx="12" cy="12" rx="4" ry="8" fill="none" stroke="#f6c975" stroke-width=".8"/><path d="M8 4h8M8 20h8" stroke="#e8c575" stroke-width="2"/>',
    blossom: '<path d="M12 2c3-4 6 0 5 4 4-1 7 3 4 6 4 3 0 7-4 6 1 4-3 7-5 3-3 4-7 1-6-3-4 1-8-3-4-6-3-3 0-7 4-6-1-4 3-8 6-4Z" fill="#bb352c" stroke="#f6cb76"/><circle cx="12" cy="12" r="3.2" fill="#fbd986"/>'
  };
  function icon(kind) {
    const el = document.createElement('span');
    el.className = 'ren-lunar-heading-icon';
    el.setAttribute('aria-hidden','true');
    el.innerHTML = `<svg viewBox="0 0 24 24" focusable="false">${icons[kind]}</svg>`;
    decorations.push(el);
    return el;
  }
  function decorateHeading(selector, kind, replace) {
    const title = document.querySelector(selector);
    if (!title) return;
    if (replace) {
      const original = title.querySelector(':scope > span[aria-hidden="true"]');
      if (original) { hiddenIcons.push([original,original.hidden]);original.hidden=true; }
      title.prepend(icon(kind));
    } else title.append(icon(kind));
  }
  decorateHeading('#hp-new-title','lantern',true);
  decorateHeading('#hp-picks-title','ingot',true);
  decorateHeading('#faq-title','blossom',false);
  decorateHeading('#line-contact-title','lantern',false);
  const footer = document.querySelector('#contact');
  if (footer) {
    const note = document.createElement('div');
    note.className = 'ren-lunar-footer';
    note.innerHTML='<span aria-hidden="true">✦</span><strong>新春快樂・騎車平安</strong><span aria-hidden="true">✦</span>';
    footer.prepend(note); decorations.push(note);
  }
  const sides = document.createElement('div');
  sides.className = 'ren-lunar-sides'; sides.setAttribute('aria-hidden','true');
  sides.innerHTML = `<span class="ren-lunar-side ren-lunar-side-left"><svg viewBox="0 0 24 24" focusable="false">${icons.lantern}</svg><i></i><svg viewBox="0 0 24 24" focusable="false">${icons.ingot}</svg></span><span class="ren-lunar-side ren-lunar-side-right"><svg viewBox="0 0 24 24" focusable="false">${icons.lantern}</svg><i></i><svg viewBox="0 0 24 24" focusable="false">${icons.blossom}</svg></span>`;
  document.body.append(sides); decorations.push(sides);
  document.body.classList.add('ren-lunar-active');
  const overlay = document.createElementNS(ns, 'svg');
  overlay.setAttribute('class', 'ren-lunar-overlay');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('focusable', 'false');
  document.body.append(overlay);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer, last = 0, stopped = false;
  const colors = ['#ffd477','#f35236','#ffb54c','#fff2b8','#e4fa81'];
  function make(name, attrs) {
    const n = document.createElementNS(ns,name);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,String(v));
    return n;
  }
  function expire() {
    if (stopped) return;
    stopped = true; clearTimeout(timer);
    section.remove(); overlay.remove();
    decorations.forEach(node => node.remove());
    hiddenIcons.forEach(([node, prior]) => {node.hidden = prior;});
    document.body.classList.remove('ren-lunar-active');
    document.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', check);
  }
  function check() {
    if (!withinSeason()) { expire(); return; }
    clearTimeout(timer);
    timer = setTimeout(check, Math.min(END - Date.now(), 3600000));
  }
  function onClick(e) {
    if (!withinSeason()) { expire(); return; }
    if (motion.matches || e.detail === 0 || e.button !== 0 || Date.now()-last < 120) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    last = Date.now();
    // No preventDefault/stopPropagation: normal links, filters, sliders and LINE remain unchanged.
    if (overlay.childElementCount >= 3) overlay.firstElementChild.remove();
    const burst = make('g',{transform:`translate(${e.clientX} ${e.clientY})`});
    for (let i=0;i<10;i++) {
      const angle = Math.PI*2*i/10, distance = 30+(i%3)*11,
        x=Math.round(Math.cos(angle)*distance), y=Math.round(Math.sin(angle)*distance);
      const spark = make('g',{opacity:'1'});
      const tint = colors[i%colors.length];
      spark.append(i%3===0
        ? make('path',{d:'M0 -4 L2 -1 L5 0 L2 1 L0 4 L-2 1 L-5 0 L-2 -1 Z',fill:tint})
        : make('circle',{cx:0,cy:0,r:i%2===0?2.3:1.6,fill:tint}));
      spark.append(make('animateTransform',{attributeName:'transform',type:'translate',from:'0 0',to:`${x} ${y}`,dur:'.65s',fill:'freeze'}));
      spark.append(make('animate',{attributeName:'opacity',values:'1;0.9;0',dur:'.65s',fill:'freeze'}));
      burst.append(spark);
    }
    overlay.append(burst);
    setTimeout(()=>burst.remove(),700);
  }
  document.addEventListener('click', onClick, {passive:true});
  document.addEventListener('visibilitychange', check);
  check();
})();
