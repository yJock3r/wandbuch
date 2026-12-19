/* Scheune – Abgleich eines neuen Wandfotos mit dem alten.
   1) Grob: Skalierung/Drehung/Verschiebung per Phasenkorrelation auf Kantenbildern (klein).
   2) Fein: Blockvergleich vieler Bildstellen + RANSAC → Homographie (alte → neue Pixel).
   3) Pro Griff: Farb-Korrelation (je Kanal, also unabhängig von Helligkeit/Weißabgleich)
      zwischen alter Stelle und abgebildeter neuer Stelle, mit kleiner Nachsuche.
   Läuft als Web Worker; die Funktionen sind auch direkt nutzbar (Tests). */
'use strict';

// ---------- Bild-Helfer ----------
function toGray(d, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  return g;
}
function channels(d, w, h) {
  const r = new Float32Array(w * h), g = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0, j = 0; i < r.length; i++, j += 4) { r[i] = d[j]; g[i] = d[j + 1]; b[i] = d[j + 2]; }
  return [r, g, b];
}
// Flächenmittel-Verkleinerung (über Integralbild)
function shrink(src, w, h, nw, nh) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += src[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; }
  }
  const out = new Float32Array(nw * nh), fx = w / nw, fy = h / nh;
  for (let y = 0; y < nh; y++) {
    const y0 = Math.floor(y * fy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * fy));
    for (let x = 0; x < nw; x++) {
      const x0 = Math.floor(x * fx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * fx));
      const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      out[y * nw + x] = s / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}
function fitSize(w, h, max) { const s = Math.min(1, max / Math.max(w, h)); return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))]; }
function blur3(g, w, h) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, l = x ? i - 1 : i, r = x < w - 1 ? i + 1 : i;
    t[i] = (g[l] + 2 * g[i] + g[r]) / 4;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, u = y ? i - w : i, d = y < h - 1 ? i + w : i;
    o[i] = (t[u] + 2 * t[i] + t[d]) / 4;
  }
  return o;
}
function gradMag(g, w, h) {
  const o = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, gx = g[i + 1] - g[i - 1], gy = g[i + w] - g[i - w];
    o[i] = Math.sqrt(gx * gx + gy * gy);
  }
  return o;
}
function bil(g, w, h, x, y) {
  if (x < 0 || y < 0 || x > w - 1 || y > h - 1) return NaN;
  const x0 = Math.min(w - 2, x | 0), y0 = Math.min(h - 2, y | 0), fx = x - x0, fy = y - y0, i = y0 * w + x0;
  return (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + w] * (1 - fx) + g[i + w + 1] * fx) * fy;
}

// ---------- FFT ----------
function fft1(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
function fft2(re, im, N, inv) {
  const r = new Float64Array(N), i = new Float64Array(N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) { r[x] = re[y * N + x]; i[x] = im[y * N + x]; }
    fft1(r, i, inv);
    for (let x = 0; x < N; x++) { re[y * N + x] = r[x]; im[y * N + x] = i[x]; }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) { r[y] = re[y * N + x]; i[y] = im[y * N + x]; }
    fft1(r, i, inv);
    for (let y = 0; y < N; y++) { re[y * N + x] = r[y]; im[y * N + x] = i[y]; }
  }
}

// ---------- 1) Grobe Ausrichtung ----------
// Kantenbild, mittelwertfrei, zum Rand hin weich ausgeblendet
function prepEdges(g, w, h) {
  const e = gradMag(blur3(blur3(g, w, h), w, h), w, h);
  let m = 0; for (const v of e) m += v; m /= e.length;
  const ramp = 6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.min(x, y, w - 1 - x, h - 1 - y), k = d >= ramp ? 1 : Math.max(0, d / ramp);
    const s = .5 - .5 * Math.cos(Math.PI * k);
    e[y * w + x] = (e[y * w + x] - m) * s;
  }
  return e;
}
function coarse(ga, wa, ha, gb, wb, hb, progress) {
  const D = 128, N = 256;
  const [aw, ah] = fitSize(wa, ha, D), [bw, bh] = fitSize(wb, hb, D);
  const fa = aw / wa, fb = bw / wb;
  const ea = prepEdges(shrink(ga, wa, ha, aw, ah), aw, ah), eb = prepEdges(shrink(gb, wb, hb, bw, bh), bw, bh);
  const oax = (N - aw) >> 1, oay = (N - ah) >> 1, xc = N / 2;
  const Ar = new Float64Array(N * N), Ai = new Float64Array(N * N);
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) Ar[(y + oay) * N + x + oax] = ea[y * aw + x];
  fft2(Ar, Ai, N, false);
  const Cr = new Float64Array(N * N), Ci = new Float64Array(N * N);
  function test(s, th) {
    const c = Math.cos(th) * s, sn = Math.sin(th) * s;
    // c(x) = eb(sR(x - oa) + m), m so gewählt, dass die Mitte des Canvas auf die Mitte von b fällt
    const mx = bw / 2 - (c * (xc - oax) - sn * (xc - oay)), my = bh / 2 - (sn * (xc - oax) + c * (xc - oay));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x - oax, Y = y - oay, qx = c * X - sn * Y + mx, qy = sn * X + c * Y + my;
      const v = bil(eb, bw, bh, qx, qy);
      Cr[y * N + x] = v === v ? v : 0; Ci[y * N + x] = 0;
    }
    fft2(Cr, Ci, N, false);
    for (let i = 0; i < N * N; i++) {
      // Kreuzspektrum C · conj(A), normiert
      const r = Cr[i] * Ar[i] + Ci[i] * Ai[i], im = Ci[i] * Ar[i] - Cr[i] * Ai[i], m = Math.hypot(r, im) + 1e-9;
      Cr[i] = r / m; Ci[i] = im / m;
    }
    fft2(Cr, Ci, N, true);
    let best = -1e9, bi = 0;
    for (let i = 0; i < N * N; i++) {
      const y = (i / N) | 0, x = i - y * N;
      const v = Cr[i] + .5 * (Cr[y * N + ((x + 1) % N)] + Cr[y * N + ((x + N - 1) % N)] + Cr[((y + 1) % N) * N + x] + Cr[((y + N - 1) % N) * N + x]);
      if (v > best) { best = v; bi = i; }
    }
    const py = (bi / N) | 0, px = bi - py * N;
    const at = (x, y) => Cr[((y + N) % N) * N + ((x + N) % N)];
    const sub = (l, m0, r) => { const d = l - 2 * m0 + r; return d < 0 ? .5 * (l - r) / d : 0; };
    let ux = px + sub(at(px - 1, py), at(px, py), at(px + 1, py)), uy = py + sub(at(px, py - 1), at(px, py), at(px, py + 1));
    if (ux >= N / 2) ux -= N; if (uy >= N / 2) uy -= N;
    // Peak bei u: c(x + u) ≈ a_c(x) → a-Punkt p (Canvas p+oa) liegt in c bei p+oa+u → b = sR(p+u) + m
    return { score: best / (N * N), s, th, tx: c * ux - sn * uy + mx, ty: sn * ux + c * uy + my };
  }
  let best = null, n = 0;
  const scales = [], angles = [];
  for (let i = -12; i <= 12; i++) scales.push(Math.pow(2, i / 12 * 1.2));
  for (let a = -8; a <= 8; a += 2) angles.push(a * Math.PI / 180);
  const total = scales.length * angles.length + 63;
  for (const s of scales) for (const th of angles) {
    const r = test(s, th); if (!best || r.score > best.score) best = r;
    if (++n % 20 === 0) progress?.(n / total * .4);
  }
  const s0 = best.s, t0 = best.th;
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
    const r = test(s0 * Math.pow(2, i / 12 * 1.2 / 4), t0 + j * .5 * Math.PI / 180); if (r.score > best.score) best = r;
    if (++n % 20 === 0) progress?.(n / total * .4);
  }
  // p_b = sR p_a + t (kleine Bilder) → volle Auflösung
  const c = Math.cos(best.th) * best.s, sn = Math.sin(best.th) * best.s, k = fa / fb;
  return { score: best.score, M: [c * k, -sn * k, best.tx / fb, sn * k, c * k, best.ty / fb, 0, 0, 1] };
}

// ---------- Homographie ----------
const apply = (H, x, y) => { const z = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / z, (H[3] * x + H[4] * y + H[5]) / z]; };
function mul3(A, B) {
  const C = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return C;
}
function solve(A, b) { // Gauss mit Pivot, A n×n (Array von Arrays)
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    if (Math.abs(A[p][i]) < 1e-12) return null;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
function normT(pts) {
  let mx = 0, my = 0; for (const [x, y] of pts) { mx += x; my += y; } mx /= pts.length; my /= pts.length;
  let d = 0; for (const [x, y] of pts) d += Math.hypot(x - mx, y - my); d = d / pts.length || 1;
  const s = Math.SQRT2 / d; return [s, 0, -s * mx, 0, s, -s * my, 0, 0, 1];
}
function inv3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}
function homography(P, Q) { // kleinste Quadrate, h33 = 1, normierte Koordinaten
  const T1 = normT(P), T2 = normT(Q);
  const AtA = Array.from({ length: 8 }, () => new Array(8).fill(0)), Atb = new Array(8).fill(0);
  for (let k = 0; k < P.length; k++) {
    const [x, y] = apply(T1, P[k][0], P[k][1]), [u, v] = apply(T2, Q[k][0], Q[k][1]);
    const rows = [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]];
    for (const r of rows) for (let i = 0; i < 8; i++) { Atb[i] += r[i] * r[8]; for (let j = 0; j < 8; j++) AtA[i][j] += r[i] * r[j]; }
  }
  const h = solve(AtA, Atb); if (!h) return null;
  return mul3(inv3(T2), mul3([...h, 1], T1));
}
function ransac(P, Q, thr, iters = 600) {
  let best = null, bestIn = [];
  const n = P.length; if (n < 6) return null;
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let it = 0; it < iters; it++) {
    const idx = new Set(); while (idx.size < 4) idx.add((rnd() * n) | 0);
    const ii = [...idx], H = homography(ii.map(i => P[i]), ii.map(i => Q[i])); if (!H) continue;
    const inl = [];
    for (let k = 0; k < n; k++) { const [u, v] = apply(H, P[k][0], P[k][1]); if (Math.hypot(u - Q[k][0], v - Q[k][1]) < thr) inl.push(k); }
    if (inl.length > bestIn.length) { bestIn = inl; best = H; }
  }
  if (!best) return null;
  for (let r = 0; r < 2; r++) {
    const H = homography(bestIn.map(i => P[i]), bestIn.map(i => Q[i])); if (!H) break;
    const inl = []; for (let k = 0; k < n; k++) { const [u, v] = apply(H, P[k][0], P[k][1]); if (Math.hypot(u - Q[k][0], v - Q[k][1]) < thr) inl.push(k); }
    best = H; bestIn = inl;
  }
  return { H: best, inliers: bestIn.length, ratio: bestIn.length / n };
}

// ---------- 2) Feine Ausrichtung per Blockvergleich ----------
function warpInto(gb, wb, hb, H, w, h) { // neues Bild in die Geometrie des alten bringen
  const o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [u, v] = apply(H, x, y); o[y * w + x] = bil(gb, wb, hb, u, v); }
  return o; // NaN außerhalb
}
function nccAt(A, B, w, cx, cy, ox, oy, r) {
  let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, n = 0;
  for (let dy = -r; dy <= r; dy++) {
    const ia = (cy + dy) * w + cx, ib = (cy + oy + dy) * w + cx + ox;
    for (let dx = -r; dx <= r; dx++) {
      const a = A[ia + dx], b = B[ib + dx]; if (b !== b) return -1;
      sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b; n++;
    }
  }
  const va = saa - sa * sa / n, vb = sbb - sb * sb / n; if (va < 1e-6 || vb < 1e-6) return -1;
  return (sab - sa * sb / n) / Math.sqrt(va * vb);
}
function matchBlocks(A, B, w, h, cells, r, R, step) {
  const P = [], Q = [], gx = cells, gy = Math.max(2, Math.round(cells * h / w));
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    // Punkt mit der stärksten Struktur in der Zelle
    const x0 = Math.floor(i * w / gx), x1 = Math.floor((i + 1) * w / gx), y0 = Math.floor(j * h / gy), y1 = Math.floor((j + 1) * h / gy);
    let bx = -1, by = -1, bv = 0;
    for (let y = Math.max(y0, r + R + 1); y < Math.min(y1, h - r - R - 1); y += 3) for (let x = Math.max(x0, r + R + 1); x < Math.min(x1, w - r - R - 1); x += 3) {
      const i0 = y * w + x, gxv = A[i0 + 2] - A[i0 - 2], gyv = A[i0 + 2 * w] - A[i0 - 2 * w], v = Math.min(Math.abs(gxv), Math.abs(gyv));
      if (v > bv) { bv = v; bx = x; by = y; }
    }
    if (bx < 0 || bv < 6) continue;
    let best = -2, bo = null;
    for (let oy = -R; oy <= R; oy += step) for (let ox = -R; ox <= R; ox += step) { const s = nccAt(A, B, w, bx, by, ox, oy, r); if (s > best) { best = s; bo = [ox, oy]; } }
    if (!bo) continue;
    if (step > 1) {
      const [cx, cy] = bo;
      for (let oy = cy - step + 1; oy < cy + step; oy++) for (let ox = cx - step + 1; ox < cx + step; ox++) {
        if (Math.abs(ox) > R || Math.abs(oy) > R) continue;
        const s = nccAt(A, B, w, bx, by, ox, oy, r); if (s > best) { best = s; bo = [ox, oy]; }
      }
    }
    if (best < .75) continue;
    P.push([bx, by]); Q.push([bx + bo[0], by + bo[1]]);
  }
  return { P, Q };
}
function fine(ga, wa, ha, gb, wb, hb, M, progress) {
  const D = 1024, [aw, ah] = fitSize(wa, ha, D), [bw, bh] = fitSize(wb, hb, D);
  const sa = aw / wa, sb = bw / wb;
  const A = blur3(shrink(ga, wa, ha, aw, ah), aw, ah), B = blur3(shrink(gb, wb, hb, bw, bh), bw, bh);
  const Sa = [sa, 0, 0, 0, sa, 0, 0, 0, 1], Sb = [sb, 0, 0, 0, sb, 0, 0, 0, 1];
  let H = mul3(Sb, mul3(M, inv3(Sa))); // kleine alte → kleine neue Koordinaten
  let res = null;
  const rounds = [[24, 10, 30, 2, 6], [34, 9, 8, 1, 3], [44, 9, 4, 1, 2]];
  for (let k = 0; k < rounds.length; k++) {
    const [cells, r, R, step, thr] = rounds[k];
    const Bw = warpInto(B, bw, bh, H, aw, ah);
    const { P, Q } = matchBlocks(A, Bw, aw, ah, cells, r, R, step);
    progress?.(.4 + (k + 1) / rounds.length * .35);
    const Qb = Q.map(([x, y]) => apply(H, x, y));
    const rs = ransac(P, Qb, thr);
    if (!rs || rs.inliers < 12) { if (k === 0) return null; break; }
    res = rs; H = rs.H;
  }
  return { H: mul3(inv3(Sb), mul3(H, Sa)), inliers: res.inliers, ratio: res.ratio };
}

// ---------- 3) Griffe prüfen ----------
function polyMask(pts, margin) { // Pixel im Polygon oder höchstens margin davon entfernt
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 = Math.floor(x0 - margin); y0 = Math.floor(y0 - margin); x1 = Math.ceil(x1 + margin); y1 = Math.ceil(y1 + margin);
  const out = [], n = pts.length;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let ins = false, dmin = 1e9;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
      const dx = xj - xi, dy = yj - yi, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / L)) : 0;
      dmin = Math.min(dmin, Math.hypot(x - xi - t * dx, y - yi - t * dy));
    }
    if (ins || dmin <= margin) out.push(x, y);
  }
  return { px: out, size: Math.max(x1 - x0, y1 - y0) - 2 * margin };
}
function holdScore(CA, wa, ha, CB, wb, hb, mask, mapped, ox, oy, sub) {
  let tot = 0;
  for (let c = 0; c < 3; c++) {
    const a = CA[c], b = CB[c];
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, n = 0;
    for (let k = 0; k < mask.length; k += 2 * sub) {
      const x = mask[k], y = mask[k + 1];
      if (x < 0 || y < 0 || x >= wa || y >= ha) return -1;
      const va = a[y * wa + x], vb = bil(b, wb, hb, mapped[k] + ox, mapped[k + 1] + oy);
      if (vb !== vb) return -1;
      sa += va; sb += vb; saa += va * va; sbb += vb * vb; sab += va * vb; n++;
    }
    const v1 = saa - sa * sa / n, v2 = sbb - sb * sb / n;
    // sehr gleichmäßige Stelle: nur Helligkeitsverhältnis vergleichen
    if (v1 < n * 4 || v2 < n * 4) { tot += Math.abs(Math.sqrt(v1 / n) - Math.sqrt(v2 / n)) < 4 ? .7 : 0; continue; }
    tot += (sab - sa * sb / n) / Math.sqrt(v1 * v2);
  }
  return tot / 3;
}
function checkHolds(A, B, H, holds, progress) {
  // Prüfauflösung: höchstens 1600 px
  const D = 1600, [aw, ah] = fitSize(A.w, A.h, D), [bw, bh] = fitSize(B.w, B.h, D);
  const sa = aw / A.w, sb = bw / B.w;
  const CA = A.ch.map(c => blur3(shrink(c, A.w, A.h, aw, ah), aw, ah)), CB = B.ch.map(c => blur3(shrink(c, B.w, B.h, bw, bh), bw, bh));
  const Hs = mul3([sb, 0, 0, 0, sb, 0, 0, 0, 1], mul3(H, [1 / sa, 0, 0, 0, 1 / sa, 0, 0, 0, 1]));
  const out = [];
  holds.forEach((h, idx) => {
    const pts = h.pts.map(([x, y]) => [x * aw, y * ah]);
    const est = (() => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return Math.max(x1 - x0, y1 - y0); })();
    const margin = Math.max(3, Math.round(est * .15));
    const { px } = polyMask(pts, margin);
    const mapped = new Float32Array(px.length);
    for (let k = 0; k < px.length; k += 2) { const [u, v] = apply(Hs, px[k], px[k + 1]); mapped[k] = u; mapped[k + 1] = v; }
    const sub = px.length > 6000 ? 3 : px.length > 2000 ? 2 : 1;
    const R = Math.min(12, Math.max(4, Math.round(est * .12)));
    let best = -2, bo = [0, 0];
    for (let oy = -R; oy <= R; oy += 2) for (let ox = -R; ox <= R; ox += 2) {
      const s = holdScore(CA, aw, ah, CB, bw, bh, px, mapped, ox, oy, sub * 2); if (s > best) { best = s; bo = [ox, oy]; }
    }
    const [cx, cy] = bo; best = -2;
    for (let oy = cy - 1; oy <= cy + 1; oy++) for (let ox = cx - 1; ox <= cx + 1; ox++) {
      const s = holdScore(CA, aw, ah, CB, bw, bh, px, mapped, ox, oy, sub); if (s > best) { best = s; bo = [ox, oy]; }
    }
    const newPts = pts.map(([x, y]) => { const [u, v] = apply(Hs, x, y); return [+((u + bo[0]) / bw).toFixed(5), +((v + bo[1]) / bh).toFixed(5)]; });
    const inside = newPts.every(([x, y]) => x >= 0 && y >= 0 && x <= 1 && y <= 1);
    out.push({ id: h.id, score: +best.toFixed(3), ok: inside && best >= HOLD_OK, pts: newPts });
    if (idx % 4 === 0) progress?.(.75 + idx / holds.length * .25);
  });
  return out;
}
const HOLD_OK = .6;

function matchWalls(A, B, holds, points, progress) {
  const ga = toGray(A.data, A.w, A.h), gb = toGray(B.data, B.w, B.h);
  const c = coarse(ga, A.w, A.h, gb, B.w, B.h, progress);
  const f = fine(ga, A.w, A.h, gb, B.w, B.h, c.M, progress);
  if (!f || f.inliers < 20 || f.ratio < .25) return { ok: false, coarse: c.score, inliers: f?.inliers || 0 };
  const res = checkHolds({ w: A.w, h: A.h, ch: channels(A.data, A.w, A.h) }, { w: B.w, h: B.h, ch: channels(B.data, B.w, B.h) }, f.H, holds, progress);
  const pts = points.map(p => { const [u, v] = apply(f.H, p.p[0] * A.w, p.p[1] * A.h); return { id: p.id, p: [+(u / B.w).toFixed(4), +(v / B.h).toFixed(4)] }; });
  progress?.(1);
  return { ok: true, H: f.H, inliers: f.inliers, ratio: +f.ratio.toFixed(2), holds: res, points: pts };
}

if (typeof self !== 'undefined' && typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const { a, b, holds, points } = e.data;
    try {
      let last = 0;
      const r = matchWalls(a, b, holds, points, p => { if (p - last > .02 || p === 1) { last = p; self.postMessage({ progress: p }); } });
      self.postMessage({ result: r });
    } catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
  };
}
if (typeof module !== 'undefined') module.exports = { matchWalls, coarse, fine, checkHolds, apply };
