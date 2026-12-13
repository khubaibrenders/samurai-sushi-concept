/* Samurai Sushi pitch concept v03: full-page scroll opening, byōbu-panel journey, tanzaku menu,
   ink-spread evening, illustrated map, menu overlay. */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const horizMQ = matchMedia('(min-width: 810px) and (orientation: landscape)');
  let horiz = horizMQ.matches;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (t, a, d) => clamp((t - a) / d, 0, 1);

  /* ---------------------------------------------------------------- easing (CSS cubic-bezier) */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
      if (Math.abs(X(t) - x) > 1e-4) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 30; i++) { const v = X(t); if (Math.abs(v - x) < 1e-5) break; v < x ? (lo = t) : (hi = t); t = (lo + hi) / 2; } }
      return Y(t);
    };
  }
  const SPLIT = bezier(0.2, 0, 0, 1);            // reference roller split (RMSE 0.020)

  /* ---------------------------------------------------------------- menu lists filled from the Newark data */
  const byCat = Object.fromEntries(MENU.map(c => [c.c, c]));
  const price = p => esc(p).replace('|', ' / ');
  $$('.ws-list[data-menu]').forEach(ol => {
    const cats = ol.dataset.menu.split('|'), n = +ol.dataset.n || 99, short = ol.dataset.short;
    let html = '', k = 0;
    cats.forEach(cn => {
      const c = byCat[cn]; if (!c) return;
      if (cats.length > 1) html += `<li class="cat">${esc(cn)}</li>`;
      c.i.forEach(it => { if (k++ < n) html += `<li><b>${esc(it.n)}<span class="pr">${price(it.p)}</span></b>${!short && it.d ? `<small>${esc(it.d)}</small>` : ''}</li>`; });
    });
    ol.innerHTML = html;
  });
  $$('.kk .ppr[data-menu]').forEach(p => {
    const c = byCat[p.dataset.menu];
    $('ol', p).innerHTML = c.i.slice(0, +p.dataset.n).map(it => `<li>${esc(it.n)}<i></i><span>${price(it.p)}</span></li>`).join('');
  });
  const RAMEN_JP = { 'Tonkotsu': '豚骨', 'Miso Seafood': '海鮮', 'Miso Veggie': '野菜', 'Chicken Ramen': '鶏' };
  // each strip: the Japanese name as written on a ramen-shop wall, the price, and the English name under it
  $$('.wall-tags').forEach(ul => { ul.innerHTML = byCat.Ramen.i.map(it => `<li><span class="jp" aria-hidden="true">${RAMEN_JP[it.n] || ''}</span><span class="p">${esc(it.p)}</span><span class="en">${esc(it.n.replace(' Ramen', ''))}</span></li>`).join(''); });

  /* ---------------------------------------------------------------- tanzaku wall (all 17 cuts) */
  const JP = { 'Tuna': '鮪', 'Chu-toro': '中トロ', 'O-toro': '大トロ', 'Salmon': 'サーモン', 'King Salmon': 'キングサーモン', 'Kanpachi': '間八', 'Hamachi': 'はまち', 'Madai': '真鯛', 'Eel': '鰻', 'Ebi': '海老', 'Botan Ebi': '牡丹海老', 'Tako': '蛸', 'Scallop': '帆立', 'Kani': '蟹', 'Tamago': '玉子', 'Tobiko': 'とびこ', 'Ikura': 'いくら' };
  const sushi = byCat['Sushi / Sashimi'].i, wall = $('.tz-wall'), nig = $('#nigiri'), card = $('.pick-card');
  wall.innerHTML = sushi.map(it => `<li><button class="tz" type="button" aria-pressed="false" data-k="${esc(it.n)}"><span class="jp" aria-hidden="true">${JP[it.n] || ''}</span><span class="p">${esc(it.p)}</span><span class="en">${esc(it.n)}</span></button></li>`).join('');
  function pickSushi(k, quiet) {
    const it = sushi.find(i => i.n === k); if (!it) return;
    $$('.tz', wall).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    const foods = $$('.food', nig), has = foods.some(f => f.dataset.k === k);
    foods.forEach(f => f.classList.toggle('on', f.dataset.k === k));
    nig.classList.toggle('has-pick', has);
    card.innerHTML = `<p class="pk-jp" aria-hidden="true">${JP[k] || ''}</p><p class="pk-n">${esc(it.n)} <span class="pr">${esc(it.p)}</span></p><p class="pk-d">${it.d ? esc(it.d) + ' · ' : ''}2 pieces${has ? '' : ' · photo to come'}</p>`;
    if (!quiet) { card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap'); }
  }
  wall.addEventListener('click', e => { const b = e.target.closest('.tz'); if (b) pickSushi(b.dataset.k); });
  wall.addEventListener('mouseover', e => { const b = e.target.closest('.tz'); if (b && b.getAttribute('aria-pressed') !== 'true') pickSushi(b.dataset.k, true); });
  pickSushi('O-toro', true);

  /* ---------------------------------------------------------------- locations (references/locations.md) */
  const LOCS = [
    { id: 'newark', n: 'Newark', jp: 'ニューアーク', a: 'Newark, NJ 07103', a2: 'Street address to be confirmed', t: '(201) 359-5336', tel: '+12013595336', h: 'Hours to be confirmed', note: 'The full dine-in menu, the bar and the sake list.', q: 'Samurai Sushi Newark NJ 07103', main: true },
    { id: 'east-rutherford', n: 'East Rutherford', jp: 'イーストラザフォード', a: '245 Paterson Ave', a2: 'East Rutherford, NJ 07073', t: '(201) 896-1760', tel: '+12018961760', h: 'Daily 12–10 pm', note: 'Near MetLife Stadium and the Meadowlands.', q: '245 Paterson Ave, East Rutherford, NJ 07073' },
    { id: 'hoboken', n: 'Hoboken', jp: 'ホーボーケン', a: '464 Newark St', a2: 'Hoboken, NJ 07030', t: '(551) 451-1647', tel: '+15514511647', h: 'Daily 12–10 pm', q: '464 Newark St, Hoboken, NJ 07030' },
    { id: 'jersey-city', n: 'Jersey City', jp: 'ジャージーシティ', a: '467 Communipaw Ave', a2: 'Jersey City, NJ 07304', t: '(201) 309-1323', tel: '+12013091323', h: 'Daily 3–10 pm', q: '467 Communipaw Ave, Jersey City, NJ 07304' },
    { id: 'edgewater', n: 'Edgewater', jp: 'エッジウォーター', a: '824 River Rd', a2: 'Edgewater, NJ', t: '(201) 936-2221', tel: '+12019362221', h: 'Daily 12–10 pm', note: 'On the Hudson, across from Manhattan.', q: '824 River Rd, Edgewater, NJ' },
  ];
  const marks = $('.markers'), list = $('.loc-list'), locCard = $('#loc-card');
  marks.innerHTML = MAP_MARKERS.map((m, i) => { const L = LOCS.find(l => l.id === m.id); return `<button class="marker${L.main ? ' main' : ''}" type="button" role="tab" id="mk-${L.id}" aria-selected="false" aria-controls="loc-card" style="--mx:${m.x}%;--my:${m.y}%" data-id="${L.id}" aria-label="${L.n}"><span class="seal"><img src="img/samurai-crest-white.svg" alt=""></span><span class="tag">${L.n}</span></button>`; }).join('');
  list.innerHTML = LOCS.map(L => `<li role="presentation"><button type="button" role="tab" aria-selected="false" aria-controls="loc-card" data-id="${L.id}">${L.n}</button></li>`).join('');
  function pickLoc(id, quiet) {
    const L = LOCS.find(l => l.id === id); if (!L) return;
    $$('[data-id]').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id));
    const sel = $(`.marker[data-id="${id}"]`); if (sel) { sel.querySelector('.seal').style.animation = 'none'; void sel.offsetWidth; sel.querySelector('.seal').style.animation = ''; }
    locCard.innerHTML = `<p class="jp" aria-hidden="true">${L.jp}</p><h3>${L.n}</h3><p>${esc(L.a)}<br>${esc(L.a2)}<br><a href="tel:${L.tel}">${L.t}</a><br>${L.h}</p>${L.note ? `<p class="note">${L.note}</p>` : ''}`
      + `<div class="acts"><a class="hanko-btn" href="https://njsamurai.com/" target="_blank" rel="noopener"><span class="seal"><img src="img/samurai-crest-white.svg" alt=""></span><span class="t">Order</span></a>`
      + `<a class="line-link small" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(L.q)}" target="_blank" rel="noopener">Directions</a><a class="line-link small" href="tel:${L.tel}">Call</a></div>`;
    if (!quiet) { locCard.classList.remove('swap'); void locCard.offsetWidth; locCard.classList.add('swap'); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('.marker,.loc-list button'); if (b) pickLoc(b.dataset.id); });
  pickLoc('newark', true);

  /* ---------------------------------------------------------------- rollers: one pair for the whole visit */
  const rollL = $('.roller.l'), rollR = $('.roller.r'), paper = $('#paper'), journey = $('#journey'), track = $('#track');
  const rL = new Roller($('canvas', rollL)), rR = new Roller($('canvas', rollR));
  let W = 0, H = 0, rw = 0, restL = 0, restR = 0, closedL = 0, closedR = 0;
  const turnOf = d => d / (Math.PI * rw);
  function rigMeasure() {
    W = document.documentElement.clientWidth; H = innerHeight;
    rw = rollL.offsetWidth;
    // landscape: the rolls stand upright and part left/right; phones (portrait): they lie across the page and
    // part up/down, like a hanging scroll (kakemono) being opened
    const span = horiz ? W : H;
    closedL = span / 2 - rw; closedR = span / 2;  // sealed: the two rolls touch in the middle
    restL = 0; restR = span - rw;                 // open: one at each edge of the page (full-page scroll, as the reference)
  }

  /* ---------------------------------------------------------------- opening: no zoom, the rollers roll apart */
  const T = { seal: 300, lead: 180, split: 1500, settle: 80 };
  const tSplit = T.lead, tEnd = tSplit + T.split + T.settle;
  const seal = $('.intro-seal'), feet = $$('.foot-wave');
  let opened = false, done = false, t0 = 0, sp = 0, cur = 0;

  function setRig(p) {
    const xl = (restL - closedL) * p, xr = (restR - closedR) * p;
    if (horiz) {
      rollL.style.transform = `translate3d(${(closedL + xl).toFixed(2)}px,0,0)`;
      rollR.style.transform = `translate3d(${(closedR + xr).toFixed(2)}px,0,0)`;
    } else {
      // the roll element is rw wide and W tall; turned 90° about its top-left corner it lies across the page
      rollL.style.transform = `translate3d(${W}px,${(closedL + xl).toFixed(2)}px,0) rotate(90deg)`;
      rollR.style.transform = `translate3d(${W}px,${(closedR + xr).toFixed(2)}px,0) rotate(90deg)`;
    }
    clipPaper(closedL + xl + rw / 2, closedR + xr + rw / 2);
    rL.roll(turnOf(-xl) + turnOf(-cur)); rR.roll(turnOf(-xr) + turnOf(-cur));
  }
  function clipPaper(cl, cr) {
    if (horiz) {
      const pl = rw / 2, pr = W - rw / 2;
      if (cl <= pl + 0.5 && cr >= pr - 0.5) { paper.style.clipPath = ''; return; }
      paper.style.clipPath = `inset(0px ${(pr - cr).toFixed(2)}px 0px ${(cl - pl).toFixed(2)}px)`;
    } else {
      if (done) return;
      // cl / cr are the two roll centres measured down the page: the paper shows between them
      journey.style.clipPath = `inset(${cl.toFixed(2)}px 0px ${Math.max(0, journey.offsetHeight - cr).toFixed(1)}px 0px)`;
    }
  }
  function introFrame(t) {
    sp = SPLIT(seg(t, tSplit, T.split));
    setRig(sp);
    const so = 1 - seg(t, 0, T.seal);
    seal.style.opacity = so;
    seal.style.transform = `translate(-50%,-50%) translate3d(0,${(1 - so) * 1.5}vh,0)`;
    const gone = seg(t, tSplit, 600);
    feet.forEach(el => (el.style.opacity = (0.85 * (1 - gone)).toFixed(3)));
    if (t >= tSplit + T.split * 0.18) $('#hero').classList.add('in');
  }
  function finishIntro() {
    done = true;
    root.classList.add('intro-done', 'revealed');
    $('#rig').style.pointerEvents = 'none';     // the rig covers the page: once open it must never take clicks
    root.classList.remove('sealed', 'opening');
    $('#hero').classList.add('in');
    setRig(1);
    if (!horiz) journey.style.clipPath = 'inset(0px 0px 0px 0px)';
    lastT = performance.now();
  }
  function open() {
    if (opened) return;
    opened = true;
    root.classList.add('opening'); root.classList.remove('sealed');
    if (reduce) { introFrame(tEnd); finishIntro(); return; }
    t0 = performance.now();
    const step = now => { const t = now - t0; introFrame(t); if (t < tEnd) requestAnimationFrame(step); else finishIntro(); };
    requestAnimationFrame(step);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  root.classList.add('sealed');
  addEventListener('wheel', e => { if (!opened && e.deltaY > 0) open(); }, { passive: true });
  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => { if (!opened && ty !== null && ty - e.touches[0].clientY > 12) open(); }, { passive: true });
  addEventListener('keydown', e => { if (!opened && [' ', 'Enter', 'ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); open(); } });
  $('#rig').addEventListener('click', open);
  $('#open-btn').addEventListener('click', open);
  $('#rig').style.pointerEvents = 'auto';
  if (reduce) requestAnimationFrame(open);       // reduced motion: no unrolling, the scroll is simply open
  feet.forEach(el => {
    const fl = el.classList.contains('r') ? ' scaleX(-1)' : '';
    el.style.transform = fl.trim();
    el.style.opacity = 0.85;
    el.animate([{ opacity: 0, transform: `translate3d(0,6vh,0)${fl}` }, { opacity: 0.85, transform: `translate3d(0,0,0)${fl}` }], { duration: 900, delay: 250, easing: 'cubic-bezier(0,0,.58,1)', fill: 'backwards' });
  });

  /* ---------------------------------------------------------------- evening: sumi ink spreads into the paper */
  const dusk = $('#dusk'), inkCv = $('.inkzone', dusk), inkCx = inkCv.getContext('2d');
  const zoneDay = $('.zone.day'), zoneNight = $('.zone.night');
  const maskCv = document.createElement('canvas'), maskCx = maskCv.getContext('2d');
  // v08: WebKit (every iPhone browser) throws if a pattern is made from an image that isn't decoded yet,
  // so the paper pattern waits for load + decode, like the rollers' skin
  const washi = new Image(); let paperPat = null, washiOK = false;
  const washiLoaded = new Promise(r => { washi.onload = r; washi.onerror = r; });
  washi.src = 'img/washi.webp';
  (washi.complete ? Promise.resolve() : washiLoaded)
    .then(() => (washi.decode ? washi.decode().catch(() => {}) : 0))
    .then(() => { washiOK = !!washi.naturalWidth; paperPat = null; lastP = -1; if (typeof drawInk === 'function' && noise) drawInk(lastInkP); });
  let iw = 0, ih = 0, noise = null, inkImg = null, lastP = -1, cw = 0, ch = 0, lastInkP = 0.62;
  function inkSize() {
    const w = Math.max(2, Math.round(dusk.offsetWidth / 3)), h = Math.max(2, Math.round(dusk.offsetHeight / 3));   // mask at 1/3 res: the edge is soft anyway
    const d = Math.min(devicePixelRatio || 1, 2);
    const W2 = Math.max(2, Math.round(dusk.offsetWidth * d)), H2 = Math.max(2, Math.round(dusk.offsetHeight * d));
    if (W2 !== cw || H2 !== ch) { cw = inkCv.width = W2; ch = inkCv.height = H2; lastP = -1; }
    if (w === iw && h === ih) return;
    iw = maskCv.width = w; ih = maskCv.height = h; lastP = -1;
    inkImg = maskCx.createImageData(w, h);
    const g = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; };
    noise = new Float32Array(w * h);
    const sc = 30 * (h / 300);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = 0, f = 1 / sc, amp = .55; for (let o = 0; o < 5; o++) { a += vn(x * f, y * f * 1.3) * amp; f *= 2.1; amp *= .5; }
      noise[y * w + x] = a;
    }
  }
  // p = 0: only the right edge is ink (it joins the night sheet); p = 1: the whole zone is ink
  function drawInk(p) {
    lastInkP = p;
    p = Math.round(p * 400) / 400;
    if (p === lastP || !noise) return; lastP = p;
    const d = inkImg.data, t = 0.12 + p * 1.25;
    for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
      const i = y * iw + x, v = (horiz ? 1 - x / iw : 1 - y / ih) + (noise[i] - .5) * .5;
      let a = clamp((t - v) * 7, 0, 1);
      if (!horiz) { const e = clamp(y / (ih * 0.22), 0, 1); a *= e * e * (3 - 2 * e); }   // phones: paper meets the page above cleanly
      if (horiz ? x >= iw - 2 : y >= ih - 2) a = 1;
      const k = i * 4;
      d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = (1 - a) * 255;          // paper left where the ink has not reached
    }
    maskCx.putImageData(inkImg, 0, 0);
    const c = inkCx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, cw, ch);
    c.imageSmoothingEnabled = true;
    c.drawImage(maskCv, 0.5, 0.5, iw - 1, ih - 1, 0, 0, cw, ch);   // sample inside the mask so its borders don't fade to night
    // a faint wet edge: ink soaking into the paper just ahead of the front
    c.globalCompositeOperation = 'source-in';
    if (washiOK && !paperPat) { try { paperPat = c.createPattern(washi, 'repeat'); } catch (e) { paperPat = null; } }
    if (paperPat) {
      const k = 512 / washi.naturalWidth * (cw / dusk.offsetWidth), ox = -((horiz ? duskL : 0) % 512) * (cw / dusk.offsetWidth);
      const oy = horiz ? 0 : -((dusk.offsetTop) % 512) * (cw / dusk.offsetWidth);   // phones: align with the page's paper
      paperPat.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy]));
      c.fillStyle = '#f3ecdd'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = paperPat; c.fillRect(0, 0, cw, ch);
    } else { c.fillStyle = '#f3ecdd'; c.fillRect(0, 0, cw, ch); }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------------------------------------------------------- horizontal journey */
  const chaps = $$('.chap'), pars = $$('[data-par]');
  const chapJp = $('.chap-jp'), chapEn = $('.chap-en'), rodBar = $('.rod');
  let maxX = 0, last = -1, geo = [], parGeo = [], duskL = 0, duskW = 0, lastT = performance.now(), chapIdx = -1, PW = 0;

  function measure() {
    horiz = horizMQ.matches;
    rigMeasure();
    [rL, rR].forEach(r => r.resize());
    if (!horiz) {
      root.style.removeProperty('--pw');
      journey.style.height = ''; track.style.transform = ''; pars.forEach(p => (p.style.transform = '')); paper.style.clipPath = '';
      inkSize(); lastP = -1; drawInk(0.62);
      setRig(opened ? (done ? 1 : sp) : 0); return;
    }
    journey.style.clipPath = '';
    PW = W - rw;                                   // paper visible between the roller centres
    root.style.setProperty('--pw', (PW / 3).toFixed(2) + 'px');
    const prev = track.style.transform; track.style.transform = 'none';
    maxX = Math.max(0, track.scrollWidth - PW);
    journey.style.height = maxX + H + 'px';
    geo = chaps.map(c => ({ el: c, left: c.offsetLeft, w: c.offsetWidth, pns: $$('.pn', c).map(p => ({ el: p, left: c.offsetLeft + p.offsetLeft })) }));
    const pl = paper.getBoundingClientRect().left;
    parGeo = pars.map(el => { el.style.transform = ''; const r = el.getBoundingClientRect(); return { el, c: r.left - pl + r.width / 2, f: 1 - +el.dataset.par }; });
    duskL = dusk.offsetLeft; duskW = dusk.offsetWidth;
    zoneDay.style.width = duskL + 'px';
    zoneNight.style.left = duskL + 'px'; zoneNight.style.width = (track.scrollWidth - duskL) + 'px';
    track.style.transform = prev;
    cur = Math.min(cur, maxX);
    inkSize();
    last = -1;
    setRig(opened ? (done ? 1 : sp) : 0);
  }

  function setChapter(i) {
    if (i === chapIdx) return; chapIdx = i;
    const [jp, en] = chaps[i].dataset.chapter.split('|');
    chapJp.textContent = jp; chapEn.textContent = en;
  }

  function tick(now) {
    const dt = Math.min(64, now - lastT); lastT = now;
    if (horiz && done) {
      const target = clamp(scrollY - journey.offsetTop, 0, maxX);
      cur += (target - cur) * (1 - Math.pow(0.9, dt / 16.67));   // Lenis-like lerp 0.1 per 60 Hz frame
      if (Math.abs(target - cur) < 0.05) cur = target;
      const x = Math.round(cur * 100) / 100;
      if (x !== last) {
        last = x;
        track.style.transform = `translate3d(${-x}px,0,0)`;
        for (const p of parGeo) {
          const off = (x + PW / 2 - p.c) * p.f;
          if (Math.abs(p.c - x - PW / 2) < PW * 1.6) p.el.style.transform = `translate3d(${off.toFixed(1)}px,0,0)`;
        }
        rL.roll(turnOf(-(restL - closedL)) + turnOf(-x)); rR.roll(turnOf(-(restR - closedR)) + turnOf(-x));
        let ci = 0;
        geo.forEach((g, i) => {
          if (g.left - x < PW * 0.8) g.el.classList.add('in');
          if (g.left <= x + PW * 0.5) ci = i;
        });
        setChapter(ci);
        // evening: ink progress from the dusk zone's position on screen
        const p = clamp((PW - (duskL - x)) / (PW + duskW), 0, 1);
        if (duskL - x < PW + 40 && duskL + duskW - x > -40) drawInk(p);
        const night = clamp((x + PW * 0.55 - duskL) / (duskW * 0.9), 0, 1);
        root.style.setProperty('--night', night.toFixed(3));
        rodBar.style.setProperty('--p', maxX ? (x / maxX).toFixed(4) : 0);
        const tone = night > 0.5 ? 'night' : 'day';
        if (root.dataset.tone !== tone) { root.dataset.tone = tone; window.setInkTone && setInkTone(tone); }
      }
    }
    requestAnimationFrame(tick);
  }

  // vertical mode: reveals and tone by observer
  const io = new IntersectionObserver(es => es.forEach(e => { if (!horiz && e.isIntersecting && done) e.target.classList.add('in'); }), { rootMargin: '0px 0px -12% 0px' });
  chaps.forEach(c => io.observe(c));
  const toneIO = new IntersectionObserver(es => es.forEach(e => {
    if (horiz || !e.isIntersecting) return;
    const n = e.target.classList.contains('night') || e.target.id === 'dusk' ? 1 : 0;
    root.style.setProperty('--night', n); root.classList.toggle('night-top', !!n);
    const tone = n ? 'night' : 'day'; if (root.dataset.tone !== tone) { root.dataset.tone = tone; window.setInkTone && setInkTone(tone); }
  }), { rootMargin: '0px 0px -92% 0px' });
  chaps.forEach(c => toneIO.observe(c));

  let rz = 0;
  addEventListener('resize', () => { measure(); cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); });
  rollerReady.then(measure);
  addEventListener('load', measure);
  document.fonts && document.fonts.ready.then(measure);
  measure();
  requestAnimationFrame(tick);

  /* ---------------------------------------------------------------- jumps */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-jump]'); if (!a) return;
    e.preventDefault();
    if (!opened) { open(); return; }
    const p = document.getElementById(a.dataset.jump);
    if (horiz) scrollTo({ top: journey.offsetTop + Math.min(maxX, p.offsetLeft), behavior: 'instant' });
    else p.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------------------------------------------------------------- menu overlay */
  const menu = $('#menu'), tabs = $('.menu-tabs'), body = $('.menu-body'), search = $('.menu-search');
  let lastFocus = null;
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  function renderMenu(q = '') {
    q = q.trim().toLowerCase();
    let html = '';
    MENU.forEach(c => {
      const items = c.i.filter(it => !q || (it.n + ' ' + it.d).toLowerCase().includes(q));
      if (!items.length) return;
      html += `<section class="menu-sec" id="m-${slug(c.c)}"><h3>${esc(c.c)}<small>${c.m === 'drinks' ? 'Drinks' : 'Food'}</small></h3><ul class="menu-list">` +
        items.map(it => `<li><div class="row"><b>${esc(it.n)}</b><span>${price(it.p)}</span></div>${it.d ? `<p class="desc">${esc(it.d)}</p>` : ''}${it.t && it.t.length ? `<p class="tags">${it.t.map(esc).join(' · ')}</p>` : ''}</li>`).join('') + '</ul></section>';
    });
    body.innerHTML = html || '<p class="menu-empty">Nothing on the menu matches that.</p>';
  }
  tabs.innerHTML = MENU.map(c => `<button type="button" data-to="${slug(c.c)}">${esc(c.c)}</button>`).join('');
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = document.getElementById('m-' + b.dataset.to); if (s) body.scrollTo({ top: s.offsetTop - body.offsetTop - 6, behavior: reduce ? 'auto' : 'smooth' }); });
  body.addEventListener('scroll', () => {
    let curSec = null;
    $$('.menu-sec', body).forEach(s => { if (s.offsetTop - body.offsetTop - body.scrollTop < 60) curSec = s.id.slice(2); });
    $$('button', tabs).forEach(b => b.setAttribute('aria-current', b.dataset.to === curSec));
    const on = $('button[aria-current=true]', tabs); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, { passive: true });
  search.addEventListener('input', () => renderMenu(search.value));
  function openMenu(cat) {
    lastFocus = document.activeElement;
    if (!opened) { opened = true; introFrame(tEnd); finishIntro(); }
    renderMenu(search.value = '');
    menu.hidden = false;
    root.style.overflow = 'hidden';
    menu.classList.remove('opening'); void menu.offsetWidth; menu.classList.add('opening');
    requestAnimationFrame(() => {
      const s = cat && document.getElementById('m-' + slug(cat.split('|')[0]));
      body.scrollTop = s ? s.offsetTop - body.offsetTop - 6 : 0;
      body.dispatchEvent(new Event('scroll'));
      $('.menu-close').focus();
    });
  }
  function closeMenu() { menu.hidden = true; root.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-open-menu]'); if (!b) return; e.preventDefault(); openMenu(b.dataset.cat); });
  $('.menu-close').addEventListener('click', closeMenu);
  menu.addEventListener('click', e => { if (e.target === menu) closeMenu(); });
  addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') {
      const f = $$('button, input, [tabindex="-1"]', menu).filter(x => x.offsetParent);
      const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  window.__samurai = { open, introFrame, T, tEnd, measure, drawInk };
})();
