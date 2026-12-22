// Mixy room model: direct sound from simplified speakers plus an even (Sabine) reverberant field. Metres, x = house right, y = up, z = toward the back
// (0 = stage lip). No traced reflections, no maker's speaker data: an estimate, and the page says so.
const SOS = 331.3 + 0.606 * 21;               // same formula as MixyTune/SpeedOfSound, 21 °C
const RAD = Math.PI / 180;
const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
const A_WEIGHT = [-26.2, -16.1, -8.6, -3.2, 0, 1.2, 1, -1.1];
const AIR = [0, 0, 0.001, 0.002, 0.005, 0.01, 0.03, 0.1];    // dB per metre, 20 °C / 50 % (ISO 9613-1, rounded)
const XOVER = 90;
const db = p => 10 * Math.log10(Math.max(p, 1e-12));

// Sizes scaled off video of a real room (LED wall taken as 7 x 3 m); see README.
const ROOM = { width: 37, depth: 29, ceiling: 7.2, stageDepth: 7, stageW: 12.6, stageH: 0.9,
  hangX: 6, hangTop: 6.3, delayZ: 12, delayY: 5.2, deskZ: 26, subs: 'lr', subX: 6.6, reverb: 1.1,
  soffit: 2.9, wingRows: 5 };        // underside of the overhangs beside the stage, and rows of chairs under each
const GROUPS = {
  mains: { name: 'Main hangs', on: true, level: 0, delay: 0 },
  side:  { name: 'Side boxes', on: true, level: 2, delay: 0 },
  under: { name: 'Underhang fills', on: true, level: -4, delay: 0 },     // at 5 rows, matches a typical main-floor seat at 2 kHz where they point
  front: { name: 'Front fills', on: true, level: -10, delay: 0 },
  delay: { name: 'Delays', on: true, level: -6, delay: 0 },
  subs:  { name: 'Subs', on: true, level: 12, delay: 0 },
};

function box(g, unit, p, yaw, pitch, w, h, ah, av, d = 0.35) {
  const cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD);
  return { g, unit, p, yaw, pitch, w, h, d, ah, av,
    f: [sy * cp, -sp, cy * cp], r: [cy, 0, -sy], u: [sy * sp, cp, cy * sp] };
}

function buildSources(R) {
  const s = [], down = (y, dist) => Math.atan2(y - 1.2, dist) / RAD;
  for (const side of [-1, 1]) {
    const L = side < 0 ? 'L' : 'R', top = down(R.hangTop, lastRow(R) - 0.4), bottom = down(R.hangTop - 1.2, 4.5);
    let p = [side * R.hangX, R.hangTop, 0.4];
    for (let i = 0; i < 5; i++) {      // each box hangs off the one above, so the hang curves back as it tilts down
      const b = box('mains', 'main ' + L, p, side * 6, top + (bottom - top) * Math.pow(i / 4, 1.6), 0.6, 0.3, 90, 10), half = b.u.map(v => v * b.h / 2);
      b.p = p.map((v, k) => v - half[k]); p = b.p.map((v, k) => v - half[k]);
      s.push(b);
    }
    s.push(box('side', 'side ' + L, [side * (R.hangX + 1.5), R.hangTop - 0.35, 0.4], side * 52, 22, 0.3, 0.55, 75, 40));
    const w = wingBlock(R), [ux, uz] = w.at(-1.8, 0), uy = R.soffit - 0.2;      // over the walkway, pointing away from the stage at the middle row
    s.push(box('under', 'under ' + L, [side * ux, uy, uz], side * w.yaw, down(uy, 1.8 + w.mid), 0.4, 0.25, 90, 50));
  }
  for (let i = 0; i < 4; i++) s.push(box('front', 'front ' + (i + 1), [(-1.5 + i) * 3, R.stageH - 0.25, 0.1], 0, -5, 0.3, 0.18, 90, 50, 0.15));
  for (let i = -1; i < 2; i++) s.push(box('delay', 'delay ' + (i + 2), [i * R.width / 3, R.delayY, R.delayZ], 0, 24, 0.4, 0.3, 90, 50));
  const sub = (x, z = 0.5) => s.push(box('subs', R.subs === 'lr' ? 'subs ' + Math.sign(x) : 'subs', [x, 0.3, z], 0, 0, 1.1, 0.55, 360, 360, 0.7));
  if (R.subs === 'lr') for (const q of [-1, 1]) { sub(q * R.subX); sub(q * (R.subX + 1.15)); }
  else if (R.subs === 'centre') for (let i = 0; i < 4; i++) sub((-1.5 + i) * 1.15);
  else for (let i = 0; i < 4; i++) sub((-1.5 + i) * R.subX * 2 / 3);
  for (const q of s) if (q.p[1] > R.soffit) q.over = { x: overhangX(R), y: R.soffit, wall: R.width / 2, top: R.ceiling };
  // Sabine: absorption = 0.161 V / RT, V without the two solid overhangs. Lows ring about 40 % longer in a room of drywall, carpet and people.
  const air = R.width * (R.depth + R.stageDepth) * R.ceiling - 2 * (R.width / 2 - overhangX(R)) * R.stageDepth * (R.ceiling - R.soffit);
  s.absorb = f => 0.161 * air / (R.reverb * (f <= 125 ? 1.4 : 1));
  // Only the first 50 ms counts unless asked: ears fuse that with the direct sound, later reverb is heard as the room.
  s.early = f => 1 - Math.exp(-13.8 * 0.05 / (R.reverb * (f <= 125 ? 1.4 : 1)));
  return s;
}

/// How much a box concentrates its sound, from its beam at f (1 = every way equally).
/// 70000 is fitted to offAxis(), whose angles are -6 dB with a 26 dB rear floor (the usual 41253 is for -3 dB angles).
const focus = (s, f) => s.ah === 360 ? 1 : Math.max(1, 70000 / (Math.min(360, s.ah * Math.max(1, 25400 / (s.ah * s.w) / f)) * Math.min(180, s.av * Math.max(1, 25400 / (s.av * s.h) / f))));

/// How many dB a box loses toward (dx,dy,dz)/r at f. Beam -6 dB at its rated angle; below the frequency
/// where the box is too small to steer (Keele: 25400 / (angle x size)), the beam widens until it is omni.
function offAxis(s, dx, dy, dz, r, f) {
  if (s.ah === 360) return 0;
  const a = (dx * s.f[0] + dy * s.f[1] + dz * s.f[2]) / r, b = Math.abs(dx * s.r[0] + dy * s.r[1] + dz * s.r[2]) / r,
    c = Math.abs(dx * s.u[0] + dy * s.u[1] + dz * s.u[2]) / r;
  const H = s.ah * Math.max(1, 25400 / (s.ah * s.w) / f), V = s.av * Math.max(1, 25400 / (s.av * s.h) / f);
  const th = Math.atan2(b, a) / RAD, tv = Math.atan2(c, Math.hypot(a, b)) / RAD;
  return Math.min(26, 6 * ((2 * th / H) ** 2 + (2 * tv / V) ** 2));
}

/// Extra metres sound travels to get round the overhangs from a source in front of them (z > 0) and above the soffit.
/// Negative = the straight line is clear, by that much. Shortest way round one edge; wall bounces only exist in the even reverberant field.
function detour(p, pt, o, r) {
  if (p[2] < 0.01) { p = [p[0], p[1], 0.01]; r = Math.hypot(p[0] - pt[0], p[1] - pt[1], p[2] - pt[2]); }   // a tilted hang curves back past the lip: treat it as in front of the wall
  let worst = -Infinity;
  for (const side of [-1, 1]) {
    const a = [p[0] * side - o.x, p[1] - o.y, p[2]], b = [pt[0] * side - o.x, pt[1] - o.y, pt[2]];      // solid where x > 0, y > 0, z < 0
    if (a[0] <= 0 && b[0] <= 0) continue;
    let into = 0, out = 1;               // the stretch of the straight line that is inside all three faces
    for (const [i, s] of [[0, 1], [1, 1], [2, -1]]) { const u = a[i] * s, v = b[i] * s, k = u / (u - v); if (u <= 0 && v <= 0) out = -1; else if (u <= 0) into = Math.max(into, k); else if (v <= 0) out = Math.min(out, k); }
    const round = (i, lo, hi) => {       // over the edge running along axis i: unfold it flat, then keep to its length
      const [j, k] = [[1, 2], [0, 2], [0, 1]][i], da = Math.hypot(a[j], a[k]), db = Math.hypot(b[j], b[k]), at = Math.min(hi, Math.max(lo, (a[i] * db + b[i] * da) / (da + db)));
      return Math.hypot(da, a[i] - at) + Math.hypot(db, b[i] - at) - r;
    };
    let extra = round(0, 0, o.wall - o.x);                                     // lower front edge
    if (a[0] <= 0) extra = Math.min(extra, round(2, -1e3, 0));                 // lower inner edge
    if (b[0] <= 0) extra = Math.min(extra, round(1, 0, o.top - o.y));          // upright inner edge, for mics on stage
    worst = Math.max(worst, into < out ? extra : -extra);
  }
  return worst;
}
/// Loss round an edge (Maekawa), carried on smoothly past grazing: about 5 dB when the edge just touches the line, 0 a little clear of it.
const edgeLoss = (extra, f) => Math.min(24, 10 * Math.log10(Math.max(1, 3 + 40 * extra * f / SOS)));

const lr4 = (f, fc) => 1 / (1 + (f / fc) ** 4);
const airAt = f => { let i = 0; while (i < 7 && BANDS[i + 1] <= f * 1.01) i++; return AIR[i]; };

/// Reverberant power of every box pushing together at a low frequency: pairs closer than a wavelength couple, far ones
/// don't. The same everywhere in the room, so it is worked out once per src + G (build a new src after changing G).
function coupledPower(src, G, fk) {
  const per = src.coupled ||= new WeakMap();
  let known = per.get(G); if (!known) per.set(G, known = new Map());
  if (known.has(fk)) return known.get(fk);
  const lo = lr4(fk, XOVER), k = 2 * Math.PI * fk / SOS, on = src.filter(s => G[s.g].on);
  const o = on.map(s => Math.pow(10, G[s.g].level / 20) / Math.sqrt(focus(s, fk)) * (s.g === 'subs' ? lo : 1 - lo));
  let p = 0;
  for (let i = 0; i < on.length; i++) for (let j = 0; j < on.length; j++) {
    const d = k * Math.hypot(...on[i].p.map((v, q) => v - on[j].p[q]));
    p += o[i] * o[j] * (d < 1e-6 ? 1 : Math.sin(d) / d) * Math.cos(2 * Math.PI * fk * (G[on[i].g].delay - G[on[j].g].delay) / 1000);
  }
  known.set(fk, Math.max(0, p));
  return known.get(fk);
}

/// Level (dB, arbitrary zero) at a point, averaged over a band around f.
/// Lows add as waves between every box. From 250 Hz up, boxes in one hang add as waves and separate hangs add as
/// power: over a band the comb between far-apart speakers averages to that.
/// The reverberant field (only when src carries the room's absorption) is the same everywhere: 16 pi / (focus x A).
/// opts.width = octaves, opts.diffuse = the mic's pickup of it as power, opts.mic(dx,dy,dz,r) = pickup gain in dB, opts.by = object to receive power per group.
function levelAt(pt, f, src, G, opts = {}) {
  const width = opts.width ?? 1, n = opts.n ?? 5, waves = f < 250, air = airAt(f);
  let total = 0;
  const use = [], room = src.absorb ? 16 * Math.PI / src.absorb(f) * (opts.diffuse ?? src.early(f)) : 0;
  for (const s of src) {
    const g = G[s.g];
    if (!g.on) continue;
    const dx = pt[0] - s.p[0], dy = pt[1] - s.p[1], dz = pt[2] - s.p[2], r = Math.max(0.3, Math.hypot(dx, dy, dz));
    let level = g.level - offAxis(s, dx, dy, dz, r, f) - air * r;
    const extra = s.over ? detour(s.p, pt, s.over, r) : -Infinity;
    level -= edgeLoss(extra, f);
    if (opts.mic) level += opts.mic(-dx / r, -dy / r, -dz / r);
    use.push({ s, t: (r + Math.max(0, extra)) / SOS + g.delay / 1000, amp: Math.pow(10, level / 20) / r, out: room && !waves && Math.pow(10, g.level / 20) / Math.sqrt(focus(s, f)) });
  }
  for (let k = 0; k < n; k++) {
    const fk = f * Math.pow(2, width * ((k + 0.5) / n - 0.5)), lo = lr4(fk, XOVER), sums = new Map(), rev = new Map();
    for (const e of use) {
      const amp = e.amp * (e.s.g === 'subs' ? lo : 1 - lo), ph = 2 * Math.PI * fk * e.t, key = waves ? 0 : e.s.unit;
      let q = sums.get(key);
      if (!q) sums.set(key, q = [0, 0, e.s.g]);
      q[0] += amp * Math.cos(ph); q[1] += amp * Math.sin(ph);
      if (room && !waves) { const o = e.out * (e.s.g === 'subs' ? lo : 1 - lo); rev.set(e.s.g, (rev.get(e.s.g) || 0) + o * o); }
    }
    if (room && waves) total += coupledPower(src, G, fk) * room / n;
    for (const [g, v] of rev) { const p = v * room / n; total += p; if (opts.by) opts.by[g] = (opts.by[g] || 0) + p; }
    for (const q of sums.values()) {
      const p = (q[0] * q[0] + q[1] * q[1]) / n;
      total += p;
      if (opts.by) opts.by[q[2]] = (opts.by[q[2]] || 0) + p;
    }
  }
  return db(total);
}

/// Pink noise, A-weighted, all eight bands.
function overallAt(pt, src, G) {
  let p = 0;
  BANDS.forEach((f, i) => { p += Math.pow(10, (levelAt(pt, f, src, G, { n: 3 }) + A_WEIGHT[i]) / 10); });
  return db(p);
}
const loudness = (pt, band, src, G) => band === 'all' ? overallAt(pt, src, G) : levelAt(pt, band, src, G);

/// Every speaker that matters at a point (within 10 dB of the loudest, 2 kHz), with when it arrives.
/// gap = ms between the first and the last of them.
function timingAt(pt, src, G) {
  const units = {};
  for (const s of src) if (G[s.g].on && s.g !== 'subs') (units[s.unit] ||= []).push(s);
  const all = Object.entries(units).map(([unit, boxes]) => ({ unit, g: boxes[0].g, level: levelAt(pt, 2000, boxes, G),
    ms: Math.min(...boxes.map(s => Math.hypot(pt[0] - s.p[0], pt[1] - s.p[1], pt[2] - s.p[2]))) / SOS * 1000 + G[boxes[0].g].delay }));
  if (!all.length) return { gap: 0, heard: [] };
  const top = Math.max(...all.map(u => u.level)), heard = all.filter(u => u.level > top - 10).sort((a, b) => a.ms - b.ms);
  return { gap: heard[heard.length - 1].ms - heard[0].ms, heard };
}

/// Delay (ms) that makes each fill land with the nearest main hang where the fill is aimed. Subs meet the mains mid-room.
function lineUp(R, src) {
  const near = (pt, g) => Math.min(...src.filter(s => s.g === g).map(s => Math.hypot(pt[0] - s.p[0], pt[1] - s.p[1], pt[2] - s.p[2])));
  const out = { mains: 0 };
  for (const g of ['side', 'under', 'front', 'delay']) {
    const ms = src.filter(s => s.g === g).map(s => {
      const reach = g === 'front' ? 2.5 : (s.p[1] - 1.2) / Math.tan(s.pitch * RAD);
      const pt = [s.p[0] + Math.sin(s.yaw * RAD) * reach, 1.2, s.p[2] + Math.cos(s.yaw * RAD) * reach];
      return (near(pt, 'mains') - near(pt, g)) / SOS * 1000;
    });
    out[g] = ms.reduce((a, b) => a + b, 0) / ms.length;
  }
  const mid = [0, 1.2, R.deskZ / 2];
  out.subs = (near(mid, 'mains') - near(mid, 'subs')) / SOS * 1000;
  const late = Math.max(0, -Math.min(...Object.values(out)));      // the farthest speaker becomes zero, the rest wait for it
  for (const k in out) out[k] = Math.round((out[k] + late) * 10) / 10;
  return out;
}

// Voice level at the mic for a preaching voice of 72 dB at 1 m, by mouth distance.
const MICS = {
  handheld: { name: 'Handheld', cm: 5, cardioid: true },
  headset:  { name: 'Headset', cm: 5, cardioid: false },
  lav:      { name: 'Lav', cm: 20, cardioid: false },
  lectern:  { name: 'Lectern', cm: 40, cardioid: true },
};
/// How many dB can be added before this mic rings: voice at the mic minus the PA at the mic, in the worst band,
/// with the voice at `target` dB on a meter at the desk (so `desk` must include all the reverb: deskLevels with diffuse 1). The talker faces the crowd, so a cardioid's dead side faces the crowd too.
function headroom(pt, type, target, desk, src, G) {
  const m = MICS[type], voice = 72 - 20 * Math.log10(m.cm / 100);
  const mic = m.cardioid ? (x, y, z) => Math.max(-15, 20 * Math.log10(Math.max(1e-3, 0.5 * (1 - z)))) : null;
  let worst = { margin: Infinity };
  for (const f of [250, 500, 1000, 2000, 4000]) {
    const by = {}, pa = target + levelAt(pt, f, src, G, { n: 3, mic, by, diffuse: m.cardioid ? 1 / 3 : 1 }) - desk[f], margin = voice - pa;
    if (margin < worst.margin) worst = { margin, f, g: Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0] };
  }
  return worst;
}
const deskLevels = (R, src, G, opts) => Object.fromEntries(BANDS.map(f => [f, levelAt(deskEar(R), f, src, G, opts)]));

const deskEar = R => [0, 1.6, R.deskZ];
const lastRow = R => R.deskZ - 3;
const columns = R => [[-7.6, R.delayZ + 0.6], [7.6, R.delayZ + 0.6]];
const overhangX = R => R.stageW / 2 + 0.3;          // the overhangs start here and run to the side walls
/// Posts under the inner front corners of the overhangs, floor to soffit.
const wingColumns = R => [[-overhangX(R) - 0.2, -0.2], [overhangX(R) + 0.2, -0.2]];
/// The block of chairs under the right overhang (mirror it for the left), turned to the stage and a little toward its lip.
/// at(back, along) = floor point, metres behind the first row's middle and along the row. Rows start 2 m off the stage.
function wingBlock(R) {
  const yaw = 100, s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), x0 = R.stageW / 2 + 2, x1 = R.width / 2 - 0.7, z0 = 0.8 - R.stageDepth, z1 = -0.8;
  const cz = (z0 + z1) / 2, cx = x0 - c * (z1 - z0) / 2 / s, last = R.wingRows - 1;
  return { yaw, at: (back, along) => [cx + back * s - along * c, cz + back * c + along * s], mid: Math.max(0, Math.min(last, (x1 - cx) / s)) / 2,
    has: (x, z, pad = 0) => { const back = (x - cx) * s + (z - cz) * c; return x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad && back > -pad - 1e-6 && back < last + pad + 1e-6; } };
}
/// Ground where people sit: the main floor and under the overhangs.
const inSeating = (R, x, z) => z > 2.2 && z < lastRow(R) + 0.6 && Math.abs(x) < R.width / 2 - 2 || wingBlock(R).has(Math.abs(x), z, 0.4);
/// Rows of chairs in three blocks, skipping the columns and the camera platform, plus the wings. About 1000 at the starting size.
/// yaw = degrees the sitter is turned toward house left; 0 looks straight at the stage.
function buildSeats(R) {
  const seats = [], n = Math.floor((lastRow(R) - 2.6) / 1.18) + 1;
  for (let row = 0; row < n; row++) {
    const z = 2.6 + row * 1.18, edge = R.width / 2 - 2.2;
    for (const [from, to] of [[-edge, -8.3], [-6.9, 6.9], [8.3, edge]])
      for (let x = from + 0.27; x < to; x += 0.54) {
        if (columns(R).some(c => Math.hypot(x - c[0], z - c[1]) < 0.8)) continue;
        if (x > 2.6 && x < 6.2 && z > lastRow(R) - 2.6) continue;
        seats.push({ x, z, yaw: 0, wing: false, row: row + 1, ear: [x, 1.2, z] });
      }
  }
  const w = wingBlock(R);
  for (const side of [-1, 1]) for (let row = 0; row < R.wingRows; row++) for (let i = -9; i <= 9; i++) {
    const [x, z] = w.at(row, i * 0.54);
    if (w.has(x, z)) seats.push({ x: side * x, z, yaw: side * w.yaw, wing: true, row: row + 1, ear: [side * x, 1.2, z] });
  }
  return seats;
}

/// Everything a listener gets at one spot: eight bands, overall level and the timing.
function profileAt(pt, src, G) {
  const bands = BANDS.map(f => levelAt(pt, f, src, G, { n: 3 }));
  return { bands, all: db(bands.reduce((p, l, i) => p + Math.pow(10, (l + A_WEIGHT[i]) / 10), 0)), gap: timingAt(pt, src, G).gap, clarity: clarityAt(pt, src, G) };
}
/// C50 at 2 kHz: direct plus the first 50 ms against everything later. Under about 0 dB words smear together.
function clarityAt(pt, src, G) {
  const p = d => Math.pow(10, levelAt(pt, 2000, src, G, { n: 3, diffuse: d }) / 10), e = src.early(2000), direct = p(0), rev = p(1) - direct;
  return db((direct + rev * e) / Math.max(1e-12, rev * (1 - e)));
}
const median = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
const typicalOf = ps => ({ all: median(ps.map(p => p.all)), bands: BANDS.map((_, i) => median(ps.map(p => p.bands[i]))) });
/// How rough a spot is, 0 (sounds like the rest of the room) to 1, and the main reason.
/// 0.5 = clearly audible: 2.5 dB off the room's middle level, one band 3 dB out of balance, speakers 30 ms apart, or speech clarity at 0 dB.
function roughness(p, typical) {
  const level = p.all - typical.all, tone = p.bands.map((b, i) => b - typical.bands[i] - level);
  let i = 0; tone.forEach((t, k) => { if (Math.abs(t) > Math.abs(tone[i])) i = k; });
  const parts = [
    { score: Math.abs(level) / 5, kind: level > 0 ? 'loud' : 'quiet', db: level },
    { score: Math.abs(tone[i]) / 6, kind: 'tone', f: BANDS[i], db: tone[i] },
    { score: Math.max(0, p.gap - 15) / 30, kind: 'echo', ms: p.gap },
    { score: Math.max(0, 4 - p.clarity) / 8, kind: 'washy', db: p.clarity },
  ].sort((a, b) => b.score - a.score);
  return { ...parts[0], score: Math.min(1, parts[0].score) };
}

if (typeof module !== 'undefined') module.exports = { SOS, BANDS, ROOM, GROUPS, MICS, buildSources, buildSeats, box, levelAt, overallAt, loudness, timingAt, lineUp, headroom, deskLevels, deskEar, offAxis, profileAt, typicalOf, roughness, lastRow, focus, clarityAt, columns, wingColumns, inSeating, detour, edgeLoss };
