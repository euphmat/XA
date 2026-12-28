// 効果音の合成。画面にも音声機能にも依存せず、音の部品の一覧から波形（Float32Array）を計算する。
export const RATE = 44100;
const TAU = Math.PI * 2, STEP = 16; // 音程とフィルターは、16標本ごとに更新する

/** 変化する値。数値、または [始まり, 途中…, 終わり]（等間隔、指数的に変化） */
function glide(p) {
  if (typeof p === 'number') return () => p;
  const l = p.map((v) => Math.log(Math.max(1e-4, v))), n = l.length - 1;
  return (u) => { const q = Math.min(n, u * n), i = Math.min(n - 1, q | 0); return Math.exp(l[i] + (l[i + 1] - l[i]) * (q - i)); };
}
/** 毎回同じ結果になる乱数（0〜1） */
export function dice(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** 矩形波とのこぎり波の角を丸め、耳障りな折り返しの雑音を抑える */
const blep = (p, d) => (p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0);

/**
 * 部品を1つ合成し、out に加える。単位は秒と Hz。
 * w: 'sin' 'tri' 'saw' 'sqr' 'noise' ／ t: 開始 ／ d: 長さ ／ v: 大きさ ／ a: 立ち上がり ／ c: 減衰の速さ（0 は一定） ／ f: 音程
 * fm: [倍率, 深さ, 減衰]（金属や鐘の響き） ／ vib: [速さ, 幅] ／ trem: [速さ, 深さ]（音量の揺れ）
 * lp, hp, bp: フィルター ／ q: 鋭さ ／ grit: 雑音の粗さ（低いほど粗い） ／ sub: 音程の変化を前半に寄せる度合い ／ rep: [回数, 間隔, 減衰]
 */
export function layer(out, o, rnd) {
  const { w = 'sin', t = 0, d = .1, v = 1, a = .002, c = 5, q = .8, duty = .5, sub = 1, rep = [1, 0, 1] } = o, n = Math.max(1, Math.round(d * RATE)), buf = new Float32Array(n);
  const f = glide(o.f ?? 440), cut = o.lp ?? o.hp ?? o.bp, fc = cut === undefined ? null : glide(cut), mode = o.lp !== undefined ? 0 : o.hp !== undefined ? 1 : 2, grit = o.grit && glide(o.grit), k = 1 / q, tail = Math.min(n >> 1, Math.round(c >= 4 ? .006 * RATE : n * .4)), rise = Math.max(1, a * RATE);
  let p = o.phase ?? (w === 'tri' ? .25 : 0), m = 0, inc = 0, g = 0, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0, held = 0, wait = 0, hold = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i % STEP === 0) {
      inc = f(sub === 1 ? u : u ** sub) / RATE; if (o.vib) inc *= 1 + Math.sin(TAU * o.vib[0] * i / RATE) * o.vib[1]; if (grit) hold = RATE / grit(u);
      if (fc) { g = Math.tan(Math.PI * Math.min(.46, fc(u) / RATE)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    }
    let x;
    if (w === 'noise') { if (!grit) x = rnd() * 2 - 1; else { if (--wait <= 0) { wait += hold; held = rnd() * 2 - 1; } x = held; } } else {
      p += inc; if (p >= 1) p -= p | 0;
      if (w === 'sin') { let e = 0; if (o.fm) { m += inc * o.fm[0]; if (m >= 1) m -= m | 0; e = Math.sin(TAU * m) * o.fm[1] * Math.exp(-(o.fm[2] ?? 4) * u) / TAU; } x = Math.sin(TAU * (p + e)); } else if (w === 'tri') x = 1 - 4 * Math.abs(p - .5); else if (w === 'saw') x = 2 * p - 1 - blep(p, inc); else { const r = p + 1 - duty; x = (p < duty ? 1 : -1) + blep(p, inc) - blep(r >= 1 ? r - 1 : r, inc); }
    }
    if (fc) { const v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; x = mode === 0 ? v2 : mode === 1 ? x - k * v1 - v2 : v1 * k; }
    let e = (i < rise ? i / rise : c ? Math.exp(-c * (i - rise) / (n - rise)) : 1) * (i > n - tail ? ((n - i) / tail) ** 1.5 : 1); // 減衰の遅い音は、後半を滑らかに消して、途切れたように聞こえるのを防ぐ
    if (o.trem) e *= 1 - o.trem[1] * (.5 + .5 * Math.sin(TAU * o.trem[0] * i / RATE));
    buf[i] = x * e * v;
  }
  for (let r = 0, at = Math.round(t * RATE), z = 1; r < rep[0]; r++, at += Math.round(rep[1] * RATE), z *= rep[2]) for (let i = 0; i < n && at + i < out.length; i++) out[at + i] += buf[i] * z;
}

/** 聞こえる大きさ（dB）。人の耳の感度に合わせて低音と高音を補正し、0.1秒間の平均が最も大きい箇所で測る */
export function loudness(x) {
  // ITU-R BS.1770 の補正（高音の強調と、低音の除去）。小型のスピーカーでは低音が出ないため、除去する範囲を広げている
  const f1 = biquad(RATE, 1681.97, .7072, 3.9998), f2 = biquad(RATE, 90, .6), n = x.length, win = Math.round(.1 * RATE), hop = win >> 3, sums = []; let acc = 0;
  for (let i = 0; i < n; i++) { const y = f2(f1(x[i])); acc += y * y; if ((i + 1) % hop === 0 || i === n - 1) { sums.push(acc); acc = 0; } }
  let best = 0; for (let i = 0; i < sums.length; i++) { let s = 0; for (let j = i; j < Math.min(sums.length, i + 8); j++) s += sums[j]; best = Math.max(best, s); }
  return 10 * Math.log10(best / win + 1e-12) - .691;
}
function biquad(rate, f, Q, gain) {
  const K = Math.tan(Math.PI * f / rate), n = 1 + K / Q + K * K; let b0 = 1, b1 = -2, b2 = 1;
  if (gain !== undefined) { const V = 10 ** (gain / 20), B = V ** .4996; b0 = (V + B * K / Q + K * K) / n; b1 = 2 * (K * K - V) / n; b2 = (V - B * K / Q + K * K) / n; }
  const a1 = 2 * (K * K - 1) / n, a2 = (1 - K / Q + K * K) / n; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

/** 音を1つ合成する。db は仕上がりの大きさ。drive を指定すると、歪ませて厚みを出す */
export function render({ parts, db = -24, drive = 0 }, seed = 1) {
  const list = parts.flat(9).filter(Boolean), end = Math.max(...list.map((o) => (o.t || 0) + (o.d ?? .1) + ((o.rep?.[0] ?? 1) - 1) * (o.rep?.[1] ?? 0))), out = new Float32Array(Math.ceil(end * RATE) + 1), rnd = dice(seed * 7919 + 13);
  for (const o of list) layer(out, o, rnd);
  if (drive) { let p = 0; for (const x of out) p = Math.max(p, Math.abs(x)); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] / p * drive); }
  const k = 10 ** ((db - loudness(out)) / 20);
  for (let i = 0; i < out.length; i++) { const x = out[i] * k, m = Math.abs(x); out[i] = m < .7 ? x : Math.sign(x) * (.7 + .28 * Math.tanh((m - .7) / .28)); } // 大きすぎる山は、滑らかに抑える
  return out;
}
/** 残響の元になる波形。左右で異なる乱れを使用し、広がりを出す。rate は、再生側の標本化周波数に合わせる */
export function echo(rate, d = 1.1, seed = 5) {
  return [0, 1].map((ch) => { const n = Math.round(d * rate), x = new Float32Array(n), rnd = dice(seed + ch * 31); let s = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .75 - .6 * u; s += ((rnd() * 2 - 1) - s) * k; x[i] = i < .011 * rate ? 0 : s * Math.exp(-6.2 * u); } return x; });
}
