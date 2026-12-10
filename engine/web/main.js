// tatay-toon engine page (9:16, 1080x1920 by default; ?w=540&h=960 for the fast preview).
// Promoted from the "Black and white" film page (2026-12-04), which grew from the tax-story page. Pipeline: colour pass + normal/depth pass -> ink + grade -> depth of field,
// then screen-space overlays and captions drawn in the page (frame-exact). A film copies this folder into projects/<film>/web/ (tools/new_film.py).
// 2026-12-09: rim (back) light from the chapter's light preset (rimAz/rimEl/rim/rimI), ink width and shadow map scale with the frame size, so a 540x960 preview reads like the master.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as K from './kit3d.js';
import * as OV from './overlay.js';

// ---------- chapter loader (v3 engine pass): ?ch=N loads chapters/chNN.js (story + set builder); no ?ch= loads the reference preview web/story.js (CH 01 preview v8) ----------
// A chapter module exports: SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, CUES, buildSet(ctx)
// and optionally DISSOLVES [[f0,f1],...], CAPTION_FIXED {shotId: ['low'|'top', fx]}, BOUNDS {x0..z1} (camera box, used by the lint), CHAPTER {ch, f0}.
const QS = new URLSearchParams(location.search);
const CHN = QS.get('ch') ? +QS.get('ch') : 1;
const PRE = QS.get('pre') || 'ch';   // pre=ph loads the throwaway placeholder chapters (chapters/phNN.js) for the pipeline dry run
const ST = await import(`../chapters/${PRE}${String(CHN).padStart(2, '0')}.js`);
const buildSet = ST.buildSet;
const DISSOLVES = ST.DISSOLVES || [];
window.CAM_TRACK = QS.get('cam') || 'main';

const W = +(QS.get('w') || 1920), H = +(QS.get('h') || 1080);
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const outC = document.getElementById('out'); outC.width = W; outC.height = H; const octx = outC.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;

// fonts (captions + signs). The woff2 is Poppins Bold (latin) from the portfolio assets.
{ const ff = new FontFace('Poppins', 'url(./fonts/poppins-700-latin.woff2)', { weight: '700' }); await ff.load(); document.fonts.add(ff); await document.fonts.load('700 40px Poppins'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- ink / normal-depth contract (same as the kit) ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`, side: THREE.DoubleSide });
const cardNd = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`, side: THREE.DoubleSide });
const waterNd = new THREE.ShaderMaterial({ vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }` });

// ---------- sky + lights ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }` }));
sky.userData.sky = true; scene.add(sky);
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
const SHADOW = H >= 1600 ? 2048 : 1024;   // the preview renders at half size: half the shadow map, same look
sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
// rim (back) light: separates people and props from the background. Off unless the preset sets rimI.
const rim = new THREE.DirectionalLight('#ffffff', 0); rim.castShadow = true; rim.shadow.mapSize.set(SHADOW / 2, SHADOW / 2); rim.shadow.bias = -0.0006; rim.shadow.normalBias = 0.03;
scene.add(rim); scene.add(rim.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- the set ----------
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f7fa8') }, shal: { value: new THREE.Color('#6fc0d0') }, glint: { value: new THREE.Color('#effaff') } };
const set = buildSet({ scene, THREE, K, P, T, waterU, waterNd, W, H, ch: CHN });
const clouds = [];   // grey world: no clouds

// ---------- cards (characters + animals only) ----------
const CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(res) {
    this.res = res; this.CW = Math.round(1200 * res); this.CH = Math.round(2000 * res);
    const c = document.createElement('canvas'); c.width = this.CW; c.height = this.CH; this.c = c; this.g = c.getContext('2d');
    this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.CW, this.CH); g.setTransform(this.CW / 600, 0, 0, this.CH / 1000, 0, 0);
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
}
const pools = { 1: [], 0.5: [] }; const usedN = { 1: 0, 0.5: 0 };
const getCard = (res) => { const p = pools[res]; const i = usedN[res]++; return p[i] || (p[i] = new Card(res)); };

// ---------- real-3D FX pool (puffs, crumbs, grain, glints, flies, motes) ----------
const FXG = { puff: new THREE.IcosahedronGeometry(1, 1), crumb: new THREE.DodecahedronGeometry(1, 0), grain: new THREE.SphereGeometry(1, 6, 4),
  glint: new THREE.OctahedronGeometry(1, 0), fly: new THREE.SphereGeometry(1, 6, 5), mote: new THREE.IcosahedronGeometry(1, 0), drop: new THREE.SphereGeometry(1, 8, 6),
  chip: new THREE.BoxGeometry(1, 0.35, 0.7), paper: new THREE.PlaneGeometry(1, 1), star: new THREE.OctahedronGeometry(1, 0),
  coin: new THREE.CylinderGeometry(1, 1, 0.12, 16), streak: new THREE.BoxGeometry(0.014, 1, 0.014), ring: new THREE.TorusGeometry(1, 0.07, 5, 20) };
const fxPool = {}, fxUsed = {};
const fxGet = (k) => { const a = fxPool[k] || (fxPool[k] = []); const i = (fxUsed[k] = (fxUsed[k] || 0) + 1) - 1;
  if (!a[i]) { const m = new THREE.Mesh(FXG[k], K.toon({ color: '#fff', side: k === 'paper' ? THREE.DoubleSide : THREE.FrontSide })); m.castShadow = k !== 'mote'; m.receiveShadow = false; if (k === 'mote' || k === 'glint' || k === 'star' || k === 'streak' || k === 'ring') m.userData.ndSkip = k === 'mote' || k === 'streak' || k === 'ring'; scene.add(m); a[i] = m; } return a[i]; };
const _c = new THREE.Color();
function applyFx(list) {
  for (const k in fxPool) for (const m of fxPool[k]) m.visible = false; for (const k in fxUsed) fxUsed[k] = 0;
  for (const e of list) {
    if (!FXG[e.k]) continue; const m = fxGet(e.k); m.visible = true; m.position.set(...e.p); const r = e.r ?? 0.05;
    m.scale.set(r * (e.sx ?? 1), r * (e.sy ?? 1), r * (e.sz ?? 1)); m.rotation.set(...(e.rot || [0, 0, 0]));
    m.material.color.set(e.c ?? '#ffffff'); m.material.transparent = e.a != null; m.material.opacity = e.a ?? 1; if (e.basic) { m.material.emissive = _c.set(e.c ?? '#fff'); }
  }
}

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fsS = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, pix: { value: 0.001 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fsS(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash, pix; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25); float sl = sqrt(max(1.-n.z*n.z, 0.))/max(abs(n.z), .1);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      float th = pix*rr*k*sl*1.8; e = max(e, smoothstep(.006+th, .02+th, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fsS(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
const LIGHT_DEF = { sat: 1.1, vig: 0.22, waterDeep: '#2f7fa8', waterShal: '#6fc0d0', glint: '#effaff', hemi: 1.1, sunI: 2.4, fogNear: 36, fogFar: 270 };   // only fills keys a chapter light leaves out
function applyLight(L0) {
  const L = { ...LIGHT_DEF, ...L0 };
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  rim.intensity = L.rimI || 0; rim.visible = rim.castShadow = rim.intensity > 0;
  if (rim.visible) { const ra = rx(L.rimAz ?? (L.az + 180)), re = rx(L.rimEl ?? 25); rim.color.set(L.rim || '#ffe2b8');
    rim.position.copy(focus).add(new THREE.Vector3(Math.cos(re) * Math.cos(ra), Math.sin(re), Math.cos(re) * Math.sin(ra)).multiplyScalar(60)); rim.target.position.copy(focus);
    const rc = rim.shadow.camera, re2 = (L.shadowExt || 30) * 0.6; rc.left = -re2; rc.right = re2; rc.top = re2; rc.bottom = -re2; rc.near = 1; rc.far = 160; rc.updateProjectionMatrix(); }
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
let lastActors = [];
function placeActors(list, cam, draw) {
  const cull = []; usedN[1] = usedN[0.5] = 0;
  for (const k in pools) for (const c of pools[k]) c.mesh.visible = c.blob.visible = false;
  lastActors = list;
  list.forEach((a) => {
    const c = getCard(a.res || 1);
    if (draw) c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false; c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? 0) + 0.02, a.z); c.blob.scale.set(0.95 * s * (a.bs || 1), 0.6 * s * (a.bs || 1), 1); }
  });
}
const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (!o.visible) return;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
  });
};

function place(f, doDraw = true) {
  const S = ST.shotAt(f), L = ST.lightFor(S, f), C = ST.camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const Wd = ST.worldAt(f); set.update(f, Wd, camera);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), sph = new THREE.Sphere();
  const vis = ST.actorsAt(f, T).filter((a) => { sph.set(new THREE.Vector3(a.x, a.y + 0.9 * (a.s || 1), a.z), 1.5 * (a.s || 1)); return fr.intersectsSphere(sph); });
  placeActors(vis, camera, doDraw);
  applyFx(ST.fxAt(f));
  sky.position.copy(camera.position);
  const cl = Wd.cloudShift || 0;
  for (const c of clouds) { c.quaternion.copy(camera.quaternion); c.position.x = c.userData.cx + cl * 18; c.position.z = c.userData.cz; }
  layoutOverlays(f);
  return { S, L, C };
}

window.renderFrame = (f, opt = {}) => {
  const { S, L, C } = place(f);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (opt.nd) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); renderer.setRenderTarget(null); renderer.render(fsS(dm), fsCam); }
  else {
    const D = ST.dofAt(f);
    inkU.px.value = 2.2 * H / 1920; inkU.pix.value = 2 * Math.tan(rx(camera.fov / 2)) / H; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.22;
    renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
    dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
    renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  }
  octx.drawImage(canvas, 0, 0);
  if (opt.overlays !== false) { octx.save(); octx.scale(OVK, OVK); for (const L of overlaysNow()) OV.drawLaid(octx, L); octx.restore(); }   // overlays live in 1080-px coordinates; the preview canvas scales them (OVK = W/1080)
  if (opt.captions !== false) drawCaption(f);
  return true;
};

// ---------- captions: Poppins Bold, white, soft shadow, no box, no outline ----------
const cues = ST.CUES;
const PORT = H > W, OVK = PORT ? W / 1080 : 1, capSize = PORT ? Math.round(62 * W / 1080) : Math.round(56 * H / 1080);
function cueAt(f) { const t = f / 30 + 1e-6; return cues.find((c) => t >= c.a && t < c.b) || null; }
const projPt = (v) => { v.project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, v.z]; };
/** screen rectangles (px) of faces and signs for the CURRENT placed frame */
function boxesNow() {
  const out = [];
  for (const a of lastActors) if (a.face) {
    const cx = a.x, cy = a.y + a.face.y * (a.s || 1), cz = a.z, r = a.face.r * (a.s || 1);
    const right = new THREE.Vector3(Math.cos(Math.atan2(camera.position.x - a.x, camera.position.z - a.z)), 0, -Math.sin(Math.atan2(camera.position.x - a.x, camera.position.z - a.z)));
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => projPt(new THREE.Vector3(cx + right.x * sx * r, cy + (sy > 0 ? 1.95 : 1.7) * sy * r, cz + right.z * sx * r)));
    out.push({ kind: 'face', id: a.id || a.key.slice(0, 12), r: rectOf(pts) });
  }
  for (const L of overlaysNow()) { if ((L.item.p ?? 1) <= 0.02 || (L.item.a ?? 1) <= 0.02 || L.item.nocap) continue; out.push({ kind: 'sign', id: 'ov:' + L.item.id, r: { x0: L.rect.x0 * OVK, x1: L.rect.x1 * OVK, y0: L.rect.y0 * OVK, y1: L.rect.y1 * OVK } }); }   // caption planner works in canvas px
  for (const s of set.signList()) {
    if (!s.visible) continue; const pts = s.corners.map((c) => projPt(c.clone())); if (pts.some((p) => p[2] > 1)) continue;
    out.push({ kind: 'sign', id: s.id, r: rectOf(pts) });
  }
  return out;
}
let _ovF = -1, _ovL = [];
/** overlays of the CURRENT placed frame (call after place(f)): items from the chapter's overlaysAt(f), laid out through the placed camera */
function overlaysNow() { return _ovL; }
function layoutOverlays(f) { const proj = (w) => { const q = projPt(new THREE.Vector3(...w)); return [q[0] / OVK, q[1] / OVK, q[2]]; };   // layout, clamp and lint run in 1080x1920 space at every canvas size
  _ovL = ST.overlaysAt ? OV.layoutAll(ST.overlaysAt(f), proj) : []; return _ovL; }
const rectOf = (pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])) });
const capCtx = document.createElement('canvas').getContext('2d'); capCtx.font = `700 ${capSize}px Poppins`;
const capWidth = (t) => capCtx.measureText(t).width;
const BAND_LOW = { y: Math.round(H * (PORT ? 0.677 : 0.86)) }, BAND_TOP = { y: Math.round(H * (PORT ? 0.15 : 0.11)) }, BAND_LOW2 = { y: Math.round(H * 0.755) };   // low2 = y 1450, still clear of the bottom 320 px
const bandY = (b) => (b === 'top' ? BAND_TOP.y : b === 'low2' ? BAND_LOW2.y : BAND_LOW.y);
/** keep the caption INK inside x 40..W-40 (frame_check rule): clamp a candidate centre fraction for one text */
const clampFx = (fx, text) => { const w = capWidth(text), lo = 40 + w / 2, hi = W - 40 - w / 2; return Math.max(lo, Math.min(hi, W * fx)) / W; };
/** one band per cue (no jumping mid-cue): the top band if the lower third would cover a face or a sign in any frame of the cue */
window.planCaptions = () => {
  const plan = [], CANDS = [['low', 0.5], ['low2', 0.5], ['top', 0.5], ['low', 0.3], ['low', 0.7], ['low2', 0.3], ['low2', 0.7], ['top', 0.3], ['top', 0.7]];
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (const c of cues) {
    const f0 = Math.floor(c.a * 30), f1 = Math.min(ST.TOTAL - 1, Math.ceil(c.b * 30) - 1), w = capWidth(c.text) + (PORT ? 60 : 110), hh = capSize * 1.5, n = CANDS.map(() => 0);
    const rects = CANDS.map(([bd, fx]) => { const y = bandY(bd), cx = W * clampFx(fx, c.text); return { x0: cx - w / 2, x1: cx + w / 2, y0: y - hh / 2, y1: y + hh / 2 }; });
    for (let f = f0; f <= f1; f += 2) { place(f, false); for (const b of boxesNow()) rects.forEach((r, i) => { if (hit(r, b.r)) n[i]++; }); }
    plan.push({ text: c.text, a: c.a, b: c.b, n });
  }
  // ONE position per shot: lower third centred unless it is blocked somewhere in the shot; then the first clear candidate (top centre, then sides)
  const byShot = {}; for (const pl of plan) { const id = ST.shotAt(Math.floor(pl.a * 30)).id; (byShot[id] = byShot[id] || []).push(pl); }
  for (const id in byShot) { const g = byShot[id], tot = CANDS.map((_, i) => g.reduce((x, y) => x + y.n[i], 0)); let k = tot.findIndex((t) => t === 0); if (k < 0) k = tot.indexOf(Math.min(...tot)); for (const pl of g) { pl.band = CANDS[k][0]; pl.fx = clampFx(CANDS[k][1], pl.text); pl.hits = tot[k]; } }
  // explicit positions (v6): c1-07 top band far left (clear of the scribe's face, beard and tablet); c1-11 top band right (clear of Tatay's hair)
  const FIXED = ST.CAPTION_FIXED ?? {};
  for (const id in FIXED) for (const pl of byShot[id] || []) { pl.band = FIXED[id][0]; pl.fx = FIXED[id][1]; pl.hits = 'fixed'; }
  window._plan = plan; return plan;
};
function drawCaption(f) {
  const c = cueAt(f); if (!c) return; const band = (window._plan && window._plan.find((p) => p.a === c.a)?.band) || 'low';
  const y = bandY(band), g = octx, cxp = W * ((window._plan && window._plan.find((p) => p.a === c.a)?.fx) ?? 0.5);
  g.save(); g.font = `700 ${capSize}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  g.shadowColor = (band === 'top' || PORT) ? 'rgba(10,6,2,0.95)' : 'rgba(10,6,2,0.78)'; g.shadowBlur = capSize * ((band === 'top' || PORT) ? 0.5 : 0.26); g.shadowOffsetX = 0; g.shadowOffsetY = capSize * 0.07;
  g.lineJoin = 'round'; g.lineWidth = 14 * W / 1080; g.strokeStyle = '#0B0B0C'; g.strokeText(c.text, cxp, y);   // dark outline (Boss/Sherlock 2026-12-11): ~7 px shows outside the glyph at 1080, so white reads on paper
  g.fillText(c.text, cxp, y); if (band === 'top' || PORT) { g.fillText(c.text, cxp, y); } g.shadowColor = 'rgba(10,6,2,0.55)'; g.shadowBlur = capSize * 0.08; g.shadowOffsetY = capSize * 0.05; g.fillText(c.text, cxp, y);
  g.restore();
}

// ---------- chapter lint (builders run it: tools via chinfo.mjs, or window.lintChapter() in the page console) ----------
/** returns {errors:[], warnings:[], info:{}}; walks every frame once (no drawing). */
window.lintChapter = (opts = {}) => {
  const errors = [], warnings = [], info = {}; const TOT = ST.TOTAL;
  for (const k of ['SHOTS', 'TOTAL', 'shotAt', 'camAt', 'dofAt', 'LIGHTS', 'lightFor', 'actorsAt', 'worldAt', 'fxAt', 'CUES']) if (ST[k] === undefined) errors.push('missing export ' + k);
  if (!ST.buildSet && CHN) errors.push('missing export buildSet');
  if (errors.length) return { errors, warnings, info };
  // shots contiguous 0..TOTAL-1
  let prev = -1; for (const s of ST.SHOTS) { if (s.a !== prev + 1) errors.push(`shot ${s.id}: starts at ${s.a}, expected ${prev + 1} (gap or overlap)`); if (s.b < s.a) errors.push(`shot ${s.id}: b < a`); prev = s.b; }
  if (prev !== TOT - 1) errors.push(`last shot ends at ${prev}, TOTAL-1 is ${TOT - 1}`);
  // cues: 1-3 words, no [tags], inside the chapter, sorted, no overlap
  let pb = -1; ST.CUES.forEach((c, i) => {
    const n = c.text.trim().split(/\s+/).length; if (n < 1 || n > 3) warnings.push(`cue ${i} "${c.text}": ${n} words (1-3 allowed)`);
    if (/[\[\]]/.test(c.text)) errors.push(`cue ${i} "${c.text}": contains a [tag]`);
    if (!(c.b > c.a)) errors.push(`cue ${i} "${c.text}": b <= a`); if (c.a < pb - 1e-6) errors.push(`cue ${i} "${c.text}": overlaps the previous cue`); pb = c.b;
    if (c.b * 30 > TOT + 1) errors.push(`cue ${i} "${c.text}": ends after the chapter`);
  });
  // dissolves start on a shot's first frame
  for (const [a, b] of DISSOLVES) { if (!ST.SHOTS.some((s) => s.a === a)) warnings.push(`dissolve [${a},${b}] does not start on a shot's first frame`); if (b >= TOT) errors.push(`dissolve [${a},${b}] runs past the chapter`); }
  const inDis = (f) => DISSOLVES.some(([a, b]) => f >= a && f <= b), isStart = new Set(ST.SHOTS.map((s) => s.a));
  // walk the frames: camera jumps, camera box, sign visibility changes
  const B = ST.BOUNDS; let pc = null, pv = null, pd = 0, pdf = 0; const jumps = [], outs = [], sigch = [];
  for (let f = 0; f < TOT; f++) {
    place(f, false); const C = ST.camAt(f), vis = new Set(set.signList().filter((s) => s.visible && !s.dyn && s.id !== 'receipt').map((s) => s.id));   // animated props (dyn) and the hand-held receipt may appear mid-shot
    if (pc && !isStart.has(f) && !inDis(f)) { const d = Math.hypot(C.pos[0] - pc.pos[0], C.pos[1] - pc.pos[1], C.pos[2] - pc.pos[2]) + 0.5 * Math.hypot(C.look[0] - pc.look[0], C.look[1] - pc.look[1], C.look[2] - pc.look[2]), df = Math.abs(C.fov - pc.fov);
      if ((d > 0.15 && d > 3 * pd) || (df > 2 && df > 3 * pdf + 0.5)) jumps.push(f); pd = d; pdf = df; }
    if (B && (C.pos[0] < B.x0 - 1e-3 || C.pos[0] > B.x1 + 1e-3 || C.pos[1] < B.y0 - 1e-3 || C.pos[1] > B.y1 + 1e-3 || C.pos[2] < B.z0 - 1e-3 || C.pos[2] > B.z1 + 1e-3)) outs.push(f);
    if (pv && !isStart.has(f) && !inDis(f)) for (const id of new Set([...vis, ...pv])) if (vis.has(id) !== pv.has(id)) sigch.push(`${id}@${f}${vis.has(id) ? '+' : '-'}`);
    pc = C; pv = vis;
  }
  if (jumps.length) warnings.push(`camera jumps (not at a shot start or inside a dissolve): frames ${jumps.slice(0, 20).join(',')}`);
  if (outs.length) errors.push(`camera outside BOUNDS at ${outs.length} frames, first ${outs[0]}`);
  if (sigch.length) warnings.push(`sign visibility changes in mid-shot (allowed only at a shot start or in a dissolve): ${sigch.slice(0, 20).join(' ')}`);
  // framing (2026-12-11, Elron approved "A lint check fails a shot when a body touches the frame edge or a sign's text box is cut"):
  // per shot, its first, middle and last frame outside dissolves. ERROR: a face cut by the left or right edge (more than 15 % of its width; a
  // close-up may crop the top of the head). WARNING: a body (feet to head top, about 1.2 face widths each side) cut by the left or right edge
  // while narrower than the frame (fine for an entrance or exit); an in-world sign smaller than the frame but only partly inside it; two shots in a row with nearly the same camera (a jump cut). FRAMING_OK = {shotId: 'reason'} waives a shot.
  { const OK = ST.FRAMING_OK || {}, tol = 0.02 * W, cutF = [], cutB = [], cutS = [], same = [];
    const rectPts = (pts) => rectOf(pts.map((v) => projPt(v)));
    for (const sh of ST.SHOTS) { if (OK[sh.id]) continue;
      for (const f of [...new Set([sh.a, Math.round((sh.a + sh.b) / 2), sh.b])].filter((f) => !inDis(f))) {
        place(f, false);
        for (const a of lastActors) { if (!a.face || a.fg) continue;   // fg: true = a planned foreground shoulder (OTS), allowed to be cut
          const sc = a.s || 1, r = a.face.r * sc, top = a.y + a.face.y * sc + 1.95 * r, id = a.id || a.key.slice(0, 12);
          const right = new THREE.Vector3(Math.cos(Math.atan2(camera.position.x - a.x, camera.position.z - a.z)), 0, -Math.sin(Math.atan2(camera.position.x - a.x, camera.position.z - a.z)));
          const fr = rectPts([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => new THREE.Vector3(a.x + right.x * sx * r, a.y + a.face.y * sc + (sy > 0 ? 1.95 : 1.7) * sy * r, a.z + right.z * sx * r)));
          const onScreen = fr.x1 > 0 && fr.x0 < W && fr.y1 > 0 && fr.y0 < H;
          const ft = 0.15 * (fr.x1 - fr.x0); if (onScreen && (fr.x0 < -ft || fr.x1 > W + ft)) cutF.push(`${sh.id}@${f}:${id}`);
          const bw = 1.2 * 2 * r, br = rectPts([[-1, a.y], [1, a.y], [1, top], [-1, top]].map(([sx, y]) => new THREE.Vector3(a.x + right.x * sx * bw, y, a.z + right.z * sx * bw)));
          if (onScreen && br.x1 - br.x0 < 0.8 * W && ((br.x0 < -tol) !== (br.x1 > W + tol))) cutB.push(`${sh.id}@${f}:${id}`);
        }
        for (const sg of set.signList()) { if (!sg.visible) continue; const pts = sg.corners.map((c) => projPt(c.clone())); if (pts.some((q) => q[2] > 1)) continue;
          const r = rectOf(pts), w = r.x1 - r.x0, h = r.y1 - r.y0; if (w <= 0 || h <= 0 || w > W || h > H) continue;
          const vis = Math.max(0, Math.min(r.x1, W) - Math.max(r.x0, 0)) * Math.max(0, Math.min(r.y1, H) - Math.max(r.y0, 0)) / (w * h);
          if (vis > 0.2 && vis < 0.97) cutS.push(`${sh.id}@${f}:${sg.id}`); }
      } }
    for (let i = 1; i < ST.SHOTS.length; i++) { const A = ST.SHOTS[i - 1], Bs = ST.SHOTS[i]; if (inDis(Bs.a) || OK[Bs.id]) continue;
      const c0 = ST.camAt(A.b), c1 = ST.camAt(Bs.a), dp = Math.hypot(...c0.pos.map((v, k) => v - c1.pos[k])), dl = Math.hypot(...c0.look.map((v, k) => v - c1.look[k]));
      if (dp < 0.25 && dl < 0.25 && Math.abs(c0.fov - c1.fov) < 0.15 * c0.fov) same.push(`${A.id}>${Bs.id}`); }
    const uniq = (l) => [...new Set(l.map((x) => x.replace(/@\d+/, '')))];
    if (cutF.length) errors.push(`face cut by the frame edge (move the camera, or FRAMING_OK {shot: 'reason'}): ${uniq(cutF).slice(0, 20).join(' ')}`);
    if (cutB.length) warnings.push(`body cut by the left/right frame edge (entrance or exit? else reframe): ${uniq(cutB).slice(0, 20).join(' ')}`);
    if (cutS.length) warnings.push(`sign only partly in frame (is its text whole?): ${uniq(cutS).slice(0, 20).join(' ')}`);
    if (same.length) warnings.push(`near-jump cuts (same camera on both sides of a cut; change size two steps or angle 30 degrees): ${same.slice(0, 20).join(' ')}`);
  }
  // overlays: text >= 40 px, whole in the frame, no lone word (every 3rd frame)
  { const seen = new Set(); for (let f = 0; f < TOT; f += 3) { place(f, false); for (const m of OV.lintItems(overlaysNow())) { const k = m.replace(/\(.*\)/, ''); if (!seen.has(k)) { seen.add(k); warnings.push(`overlay @${f}: ${m}`); } } } }
  // captions vs faces/signs
  const plan = window.planCaptions(); info.captionHits = plan.filter((p) => p.hits > 0 && p.hits !== 'fixed').map((p) => `${p.text}@${p.a.toFixed(2)}s:${p.hits}`);   // info only: hits = sampled frames (every 2nd) where the chosen band still touches a face or sign box, summed per shot; look at the contact sheet
  info.shots = ST.SHOTS.length; info.cues = ST.CUES.length; info.total = TOT; info.dissolves = DISSOLVES; info.frames0 = ST.CHAPTER?.f0 ?? 0;
  return { errors, warnings, info };
};

window.captionInfo = (f) => { const c = cueAt(f); return c ? { text: c.text, band: window._plan && window._plan.find((p) => p.a === c.a)?.band } : null; };
window.overlaysAt = (f) => { place(f, false); return overlaysNow().map((L) => ({ id: L.item.id, kind: L.item.kind, px: L.px, r: Object.fromEntries(Object.entries(L.rect).map(([k, v]) => [k, Math.round(v)])) })); };
window.boxesAt = (f) => { place(f, false); return boxesNow().map((b) => ({ ...b, r: Object.fromEntries(Object.entries(b.r).map(([k, v]) => [k, Math.round(v)])) })); };
window.stats = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures });
window._dbg = { scene, sun, hemi, renderer, THREE, set, camera };
window.TOTAL = ST.TOTAL; window.CHAPTER = { ch: CHN, f0: ST.CHAPTER?.f0 ?? 0, total: ST.TOTAL, dissolves: DISSOLVES };
// frame_check.py (QA gate, 2026-12-03): every cue's caption INK box in frame pixels, from the same plan, font and anchor drawCaption uses (read-only, draws nothing)
window.captionBoxes = () => { const g = document.createElement('canvas').getContext('2d'); g.font = `700 ${capSize}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle';
  return (window._plan || window.planCaptions()).map((p) => { const m = g.measureText(p.text), y = bandY(p.band), cx = W * (p.fx ?? 0.5);
    return { text: p.text, a: p.a, b: p.b, band: p.band, fx: p.fx ?? 0.5, shot: ST.shotAt(Math.floor(p.a * 30)).id, x0: Math.round(cx - m.actualBoundingBoxLeft), x1: Math.round(cx + m.actualBoundingBoxRight), y0: Math.round(y - m.actualBoundingBoxAscent), y1: Math.round(y + m.actualBoundingBoxDescent), shadow: Math.round(capSize * 0.5) }; }); };
window.CHAPTER.W = W; window.CHAPTER.H = H; window.CHAPTER.shots = ST.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b })); window.CHAPTER.cuts = [...new Set([...(ST.HARD_CUTS || []), ...ST.SHOTS.filter((s) => s.a > 0 && !DISSOLVES.some(([x, y]) => s.a >= x && s.a <= y)).map((s) => s.a)])];   // planned cuts = the chapter's HARD_CUTS (second compositions inside a shot) plus every shot start outside a dissolve
 window.CHAPTER.kicks = ST.KICKS || null;   // HARD_CUTS: optional chapter export, chapter-local frames of planned hard cuts
window.planCaptions(); window.ready = true;
