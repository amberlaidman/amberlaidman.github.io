/* From The Genus Gin, by Amber Laidman. https://amberlaidman.com/genus-gin/ */
/* The moving drinks in Four serves: one clock moves each drawing. draw(step, t) sets every part, so playing, pausing, steps and still pictures all use the same code */
(() => {
  const cl = v => Math.max(0, Math.min(1, v)), span = (t, a, b) => cl((t - a) / (b - a)), ease = v => v * v * (3 - 2 * v), mix = (a, b, v) => a + (b - a) * v;
  const show = (el, v) => { el.style.opacity = v; el.style.visibility = v > 0 ? 'visible' : 'hidden'; };
  const put = (el, x, y, r = 0, k = 1) => el.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${k})`);
  const move = (el, from, to, v, op) => { put(el, mix(from[0], to[0], v), mix(from[1], to[1], v), mix(from[2], to[2], v), to[3]); show(el, op); };
  const hue = (a, b, v) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), v)).toString(16).padStart(2, '0')).join('');
  /* cubic curve points, for the inside of a glass */
  const curve = (a, b, c, d) => Array.from({ length: 121 }, (_, i) => { const t = i / 120, u = 1 - t; return [0, 1].map(k => a[k] * u ** 3 + 3 * b[k] * u * u * t + 3 * c[k] * u * t * t + d[k] * t ** 3); });
  /* a round glass from [half width, y] points, top to bottom: how wide it is at y, and how high a share of a full drink reaches */
  const vessel = (pts, full) => {
    const half = y => { const i = pts.findIndex(p => p[1] >= y); if (i < 1) return i ? 0 : pts[0][0]; const [a, b] = [pts[i - 1], pts[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); };
    const end = pts[pts.length - 1][1], vol = y => { let v = 0; for (let k = 0; k < 60; k++) { const h = (end - y) / 60; v += half(y + h * (k + .5)) ** 2 * h; } return v; }, V = vol(full);
    return { half, level: f => { if (f <= 0) return end; if (f >= 1) return full; let a = full, b = end; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; vol(m) > f * V ? a = m : b = m; } return (a + b) / 2; } };
  };
  /* a tilted mixing glass or tin: the drink stays level, and only what no longer fits under the lip has poured out */
  const tank = pts => {
    const world = ([x, y, r, k]) => { const c = Math.cos(r * Math.PI / 180) * k, s = Math.sin(r * Math.PI / 180) * k; return pts.map(p => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]); };
    const under = (P, Y) => { let A = 0; const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (p[1] >= Y) Q.push(p); if ((p[1] >= Y) !== (q[1] >= Y)) Q.push([mix(p[0], q[0], (Y - p[1]) / (q[1] - p[1])), Y]); }); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; A += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(A) / 2; };
    return { holds: pose => under(world(pose), pose[1]) / pose[3] ** 2, level: (pose, amt) => { if (amt <= 1) return 900; const P = world(pose), ys = P.map(p => p[1]); let a = Math.min(...ys), b = Math.max(...ys); for (let k = 0; k < 20; k++) { const m = (a + b) / 2; under(P, m) > amt * pose[3] ** 2 ? a = m : b = m; } return (a + b) / 2; } };
  };
  const set = (S, y, w, on) => { S.liq.setAttribute('y', y); S.surf.setAttribute('cx', 200); S.surf.setAttribute('cy', y); S.surf.setAttribute('rx', w); S.surf.setAttribute('ry', w * .11); show(S.surf, on ? .75 : 0); };
  const fall = (cs, T, all, at, gap, top = -60) => cs.forEach((c, i) => {
    const v = all ? 1 : span(T, at + i * gap, at + .52 + i * gap), f = v * v, bump = all ? 0 : Math.sin(Math.PI * span(T, at + .52 + i * gap, at + .72 + i * gap)) * 5;
    put(c, c.dataset.x, mix(top, +c.dataset.y, f) - bump, mix(+c.dataset.r - 70, +c.dataset.r, f)); show(c, v > 0 ? 1 : 0);
  });
  const flow = (el, d, w) => { el.setAttribute('d', d); el.style.strokeWidth = 5 * cl(w); show(el, w > 0 ? 1 : 0); };

  const SCENES = {
    /* ice, gin and tonic in a balloon glass; the Social Butterfly adds the color change and the lemon */
    balloon: (box, $, $$) => {
      const pea = box.dataset.drink === 'butterfly', [GIN, FULL] = box.dataset.levels.split(',').map(Number), EMPTY = 346;
      const S = { liq: $('.liq'), surf: $('.surf') }, cubes = $$('.cube'), bg = $('.bg'), bt = $('.bt'), sg = $('.sg'), st = $('.st'), ring = $('.ring'), spoon = $('.spoon'), above = $('.above'), bubs = $$('.bub'), rims = $$('.rimg'), opts = $$('.opt3');
      const wall = st.getTotalLength(); st.style.strokeDasharray = `${wall} ${wall}`; rims.forEach(r => r.dataset.at = r.getAttribute('transform'));
      const { half } = vessel(curve([80.64, 146], [123.84, 210.8], [115.2, 334.64], [0, 344.72]), FULL), pour = pea ? 5.9 : 8.4;
      const dish = $('.dish'), wedge = $('.wedge'), juice = $$('.juice'), h1 = $('.hue1'), h2 = $('.hue2'), BLUE = '#3336A8', VIOLET = '#7440B4', PINK = '#E8619F';
      return { LEN: pea ? [3.4, 4.6, 5.9, 5.6, 5.4] : [3.4, 4.6, 8.4, 7.6], draw: (s, T, ends) => {
        fall(cubes, T, s > 0, .15, .46);
        /* gin over the ice */
        const gi = s === 1 ? ease(span(T, 0, 1)) - ease(span(T, 3.6, 4.5)) : 0, gp = s === 1 ? span(T, 1.05, 1.25) - span(T, 3.35, 3.6) : 0;
        move(bg, [330, 50, -62], [214, 66, -107, .85], gi, s === 1 && !ends ? cl(gi * 2.5) : 0);
        flow(sg, `M211 68C205 78 203 90 203 ${mix(74, 190, s === 1 ? span(T, 1.05, 1.3) : 0)}`, gp);
        /* tonic down the side */
        const ti = s === 2 ? ease(span(T, 0, 1)) - ease(span(T, 5, 5.8)) : 0;
        move(bt, [40, 96, 66], [124, 138, 118, .8], ti, s === 2 && !ends ? cl(ti * 2.5) : 0);
        const run = s === 2 ? span(T, 1, 1.6) : 0, stop = s === 2 ? span(T, 4.7, 5) : 0; st.style.strokeDashoffset = wall * (1 - run); show(st, run > 0 && stop < 1 ? 1 : 0); st.style.strokeWidth = 5 * (1 - stop);
        const lvl = s === 0 ? EMPTY : s === 1 ? mix(EMPTY, GIN, ease(span(T, 1.3, 3.6))) : s === 2 ? mix(GIN, FULL, span(T, 1.5, 4.9)) : FULL, w = half(lvl);
        set(S, lvl, w, s > 0 && lvl < EMPTY - 1); above.setAttribute('height', Math.max(0, lvl + 2));
        /* one gentle stir, only in the Gin & Tonic */
        const stir = !pea && s === 2, sv = stir ? ease(span(T, 5.8, 6.4)) - ease(span(T, 7.8, 8.4)) : 0, a = stir ? ease(span(T, 6.3, 7.8)) * 2 * Math.PI : 0;
        put(spoon, 200 + 46 * Math.cos(a), mix(-90, 212, sv) + 9 * Math.sin(a), 10 * Math.cos(a)); show(spoon, sv > 0 ? 1 : 0);
        const p = q => `${200 + w * .62 * Math.cos(q)} ${lvl + w * .068 * Math.sin(q)}`;
        ring.setAttribute('d', `M${p(a - 1.5)}A${w * .62} ${w * .068} 0 0 1 ${p(a)}`); show(ring, stir ? cl(span(T, 6.3, 6.6) - span(T, 7.9, 8.3)) : 0);
        /* bubbles rise from the first tonic on */
        const clock = s === 2 ? T : s > 2 ? pour + T : 0;
        bubs.forEach((b, i) => {
          const f = (i * .618) % 1, k = clock * (.2 + .06 * (i % 3)) + f, q = k % 1, y = mix(EMPTY - 14, lvl + 6, q), on = s === 2 ? span(T, 1.8 + f * 1.2, 2.4 + f * 1.2) : s > 2 ? 1 : 0;
          b.setAttribute('cx', 200 + half(Math.min(y, 330)) * .82 * (((i * .381) % 1) * 2 - 1) + 3 * Math.sin(k * 9)); b.setAttribute('cy', y); show(b, on * cl(q * 8) * cl((1 - q) * 8));
        });
        if (!pea) { /* the garnish follows the gin; it ends on the first of the three */
          const g = s < 3 ? -1 : ends || T > 6 ? 0 : Math.min(2, Math.floor(T / 2));
          rims.forEach((r, i) => { const v = i === g ? (ends ? 1 : ease(span(T > 6 ? T - 6 : T - i * 2, .1, .6))) : 0; show(r, v); r.setAttribute('transform', `${r.dataset.at} translate(0 ${mix(-22, 0, v)})`); });
          opts.forEach((o, i) => { show(o, s === 3 ? ends ? 1 : span(T, 0, .4) * (i === g ? 1 : .72) : 0); $('.mark3', o).style.opacity = i === g ? 1 : 0; });
          return;
        }
        /* the tonic starts the change, and the lemon finishes it: the new color comes in where it is added */
        const tv = s < 2 ? 0 : s === 2 ? span(T, 1.7, 4.4) : 1, tb = s < 2 ? 0 : s === 2 ? span(T, 2.6, 5.4) : 1, lv = s < 4 ? 0 : span(T, .3, 2.8), lb = s < 4 ? 0 : span(T, 1.4, 4.4);
        h1.setAttribute('stop-color', hue(hue(BLUE, VIOLET, ease(tv)), PINK, ease(lv))); h2.setAttribute('stop-color', hue(hue(BLUE, VIOLET, ease(tb)), PINK, ease(lb)));
        const di = s === 3 ? ease(span(T, 0, .9)) : s === 4 ? 1 - ease(span(T, 0, .8)) : 0; put(dish, mix(460, 342, di), 380); show(dish, di);
        const up = s === 3 ? ease(span(T, 1.5, 2.8)) : 0, dr = s === 3 ? span(T, 4.7, 5.3) ** 2 : s === 4 ? 1 : 0, sq = s === 3 ? Math.sin(Math.PI * span(T, 3, 4.4)) : 0;
        const x = mix(mix(460, 342, s === 3 ? di : 1), 214, up), y = mix(380 - 66 * 4 * up * (1 - up), 96, up);
        dr > 0 ? put(wedge, 214, mix(96, 178, dr), mix(0, 24, dr), 1.15) : put(wedge, x, y + 5 * (1 - up), 0, 1.15 - .12 * sq); show(wedge, s === 3 ? di : s === 4 ? 1 : 0);
        juice.forEach((j, i) => { const q = s === 3 ? span(T, 3 + i * .28, 3.55 + i * .28) : 0; put(j, 206 + (i % 3) * 8, mix(122, FULL, q * q)); show(j, q > 0 && q < 1 ? 1 : 0); });
      } };
    },

    /* chill the glass, stir in a mixing glass, strain, garnish */
    martini: (box, $, $$) => {
      const S = { liq: $('.liq'), surf: $('.surf') }, cup = $('.cup'), cubes = $$('.cube'), frost = $('.frost'), pick = $('.pick'), tin = [$('.tin'), $('.tin2')], clip = $('.tinclip'), tl = $('.tinliq'), coil = $('.coil'), spoon = $('.spoon'), s1 = $('.s1'), pour = $('.pour'), b1 = $('.b1'), b2 = $('.b2'), c1 = $$('.cap1'), c2 = $$('.cap2'), dial = $('.dial'), sweep = $('.sweep'), peel = $('.peel'), oil = $$('.oil'), opts = $$('.opt3');
      const FULL = 196, glass = vessel([[118, 170], [0, 322]], FULL), can = tank([[-112, 0], [-106, 224], [-10, 224], [-4, 0]]), GINA = 8400, VER = GINA / 6, ALL = GINA + VER + 900, UP = [258, 172, 0, 1], TOP = [198, 128, 40, .74];
      return { LEN: [5, 10.4, 6.4, 7.6], draw: (s, T, ends) => {
        /* ice water in the glass */
        fall(cubes, T, s === 1, .15, .4); if (s > 1) cubes.forEach(c => show(c, 0));
        const wv = s === 0 ? span(T, 1.9, 3.7) : 1, cupIn = s === 0 ? 1 : s === 1 ? 1 - span(T, 0, .5) : s === 2 ? span(T, .5, 1.1) : 1;
        show(cup, cupIn); show(frost, s === 0 ? span(T, 3.4, 4.8) : 1);
        /* gin, then a little dry vermouth, then the stir */
        const gi = s === 1 ? ease(span(T, .6, 1.4)) - ease(span(T, 3.3, 3.9)) : 0, vi = s === 1 ? ease(span(T, 3.7, 4.4)) - ease(span(T, 5.3, 5.9)) : 0;
        move(b1, [340, 60, -62], [214, 104, -107, .85], gi, cl(gi * 2.5)); move(b2, [60, 60, 62], [186, 104, 107, .85], vi, cl(vi * 2.5)); c1.forEach(c => show(c, cl(gi * 3 - 1.6))); c2.forEach(c => show(c, cl(vi * 3 - 1.6)));
        let amt = s === 1 ? GINA * span(T, 1.7, 3.2) + VER * span(T, 4.6, 5.2) + 900 * span(T, 6.4, 9.6) : s === 2 ? ALL : 0;
        let pose = UP, out = 0, still = 1;
        if (s === 2) { const a = ease(span(T, 0, 1.3)), r = span(T, 1.5, 4.8), back = ease(span(T, 5.2, 6.1)); pose = [mix(UP[0], TOP[0], a), mix(UP[1], TOP[1], a) - 40 * back, mix(0, 40, a) + 62 * r - 30 * back, mix(1, TOP[3], a)]; const left = T > 1.3 ? Math.min(ALL, can.holds([TOP[0], TOP[1], 40 + 62 * r, TOP[3]])) : ALL; amt = r >= 1 ? 0 : left; out = 1 - amt / ALL; still = 1 - span(T, 5.3, 6.1); }
        const tinOn = s === 1 ? span(T, .2, .7) : s === 2 && !ends ? still : 0, lv = can.level(pose, amt);
        tin.forEach(g => { put(g, ...pose); show(g, tinOn); }); put(clip, ...pose); tl.setAttribute('y', lv); show(tl, tinOn * .5); show(coil, s === 2 ? span(T, .2, .7) : 0);
        const pg = s === 1 ? span(T, 1.4, 1.6) - span(T, 3.1, 3.3) : 0, pv = s === 1 ? span(T, 4.4, 4.55) - span(T, 5.15, 5.3) : 0, pw = s === 0 ? span(T, 1.7, 1.9) - span(T, 3.6, 3.8) : 0, floor = Math.min(lv, 392);
        const WY = mix(318, 184, ease(wv));
        flow(pour, pw > 0 ? `M200 0V${Math.min(WY, mix(0, 320, span(T, 1.7, 1.95)))}` : pg > 0 ? `M211 106C206 118 204 130 204 ${mix(120, floor, span(T, 1.4, 1.75))}` : `M189 106C194 118 196 130 196 ${mix(120, floor, span(T, 4.4, 4.7))}`, pw > 0 ? pw : pg > 0 ? pg : pv * .6);
        const sv = s === 1 ? ease(span(T, 5.8, 6.4)) - ease(span(T, 9.7, 10.3)) : 0, a = s === 1 ? span(T, 6.3, 9.7) * 4 * 2 * Math.PI : 0;
        put(spoon, 200 + 30 * Math.cos(a), mix(-90, 296, sv) + 6 * Math.sin(a), 6 * Math.cos(a)); show(spoon, sv > 0 ? 1 : 0);
        show(dial, s === 1 ? ends ? 1 : span(T, 5.9, 6.4) : 0); sweep.setAttribute('stroke-dasharray', `${100 * (s === 1 ? span(T, 6.3, 9.7) : 0)} 100`);
        if (s === 1 && ends) { put(spoon, 214, 296, 6); show(spoon, 1); }
        /* strain, and the drink in the glass */
        const y = s < 2 ? WY : s === 2 ? glass.level(out) : FULL; flow(s1, `M${pose[0] + 3} ${pose[1] - 2}C${pose[0] + 8} ${pose[1] + 14} 206 ${pose[1] + 24} 206 ${Math.max(pose[1] + 26, Math.min(y, 316))}`, s === 2 && out > 0 ? span(T, 1.5, 2) * (1 - span(T, 4.4, 4.8)) : 0);
        set(S, s === 0 && wv <= 0 ? 400 : s === 2 && out <= 0 ? 400 : y, glass.half(y), s < 2 ? wv > 0 : out > .02 || s === 3);
        /* a green olive, or lemon peel twisted over the top; it ends on the olive */
        const g = s < 3 ? -1 : ends || T > 6.2 ? 0 : T < 2.2 ? 0 : 1, pv2 = g === 0 ? ends ? 1 : ease(span(T > 6 ? T - 6.2 : T, .3, 1)) : 0; show(pick, pv2); pick.setAttribute('transform', `translate(0 ${mix(-50, 0, pv2)})`);
        const le = g === 1 ? ease(span(T, 2.3, 3)) - ease(span(T, 5.6, 6.1)) : 0, tw = Math.sin(Math.PI * 2 * span(T, 3, 5)) * 22; put(peel, 200, mix(110, 142, le), le ? tw : 0, 1); show(peel, le);
        oil.forEach((o, i) => { const q = g === 1 ? span(T, 3.1 + i * .12, 3.7 + i * .12) : 0; o.setAttribute('cx', 200 + (((i * .618) % 1) - .5) * 70 * (.5 + q)); o.setAttribute('cy', mix(152, FULL, q * q)); show(o, q > 0 && q < 1 ? 1 : 0); });
        opts.forEach((o, i) => { show(o, s === 3 ? ends ? 1 : span(T, 0, .4) * (i === g ? 1 : .72) : 0); $('.mark3', o).style.opacity = i === g ? 1 : 0; });
      } };
    },

    /* build in a tin, shake, double strain, lime wheel */
    gimlet: (box, $, $$) => {
      const S = { liq: $('.liq'), surf: $('.surf') }, cup = $('.cup'), ice = $$('.tcube'), frost = $('.cup .frost'), tin = [$('.tin'), $('.tin2')], clip = $('.tinclip'), tl = $('.tinliq'), coil = $('.coil'), mesh = $('.mesh'), s1 = $('.s1'), s2 = $('.s2'), pour = $('.pour'), bs = [$('.b1'), $('.b2'), $('.b3')], caps = [$('.cap1'), $('.cap2'), $('.cap3')], shk = $('.shk'), zip = $('.zip'), cold = $('.shk .frost'), dial = $('.dial'), sweep = $('.sweep'), wheel = $('.wheel');
      const FULL = 220, glass = vessel(curve([112, 196], [112, 276], [56, 318], [0, 318]), FULL), can = tank([[-132, 0], [-114, 224], [-18, 224], [0, 0]]), ML = 130, PART = [50 * ML, 25 * ML, 15 * ML], ALL = 90 * ML * 1.12, UP = [266, 176, 0, 1], TOP = [196, 92, 40, .6], CLEAR = '#6FA08D', GREEN = '#A4BD5A';
      return { LEN: [11.2, 5, 6.2, 3], draw: (s, T, ends) => {
        /* ice, then gin, lime juice and syrup */
        fall(ice, T, s > 0, .4, .28, -230);
        const when = [2.3, 5.2, 8], len = [1.5, .8, .5], v = when.map((w, i) => s === 0 ? ease(span(T, w, w + .7)) - ease(span(T, w + 1 + len[i], w + 1.6 + len[i])) : 0), run = when.map((w, i) => s === 0 ? span(T, w + .9, w + .9 + len[i]) : 1);
        bs.forEach((b, i) => { const m = i === 1; move(b, m ? [60, 60, 62] : [340, 60, -62], m ? [186, 108, 107, .85] : [214, 108, -107, .85], v[i], cl(v[i] * 2.5)); show(caps[i], cl(v[i] * 3 - 1.6)); });
        let amt = s === 0 ? PART.reduce((n, p, i) => n + p * run[i], 0) : ALL, pose = UP, out = 0, still = 1;
        if (s === 2) { const r = span(T, 1.2, 4.5), back = ease(span(T, 4.9, 5.8)); pose = [TOP[0], TOP[1] - 30 * back, 40 * ease(span(T, .1, 1.1)) + 62 * r - 30 * back, TOP[3]]; const left = T > 1.1 ? Math.min(ALL, can.holds([TOP[0], TOP[1], 40 + 62 * r, TOP[3]])) : ALL; amt = r >= 1 ? 0 : left; out = 1 - amt / ALL; still = 1 - span(T, 5, 5.8); }
        const tinOn = s === 0 ? 1 : s === 2 && !ends ? Math.min(still, span(T, .2, .7)) : 0, lv = can.level(pose, amt), green = s === 0 ? run[1] : 1;
        tin.forEach(g => { put(g, ...pose); show(g, tinOn); }); put(clip, ...pose); tl.setAttribute('y', lv); tl.setAttribute('fill', hue(CLEAR, GREEN, green)); show(tl, tinOn * mix(.5, .6, green)); show(coil, s === 2 ? 1 : 0);
        let k = -1; run.forEach((q, i) => { if (s === 0 && T > when[i] + .65 && q < 1) k = i; }); const p0 = k < 0 ? 0 : span(T, when[k] + .65, when[k] + .85) - span(T, when[k] + .85 + len[k], when[k] + .95 + len[k]), to = mix(120, Math.min(lv, 396), k < 0 ? 0 : span(T, when[k] + .65, when[k] + .95));
        flow(pour, k === 1 ? `M189 110C194 122 196 134 196 ${to}` : `M211 110C206 122 204 134 204 ${to}`, p0); pour.setAttribute('stroke', k === 1 ? '#C9D79A' : '#CFE3D9');
        /* shake hard */
        const on = s === 1 ? ends ? 1 : span(T, 0, .5) : s === 2 ? 1 - span(T, 0, .4) : 0, b = s === 1 && !ends ? span(T, .5, .9) - span(T, 4.3, 4.7) : 0, q = Math.sin(T * 2 * Math.PI * 2.4);
        put(shk, 200 + 7 * q * b, 236 + 20 * q * b, 12 * b + 5 * q * b); show(shk, on); show(zip, cl(b)); show(cold, s === 1 ? span(T, 1.6, 4) : 1);
        show(dial, s === 1 ? ends ? 1 : span(T, .1, .5) : 0); sweep.setAttribute('stroke-dasharray', `${100 * (s === 1 ? span(T, .6, 4.5) : 0)} 100`);
        /* through both strainers into the cold coupe */
        const cupOn = s < 2 ? 0 : s === 2 ? span(T, .2, .7) : 1; show(cup, cupOn); show(frost, 1); show(mesh, s === 2 && !ends ? Math.min(cupOn, still) : 0);
        const y = s < 2 ? 400 : s === 2 ? out > 0 ? glass.level(out) : 400 : FULL, w1 = s === 2 && out > 0 ? span(T, 1.2, 1.6) * (1 - span(T, 4.1, 4.5)) : 0;
        flow(s1, `M${pose[0] + 2} ${pose[1] - 1}C${pose[0] + 6} ${pose[1] + 8} 203 ${pose[1] + 16} 203 140`, w1); flow(s2, `M200 168V${Math.max(170, Math.min(y, 314))}`, s === 2 && out > 0 ? span(T, 1.5, 1.8) * (1 - span(T, 4.3, 4.8)) : 0);
        set(S, y, glass.half(y), y < 316);
        /* lime wheel on the rim */
        const g = s === 3 ? ends ? 1 : ease(span(T, .5, 1.5)) : 0; put(wheel, 302, mix(120, 184, g), mix(-50, 0, g)); show(wheel, g);
      } };
    }
  };

  document.querySelectorAll('.mix').forEach(box => {
    const $ = (s, r = box) => r.querySelector(s), $$ = (s, r = box) => [...r.querySelectorAll(s)];
    const dlg = box.closest('dialog'), recipe = $('.cols', dlg), open = $('.mix-open', dlg), play = $('.mix-play'), prev = $('.mix-prev'), next = $('.mix-next'), num = $('.mix-n'), txt = $('.mix-t'), still = $('.mix-still');
    const steps = $$('.cols ol li', dlg).map(l => l.textContent), END = steps.length - 1, HOLD = 1.1, less = matchMedia('(prefers-reduced-motion: reduce)'), name = box.dataset.drink;
    const { LEN, draw: paint } = (SCENES[name] || SCENES.balloon)(box, $, $$), draw = (s, t) => paint(s, t * LEN[s], t >= 1);
    let step = 0, at = 0, on = false, last = 0, raf = 0;
    const words = () => {
      const done = step === END && at >= LEN[END];
      num.textContent = `Step ${step + 1} of ${END + 1}`; if (txt.textContent !== steps[step]) txt.textContent = steps[step];
      prev.disabled = step === 0; next.disabled = step === END;
      play.querySelector('span').textContent = on ? 'Pause' : done ? 'Play again' : 'Play'; play.dataset.on = on;
    };
    const tick = now => {
      if (!on) return;
      at += Math.min(.1, (now - last) / 1000); last = now;
      if (at >= LEN[step] + HOLD || (step === END && at >= LEN[END])) { if (step < END) { step++; at = 0; words(); } else { at = LEN[END]; on = false; words(); } }
      draw(step, cl(at / LEN[step])); if (on) raf = requestAnimationFrame(tick);
    };
    const go = v => { on = v && !less.matches; cancelAnimationFrame(raf); if (on) { if (step === END && at >= LEN[END]) { step = 0; at = 0; } last = performance.now(); raf = requestAnimationFrame(tick); } words(); };
    /* while it plays, a step starts moving; while it is paused, a step shows its finished picture */
    const jump = n => { const b = document.activeElement; step = n; at = on ? 0 : LEN[n]; words(); draw(step, on ? 0 : 1); if (b && b.disabled) (b === next ? prev : next).focus(); };
    const mode = () => { const r = less.matches; play.hidden = r; still.hidden = !r; if (r) { on = false; cancelAnimationFrame(raf); at = LEN[step]; draw(step, 1); words(); } };
    less.addEventListener('change', mode);
    const swap = v => { box.hidden = !v; recipe.hidden = v; dlg.classList.toggle('mixing', v); dlg.scrollTop = 0; };
    open.addEventListener('click', () => { swap(true); step = 0; at = 0; draw(0, 0); mode(); go(true); num.focus({ preventScroll: true }); });
    $('.mix-back').addEventListener('click', () => { go(false); swap(false); open.focus(); });
    play.addEventListener('click', () => go(!on)); prev.addEventListener('click', () => jump(step - 1)); next.addEventListener('click', () => jump(step + 1));
    dlg.addEventListener('close', () => { go(false); swap(false); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && on) go(false); });
    box.mixDraw = (s, t) => { go(false); step = s; at = t * LEN[s]; words(); draw(s, t); }; box.mixLen = LEN;
  });
})();
