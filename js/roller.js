/* Lacquer roller: draws the unwrapped skin onto a canvas as a true cylinder.
   Each output column samples the skin at asin(x) so the pattern compresses toward
   the edges, then a fixed light/shade gradient and end caps go on top.
   roll(turns) only redraws when the turn value changes. */
(function () {
  // v08: on a phone reload the skin comes from the cache and reports complete before it is decoded;
  // drawing it then gives an empty copy (the rolls showed only their shading). So the rolls draw
  // nothing until the skin has loaded AND decoded, and then rebuild their copy of it.
  const skin = new Image();
  let skinOK = false;
  const loaded = new Promise(r => { skin.onload = r; skin.onerror = r; });
  skin.src = 'img/roller-skin.webp';
  const ready = (skin.complete ? Promise.resolve() : loaded)
    .then(() => (skin.decode ? skin.decode().catch(() => {}) : 0))
    .then(() => { skinOK = !!skin.naturalWidth; });
  const all = new Set();

  class Roller {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.res = opts.res || 1;          // extra backing resolution (the intro starts scaled up)
      this.turn = 0;
      this.drawn = null;
      all.add(this);
      this.resize();
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      // getBoundingClientRect includes transforms: use offset sizes (layout size)
      const w = this.c.offsetWidth || r.width, h = this.c.offsetHeight || r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.res;
      const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.min(4096, Math.round(h * dpr)));
      if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
      this.W = W; this.H = H;
      const kv = getComputedStyle(this.c).getPropertyValue('--knob').trim();
      this.knob = kv.endsWith('vh') ? parseFloat(kv) * innerHeight / 100 : parseFloat(kv) || 0;
      this.shade = null;
      this.drawn = null;
      this.draw();
    }
    roll(turn) { this.turn = turn; this.draw(); }
    draw() {
      if (!skinOK) return;
      const t = ((this.turn % 1) + 1) % 1;
      const key = Math.round(t * 2000);
      if (key === this.drawn) return;
      this.drawn = key;
      const { ctx, W, H } = this, SW = skin.naturalWidth, SH = skin.naturalHeight;
      // knobs (jiku) stand past each end of the roll: their length comes from the CSS --knob value
      const knob = Math.round(this.knob * (H / (this.c.offsetHeight || 1)));
      const top = knob, bot = H - knob, bh = bot - top;
      ctx.clearRect(0, 0, W, H);
      // cylinder body: column x shows skin column u = asin(nx)/(2pi) + turn  (front half = 0.5 of the circumference)
      // v03: the skin is pre-scaled to the roll's height once, and the asin warp is drawn as ~28 slices
      // (each a straight run of skin columns) instead of one drawImage per pixel column: same look, ~5x cheaper.
      if (!this.pre || this.pre.height !== bh) {
        this.pre = document.createElement('canvas');
        this.pre.width = SW; this.pre.height = Math.max(1, bh);
        this.pre.getContext('2d').drawImage(skin, 0, 0, SW, SH, 0, 0, SW, bh);
      }
      const src = this.pre, N = 28;
      const uAt = x => Math.asin(Math.max(-1, Math.min(1, (x / W) * 2 - 1))) / (2 * Math.PI) + t;
      for (let k = 0; k < N; k++) {
        // denser slices near the edges, where asin changes fastest
        const e0 = (1 - Math.cos(Math.PI * k / N)) / 2, e1 = (1 - Math.cos(Math.PI * (k + 1) / N)) / 2;
        const x0 = Math.floor(e0 * W), x1 = Math.ceil(e1 * W);
        if (x1 <= x0) continue;
        let u0 = uAt(x0 + 0.01), u1 = uAt(x1 - 0.01);
        const f0 = ((u0 % 1) + 1) % 1, span = (u1 - u0) * SW;
        const sx = f0 * SW;
        if (sx + span <= SW) ctx.drawImage(src, sx, 0, Math.max(0.5, span), bh, x0, top, x1 - x0, bh);
        else {                                   // the slice wraps around the seam of the skin
          const a = SW - sx, wa = (x1 - x0) * a / span;
          ctx.drawImage(src, sx, 0, Math.max(0.5, a), bh, x0, top, wa, bh);
          ctx.drawImage(src, 0, 0, Math.max(0.5, span - a), bh, x0 + wa, top, x1 - x0 - wa, bh);
        }
      }
      if (!this.shade) {
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, 'rgba(20,0,0,.8)');
        g.addColorStop(0.1, 'rgba(30,0,0,.36)');
        g.addColorStop(0.27, 'rgba(255,235,225,.10)');
        g.addColorStop(0.36, 'rgba(255,240,230,.30)');
        g.addColorStop(0.42, 'rgba(255,240,230,.12)');
        g.addColorStop(0.62, 'rgba(0,0,0,.04)');
        g.addColorStop(0.86, 'rgba(25,0,0,.36)');
        g.addColorStop(1, 'rgba(15,0,0,.84)');
        this.shade = g;
        const k = ctx.createLinearGradient(0, 0, W, 0);
        k.addColorStop(0.22, '#0a0605'); k.addColorStop(0.34, '#3b2a22'); k.addColorStop(0.42, '#8a6f58');
        k.addColorStop(0.5, '#3a2920'); k.addColorStop(0.7, '#160d0a'); k.addColorStop(0.78, '#050303');
        this.knobG = k;
      }
      ctx.fillStyle = this.shade;
      ctx.fillRect(0, top, W, bh);
      // the roll's two ends: a dark rim with a thin gold ring just inside
      const rim = Math.max(2, Math.round(H * 0.006)), ring = Math.max(1, Math.round(H * 0.0022));
      ctx.fillStyle = 'rgba(10,4,3,.55)';
      ctx.fillRect(0, top, W, rim); ctx.fillRect(0, bot - rim, W, rim);
      ctx.fillStyle = 'rgba(222,188,118,.9)';
      ctx.fillRect(0, top + rim * 2, W, ring); ctx.fillRect(0, bot - rim * 2 - ring, W, ring);
      // knobs: black lacquer with a gold collar and a rounded end
      const kx = W * 0.22, kw = W * 0.56, r = Math.min(kw / 2, knob * 0.45);
      for (const up of [true, false]) {
        const y0 = up ? 0 : bot, y1 = up ? top : H;
        ctx.fillStyle = this.knobG;
        ctx.beginPath();
        if (up) { ctx.moveTo(kx, y1); ctx.lineTo(kx, y0 + r); ctx.quadraticCurveTo(kx, y0, kx + r, y0); ctx.lineTo(kx + kw - r, y0); ctx.quadraticCurveTo(kx + kw, y0, kx + kw, y0 + r); ctx.lineTo(kx + kw, y1); }
        else { ctx.moveTo(kx, y0); ctx.lineTo(kx, y1 - r); ctx.quadraticCurveTo(kx, y1, kx + r, y1); ctx.lineTo(kx + kw - r, y1); ctx.quadraticCurveTo(kx + kw, y1, kx + kw, y1 - r); ctx.lineTo(kx + kw, y0); }
        ctx.closePath(); ctx.fill();
        const cy = up ? top - knob * 0.32 : bot + knob * 0.12;
        const cg = ctx.createLinearGradient(kx, 0, kx + kw, 0);
        cg.addColorStop(0, '#6b4e22'); cg.addColorStop(0.35, '#f0d595'); cg.addColorStop(0.55, '#b98d45'); cg.addColorStop(1, '#4a3415');
        ctx.fillStyle = cg;
        ctx.fillRect(kx - 1, cy, kw + 2, knob * 0.2);
      }
    }
  }
  ready.then(() => all.forEach(r => { r.pre = null; r.drawn = null; r.draw(); }));
  // iOS can drop a canvas's pixels when the page is restored from the back/forward cache: draw again
  addEventListener('pageshow', e => { if (e.persisted) all.forEach(r => { r.pre = null; r.drawn = null; r.draw(); }); });
  window.Roller = Roller;
  window.rollerReady = ready;
})();
