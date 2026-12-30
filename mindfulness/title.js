/* From Mindfulness & Stress Management in the Workplace, by Amber Laidman. https://amberlaidman.com/mindfulness/ */
/* The title page: flowers bloom over the title, then come apart petal by petal to show it. It lasts under five seconds, runs once a visit, and is skipped for anyone who asks their device for less motion. */
(function () {
  'use strict';
  const cover = document.querySelector('.cover'), h = cover && cover.querySelector('h1'); if (!h) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), again = cover.querySelector('.again');
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'bloom'; cv.setAttribute('aria-hidden', 'true'); h.after(cv);
  const art = new Image(); let raf = 0, parts = [], t0 = 0, W = 0, H = 0;
  const cl = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const OPEN = 1.1, FALL = 1.9, END = 4.9;
  const RINGS = [[10, 18, 0], [8, 0, 1], [8, 22, 2]];

  function plant() {
    const box = cover.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(h);
    const t = r.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = box.width; H = box.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rows = 3, R = Math.max(62, Math.min(190, t.height / 2.15)), dy = (t.height + R * .1) / rows, cols = Math.max(3, Math.ceil(t.width / (R * 1.05))), dx = t.width / (cols - 1);
    const spots = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols - (y % 2 ? 1 : 0); x++) spots.push([t.left - box.left + (x + (y % 2 ? .5 : 0)) * dx + rnd(-.07, .07) * R, t.top - box.top + (y + .5) * dy + rnd(-.07, .07) * R]);
    spots.sort(() => Math.random() - .5); parts = [];
    spots.forEach(([x, y], i) => {
      const size = R * rnd(.88, 1.12), rot = rnd(0, 45), born = i / spots.length * .65, go = FALL + rnd(0, .75);
      RINGS.forEach(([n, off, k]) => { for (let j = 0; j < n; j++) parts.push({ x, y, k, v: j % 2, R: size, a: (rot + off + j * 360 / n + rnd(-4, 4)) * Math.PI / 180, born: born + k * .1, go: go + (2 - k) * .12 + rnd(0, .4), vx: rnd(-60, 60), sway: rnd(14, 42), f: rnd(2.2, 4.2), ph: rnd(0, 6.28), spin: rnd(-1.1, 1.1), g: rnd(.85, 1.2) }); });
      parts.push({ x, y, k: 3, R: size, a: 0, born: born + .3, go: go + .5, vx: rnd(-30, 30), sway: 8, f: 3, ph: 0, spin: 1, g: 1.2 });
    });
  }

  function frame(now) {
    const t = (now - t0) / 1000; g.clearRect(0, 0, W, H);
    if (t > END) { done(); return; }
    if (t > OPEN + .3) cover.classList.remove('hide');
    for (const p of parts) {
      const b = cl((t - p.born) / OPEN * 1.7); if (b <= 0) continue;
      const s = p.R / 300 * (1 - Math.pow(1 - b, 3)), u = Math.max(0, t - p.go), turn = (1 - b) * -.5;
      let x = p.x, y = p.y, a = p.a + turn, flip = 1;
      if (u) {
        const e = cl(u / .35);
        x += Math.sin(p.a) * 26 * e + p.vx * u + Math.sin(u * p.f + p.ph) * p.sway * e - Math.sin(p.ph) * p.sway * e;
        y += -Math.cos(p.a) * 16 * e + H * .11 * p.g * u * u + 30 * u; a += p.spin * u; flip = p.k < 3 ? .8 + .2 * Math.cos(u * p.f * 1.3) : 1;
        g.globalAlpha = 1 - cl((t - END + .9) / .9); if (y > H + 330 * s) continue;
      } else g.globalAlpha = 1;
      g.save(); g.translate(x, y); g.rotate(a);
      if (p.k === 3) g.drawImage(art, 960, 0, 130, 130, -65 * s, -65 * s, 130 * s, 130 * s);
      else { g.scale(flip, 1); g.drawImage(art, 160 * (p.k * 2 + p.v), 0, 160, 340, -80 * s, -326 * s, 160 * s, 340 * s); }
      g.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  function done() { cancelAnimationFrame(raf); raf = 0; parts = []; g.clearRect(0, 0, W, H); cover.classList.remove('hide', 'playing'); }
  function play() { if (raf || calm.matches || !cover.offsetParent) return; try { sessionStorage.setItem('mindfulness-title', '1'); } catch (err) { /* storage is off */ } plant(); cover.classList.add('hide', 'playing'); t0 = performance.now(); raf = requestAnimationFrame(frame); }

  const mode = () => { if (again) again.hidden = calm.matches; if (calm.matches) done(); };
  calm.addEventListener('change', mode); mode();
  if (again) again.addEventListener('click', () => { done(); play(); });
  addEventListener('resize', () => { if (raf && Math.abs(cover.clientWidth - W) > 2) done(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) done(); });
  document.addEventListener('lesson', done);
  let seen = false; try { seen = sessionStorage.getItem('mindfulness-title') === '1'; } catch (err) { /* storage is off */ }
  if (seen || calm.matches || !cover.offsetParent) { art.src = 'img/petals.webp'; return; }
  /* If the petals are slow to arrive, the title simply stays as it is */
  const late = performance.now() + 1500; cover.classList.add('hide');
  const give = setTimeout(() => { if (!raf) cover.classList.remove('hide'); }, 1500);
  art.onload = () => { if (performance.now() > late) return; (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]) : Promise.resolve()).then(() => { clearTimeout(give); cover.classList.remove('hide'); play(); }); };
  art.onerror = () => cover.classList.remove('hide');
  art.src = 'img/petals.webp';
}());
