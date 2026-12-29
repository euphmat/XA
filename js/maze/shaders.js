// 迷宮の描画の計算（GLSL）。部品 → 光と霧 → 光の筋とぼかし → 限られた段階の色、の順に処理する
const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
uniform sampler3D uNoise; uniform vec3 uCam; uniform vec4 uDir; uniform vec4 uProj; uniform float uTime; uniform vec3 uSun; uniform vec4 uCookie;
/* 頭上の枝葉や窓を抜ける光の模様。uCookie = 細かさ、始まり、終わり、種類 */
float cookie(vec3 p) {
  vec2 q = p.xy - uSun.xy / uSun.z * p.z;
  if (uCookie.w > .5) { vec2 g = abs(fract(q * uCookie.x) - .5); return smoothstep(uCookie.y, uCookie.z, max(g.x, g.y)) * smoothstep(.36, .5, texture(uNoise, vec3(q * .02, .3)).r); }
  return smoothstep(uCookie.y, uCookie.z, texture(uNoise, vec3(q * uCookie.x + uTime * .0006, .37)).r * .62 + texture(uNoise, vec3(q * uCookie.x * 2.9, .71)).g * .38);
}`;
const VERT = `
uniform float uFlip, uLevel;
in vec3 aP; in vec3 aN; in float aM; in vec4 aC; in vec4 aX; in vec2 aU; in vec4 iA; in vec4 iB; in vec4 iC;
out vec3 vP, vQ, vN; out vec4 vC; out vec2 vU; out float vD; out float vG; flat out int vM; flat out vec4 vI; flat out vec4 vB;
void main() {
  vec3 p = aP * vec3(iB.z, 1., 1.) * iB.w, n = aN * vec3(iB.z, 1., 1.); vec2 f = iB.xy, r = vec2(-f.y, f.x);
  vec3 w = vec3(iA.xy + r * p.x + f * p.y, iA.z + p.z); vN = vec3(r * n.x + f * n.y, n.z);
  w.xy += vec2(sin(uTime * 1.5 + w.x * 3. + w.y * 2. + w.z), cos(uTime * 1.2 + w.x * 2. - w.y * 3.)) * aX.x * .02; w.z += sin(uTime * 1.9 + w.x * 5.) * aX.x * .006;
  vQ = w; if (uFlip < 0.) { w.z = 2. * uLevel - w.z + sin(uTime * 2. + w.x * 14. + w.y * 9.) * .006; vN.z = -vN.z; w.xy += r * sin(w.z * 40. + uTime * 2.6) * .006; }
  vP = w; vC = aC; vU = aU; vG = aX.y; vM = int(aM + .5); vI = iC; vB = iB; vec3 e = w - uCam; float d = dot(e.xy, uDir.xy); vD = d;
  gl_Position = vec4(dot(e.xy, vec2(-uDir.y, uDir.x)) * uProj.x, uProj.y * d + uProj.z * e.z, 1.004 * d - .06, d);
}`;
const LIGHT = `
uniform vec3 uSunC, uSky, uGnd, uLamp, uFogA, uFogB; uniform vec4 uFog; uniform vec4 uLP[8]; uniform vec3 uLC[8]; uniform vec4 uGlow;
/* 霧。uFog = 始まる距離、濃くなる速さ、地表の霧、上限 */
vec3 tone(vec3 c) { c = c * (1. + c * .12) / (1. + c * .42); return pow(max(c, 0.), vec3(1. / 2.2)); }
vec3 fog(vec3 c, vec3 P, float d) {
  c = tone(c);
  float e = max(d - uFog.x, 0.), t = (1. - exp(-e * uFog.y)) * uFog.w; vec3 v = normalize(P - uCam); float g = pow(max(dot(v.xy, normalize(uSun.xy)), 0.), 6.) * uGlow.w * smoothstep(0., 5., e);
  vec3 F = mix(uFogA, uFogB, clamp(t * t * 1.05 + g * .45, 0., 1.)); float m = exp(-max(P.z, 0.) * 5.) * smoothstep(.6, 5., d) * uFog.z * (.45 + texture(uNoise, vec3(P.xy * .05 + uTime * .003, uTime * .004)).b * 1.1);
  return mix(mix(c, F, t), mix(uFogA, uFogB, .75), clamp(m, 0., .8) * (1. - t * .6)) + uGlow.rgb * g * t * .35;
}
vec3 lamps(vec3 P, vec3 N, float wrap) { vec3 s = vec3(0.); for (int i = 0; i < 8; i++) { if (uLP[i].w <= 0.) break; vec3 l = uLP[i].xyz - P; float d = length(l), r = uLP[i].w; float a = max(0., 1. - d / (r * 3.2)); s += uLC[i] * a * a * (.6 + .4 / (1. + d * d * 8.)) * max(0., (dot(N, l / d) + wrap) / (1. + wrap)); } return s; }
`;
export const SCENE = [COMMON + VERT, `${COMMON}
${LIGHT}
in vec3 vP, vQ, vN; in vec4 vC; in vec2 vU; in float vD; in float vG; flat in int vM; flat in vec4 vI; flat in vec4 vB; uniform float uFlip, uLevel, uBase; uniform vec3 uMoss; uniform vec4 uWet; uniform vec3 uDeep;
out vec4 o;
/* 模様は、立体の表面に並ぶ細かな升目（TEXEL）ごとに1色とし、ドット絵の質感にする */
const float TEXEL = 112.; vec3 SQ, QX, QY; vec2 SU, UX, UY;
vec4 nz(vec3 p) { return texture(uNoise, p); }
vec4 nq(float f) { return textureGrad(uNoise, SQ * f, QX * f, QY * f); }
vec4 nu(vec2 f, float z) { return textureGrad(uNoise, vec3(SU * f, z), vec3(UX * f, 0.), vec3(UY * f, 0.)); }
void main() {
  if (uFlip < 0. && vP.z > uLevel + .01) discard;
  vec3 P = vP, Q = vQ, V = normalize(uCam - P), N = normalize(vN), L = uSun; if (dot(N, V) < 0. && vM != 5) N = -N;
  vec3 c = pow(vC.rgb, vec3(2.2)) * vI.rgb; float ao = vC.a, glow = 0., spec = 0., trans = 0., gloss = 24., alpha = 1., metal = 0.; vec3 emit = vec3(0.);
  QX = dFdx(Q); QY = dFdy(Q); SQ = (floor(Q * TEXEL + .01) + .5) / TEXEL; UX = dFdx(vU); UY = dFdy(vU); vec2 ut = vec2(vM == 1 ? 24. : 4., TEXEL); SU = (floor(vU * ut) + .5) / ut; P = vP + (SQ - Q) * vec3(1., 1., uFlip);
  vec4 a = nq(.085), b = nq(.41), d = nq(1.6);
  if (vM == 1) { float k = .2 + vI.w * .3; vec4 g = nu(vec2(.16, .040), k), h = nu(vec2(.43, .132), k + .31), f = nu(vec2(1.04, .44), k + .17); float q = abs(g.r - .5) * 2.6, w = abs(h.g - .5) * 2.6, e = smoothstep(.02, .34, q) * .55 + smoothstep(.02, .42, w) * .45;
    c *= mix(.30, 1.22, e) * (.80 + step(.52, f.r) * .20 + f.b * .22); N = normalize(N + (vec3(g.g, g.b, h.b) - .5) * .8 + (vec3(f.r, f.g, 0.) - .5) * .35);
    float m = smoothstep(.60, .74, a.g * .72 + N.z * .30 + b.r * .22 + f.g * .16 + max(0., .55 - Q.z) * .30 - .06) * uWet.w; c = mix(c, uMoss * (.40 + step(.5, d.g) * .35 + d.b * .7), m); }
  else if (vM == 20) { vec4 g = nu(vec2(.10, .30), .4), f = nu(vec2(.55, .8), .7); c *= mix(.55, 1.2, smoothstep(.02, .3, abs(g.r - .5) * 1.8 + f.g * .16)) * (.85 + step(.55, f.r) * .2); }
  else if (vM == 2 || vM == 12 || vM == 19) { float k = abs(b.r - .5), h = abs(a.b - .5); c *= (.74 + d.r * .30 + b.g * .26) * mix(.55, 1., smoothstep(.0, .035, k + h * .22)); N = normalize(N + (vec3(b.g, b.b, d.g) - .5) * (vM == 19 ? .8 : .34)); if (vM == 19) c *= .62 + a.r * .8;
    float m = smoothstep(.60, .84, a.g * .76 + N.z * .30 + b.r * .24 + max(0., .4 - Q.z) * .34) * uWet.w * (vM == 12 ? .35 : 1.); c = mix(c, uMoss * (.55 + d.g * .9), m); if (vM == 12) { spec = .35; gloss = 40.; alpha = mix(1. - uWet.x, 1., m) ; } }
  else if (vM == 3 || vM == 11) { trans = vM == 3 ? .7 : .25; c *= .84 + b.g * .34; }
  else if (vM == 4) { trans = .55; c *= mix(.45, 1.25, vU.y); ao = mix(ao, 1., vU.y * .6); }
  else if (vM == 5) { vec4 f = nq(4.3); float t = smoothstep(.44, .56, a.g * .62 + b.r * .30 + f.b * .14 - .03); c = mix(c * (.60 + d.r * .45 + step(.55, f.r) * .30), uMoss * (.38 + step(.5, d.g) * .30 + f.g * .75), t * uWet.w); c *= .74 + b.b * .50; N = normalize(vec3((b.rg - .5) * .7 + (d.rg - .5) * .5, 1.)); alpha = 1. - uWet.y * (1. - smoothstep(.36, .52, a.b)); if (alpha < .97) { c *= .7; } }
  else if (vM == 6 || vM == 16) { vec2 f = vM == 16 ? vB.xy : vec2(.12, .2); float s = vM == 16 ? .16 : .03; vec2 w = P.xy - f * uTime * (vM == 16 ? .55 : .1); vec4 g = nz(vec3(w * .17, uTime * .02)), h = nz(vec3(w * .5, uTime * .035)); N = normalize(vec3((g.rg - .5) * .5 + (h.rg - .5) * .4, 1.));
    float F = pow(1. - max(dot(V, vec3(0., 0., 1.)), 0.), 3.); c = mix(uDeep, uFogA * uFogA, F * .5) * (.75 + g.b * .5); float r = smoothstep(.60, .66, h.b * .6 + g.b * .44), st = vM == 16 ? smoothstep(.60, .72, nz(vec3(dot(w, vec2(-f.y, f.x)) * .55, dot(w, f) * .06, .4)).r) : 0.; emit = (uSky * .35 + uFogB * uFogB * .45) * (r * .35 + st * .55); spec = 1.; gloss = 90.; alpha = mix(.72, .36, F) + r * .16 + st * .28; glow = r * .10 + st * .06; ao = 1.; }
  else if (vM == 7) { vec3 R = reflect(-V, N); float g = R.z * .5 + .5 + (b.r - .5) * .22; c *= mix(.30, 2.1, smoothstep(.35, .95, g)); spec = 1.4; gloss = 18.; emit = c * .06; }
  else if (vM == 21) { float q = nz(vec3((P.x + P.y) * 1.4, .3, (P.z + uTime * 1.2) * .10)).r * .7 + nz(vec3((P.x + P.y) * 2.6, .7, (P.z + uTime * 1.5) * .16)).g * .3; if (q < .43) discard; emit = c * mix(.10, .60, smoothstep(.46, .62, q)); c *= .5; glow = .02; }
  else if (vM == 8) { emit = c * (1.1 + vG * 2.2) * (.56 + .62 * smoothstep(-.5, .95, N.z)) * (.92 + .08 * sin(uTime * 5. + vI.w * 30.)); glow = vG; c *= .3; }
  else if (vM == 9) { float f = pow(1. - max(dot(N, V), 0.), 2.); emit = c * (.22 + vG * .75 + f * .7 + smoothstep(.56, .62, b.r) * .5); spec = 1.4; gloss = 30.; glow = vG * .32; c *= .6; }
  else if (vM == 10) { c *= .82 + d.r * .36; trans = .25; }
  else if (vM == 13) { alpha = vC.a * smoothstep(1., .2, length(vU)); o = vec4(vec3(.01, .02, .03), alpha * .72); return; }
  else if (vM == 14) { float p = .75 + .25 * sin(uTime * 2.2 + Q.x * 3. + Q.y * 3.); emit = c * (1.2 + vG * 2.4) * p; glow = vG * p; c *= .2; }
  else if (vM == 15) { o = vec4(fog(c * .4, P, vD), uBase); return; }
  else if (vM == 17) { float p = .55 + .45 * sin(uTime * 4.); float e = smoothstep(.5, .1, max(abs(vU.x), abs(vU.y))); emit = c * (1. + p); alpha = (.30 + .22 * p) * (.45 + .55 * (1. - e)); glow = .35; c *= 0.; }
  else if (vM == 18) { spec = 1.; gloss = 120.; N = normalize(vec3((b.rg - .5) * .06, 1.)); alpha = .42 + .3 * smoothstep(.52, .6, a.r); c *= .8 + a.g * .5; }
  else c *= .86 + d.r * .28;
  float nl = max(dot(N, L), 0.), ck = cookie(P), sun = mix(nl, .35 + .65 * abs(dot(N, L)), trans) * ck, r = 1. - max(dot(N, V), 0.);
  vec3 l = mix(uGnd, uSky, N.z * .5 + .5) * ao * (.72 + .28 * ao) + uSunC * sun * mix(ao, 1., .55) + lamps(P, N, trans * .8) * mix(ao, 1., .4);
  vec3 e = uCam + vec3(0., 0., .12) - P; float ed = length(e); l += uLamp * max(0., dot(N, e / ed) * .7 + .3) * mix(ao, 1., .3) / (1. + ed * ed * 1.1);
  vec3 H = normalize(L + V); float sp = pow(max(dot(N, H), 0.), gloss) * spec; vec3 col = c * l + emit + (uSunC * ck * sp + uSky * r * r * spec * .25) * (vM == 7 ? c : vec3(.6)) + uSky * r * r * r * .12 * ao;
  o = vec4(fog(col, P, vD), uBase > .5 ? clamp(alpha, 0., 1.) : glow * exp(-max(vD - uFog.x, 0.) * uFog.y * .5) * .9);
}`];
/** 敵の絵。奥行きのある空間に、正面を向けて立てる */
export const SPRITE = [`${COMMON}
uniform float uFlip, uLevel; uniform vec4 uAt, uBox, uUV; in vec3 aP; out vec2 vU; out float vD; out vec3 vP;
void main() { vec2 r = vec2(-uDir.y, uDir.x); vec3 w = vec3(uAt.xy + r * aP.x * uBox.x, uBox.y + (aP.z + 0.) * uBox.z); if (uFlip < 0.) w.z = 2. * uLevel - w.z; vP = w; vU = vec2(mix(uUV.x, uUV.z, aP.x + .5), mix(uUV.w, uUV.y, aP.z)); vec3 e = w - uCam; float d = dot(e.xy, uDir.xy); vD = d; gl_Position = vec4(dot(e.xy, r) * uProj.x, uProj.y * d + uProj.z * e.z, 1.004 * d - .06, d); }`, `${COMMON}
${LIGHT}
uniform sampler2D uTex; uniform float uFlip, uLevel; in vec2 vU; in float vD; in vec3 vP; out vec4 o;
void main() { vec4 t = texture(uTex, vU); if (t.a < .5 || uFlip < 0. && vP.z > uLevel) discard; vec3 c = pow(t.rgb / t.a, vec3(2.2)); vec3 l = mix(uGnd, uSky, .7) * .9 + vec3(.34) + uSunC * cookie(vP) * .22 + lamps(vP, normalize(vec3(uCam.xy - vP.xy, .3)), .6) * .6 + uLamp * .5 / (1. + vD * vD * .6); o = vec4(fog(c * l, vP, vD), smoothstep(.72, 1., min(t.r, min(t.g, t.b))) * .05); }`];
/** 空気中を漂う粒。uKind: 0=漂う光、1=舞い落ちる葉、2=雨、3=雪や胞子、4=物から立ち上る光 */
export const MOTE = [`${COMMON}
uniform float uKind, uSize, uCount; uniform vec3 uC1, uC2; uniform vec4 uEmit; in vec3 aP; in vec4 iA; out vec2 vU; out vec3 vC; out float vA, vD; out vec3 vP; flat out float vK;
void main() {
  vec3 s = iA.xyz, w; float t = uTime, sz = uSize * (.6 + iA.w * .8), a = 1., spin = 0.; vec2 q = vec2(aP.x, aP.z - .5); vK = uKind;
  if (uKind > 3.5) { float k = fract(t * (.22 + iA.w * .22) + s.x); w = uEmit.xyz + vec3((s.y - .5) * uEmit.w * (1. - k * .4), (s.z - .5) * uEmit.w * (1. - k * .4), k * uEmit.w * 1.25) + vec3(sin(t * 2. + s.x * 40.), cos(t * 1.7 + s.y * 40.), 0.) * .02; a = sin(k * 3.1416); }
  else { vec3 B = vec3(7., 7., 2.6), v = uKind < .5 ? vec3(.05, .03, .02) : uKind < 1.5 ? vec3(.10, .06, -.22) : uKind < 2.5 ? vec3(.12, .06, -4.2) : vec3(.05, .03, -.07); vec3 m = s * B + v * t * (.7 + iA.w * .6); if (uKind < 1.5) m += vec3(sin(t * .9 + s.x * 40.), cos(t * .7 + s.y * 40.), sin(t * .5 + s.z * 40.) * .4) * .12; vec3 c = vec3(uCam.xy, 1.3); w = c + (fract((m - c) / B) - .5) * B; if (uKind < .5) a = .35 + .65 * pow(.5 + .5 * sin(t * 1.4 + s.x * 60.), 2.); spin = uKind > .5 && uKind < 1.5 ? t * 1.6 + s.x * 40. : 0.; }
  float cs = cos(spin), sn = sin(spin); if (uKind > .5 && uKind < 1.5) q = mat2(cs, sn, -sn, cs) * (q * vec2(1., .35 + .4 * abs(sin(t * 2. + s.y * 30.)))); if (uKind > 1.5 && uKind < 2.5) q *= vec2(.10, 3.4);
  vec2 r = vec2(-uDir.y, uDir.x); w += vec3(r * q.x * sz, q.y * sz); vP = w; vec3 e = w - uCam; float d = dot(e.xy, uDir.xy); vD = d; vU = vec2(aP.x, aP.z - .5) * 2.; vC = mix(uC1, uC2, step(.5, fract(s.x * 7.3 + s.y * 3.1))); vA = a * smoothstep(.25, .7, d) * smoothstep(6.5, 4., d);
  gl_Position = vec4(dot(e.xy, r) * uProj.x, uProj.y * d + uProj.z * e.z, 1.004 * d - .06, d);
}`, `${COMMON}
${LIGHT}
in vec2 vU; in vec3 vC; in float vA, vD; in vec3 vP; flat in float vK; out vec4 o;
void main() { float r = max(abs(vU.x), abs(vU.y)); if (vK > .5 && vK < 1.5) { if (abs(vU.x) + abs(vU.y) * .9 > 1.) discard; vec3 l = mix(uGnd, uSky, .6) + uSunC * cookie(vP) * .7; o = vec4(fog(vC * l, vP, vD), 1.) * vA; o.a = vA; return; } if (vK > 1.5 && vK < 2.5) { o = vec4(vC * .4, 0.) * vA * (1. - abs(vU.x)) * .55; return; } float g = r < .42 ? 1. : r < .8 ? .28 : 0.; if (g < .05 || vA < .05) discard; o = vec4(vC * vA * g * (vK > 2.5 && vK < 3.5 ? .5 : 1.), 0.); }`];
const QUAD = `#version 300 es
in vec3 aP; out vec2 vU; void main() { vU = vec2(aP.x + .5, aP.z); gl_Position = vec4(aP.x * 2., aP.z * 2. - 1., 0., 1.); }`;
/** 空。uSkyKind: 0=霧に光る空、1=星空と月 */
export const SKY = [QUAD, `${COMMON}
${LIGHT}
uniform float uSkyKind; uniform vec3 uHigh, uLow; in vec2 vU; out vec4 o;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 n = vU * 2. - 1.; vec3 v = normalize(vec3(uDir.xy + vec2(-uDir.y, uDir.x) * n.x / uProj.x, (n.y - uProj.y) / uProj.z)); float e = v.z, az = atan(v.y, v.x);
  vec3 c = mix(uLow, uHigh, smoothstep(-.02, .55, e)); float g = pow(max(dot(v, normalize(vec3(uSun.xy, uSun.z * .35))), 0.), 10.); c += uGlow.rgb * g * uGlow.w * (uSkyKind > .5 ? .15 : .8); float a = g * .06;
  if (uSkyKind > .5) { vec2 k = vec2(az * 60., e * 70.), i = floor(k); float s = h21(i); vec2 f = fract(k) - .5; if (s > .93) { float q = smoothstep(.34, .05, max(abs(f.x), abs(f.y))) * (.5 + .5 * sin(uTime * 2. + s * 900.)) * smoothstep(.02, .2, e); c += vec3(.75, .85, 1.) * q; }
    vec3 m = normalize(vec3(uSun.xy, .24 * length(uSun.xy))); float d = acos(clamp(dot(v, m), -1., 1.)); float t = texture(uNoise, v * .32 + .1).r * .6 + texture(uNoise, v * .9).g * .4; c += vec3(.30, .40, .85) * exp(-max(d - .15, 0.) * 6.) * .42; if (d < .15) { c = mix(vec3(.56, .66, .92), vec3(.95, .97, 1.), smoothstep(.40, .56, t)); a = .02; } float w = smoothstep(.5, .72, texture(uNoise, vec3(az * .10, e * .55, uTime * .0015)).b * .7 + texture(uNoise, vec3(az * .3, e * 1.4, .3)).r * .3); c = mix(c, vec3(.36, .44, .80), w * .4); }
  else { float w = texture(uNoise, vec3(az * .12, e * .4, uTime * .002)).r; c *= .88 + w * .28; }
  o = vec4(c, a);
}`];
/** 2倍の細かさで描いた場面を縮小し、輪郭の線と、光の筋を加える */
export const RESOLVE = [QUAD, `${COMMON}
uniform sampler2D uTex, uDepth; uniform vec2 uPix; uniform vec4 uRay; uniform vec2 uFar; in vec2 vU; out vec4 o;
float lin(vec2 u) { return .06 / max(1e-5, 1.004 - (texture(uDepth, u).r * 2. - 1.)); }
void main() {
  vec2 h = uPix * .25; vec4 c = (texture(uTex, vU + h) + texture(uTex, vU - h) + texture(uTex, vU + vec2(h.x, -h.y)) + texture(uTex, vU + vec2(-h.x, h.y))) * .25; float d = min(lin(vU + h), min(lin(vU - h), min(lin(vU + vec2(h.x, -h.y)), lin(vU + vec2(-h.x, h.y)))));
  float m = max(max(lin(vU + vec2(uPix.x, 0.)), lin(vU - vec2(uPix.x, 0.))), max(lin(vU + vec2(0., uPix.y)), lin(vU - vec2(0., uPix.y)))); c.rgb *= 1. - .30 * smoothstep(.10, .34, (m - d) / (d + .3)) * smoothstep(7., 3., d);
  vec2 n = vU * 2. - 1.; vec3 v = vec3(uDir.xy + vec2(-uDir.y, uDir.x) * n.x / uProj.x, (n.y - uProj.y) / uProj.z); float D = min(d, uFar.x), s = 0., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < 12; i++) { float t = (float(i) + j) / 12. * D; vec3 p = uCam + v * t; s += cookie(p) * smoothstep(.12, .8, t) * smoothstep(-.1, .5, p.z) * (.5 + .5 * smoothstep(0., 1.8, p.z)); }
  s = s / 12. * (1. - exp(-D * .5)); float f = .35 + .65 * pow(max(dot(normalize(v.xy), normalize(uSun.xy)), 0.), 2.); c.rgb += uRay.rgb * s * uRay.w * f * (1. - c.rgb * .6); o = c;
}`];
export const BLOOM = [QUAD, `#version 300 es
precision highp float; uniform sampler2D uTex; uniform vec2 uStep; uniform float uPick; in vec2 vU; out vec4 o;
void main() { if (uPick > .5) { vec3 s = vec3(0.); for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec4 c = texture(uTex, vU + (vec2(x, y) - 1.5) * uStep); float l = max(c.r, max(c.g, c.b)); s += c.rgb * (c.a * 1.5 + smoothstep(.80, 1.05, l) * .55); } o = vec4(s / 16., 1.); return; }
  vec3 s = texture(uTex, vU).rgb * .1964; float w[5] = float[5](.1748, .1231, .0687, .0300, .0100); for (int i = 0; i < 5; i++) { vec2 e = uStep * float(i + 1); s += (texture(uTex, vU + e).rgb + texture(uTex, vU - e).rgb) * w[i]; } o = vec4(s, 1.); }`];
/** 奥と手前のぼかし、にじみ、色調、周辺の減光を加え、色の段階を減らす */
export const FINAL = [QUAD, `#version 300 es
precision highp float; uniform sampler2D uTex, uDepth, uB1, uB2; uniform vec2 uPix; uniform vec4 uGrade; uniform vec4 uTop; uniform vec4 uBlur; uniform vec3 uTint; in vec2 vU; out vec4 o;
float lin(vec2 u) { return .06 / max(1e-5, 1.004 - (texture(uDepth, u).r * 2. - 1.)); }
float coc(float d) { return clamp((d - uBlur.x) / uBlur.y, 0., 1.) * uBlur.z + clamp((.62 - d) / .3, 0., 1.) * uBlur.w; }
void main() {
  float d = lin(vU), k = coc(d); vec3 c = texture(uTex, vU).rgb; if (k > .25) { vec3 s = c; float w = 1.; for (int i = 0; i < 10; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .7) / 10.) * k; vec2 u = vU + vec2(cos(a), sin(a)) * r * uPix; float q = coc(lin(u)) > .2 ? 1. : .15; s += texture(uTex, u).rgb * q; w += q; } c = s / w; }
  c += texture(uB1, vU).rgb * .55 + texture(uB2, vU).rgb * .60; c = mix(c, uTop.rgb, uTop.a * pow(clamp((vU.y - .55) / .45, 0., 1.), 1.4)); vec2 q = (vU - vec2(.5, .46)) * vec2(1.05, 1.15); c *= 1.07 - uGrade.y * pow(dot(q, q) * 2.6, 1.3);
  c *= uTint; float g = dot(c, vec3(.3, .59, .11)); c = clamp(g + (c - g) * uGrade.x, 0., 1.); c = mix(c, c * c * (3. - 2. * c), uGrade.z); ivec2 p = ivec2(gl_FragCoord.xy) & 1; float t = float(p.x ^ p.y) * .5 + .25; float n = uGrade.w; o = vec4(floor(c * n + mix(.5, t, .55)) / n, 1.);
}`];
