import * as THREE from 'three';

/* The machine's paint and metal. One sun, one sky, one shadow, written for a laptop's built-in graphics at full resolution:
   everything that can be worked out per vertex is, and a pixel is shaded once. */
// colour, roughness, metalness, clear coat. Order follows MATS in art/kit.py
const MATS: [number, number, number, number, number, number][] = [
  [0.118, 0.165, 0.212, 0.38, 0.45, 0.9], // armour
  [0.400, 0.372, 0.320, 0.46, 0.05, 0.5], // bone
  [0.330, 0.022, 0.016, 0.36, 0.25, 1.0], // crimson
  [0.055, 0.060, 0.067, 0.48, 0.75, 0.0], // frame
  [0.520, 0.520, 0.515, 0.25, 1.0, 0.0], // steel
  [0.130, 0.132, 0.138, 0.32, 0.95, 0.0], // dark steel
  [0.480, 0.300, 0.110, 0.30, 1.0, 0.0], // brass
  [0.014, 0.014, 0.015, 0.72, 0.0, 0.0], // rubber
  [1.0, 0.62, 0.27, 0.5, 0.0, 0.0], // lantern
  [1.0, 0.90, 0.74, 0.3, 0.0, 0.0], // eyes
  [0.235, 0.250, 0.270, 0.40, 0.55, 0.2], // bare metal of the hands
];
export const SUN = new THREE.Vector3(0.68, 0.5, 0.54).normalize();
export const u = {
  uBones: { value: null as THREE.Texture | null }, uAO: { value: null as THREE.Texture | null }, uDetail: { value: null as THREE.Texture | null }, uEnv: { value: null as THREE.Texture | null },
  uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, uSun: { value: SUN }, uSunCol: { value: new THREE.Vector3(5.2, 4.47, 3.64).multiplyScalar(1 / 1) },
  uShadow: { value: null as THREE.Texture | null }, uShadowMat: { value: new THREE.Matrix4() }, uTexel: { value: 1 / 2048 },
  uLantern: { value: 1 }, uEyes: { value: 1 }, uGaze: { value: new THREE.Vector2() }, uJet: { value: 0 }, uExposure: { value: 0.68 },
  uBodies: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 99, 0, 1)) },
};
export const FILM = /* glsl */ `
uniform float uExposure;
vec3 film(vec3 x) { x = max(x * uExposure, 0.); x = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); vec3 s = sqrt(x); return max(.585122 * s + .783141 * sqrt(s) - .368262 * sqrt(sqrt(s)), 0.); }`;
const BONES = /* glsl */ `
uniform highp sampler2D uBones;
mat4 bone(int i) { vec4 a = texelFetch(uBones, ivec2(0, i), 0), b = texelFetch(uBones, ivec2(1, i), 0), c = texelFetch(uBones, ivec2(2, i), 0); return transpose(mat4(a, b, c, vec4(0., 0., 0., 1.))); }`;
const SHADOW = /* glsl */ `
uniform highp sampler2DShadow uShadow; uniform float uTexel;
float lit(vec3 q, float r) {
  vec2 d = vec2(r * uTexel, 0.), e = d.yx;
  return (texture(uShadow, q) * 2. + texture(uShadow, q + vec3(d.xy + e.xy * .6, 0.)) + texture(uShadow, q + vec3(e.xy - d.xy * .6, 0.)) + texture(uShadow, q + vec3(-d.xy - e.xy * .6, 0.)) + texture(uShadow, q + vec3(-e.xy + d.xy * .6, 0.))) / 6.;
}`;

export const skinMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: u,
  vertexShader: /* glsl */ `precision highp float; precision highp int;
in vec3 position; in vec3 normal; in vec2 uv; in vec4 tag;
uniform mat4 viewMatrix, projectionMatrix; invariant gl_Position;
${BONES}
const vec4 M[11] = vec4[11](${MATS.map((m) => `vec4(${m.slice(0, 4).map((v) => v.toFixed(4)).join(',')})`).join(',')});
const vec2 C[11] = vec2[11](${MATS.map((m) => `vec2(${m[4].toFixed(2)},${m[5].toFixed(2)})`).join(',')});
out vec4 vA, vB; flat out vec4 vM, vK;
void main() {
  mat4 b = bone(int(tag.z + .5)); vec4 w = b * vec4(position, 1.); vec3 n = mat3(b) * normal; bool lamp = tag.x > 7.5 && tag.x < 9.5;
  vA = vec4(w.xyz, lamp ? position.x : uv.x); vB = vec4(n, lamp ? position.y : uv.y); int id = int(tag.x + .5); vM = M[id]; vK = vec4(C[id], tag.xy); gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: /* glsl */ `precision highp float; precision mediump samplerCube; precision mediump sampler2D;
in vec4 vA, vB; flat in vec4 vM, vK; uniform vec3 uSH[9]; uniform mat4 uShadowMat;
uniform sampler2D uAO, uDetail; uniform samplerCube uEnv; uniform vec3 cameraPosition, uSun, uSunCol; uniform float uLantern, uEyes, uJet; uniform vec2 uGaze;
${SHADOW} ${FILM}
out vec4 o;
void main() {
  vec3 vP = vA.xyz, vN = normalize(vB.xyz); vec2 vUv = vec2(vA.w, vB.w); vec3 vC = vK.xyz; float vWear = vK.w;
  if (vC.z > 7.5 && vC.z < 9.5) { // lamps
    vec3 c;
    if (vC.z > 8.5) { // eyes: a bright iris that moves inside the lens
      vec2 vLocal = vUv; float x = vLocal.x - sign(vLocal.x) * .165 - uGaze.x * .075, y = vLocal.y - .585 - uGaze.y * .03 - abs(vLocal.x) * .17;
      float iris = smoothstep(.095, .035, length(vec2(x, y * 1.3)));
      c = mix(vec3(1., .50, .17) * 1.5, vec3(1., .93, .80) * 5.5, iris) * uEyes + .02;
    } else c = vec3(1., .55, .20) * (uLantern * 2.4) + .02;
    o = vec4(film(c), 1.); return;
  }
  vec4 d = texture(uDetail, vUv * 5.); vec2 ao = texture(uAO, vUv).rg;
  vec3 V = normalize(cameraPosition - vP), N = vN, T = normalize(cross(N, vec3(.36, .80, .48))), B = cross(N, T);
  vec2 q = (d.xy - .5) * .34; N = normalize(N + T * q.x + B * q.y);
  float coat = vC.y;
  // edges rubbed to bare metal, grime where nothing wipes it
  float worn = vWear * .5 * step(.01, coat), dirt = (1. - ao.x) * .75 + (d.z - .5) * .35;
  vec3 col = mix(vM.rgb * (1. + (d.z - .5) * .45), vec3(.42, .42, .41), worn * .8); col = mix(col, vec3(.045, .040, .034), clamp(dirt, 0., .7) * .75);
  float rough = clamp(mix(vM.a, .34, worn) + (d.z - .5) * .22 + dirt * .16, .12, 1.), metal = mix(vC.x, .95, worn); coat *= (1. - worn) * (1. - clamp(dirt, 0., 1.) * .8);
  vec3 dx = dFdx(vN), dy = dFdy(vN); rough = sqrt(rough * rough + min(.18, .35 * (dot(dx, dx) + dot(dy, dy)))); // keeps thin highlights from sparkling
  vec3 F0 = mix(vec3(.04), col, metal), diff = col * (1. - metal);
  float nv = max(dot(N, V), .04), nl = dot(N, uSun), sh = nl > 0. ? lit((uShadowMat * vec4(vP + vN * .05, 1.)).xyz, 1.6) : 0.;
  vec3 R = reflect(-V, N), H = normalize(V + uSun);
  vec3 n = N, vSky = max(uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[6] * (3. * n.z * n.z - 1.) + uSH[7] * n.x * n.z + uSH[8] * (n.x * n.x - n.y * n.y), 0.);
  // sky
  float occ = ao.x * ao.y, so = clamp(pow(nv + occ, rough * 2.) - 1. + occ, 0., 1.);
  vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 ab = vec2(-1.04, 1.04) * a4 + r.zw;
  vec3 c = diff * vSky * 1.5 * (ao.y * .9 + .1) * (ao.x * .6 + .4) + textureLod(uEnv, R, rough * 6.5).rgb * (F0 * ab.x + ab.y) * so;
  // sun
  if (nl > 0.) {
    float a = rough * rough, nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.), k = nh * nh * (a * a - 1.) + 1., D = a * a / (3.1416 * k * k), Vis = .5 / mix(2. * nl * nv, nl + nv, a);
    vec3 F = F0 + (1. - F0) * exp2((-5.55473 * vh - 6.98316) * vh);
    c += (diff * .3183 + min(D * Vis, 22.) * F) * uSunCol * (nl * sh);
  }
  if (coat > .02) { // lacquer over the paint
    float f = (.04 + .96 * pow(1. - nv, 5.)) * coat * so; c = c * (1. - f) + textureLod(uEnv, R, 1.1).rgb * f;
    float nh = max(dot(N, H), 0.); c += uSunCol * coat * sh * max(nl, 0.) * .05 * pow(nh, 420.) * 34.;
  }
  c += vec3(1., .50, .20) * uJet * max(0., -N.y) * .05;
  o = vec4(film(c), 1.);
}`,
});
export const depthMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: u, side: THREE.DoubleSide, colorWrite: false,
  vertexShader: `precision highp float; precision highp int; in vec3 position; in float tag; uniform mat4 viewMatrix, projectionMatrix; ${BONES}\nvoid main() { gl_Position = projectionMatrix * viewMatrix * (bone(int(tag + .5)) * vec4(position, 1.)); }`,
  fragmentShader: 'precision highp float; void main() {}',
});
/** Lays his shadow on the photographed deck: darkens the picture, draws nothing else. */
export const deckMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: { ...u, uLift: { value: 0 } }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `precision highp float; in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uShadowMat; out vec3 vP, vS; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vS = (uShadowMat * w).xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `precision highp float; in vec3 vP, vS; uniform vec4 uBodies[7]; uniform float uLift; ${SHADOW}
out vec4 o;
void main() {
  vec2 e = smoothstep(vec2(0.), vec2(.04), vS.xy) * smoothstep(vec2(1.), vec2(.96), vS.xy); float s = (1. - lit(vec3(vS.xy, min(vS.z, 1.)), 1.5 + uLift)) * e.x * e.y, k = 1.;
  for (int i = 0; i < 7; i++) { vec4 b = uBodies[i]; vec3 d = b.xyz - vP; float l = dot(d, d), r = b.w * b.w; k *= 1. - clamp(r * max(d.y, .06) / (l * sqrt(l) + r * .25) * 1.15, 0., .92); }
  o = vec4(0., 0., 0., 1. - (1. - s * .66) * mix(1., k, .85));
}`,
});
/** Lays down depth first, so the expensive material runs once per pixel however many plates overlap. */
export const preMaterial = () => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: u, colorWrite: false,
  vertexShader: `precision highp float; precision highp int; in vec3 position; in vec4 tag; uniform mat4 viewMatrix, projectionMatrix; invariant gl_Position; ${BONES}
void main() { vec4 w = bone(int(tag.z + .5)) * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.); }',
});
