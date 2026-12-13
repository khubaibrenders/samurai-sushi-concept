/* Ink-brush cursor trail. Behaviour matched to the reference's trail settings
   (brush mode, 0.3 s life, size 0.8, strength 0.4, mouse only, off on touch and
   reduced motion): a tapered body that thickens toward the pointer, 14 dry-brush
   bristles that break up toward the tail, and a soft round head. Ink colour follows
   the page tone (sumi on paper, warm rice-white at night).
   v03 (review board, ink cursor A "keep, calmer"): half the width, 0.2 s life, and it fades to 20 %
   over text, menus and controls so it never crosses what you're reading. */
(function () {
  const cv = document.getElementById('ink');
  if (!cv) return;
  if (matchMedia('(hover: none)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) { cv.remove(); return; }
  const ctx = cv.getContext('2d');
  const LIFE = 200, SIZE = 0.4, STRENGTH = 0.4, BRISTLES = 10;
  const QUIET = 'h1,h2,h3,p,li,a,button,input,.tz,.loc-card,.kk,.ws,.menu-paper,.marker';
  let dim = 1, dimTo = 1;
  const INK = { day: [60, 60, 53], night: [236, 224, 198] };
  let col = INK.day, W = 0, H = 0, raf = 0, idAcc = 0;
  const pts = [];

  const hash = n => { let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967295; };
  const vnoise = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i * 131 + s) * (1 - k) + hash((i + 1) * 131 + s) * k; };
  const rgba = a => `rgba(${col[0]},${col[1]},${col[2]},${Math.max(0, Math.min(1, a))})`;

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  // Catmull-Rom resample every ~3 px
  function smooth(p) {
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)];
      const n = Math.max(1, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 3));
      for (let k = 0; k < n; k++) {
        const s = k / n, s2 = s * s, s3 = s2 * s;
        const cr = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s2 + (-p0 + 3 * p1 - 3 * p2 + p3) * s3);
        out.push({ x: cr(a.x, b.x, c.x, d.x), y: cr(a.y, b.y, c.y, d.y), t: b.t + (c.t - b.t) * s, id: b.id + (c.id - b.id) * s });
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }

  function frame(now) {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    if (pts.length >= 2) draw(now);
    if (pts.length) raf = requestAnimationFrame(frame);
  }

  function draw(now) {
    const p = smooth(pts), n = p.length, maxW = 26 * SIZE;
    dim += (dimTo - dim) * 0.25;
    const fade = Math.max(0, 1 - (now - p[n - 1].t) / LIFE) * dim;
    const nx = new Float32Array(n), ny = new Float32Array(n), w = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, n - 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      nx[i] = -(b.y - a.y) / l; ny[i] = (b.x - a.x) / l;
      w[i] = maxW * Math.pow(i / (n - 1), 0.85);           // tail 0 → head full width
    }
    // body: a filled ribbon, narrower than the bristles, eased in from 30 % of the length
    const body = i => { const t = i / (n - 1), k = Math.min(1, Math.max(0, (t - 0.3) / 0.3)); return w[i] * 0.62 * k * k * (3 - 2 * k); };
    ctx.fillStyle = rgba(STRENGTH * 0.92 * fade);
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const h = body(i) / 2; i ? ctx.lineTo(p[i].x + nx[i] * h, p[i].y + ny[i] * h) : ctx.moveTo(p[i].x + nx[i] * h, p[i].y + ny[i] * h); }
    for (let i = n - 1; i >= 0; i--) { const h = body(i) / 2; ctx.lineTo(p[i].x - nx[i] * h, p[i].y - ny[i] * h); }
    ctx.closePath(); ctx.fill();
    // bristles: dry-brush strands that skip more often toward the tail
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    for (let b = 0; b < BRISTLES; b++) {
      const off = (b / (BRISTLES - 1) - 0.5) * 0.92;
      const ink = (0.45 + 0.55 * hash(b * 7 + 3)) * (1 - Math.abs(off) * 0.9);
      const thick = (1.2 + hash(b * 13) * 0.9) / BRISTLES;
      let open = false, seg = 0;
      const end = () => { if (open) ctx.stroke(); open = false; };
      for (let i = 0; i < n; i++) {
        const v = i / (n - 1), dry = Math.pow(1 - v, 1.3);
        const on = vnoise(p[i].id / 7, b * 17 + 5) >= dry * 0.95 - 0.05;
        const x = p[i].x + nx[i] * off * w[i], y = p[i].y + ny[i] * off * w[i];
        if (!on) { end(); continue; }
        if (!open || seg >= 6) {
          if (open) { ctx.lineTo(x, y); ctx.stroke(); }
          ctx.strokeStyle = rgba(STRENGTH * ink * fade * (0.35 + 0.65 * v));
          ctx.lineWidth = Math.max(0.6, w[i] * thick);
          ctx.beginPath(); ctx.moveTo(x, y); open = true; seg = 0;
        } else { ctx.lineTo(x, y); seg++; }
      }
      end();
    }
    // head: soft oval in the direction of travel
    const hd = p[n - 1], tl = p[Math.max(0, n - 4)], r = maxW * 0.36;
    const g = ctx.createRadialGradient(hd.x, hd.y, 0, hd.x, hd.y, r * 1.2);
    g.addColorStop(0, rgba(STRENGTH * fade)); g.addColorStop(0.75, rgba(STRENGTH * 0.92 * fade)); g.addColorStop(1, rgba(0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(hd.x, hd.y, r * 1.2, r, Math.atan2(hd.y - tl.y, hd.x - tl.x), 0, Math.PI * 2); ctx.fill();
  }

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now(), last = pts[pts.length - 1];
    const d = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) : 0;
    if (!last || d >= 2) { idAcc += last ? d / 6 : 0; pts.push({ x: e.clientX, y: e.clientY, t: now, id: idAcc }); }
    if (pts.length > 120) pts.splice(0, pts.length - 120);
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pts.length = 0; });
  document.addEventListener('pointerover', e => { dimTo = e.target.closest && e.target.closest(QUIET) ? 0.2 : 1; }, { passive: true });
  addEventListener('resize', size);
  size();
  window.setInkTone = tone => { col = INK[tone] || INK.day; };
})();
