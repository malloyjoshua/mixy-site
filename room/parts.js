// Drawn parts for the room view: icons, tone curve, squeal ring, floor plan. No text in any of them, so the page labels them.
const Parts = (() => {
'use strict';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- icons: 24 px, 1.8 round stroke, currentColor ----------
const dot = (x, y, r = 1.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`, ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, p = d => `<path d="${d}"/>`;
const cone = 'M3 9.5v5h3.5l5 4.5V5l-5 4.5z', chair = 'M6 3.5v10.5h9.5M6 14v6.5M15.5 14v6.5', star = 'M10 4.5c.8 5 2.5 6.7 7.5 7.5-5 .8-6.7 2.5-7.5 7.5-.8-5-2.5-6.7-7.5-7.5 5-.8 6.7-2.5 7.5-7.5z';
const cog = 'M' + Array.from({ length: 32 }, (_, i) => { const a = (i - .5 + (i % 4 === 0 ? .25 : i % 4 === 1 ? -.25 : 0)) * Math.PI / 16, r = i % 4 < 2 ? 9.4 : 6.9; return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`; }).join('L') + 'z';
const ICONS = {
  // views
  rough: p('M12 21.5c-3.5-4.2-7.5-7.3-7.5-11.7a7.5 7.5 0 0 1 15 0c0 4.4-4 7.5-7.5 11.7z') + p('M8.3 11l2-3.2 3 4.4 2.4-3.4'),
  loud: p(cone) + p('M14.8 9a4.5 4.5 0 0 1 0 6M17.3 6.3a8.3 8.3 0 0 1 0 11.4M19.9 3.8a12 12 0 0 1 0 16.4'),
  bass: p('M2 12c2.2-10.5 7.8-10.5 10 0s7.8 10.5 10 0'),
  echo: p('M3 4v16M7 8.5v7M12.5 7v10M16.5 10v4M21 11.6v.8'),
  ring: ring(9, 13.6, 4.2) + p('M5.2 15.3L2 19.6 4.4 22l4.3-3.2M17 2l-3.2 5.6h6.4L16 14'),
  // what a spot sounds like
  boomy: '<rect x="7" y="4" width="10" height="16" rx="2"/>' + ring(12, 13.5, 2.6) + dot(12, 7.5, 1.1) + p('M3.8 8c-1.6 2.5-1.6 5.5 0 8M20.2 8c1.6 2.5 1.6 5.5 0 8'),
  muddy: p('M3 5h18v5.5a2 2 0 0 1-4 0v-.5a1.5 1.5 0 0 0-3 0v7.5a2 2 0 0 1-4 0V11a1.5 1.5 0 0 0-3 0v2a2 2 0 0 1-4 0z'),
  honky: ring(5, 12, 2.8) + p('M7.8 10.7h3.7c3.8 0 6.6-1.9 9-5.2v13c-2.4-3.3-5.2-5.2-9-5.2H7.8'),
  harsh: p('M2 18l3-9 3 8L12 3l4 14 3-8 3 9'),
  thin: p('M12 3v18M2.5 12h5.8M5.8 9.3L8.5 12l-2.7 2.7M21.5 12h-5.8M18.2 9.3L15.5 12l2.7 2.7'),
  hollow: '<ellipse cx="17.5" cy="12" rx="3.3" ry="7"/>' + p('M17.5 5H6C4 5 2.8 8 2.8 12S4 19 6 19h11.5'),
  dull: p('M4 4l16 16M10.7 6.8L12 3.5c.9 5.3 3.2 7.6 8.5 8.5l-3.3 1.3M6.8 10.7L3.5 12c5.3.9 7.6 3.2 8.5 8.5l1.3-3.3'),
  quiet: p(cone) + dot(16, 12, 1.2),
  washy: p([6, 12, 18].map(y => `M2.5 ${y}c1.6-2.7 3.2-2.7 4.75 0s3.2 2.7 4.75 0 3.2-2.7 4.75 0 3.2 2.7 4.75 0`).join('')),
  // mics
  handheld: ring(15.8, 8.2, 4.7) + p('M11.3 9.8L3.5 19l1.5 1.5 9.2-7.8M12.5 4.9l6.6 6.6'),
  headset: p('M4 14v-2.5a8 8 0 0 1 16 0V14M4 17.5c0 2.3 2 3.5 5.5 3.5') + '<rect x="2.8" y="12.5" width="3.7" height="5.5" rx="1.5"/><rect x="17.5" y="12.5" width="3.7" height="5.5" rx="1.5"/>' + dot(11.3, 21, 1.7),
  lav: p('M7 3L2.8 5.5V21M17 3l4.2 2.5V21M7 3l5 7.5L17 3') + '<rect x="9.8" y="13.5" width="4.4" height="7" rx="2.2"/>',
  lectern: p('M3.5 10h17M5.5 10L7 21h10l1.5-11M12 10V6.5M12 13.3v4.7M10.2 15h3.6') + dot(12, 4.2, 2),
  // camera
  room: '<rect x="2.5" y="4" width="19" height="16" rx="1"/><rect x="8.5" y="9" width="7" height="6"/>' + p('M2.8 4.3L8.5 9M21.2 4.3L15.5 9M2.8 19.7L8.5 15M21.2 19.7L15.5 15'),
  above: p('M12 11.5l9.5 4.8-9.5 4.7-9.5-4.7zM12 2v7M9 6.3l3 3 3-3'),
  desk: p('M6 3.5v17M12 3.5v17M18 3.5v17M3.5 15h5M9.5 8h5M15.5 13h5'),
  stage: ring(12, 5.5, 2.7) + p('M7 16v-.6a5 5 0 0 1 10 0v.6M2.5 16h19v4.5h-19z'),
  // controls
  sit: ring(9, 4.7, 2.2) + p('M9 9.5V15h6.5v5.5M9 11.5h5M5 9v9h6.5M5 18v2.5'),
  up: p(chair) + p('M12 10V3M9.2 5.8L12 3l2.8 2.8'),
  play: p('M7 4.5v15l12.5-7.5z'), pause: p('M8.5 5v14M15.5 5v14'), stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2"/>',
  gear: p(cog) + ring(12, 12, 2.8),
  tour: ring(5.5, 18.5, 2.3) + p('M7.8 18.5H16a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h3M16 8V2.5l5 2-5 2'),
  close: p('M6 6l12 12M18 6L6 18'), chevron: p('M9 5.5l6.5 6.5L9 18.5'),
  kick: ring(12, 11.5, 8.5) + ring(12, 11.5, 3) + p('M5.5 17.5L3.5 21M18.5 17.5l2 3.5'),
  note: '<ellipse cx="7" cy="17.5" rx="3.2" ry="2.6"/><ellipse cx="17" cy="15.5" rx="3.2" ry="2.6"/>' + p('M10.2 17.5V6l10-2.5v12'),
  lows: dot(6.5, 9.5, 2) + p('M4.5 9.5C4.5 6 7 4 10 4c3.5 0 5.5 2.3 5.5 5.5 0 5-4 8.5-10 11') + dot(19.5, 7) + dot(19.5, 12),
  highs: p(star) + p('M19 3v4.5M16.75 5.25h4.5'),
};
/// Decorative on purpose (aria-hidden): the button around it carries the name. Size it with CSS.
function icon(name) {
  if (!ICONS[name]) throw Error('no icon ' + name);
  return `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

// ---------- tone curve ----------
const curves = new WeakMap(), X = i => i * 160 / 7, Y = v => 28 - v * 25 / 8; let ids = 0;
/// Monotone cubic, so the line never swings past a band's own value.
function smooth(v) {
  const d = v.slice(1).map((b, i) => b - v[i]), m = v.map((_, i) => i && i < 7 ? (d[i - 1] * d[i] > 0 ? 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) : 0) : d[i ? 6 : 0]);
  return `M0,${Y(v[0]).toFixed(2)}` + d.map((_, i) => `C${[[X(i + 1 / 3), v[i] + m[i] / 3], [X(i + 2 / 3), v[i + 1] - m[i + 1] / 3], [X(i + 1), v[i + 1]]].map(([x, y]) => x.toFixed(2) + ',' + Y(y).toFixed(2))}`).join('');
}
function curve(svg, values, { live = 0 } = {}) {
  let s = curves.get(svg);
  if (!s || s.line.parentNode !== svg) {
    const id = 'curve' + ++ids, grad = (k, stops) => `<linearGradient id="${id + k}" gradientUnits="userSpaceOnUse" x1="0" y1="3" x2="0" y2="53">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
    svg.setAttribute('viewBox', '0 0 160 56'); svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `<defs>${grad('f', [[0, '#ff8a2a', .8], [.5, '#ff8a2a', .3], [.5, '#4d8dff', .3], [1, '#4d8dff', .8]])}${grad('l', [[0, '#ff9d47', 1], [.44, '#ff9d47', 1], [.5, '#c9ccd4', 1], [.56, '#6ba1ff', 1], [1, '#6ba1ff', 1]])}</defs>
      <path fill="url(#${id}f)"/><path d="M0,28H160" stroke="#7b7f8b" stroke-width="1.2" vector-effect="non-scaling-stroke"/><path fill="none" stroke="url(#${id}l)" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    const [fill, , line] = svg.querySelectorAll('path'); curves.set(svg, s = { fill, line, now: Array(8).fill(0), raf: 0, last: 0 });
  }
  s.goal = values.map(v => clamp(v || 0, -8, 8)); s.live = clamp(live, 0, 1);                        // || 0: silence minus silence is NaN
  const step = t => {
    const k = calm.matches ? 1 : 1 - Math.exp(-Math.min(50, t - s.last) / 110); s.last = t; s.raf = 0;
    s.now = s.now.map((v, i) => Math.abs(s.goal[i] - v) < .02 ? s.goal[i] : mix(v, s.goal[i], k));
    const wave = calm.matches ? 0 : s.live, d = smooth(s.now.map((v, i) => clamp(v + wave * .55 * Math.sin(t / 170 + i * 2.1) * Math.sin(t / 610 + i), -8, 8)));
    s.line.setAttribute('d', d); s.fill.setAttribute('d', d + 'V28H0Z');
    if (svg.isConnected && (wave || s.now.some((v, i) => v !== s.goal[i]))) s.raf = requestAnimationFrame(step);
  };
  if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(step); }
}

// ---------- how close a mic is to squealing: a loop that closes ----------
const mood = [[82, 217, 122], [255, 194, 51], [255, 94, 84]];
function meter(svg, margin) {
  const m = clamp(margin, 0, 18) / 18, shut = m === 0, u = (1 - m) * 2, i = u < 1 ? 0 : 1, c = `rgb(${mood[i].map((a, j) => mix(a, mood[i + 1][j], u - i) | 0)})`;
  const at = (a, r) => `${(32 + r * Math.sin(a)).toFixed(2)},${(32 - r * Math.cos(a)).toFixed(2)}`, half = .3 + m * 1.7;         // .3: even 1 dB left still shows a gap
  const loop = shut ? '<circle cx="32" cy="32" r="23"/>' : `<path d="M${at(half, 23)}A23,23 0 ${half < Math.PI / 2 ? 1 : 0} 1 ${at(-half, 23)}"/>`;
  const h = 1.5 + (1 - m) * 8, wave = shut ? 'M19,32l4,-9 5,18 5,-20 5,20 4,-14 3,5' : `M20,32c3,${-h} 5,${-h} 8,0s5,${h} 8,0 5,${-h} 8,0`;
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.innerHTML = `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="23" stroke-width="1.5" opacity=".3"/><g stroke-width="${shut ? 7 : 5}">${loop}</g><path d="${wave}" stroke-width="2.6"/>${shut ? `<path d="${[-2, -1, 0, 1, 2].map(k => `M${at(k * .42, 28.8)}L${at(k * .42, 31)}`).join('')}" stroke-width="2"/>` : ''}</g>`;
}

// ---------- floor plan ----------
const PAD = 12;
const fit = (cv, R) => { const w = cv.clientWidth, h = cv.clientHeight, k = Math.min((w - 2 * PAD) / R.width, (h - 2 * PAD) / (R.depth + R.stageDepth)); return { w, h, k, x: w / 2, y: h / 2 + (R.stageDepth - R.depth) / 2 * k }; };
const heat = document.createElement('canvas');
/// colour returns 0..1 like the page's ramps; alpha 0 leaves a place unpainted. The canvas needs its size from CSS.
function plan(cv, { R, colour, pins = [], cam, picked }) {
  const f = fit(cv, R), { k } = f, dpr = devicePixelRatio || 1, W = R.width / 2, SW = R.stageW / 2, T = R.stageDepth, D = R.depth, g = cv.getContext('2d');
  const pw = Math.round(f.w * dpr), ph = Math.round(f.h * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  if (k <= 0) return;
  const px = x => f.x + x * k, py = z => f.y + z * k, box = (x0, z0, x1, z1) => g.rect(px(x0), py(z0), (x1 - x0) * k, (z1 - z0) * k);
  const line = (c, w, pts) => { g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(px(x), py(z)) : g.moveTo(px(x), py(z))); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, f.w, f.h); g.lineCap = g.lineJoin = 'round';
  g.beginPath(); box(-W, -T, W, D); g.fillStyle = '#17181d'; g.fill();

  const nx = heat.width = Math.ceil(R.width / .6), nz = heat.height = Math.ceil((D + T) / .6), hg = heat.getContext('2d'), im = hg.createImageData(nx, nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = colour(-W + (i + .5) * R.width / nx, -T + (j + .5) * (D + T) / nz); for (let n = 0; n < 4; n++) im.data[(j * nx + i) * 4 + n] = c[n] * 255; }
  hg.putImageData(im, 0, 0); g.save(); g.beginPath(); box(-W, -T, W, D); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(heat, px(-W), py(-T), R.width * k, (D + T) * k); g.restore();

  for (const s of [-1, 1]) {                                                                          // wings: hatched, because the ceiling drops over them
    g.save(); g.beginPath(); box(Math.min(s * SW, s * W), -T, Math.max(s * SW, s * W), 0); g.fillStyle = '#0b0c1080'; g.fill(); g.clip();
    for (let d = -W - T; d < W + T; d += 7 / k) line('#8d93a04d', 1, [[d, 0], [d + T, -T]]);
    g.restore(); g.setLineDash([4, 4]); line('#a6a9b3', 1.2, [[s * SW, 0], [s * W, 0]]); g.setLineDash([]);
  }
  g.beginPath(); box(-SW, -T, SW, 0); g.fillStyle = '#4b4e5a66'; g.fill(); line('#dfe2e8', 2, [[-SW, -T], [-SW, 0], [SW, 0], [SW, -T]]);
  line('#7b7f8b', 1.6, [[-W, -T], [W, -T], [W, D], [-W, D], [-W, -T]]);

  const dz = R.deskZ - .7, dw = Math.max(2.5, 9 / k), dh = Math.max(.8, 3.5 / k); g.beginPath(); g.roundRect(px(-dw), py(dz - dh), 2 * dw * k, 2 * dh * k, 2); g.fillStyle = '#0b0c10'; g.fill(); g.strokeStyle = '#dfe2e8'; g.lineWidth = 1.4; g.stroke();
  for (const i of [-2, -1, 0, 1, 2]) line('#dfe2e8', 1.2, [[i * dw / 3, dz - dh * .45], [i * dw / 3, dz + dh * .45]]);

  const disc = (x, y, r, fill, edge, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = w; g.stroke(); } };
  for (const { x, z, r } of pins) { const s = 4 + 2.5 * clamp(r?.score ?? r ?? 0, 0, 1); disc(px(x), py(z), s + 1.5, '#0b0c10'); disc(px(x), py(z), s, '#f1e4c4'); disc(px(x), py(z), s * .4, '#17171c'); }
  if (picked) { const x = px(picked[0]), y = py(picked[1]); disc(x, y, 7, null, '#0b0c10', 5); disc(x, y, 7, null, '#fff', 2); disc(x, y, 1.6, '#fff'); }
  if (cam) {                                                                                          // the camera is often outside the walls: hold it at the edge
    const x = clamp(px(cam.x), 8, f.w - 8), y = clamp(py(cam.z), 8, f.h - 8), a = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw)), r = 44, v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, '#59c7fad0'); v.addColorStop(1, '#59c7fa00'); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - .5, a + .5); g.closePath(); g.fillStyle = v; g.fill(); disc(x, y, 5, '#59c7fa', '#0b0c10', 2);
  }
}
/// Canvas CSS pixels (offsetX, offsetY) to room metres, held inside the walls.
function planPoint(cv, R, x, y) { const f = fit(cv, R); return [clamp((x - f.x) / f.k, -R.width / 2, R.width / 2), clamp((y - f.y) / f.k, -R.stageDepth, R.depth)]; }

return { icon, curve, meter, plan, planPoint };
})();
