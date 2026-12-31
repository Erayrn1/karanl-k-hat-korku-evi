/* Karanlık Hat: Karadere'deki terk edilmiş ev. Sayfayı kaydırdıkça kamera koridorda yürür,
   kırmızı hat telefondan çıkıp evin altındaki kaya tüneline, Zalhar'ın kapısına gider. Ölçüler metre. */
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';
import { mergeGeometries } from './BufferGeometryUtils.js';
import * as D from './dokular.js';
import { islemeKur } from './isleme.js';
import { ses, sesAyarla, sesAcik } from './ses.js';

const $ = s => document.querySelector(s);
const kok = document.documentElement;
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { PI, sin, cos, abs, min, max, exp, floor } = Math;
const sinirla = (x, a = 0, b = 1) => min(b, max(a, x));
const yumusak = (a, b, x) => { x = sinirla((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const kar = (a, b, t) => a + (b - a) * t;
const dokunmatik = matchMedia('(pointer: coarse)').matches;

let cizer;
try { cizer = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: false, powerPreference: 'high-performance' }); }
catch { kok.classList.add('duz'); }
if (cizer) baslat();
else dugmeler({ yuru: el => el.scrollIntoView() });

/* ---------- Düğmeler (3D olmasa da çalışır) ---------- */
function dugmeler({ yuru, cevapla = () => {}, israr = () => {}, cagir = () => {} }) {
  const alay = $('#alay'), sesD = $('#ses');
  const sesYaz = () => { const a = sesAcik(); sesD.setAttribute('aria-pressed', a); sesD.querySelector('span').textContent = a ? 'Ses açık' : 'Ses kapalı'; sesD.querySelector('i').className = 'fa-solid ' + (a ? 'fa-volume-high' : 'fa-volume-xmark'); };
  sesD.addEventListener('click', () => { sesAyarla(!sesAcik()); sesYaz(); });
  $('#cevap').addEventListener('click', () => {
    sesAyarla(true); sesYaz(); cevapla(); koseTelefon();
    alay.className = 'laf'; alay.textContent = '“Hattı takip et.”';
    setTimeout(() => yuru($('#hikaye'), 4200), sakin ? 0 : 1300);
  });
  $('#reddet').addEventListener('click', () => {
    israr(); alay.className = 'laf'; alay.textContent = 'Korkak. Telefon susmadı, sadece seni bekliyor. ';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Sessizce gez, korkutma yok';
    b.addEventListener('click', () => yuru($('#hikaye'), 3200)); alay.append(b);
  });

  // Zalhar'ın adını üç kez anmak
  const an = $('#an'), yazi = $('#cagri-yazi'), centik = document.querySelectorAll('#cagri .cent i'), laf = ['Bir. Zincirin biri çözüldü.', 'İki. Kapının arkasında biri seni duydu.', 'Üç. Kapı açık, sizi bekliyorlar.']; let sayi = 0;
  an.addEventListener('click', () => { if (sayi > 2) return; if (!sesAcik() && !sayi) { sesAyarla(true); sesYaz(); } cagir(); centik[sayi].className = 'dolu'; yazi.textContent = laf[sayi++]; yazi.className = 'laf'; an.disabled = true; setTimeout(() => sayi < 3 ? an.disabled = false : an.hidden = true, 1300); });

  // Köşede çalan gizemli telefon
  const kose = $('#kose-telefon'), hatta = $('#hatta'), mesaj = $('#hatta-mesaj'), ilk = mesaj.textContent;
  let kuruldu = false;
  function koseTelefon() {
    if (kuruldu) return; kuruldu = true;
    setTimeout(function cal() {
      if (!document.hidden && !hatta.open) { kose.classList.add('goster'); ses.zil(); setTimeout(() => kose.classList.remove('goster'), 12000); }
      setTimeout(cal, 70000 + Math.random() * 40000);
    }, 45000);
  }
  kose.addEventListener('click', () => { kose.classList.remove('goster'); mesaj.textContent = ilk; hatta.showModal(); ses.fisilti(); });
  hatta.addEventListener('click', e => {
    const s = e.target.dataset.secim; if (!s) return;
    mesaj.textContent = s === 'cevap' ? '“Duydum seni. Artık adımı biliyorsun.”' : 'Hat kapandı. Ama telefon hâlâ çalıyor.';
    s === 'cevap' ? ses.fisilti() : ses.gicirti();
  });
}

async function baslat() {
  const BAS = 4.2, EVSON = -49, SON = -66, EN = 1.35, TAVAN = 2.9, BOYA = 1.12;
  const r = D.rastgele(13), hafif = dokunmatik || innerWidth < 900, golge = !hafif;
  cizer.toneMapping = THREE.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.4;
  cizer.shadowMap.enabled = golge; cizer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#030202'); sahne.fog = new THREE.FogExp2('#050202', .078);
  const kamera = new THREE.PerspectiveCamera(56, 1, .04, 60); kamera.rotation.order = 'YXZ'; sahne.add(kamera);
  const isleme = islemeKur(cizer, { hafif, sakin });

  /* ---------- Yükleme ---------- */
  const adres = y => new URL(y, import.meta.url).href, resimci = new THREE.TextureLoader(), bekle = [];
  function resim(yol, { renk = true, tekrar = false, once = true } = {}) {
    let bitti; const soz = new Promise(ok => { bitti = ok; }); if (once) bekle.push(soz);
    const t = resimci.load(adres(yol), bitti, undefined, bitti);
    if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (renk) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = hafif ? 4 : 8; return t;
  }
  const depo = {}, kaplama = (ad, renk) => depo[ad] ??= resim(`doku/${hafif ? 'k/' : ''}${ad}.webp`, { renk, tekrar: true });

  /* ---------- Malzemeler ---------- */
  const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
  // Gerçek yüzey: k, dokunun duvarda kaç metre kapladığı
  const yuzey = (ad, k, o = {}) => { const arm = kaplama(ad + '-arm'), m = std({ map: kaplama(ad + '-renk', true), normalMap: kaplama(ad + '-normal'), roughnessMap: arm, aoMap: arm, roughness: 1, ...o }); m.userData.k = k; return m; };
  // Kir, rutubet ve köşelerde biriken karanlık: her piksele dünyadaki yerine göre uygulanır
  function kirlet(m, kod) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <project_vertex>', '#include <project_vertex>\nvD = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vD;
        float rs(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float gur(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(rs(i), rs(i + vec3(1,0,0)), f.x), mix(rs(i + vec3(0,1,0)), rs(i + vec3(1,1,0)), f.x), f.y), mix(mix(rs(i + vec3(0,0,1)), rs(i + vec3(1,0,1)), f.x), mix(rs(i + vec3(0,1,1)), rs(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace('#include <map_fragment>', '#include <map_fragment>\n' + kod);
    };
    m.customProgramCacheKey = () => kod; return m;
  }
  const EVKIR = `{ vec3 q = vD + 40.; float kr = gur(q * vec3(.8, 1.1, .8)) * .65 + gur(q * 4.1) * .35;
    float ky = max(min(vD.y, ${TAVAN} - vD.y), 0.), kx = max(${EN} - abs(vD.x), 0.);
    float ak = smoothstep(.55, .85, gur(vec3(q.z * 5.5, q.y * .5, q.x))) * smoothstep(.7, ${TAVAN}, vD.y);
    diffuseColor.rgb *= mix(.42, 1.18, kr) * (.2 + .8 * smoothstep(-.03, .62, length(vec2(kx, ky)))) * (1. - .5 * ak); }`;
  const TASKIR = `{ vec3 q = vD + 80.; diffuseColor.rgb *= mix(.4, 1.25, gur(q * 1.1) * .6 + gur(q * 5.) * .4) * (.35 + .65 * smoothstep(0., .5, vD.y)); }`;
  const M = {
    ust: kirlet(yuzey('siva', 2.3, { color: '#c9c3b8' }), EVKIR),
    alt: kirlet(yuzey('siva', 2.3, { color: '#7fa391', roughness: .6 }), EVKIR), // eski köy evlerindeki yağlı boya
    zemin: kirlet(yuzey('tahta', 2, { color: '#d0bca8', roughness: .8 }), EVKIR),
    tavan: kirlet(yuzey('tahta', 1.7, { color: '#8a7768' }), EVKIR),
    siva: yuzey('siva', 2.3, { color: '#9b9084' }),
    masif: yuzey('masif', .9, { color: '#7a5a46', roughness: .9 }),
    kiris: yuzey('masif', 1.1, { color: '#4a382e' }),
    kapi: yuzey('kapi', 1.15, { color: '#94806f' }),
    kaya: kirlet(yuzey('kaya', 2.4, { color: '#c4b2a0', side: 2 }), TASKIR),
    toprak: kirlet(yuzey('toprak', 1.8, { color: '#a08c7a' }), `{ vec3 q = vD + 60.; diffuseColor.rgb *= mix(.4, 1.1, gur(q * 1.3)); }`),
    tas: yuzey('kaya', 1.3, { color: '#cbbbaa' }),
    altin: std({ color: '#6e5426', roughness: .45, metalness: .65 }),
    demir: std({ color: '#3a322d', roughness: .55, metalness: .85 }),
    dokme: std({ color: '#141110', roughness: .5, metalness: .7 }),
    kara: std({ color: '#050404', roughness: 1 }),
    cuppe: std({ color: '#211b19', roughness: 1, normalMap: kaplama('kumas-normal') }),
    mum: std({ color: '#cdbf9e', roughness: .55, emissive: '#7a3a12', emissiveIntensity: .25 }),
    bakalit: new THREE.MeshPhysicalMaterial({ color: '#0d0a0a', roughness: .85, roughnessMap: D.doku(D.tozlu, true, false), clearcoat: 1, clearcoatRoughness: .16 }),
    krom: std({ color: '#b9b2a8', roughness: .24, metalness: 1 })
  };
  M.cuppe.normalMap.repeat.set(7, 9); M.ahsap = M.masif; M.kasa = M.kiris; M.pirinc = M.krom;
  // Metal ve cilada yansıyacak küçük ışık odası
  {
    const oda = new THREE.Scene(), p = new THREE.PMREMGenerator(cizer); oda.background = new THREE.Color('#050303');
    const panel = (renk, guc, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); };
    panel('#ffd9ad', 9, -2, 3, 1.5, 1.6, .5); panel('#ff1a30', 7, 3, .8, -1.5, .6, 2.6); panel('#8fa7a0', 1.6, -3, .5, -1, .5, 2.5);
    const env = p.fromScene(oda, .02).texture; sahne.environment = env; sahne.environmentIntensity = .1;
    for (const m of [M.bakalit, M.krom, M.altin, M.demir, M.dokme]) { m.envMap = env; m.envMapIntensity = m === M.bakalit ? 1.3 : .55; }
  }

  /* ---------- Yapı taşları ---------- */
  // Doku koordinatını ölçüden üretir; uz: ağaç damarının uzandığı eksen
  function olcek(g, k, uz, kx = 0) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, S = [[2, 1], [0, 2], [0, 1]];
    for (let i = 0; i < p.count; i++) { const a = [abs(n.getX(i)), abs(n.getY(i)), abs(n.getZ(i))], q = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2; let [s, t] = S[q]; if (t === uz) [s, t] = [t, s]; uv.setXY(i, p.getComponent(i, s) / k + kx, p.getComponent(i, t) / k + kx * 1.7); }
    return g;
  }
  const ekle = (geo, mat, x = 0, y = 0, z = 0, ust = sahne) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = golge; ust.add(m); return m; };
  const kutu = (w, h, d, mat, x, y, z, ust) => { const g = new THREE.BoxGeometry(w, h, d), k = mat.userData.k; if (k) olcek(g, k, mat === M.kapi || mat.side === 1 ? undefined : h >= w && h >= d ? 1 : d > w ? 2 : 0, r() * 5); return ekle(g, mat, x, y, z, ust); };
  const silindir = (a, b, h, mat, x, y, z, ust, n = 20) => ekle(new THREE.CylinderGeometry(a, b, h, n), mat, x, y, z, ust);
  const grup = (x, y, z, ry = 0, ust = sahne) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; ust.add(g); return g; };
  const levha = (w, h, mat, x, y, z, ust) => { const m = ekle(new THREE.PlaneGeometry(w, h), mat, x, y, z, ust); m.castShadow = false; return m; };
  const boya = (tuval, w, h, x, y, z, ust, o = {}) => levha(w, h, std({ map: D.doku(tuval), transparent: true, depthWrite: false, roughness: .55, ...o }), x, y, z, ust);
  // Tekrarlı gürültü (taş ve kumaş biçimi için)
  const kar3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 91138233) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const gur = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), k = t => t * t * (3 - 2 * t), u = k(x - a), v = k(y - b), w = k(z - c); const L = (i, j) => kar(kar3(a, b + i, c + j), kar3(a + 1, b + i, c + j), u); return kar(kar(L(0, 0), L(1, 0), v), kar(L(0, 1), L(1, 1), v), w); };

  // Zincir: baklalar bir eğri boyunca dizilir, eğri değişince yeniden yerleşir
  const bakla = new THREE.TorusGeometry(.03, .0085, 6, 14); bakla.scale(.8, 1.35, 1);
  function zincir(n, ust = sahne, o = 1) {
    const m = new THREE.InstancedMesh(bakla, M.demir, n); m.castShadow = golge; m.frustumCulled = false; ust.add(m);
    const k = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), don = new THREE.Quaternion().setFromAxisAngle(Y, PI / 2);
    return Object.assign(m, { diz(P) { for (let j = 0; j < n; j++) { P((j + .5) / n, k.position); P((j + 1) / n, a); P(j / n, b); k.quaternion.setFromUnitVectors(Y, a.sub(b).normalize()); if (j % 2) k.quaternion.multiply(don); k.scale.setScalar(o); k.updateMatrix(); m.setMatrixAt(j, k.matrix); } m.instanceMatrix.needsUpdate = true; return m; } });
  }

  /* ---------- Ev: duvarlar, döşeme, tavan ---------- */
  const KAPILAR = [{ z: -18, yan: -1, aci: 1.05 }, { z: -23, yan: 1, aci: 1.35 }, { z: -28, yan: -1, aci: 1.85 }, { z: -33, yan: 1, aci: 1.5 }];
  const KE = 1.0, KB = 2.12;
  function duvar(yan, z0, z1, y0, y1, mat) {
    const g = new THREE.PlaneGeometry(z0 - z1, y1 - y0, max(1, Math.round((z0 - z1) / 2)), 1); g.rotateY(-yan * PI / 2); g.translate(yan * EN, (y0 + y1) / 2, (z0 + z1) / 2);
    ekle(olcek(g, mat.userData.k, undefined, yan > 0 ? .4 : 0), mat).castShadow = false;
  }
  for (const yan of [-1, 1]) {
    let z = BAS;
    const dolu = (a, b) => { duvar(yan, a, b, BOYA, TAVAN, M.ust); duvar(yan, a, b, 0, BOYA, M.alt); kutu(.006, .022, a - b, M.kara, yan * (EN - .001), BOYA, (a + b) / 2); kutu(.03, .12, a - b, M.kiris, yan * (EN - .012), .06, (a + b) / 2); };
    for (const k of KAPILAR.filter(k => k.yan === yan)) { dolu(z, k.z + KE / 2); duvar(yan, k.z + KE / 2, k.z - KE / 2, KB, TAVAN, M.ust); z = k.z - KE / 2; }
    dolu(z, EVSON);
  }
  const yatay = (mat, y, alt) => { const g = new THREE.PlaneGeometry(2 * EN, BAS - EVSON, 1, 30); g.rotateX(alt ? -PI / 2 : PI / 2); g.translate(0, y, (BAS + EVSON) / 2); ekle(olcek(g, mat.userData.k, 2), mat).castShadow = false; };
  yatay(M.zemin, 0, true); yatay(M.tavan, TAVAN, false);
  { const g = new THREE.PlaneGeometry(2 * EN, TAVAN); g.rotateY(PI); g.translate(0, TAVAN / 2, BAS); ekle(olcek(g, 2.3), M.siva); }
  // Tavan kirişleri ve direkler koridoru bölmelere ayırır
  for (let z = 2.4; z > EVSON + .6; z -= 1.75) kutu(2 * EN, .15, .16, M.kiris, 0, TAVAN - .075, z + r() * .16);
  for (const z of [-2.9, -9.7, -15.1, -20.4, -25.5, -30.6, -35.8, -41.4, -48.7]) for (const yan of [-1, 1]) kutu(.1, TAVAN, .15, M.kiris, yan * (EN - .05), TAVAN / 2, z);

  /* ---------- Çevirmeli telefon ---------- */
  const masa = grup(1.04, 0, 1.86, -PI / 2);
  kutu(.72, .035, .42, M.ahsap, 0, .785, 0, masa); kutu(.64, .11, .35, M.ahsap, 0, .715, 0, masa); kutu(.34, .075, .01, M.kasa, 0, .715, .18, masa);
  ekle(new THREE.SphereGeometry(.013, 16, 12), M.altin, 0, .715, .195, masa);
  for (const x of [-.29, .29]) for (const z of [-.14, .14]) silindir(.022, .012, .67, M.ahsap, x, .335, z, masa, 10);

  const tel = grup(1.0, .803, 1.9, -.62); tel.scale.setScalar(1.55);
  {
    const s = new THREE.Shape(); s.moveTo(-.085, 0); s.lineTo(.108, 0); s.quadraticCurveTo(.12, .004, .114, .018); s.lineTo(.035, .098); s.quadraticCurveTo(.025, .108, .008, .108); s.lineTo(-.05, .108); s.quadraticCurveTo(-.068, .106, -.07, .09); s.quadraticCurveTo(-.072, .03, -.09, .012); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .17, bevelEnabled: true, bevelSize: .009, bevelThickness: .012, bevelSegments: 6, curveSegments: 14 });
    g.translate(0, 0, -.085); g.rotateY(-PI / 2); ekle(olcek(g, .16), M.bakalit, 0, .009, 0, tel);
  }
  const kad = grup(0, .073, .083, 0, tel); kad.rotation.x = -.79;
  silindir(.058, .061, .008, M.bakalit, 0, 0, 0, kad, 48).rotation.x = PI / 2;
  ekle(new THREE.CircleGeometry(.054, 48), std({ map: D.doku(D.kadran), roughness: .5 }), 0, 0, .0045, kad);
  const cark = grup(0, 0, .007, 0, kad);
  {
    const s = new THREE.Shape(); s.absarc(0, 0, .052, 0, 2 * PI);
    for (const a of D.KADRAN) { const h = new THREE.Path(); h.absarc(cos(a) * .0405, sin(a) * .0405, .0086, 0, 2 * PI, true); s.holes.push(h); }
    ekle(new THREE.ExtrudeGeometry(s, { depth: .002, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2, curveSegments: 40 }), M.krom, 0, 0, 0, cark);
    ekle(new THREE.CircleGeometry(.021, 40), std({ map: D.doku(D.kadranEtiket), roughness: .4 }), 0, 0, .0035, kad).position.z = .0112;
  }
  const mandal = kutu(.02, .005, .004, M.krom, .05, -.03, .013, kad); mandal.rotation.z = -.55;
  for (const x of [-.058, .058]) for (const z of [-.052, .012]) { const c = ekle(new THREE.CapsuleGeometry(.0075, .028, 6, 12), M.bakalit, x, .128, z - .008, tel); c.rotation.x = z < 0 ? -.25 : .25; }
  const ahize = grup(0, .16, -.028, 0, tel);
  {
    const yay = new THREE.CatmullRomCurve3([[-.098, -.006], [-.07, .014], [-.035, .024], [0, .027], [.035, .024], [.07, .014], [.098, -.006]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    ekle(new THREE.TubeGeometry(yay, 40, .0125, 16), M.bakalit, 0, 0, 0, ahize);
    const prof = [[0, .02], [.012, .02], [.02, .012], [.024, -.002], [.031, -.016], [.032, -.024], [.029, -.027], [0, -.025]].map(([x, y]) => new THREE.Vector2(x, y));
    for (const k of [-1, 1]) { const c = ekle(new THREE.LatheGeometry(prof, 32), M.bakalit, k * .106, -.012, 0, ahize); c.rotation.z = k * .2; }
  }
  const ahizeEv = ahize.position.clone();
  const kordon = ekle(new THREE.BufferGeometry(), std({ color: '#120e0d', roughness: .55 }), 0, 0, 0, tel);
  function kordonCiz() {
    const uc = new THREE.Vector3(-.118, -.03, 0).applyEuler(ahize.rotation).add(ahize.position);
    const e = new THREE.CatmullRomCurve3([uc, uc.clone().add(new THREE.Vector3(-.035, -.05, .015)), new THREE.Vector3(-.17, .02, .03), new THREE.Vector3(-.15, .008, -.03), new THREE.Vector3(-.092, .02, -.045)]);
    const p = [], n = 420; for (let i = 0; i <= n; i++) { const t = i / n, m = e.getPoint(t), a = t * PI * 2 * 34, y = .0062 * min(1, t * 20, (1 - t) * 20); p.push(m.add(new THREE.Vector3(cos(a) * y, sin(a) * y * .8, sin(a) * y))); }
    kordon.geometry.dispose(); kordon.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, .0021, 5);
  }
  kordonCiz();

  /* ---------- Kırmızı hat: telefondan Zalhar'ın kapısına ---------- */
  const hatP = [[1.1, .83, 1.78], [1.27, .8, 1.72], [1.3, .5, 1.7], [1.24, .06, 1.62], [.95, .016, 1.2], [.45, .016, .3], [.25, .016, -1]];
  for (let z = -2.6; z > SON + 2; z -= 1.5) hatP.push([sin(z * .55) * .32 + (r() - .5) * .34, abs(z - EVSON) < 1 ? .1 : z < EVSON ? .035 : .016, z]);
  hatP.push([.08, .05, SON + 1.1], [.02, .08, SON + .55], [0, .17, SON + .26], [.02, .17, SON - .1], [.05, .03, SON - .6], [.02, .03, SON - 1.4]);
  const hatEgri = new THREE.CatmullRomCurve3(hatP.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
  const nabizDoku = D.doku(D.tuval(256, 4, (g, w, h) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, w, h); const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(.86, 'rgba(255,255,255,1)'); k.addColorStop(.92, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(w * .6, 0, w * .4, h); }), true, false);
  nabizDoku.repeat.set(10, 1);
  const hatMat = std({ color: '#c20d20', emissive: '#ff1028', emissiveIntensity: 1.1, emissiveMap: nabizDoku, roughness: .5 });
  ekle(new THREE.TubeGeometry(hatEgri, 1500, .0115, 6), hatMat).receiveShadow = false;

  /* ---------- Duvar fenerleri: mekândaki fenerlerin aynısı ---------- */
  const hale = D.doku(D.hale);
  const fenerGeo = (() => {
    const p = [], koy = (g, x, y, z, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); p.push(g); };
    koy(new THREE.CylinderGeometry(.045, .055, .03, 16), 0, -.17, .015, PI / 2);
    koy(new THREE.TorusGeometry(.075, .009, 6, 18, PI * 1.25), 0, -.2, .075, 0, 0); p[1].rotateY(PI / 2); p[1].translate(-.075, 0, .15);
    koy(new THREE.CylinderGeometry(.012, .03, .06, 10), 0, -.15, .17); koy(new THREE.CylinderGeometry(.062, .02, .035, 6), 0, -.105, .17);
    for (let i = 0; i < 6; i++) { const a = i * PI / 3, g = new THREE.BoxGeometry(.008, .2, .008); g.rotateX(.13); g.translate(0, 0, .079); g.rotateY(a); g.translate(0, .01, .17); p.push(g); }
    koy(new THREE.CylinderGeometry(.03, .118, .055, 6), 0, .135, .17); koy(new THREE.CylinderGeometry(.018, .034, .03, 6), 0, .175, .17); koy(new THREE.SphereGeometry(.013, 10, 8), 0, .2, .17);
    return mergeGeometries(p);
  })(), camGeo = new THREE.CylinderGeometry(.088, .06, .19, 6, 1, true).translate(0, .01, .17), alevGeo = new THREE.SphereGeometry(.027, 12, 10).scale(1, 1.7, 1).translate(0, .005, .17);
  // yan: duvar, 0 ise karşı duvar. guc: ışığın gücü
  const fenerler = [[1, .75, .7, 2.1], [-1, -1.6, .9], [1, -6.5, 1, 2.42], [-1, -10.55, .9], [1, -17.4, 1], [-1, -22.4, 1], [1, -27.4, .8], [-1, -32.4, .16], [1, -37.05, 1], [-1, -42.6, .85], [1, -45.3, .8], [1, -52.4, .7, 1.75], [-1, -55.1, .75, 1.8], [1, -60.1, .55, 1.8], [0, -1.62, .95], [0, 1.62, .95]].map(([yan, z, guc, y = 2.02]) => {
    const g = yan ? grup(yan * (z < EVSON ? 1.02 : EN - .005), y, z, -yan * PI / 2) : grup(z, 2.1, SON + .16);
    ekle(fenerGeo, M.dokme, 0, 0, 0, g); const cam = new THREE.MeshBasicMaterial({ color: '#ff7a30', transparent: true, opacity: .5, side: 2, blending: THREE.AdditiveBlending, depthWrite: false }), alev = new THREE.MeshBasicMaterial({ color: '#ffc27a' });
    ekle(camGeo, cam, 0, 0, 0, g).castShadow = false; ekle(alevGeo, alev, 0, 0, 0, g).castShadow = false;
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: hale, color: '#ff3a18', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true })); h.scale.setScalar(1.5); sahne.add(h); h.userData.hep = true;
    g.updateMatrixWorld(); const u = new THREE.Vector3(0, .02, .17).applyMatrix4(g.matrixWorld), isik = new THREE.Vector3(0, .02, .42).applyMatrix4(g.matrixWorld);
    return { cam, alev, h, uc: u, isik, z: g.position.z, faz: r() * 20, guc, k: 1 };
  });
  const isiklar = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ff4a22', 0, 11, 1.55); sahne.add(l); return l; });
  sahne.add(new THREE.HemisphereLight('#7d6a66', '#4a1a12', .85));
  const fener = new THREE.SpotLight('#fff1e0', 26, 16, .52, .7, 1.65); fener.position.set(.24, -.24, .1); kamera.add(fener); sahne.add(fener.target);
  if (golge) { fener.castShadow = true; fener.shadow.mapSize.set(1024, 1024); fener.shadow.camera.near = .15; fener.shadow.bias = -.0015; fener.shadow.normalBias = .012; fener.map = D.doku(D.fenerCami, false, false); }
  const kizil = new THREE.PointLight('#ff1b26', 0, 9, 1.6); sahne.add(kizil);

  /* ---------- Hazır modeller ---------- */
  const yukleyici = new GLTFLoader(), modeller = {};
  const model = (ad, sonra) => (modeller[ad] ??= yukleyici.loadAsync(adres(`model/${ad}.glb`)).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = golge; if (o.material.name.includes('glass')) { o.castShadow = false; o.material.transparent = true; o.material.opacity = .35; } } }); return g.scene; }).catch(() => null)).then(s => s && sonra(s.clone()));
  const koy = (ad, ust, x, y, z, ry = 0, o = 1, rz = 0) => model(ad, m => { m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.scale.setScalar(o); ust.add(m); if (ust === sahne) sinirBul(m); });

  /* ---------- Mum ---------- */
  const alevler = [];
  function mum(x, y, z, h, ust) {
    const g = grup(x, y, z, r() * 6, ust); silindir(.019, .024, h, M.mum, 0, h / 2, 0, g, 12); silindir(.032, .038, .012, M.mum, .004, .006, 0, g, 12);
    const m = new THREE.Mesh(new THREE.SphereGeometry(.0105, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.3, .7) })); m.position.y = h + .024; m.scale.y = 2.4; g.add(m);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hale, color: '#ff7a2a', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.42); s.position.y = h + .03; g.add(s); alevler.push({ m, s, faz: r() * 9 }); return g;
  }

  /* ---------- Çerçeveler ---------- */
  function cerceveGeo(w, h, kal) {
    const pr = [[-.004, .012], [0, .03], [.14, .04], [.22, .028], [.5, .034], [.72, .062], [.9, .058], [1, .03], [1, 0]].map(([a, b]) => [a * kal, b]), n = [], uv = [];
    for (let s = 0; s < 4; s++) for (let i = 0; i < pr.length - 1; i++) {
      const kose = ([d, z], t) => { const X = w / 2 + d, Y = h / 2 + d; return [[-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]][(s + t) % 4]; }, a = kose(pr[i], 0), b = kose(pr[i], 1), c = kose(pr[i + 1], 1), d = kose(pr[i + 1], 0), u = s % 2 ? 1 : 0;
      for (const [k, t] of [[a, i], [d, i + 1], [c, i + 1], [a, i], [c, i + 1], [b, i]]) { n.push(...k); uv.push(k[u] / .9 + s * .37, t / pr.length * kal * 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  function tablo(yol, yan, z, y, w, h, kal, mat, egik = 0) {
    const g = grup(yan * (EN - .002), y, z); g.rotation.set(0, -yan * PI / 2, egik, 'YXZ'); ekle(cerceveGeo(w, h, kal), mat, 0, 0, 0, g);
    const ic = std({ color: '#ffffff', roughness: .42, emissive: '#ffffff', emissiveIntensity: .32 });
    const t = resimci.load(adres(yol), () => { const o = t.image.width / t.image.height, k = w / h; o > k ? (t.repeat.x = k / o, t.offset.x = (1 - k / o) / 2) : (t.repeat.y = o / k, t.offset.y = (1 - o / k) / 2); }); // çerçeveye kırparak sığdır
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ic.map = ic.emissiveMap = t; ic.envMap = sahne.environment; ic.envMapIntensity = .12; levha(w, h, ic, 0, 0, .014, g);
    return { g, ic };
  }
  tablo('foto/cerceve-4.jpg', 1, -5.05, 1.72, .5, .78, .075, M.altin, .035);
  tablo('foto/cerceve-2.jpg', -1, -16.85, 1.68, .5, .78, .08, M.masif, -.03);
  tablo('foto/cerceve-1.jpg', 1, -21.75, 1.74, .82, .46, .08, M.altin, .05);
  tablo('foto/cerceve-3.jpg', -1, -26.75, 1.72, .84, .47, .07, M.masif, -.04);

  /* ---------- Oyuncular: fotoğraftaki maskeler, dikilmiş cüppe ---------- */
  const OYUNCU = { 1: { w: .65, h: .86, ust: 2.02, bas: [.0, 1.74], renk: '#d0bda9' }, 2: { w: .556, h: .67, ust: 1.95, bas: [-.02, 1.7], renk: '#c9ae98' } };
  function oyuncu(no) {
    const o = OYUNCU[no], g = new THREE.Group();
    const pr = [[.33, 0], [.31, .25], [.27, .7], [.235, 1.1], [.245, 1.36], [.2, 1.5], [.11, 1.56], [.02, 1.58]].map(p => new THREE.Vector2(...p)), lg = new THREE.LatheGeometry(pr, 72), p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (sin(a * 9 + sin(y * 2.4) * 1.4) * .1 + sin(a * 17 + y * 3) * .05) * yumusak(1.45, .3, y); p.setXYZ(i, x * k, y, z * k * kar(.66, .34, yumusak(.85, 1.3, y))); }
    lg.computeVertexNormals(); ekle(lg, M.cuppe, 0, 0, 0, g);
    { const m = levha(1.15, .8, new THREE.MeshBasicMaterial({ map: hale, color: '#000000', transparent: true, opacity: .9, depthWrite: false }), 0, .006, 0, g); m.rotation.x = -PI / 2; }
    for (const k of [-1, 1]) { const kol = ekle(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.17, 1.47, 0], [.29, 1.2, .02], [.3, .9, .06], [.25, .68, .12]].map(([x, y, z]) => new THREE.Vector3(k * x, y, z))), 20, .07, 10), M.cuppe, 0, 0, 0, g); kol.castShadow = golge; }
    const bas = ekle(new THREE.SphereGeometry(.105, 28, 22), no === 1 ? M.cuppe : std({ map: M.siva.map, normalMap: M.siva.normalMap, color: '#5c463c', roughness: .8 }), o.bas[0], o.bas[1], -.03, g); no === 1 ? bas.scale.set(1.25, 1.6, 1) : bas.scale.set(1.0, 1.42, 1);
    if (no === 2) for (const k of [-1, 1]) ekle(new THREE.SphereGeometry(.04, 12, 10), bas.material, k * .112 + o.bas[0], o.bas[1] - .01, -.02, g).scale.set(.45, 1, .8);
    const yg = new THREE.PlaneGeometry(o.w, o.h, 26, 32), q = yg.attributes.position, cy = o.ust - o.h / 2;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) - o.bas[0], y = q.getY(i) + cy - o.bas[1]; q.setZ(i, .1 * Math.sqrt(max(0, 1 - (x / .15) ** 2 - (y / .24) ** 2)) - .6 * x * x + .075 * yumusak(-.24, -.5, y)); } yg.computeVertexNormals();
    g.yuz = ekle(yg, std({ map: resim(`foto/maske-${no}.webp`), color: o.renk, roughness: .7, transparent: true, alphaTest: .04, emissive: '#5a0d08', emissiveMap: null, emissiveIntensity: 0 }), 0, cy, .115, g); g.yuz.castShadow = false; g.yuz.renderOrder = 2;
    return g;
  }

  /* ---------- Hikâye: gazeteler ---------- */
  [[-5.98, 1.72, 0, .06], [-6.52, 1.5, 1, -.05], [-7.04, 1.78, 2, .03], [-6.98, 1.08, 3, -.09], [-6.02, 1.0, 1, .11]].forEach(([z, y, n, a], i) => {
    const g = new THREE.PlaneGeometry(.47, .64, 10, 12), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), yy = p.getY(j); p.setZ(j, max(0, abs(x) - .12) ** 2 * .5 + max(0, -yy - .1) ** 2 * .55 + gur(x * 9 + i * 7, yy * 9, 3) * .012); } g.computeVertexNormals();
    const m = ekle(g, std({ map: D.doku(D.gazete(n)), alphaTest: .5, side: 2 }), EN - .008 - i * .004, y, z); m.rotation.set(0, -PI / 2, a, 'YXZ');
    ekle(new THREE.SphereGeometry(.008, 8, 6), M.demir, EN - .02 - i * .004, y + .28, z);
  });
  koy('sandalye', sahne, 1.0, 0, -7.75, -1.1);
  for (let i = 0; i < 9; i++) { const m = levha(.3, .42, std({ map: D.doku(D.gazete(i)), alphaTest: .5, side: 2 }), (r() - .5) * 2, .006 + i * .0008, -4.6 - r() * 4.6); m.rotation.set(-PI / 2, 0, r() * 6); }

  /* ---------- Zalhar: duvardaki işaret, boş kelepçeler ---------- */
  boya(D.isaret, 1.5, 1.5, -EN + .006, 1.5, -12, sahne, { emissive: '#8e0f14', emissiveIntensity: .12 }).rotation.y = PI / 2;
  const kelepceler = [-1, 1].map(k => {
    const g = grup(-EN + .03, 2.05, -12 + k * .92, PI / 2); ekle(new THREE.TorusGeometry(.055, .013, 8, 20), M.demir, 0, 0, .03, g); kutu(.13, .13, .02, M.dokme, 0, .04, 0, g);
    const s = grup(0, -.05, .05, 0, g), u = k < 0 ? 1.05 : .8; zincir(20 + (k < 0 ? 6 : 0), s).diz((t, o) => o.set(sin(t * 5) * .006, -t * u, .02 * t)); const h = ekle(new THREE.TorusGeometry(.055, .014, 8, 24, 5.1), M.demir, 0, -u - .06, .02, s); h.rotation.z = .9; return { s, k };
  });
  for (const [z, x, h] of [[-11.35, -1.12, .16], [-11.62, -1.2, .09], [-11.9, -1.08, .21], [-12.2, -1.19, .12], [-12.42, -1.05, .07], [-12.7, -1.17, .18]]) mum(x, 0, z, h, sahne);
  zincir(30).diz((t, o) => o.set(-1.0 + t * .75, .018, -12.9 + sin(t * 7) * .16));

  /* ---------- Dört kapı ---------- */
  const oyuncular = {};
  const kapilar = KAPILAR.map((k, i) => {
    const g = grup(k.yan * EN, 0, k.z, -k.yan * PI / 2);
    for (const s of [-1, 1]) kutu(.12, KB + .1, .14, M.kiris, s * (KE / 2 + .03), (KB + .1) / 2, 0, g);
    kutu(KE + .34, .14, .15, M.kiris, 0, KB + .05, 0, g);
    const om = M.siva.clone(); om.color.set(['#9a8268', '#7d6a5c', '#6e3a30', '#4c5256'][i]); om.side = THREE.BackSide; om.userData.k = 2.3;
    const oda = kutu(2.7, 2.5, 2.3, om, -k.yan * .72, 1.25, -1.19, g); oda.castShadow = false;
    // Menteşe uzak kenarda: kapı açılınca gelen kişi içeriyi görür
    const q = k.yan, kanat = grup(-q * (KE / 2 - .03), 0, .02, 0, g), W = KE - .06, H = KB - .03;
    kutu(W, H, .05, M.kapi, q * W / 2, H / 2, 0, kanat);
    for (const y of [.38, 1.72]) { kutu(W * .82, .055, .012, M.dokme, q * W * .42, y, .03, kanat); for (const x of [.12, .4, .68]) ekle(new THREE.SphereGeometry(.013, 8, 6), M.demir, q * x, y, .037, kanat); silindir(.018, .018, .1, M.dokme, q * .01, y, .03, kanat, 10); }
    const hk = ekle(new THREE.TorusGeometry(.055, .011, 8, 22), M.demir, q * (W - .13), .98, .045, kanat); hk.rotation.x = .12; kutu(.05, .11, .014, M.dokme, q * (W - .13), 1.05, .032, kanat);
    boya(D.kapiNo(i + 1), .42, .42, q * W / 2, 1.38, .029, kanat, { polygonOffset: true, polygonOffsetFactor: -2 });
    const e = grup(-q * .82, 0, 0, 0, g); let sallanan;
    if (i === 0) { // Amatör: çözülmeyi bekleyen masa
      koy('masa', e, .1, 0, -1.05, 0, .62); koy('fener', e, -.12, .62, -1.08, .5, .72);
      mum(.24, .62, -.92, .12, e); mum(.33, .62, -1.05, .07, e); const s = grup(.06, .62, -.82, .4, e); kutu(.2, .1, .14, M.masif, 0, .05, 0, s); kutu(.205, .02, .145, M.dokme, 0, .075, 0, s); kutu(.035, .045, .014, M.altin, 0, .045, .076, s);
      for (const [x, y, a] of [[-.45, 1.7, .08], [.0, 1.85, -.05], [.46, 1.66, .1]]) levha(.3, .42, std({ map: D.doku(D.gazete(1 + floor(y * 10) % 3)), alphaTest: .5 }), x, y, -2.32, e).rotation.z = a;
    }
    if (i === 1) { // Profesyonel: zincirler ve tekerlekli sandalye
      koy('sandalye-teker', e, .02, 0, -1.25, .5 * q, 1); sallanan = grup(0, 2.45, -.75, 0, e);
      [[-.42, 1.15, -.2], [-.1, .8, .1], [.3, 1.3, -.1], [.5, .9, .15]].forEach(([x, u, z]) => { const s = grup(x, 0, z, 0, sallanan); zincir(floor(u / .046), s).diz((t, o) => o.set(0, -t * u, 0)); const h = ekle(new THREE.TorusGeometry(.05, .012, 8, 20, 4.2), M.demir, 0, -u - .06, 0, s); h.rotation.z = .4; });
    }
    if (i === 2) { const f = oyuncular.azap = oyuncu(1); f.position.set(.06, 0, -.78); f.rotation.y = q * .5; e.add(f); boya(D.isaret, 1.5, 1.5, 0, 1.35, -2.31, e); }
    if (i === 3) { const f = oyuncular.kor = oyuncu(2); f.position.set(.06, 0, -.86); e.add(f); koy('sandalye', e, -.5 * q, 0, -1.7, .7); }
    return { ...k, g, q, kanat, sallanan, a: 0 };
  });

  /* ---------- Kurallar panosu ---------- */
  {
    const g = grup(EN - .02, 1.58, -38.5, -PI / 2);
    kutu(1.7, 1.12, .035, M.masif, 0, 0, 0, g); for (const k of [-1, 1]) { kutu(1.84, .07, .06, M.kiris, 0, k * .57, .01, g); kutu(.07, 1.2, .06, M.kiris, k * .88, 0, .01, g); }
    [[-.55, .2, .1], [-.13, .24, -.06], [.34, .18, .05], [.63, -.1, -.14], [-.5, -.27, -.08], [.05, -.24, .07]].forEach(([x, y, a], i) => { const m = ekle(new THREE.PlaneGeometry(.33, .44, 6, 6), std({ map: D.doku(D.kagit(i)), side: 2 }), x, y, .03 + i * .003, g); m.rotation.z = a; const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, max(0, -p.getY(j) - .08) ** 2 * 1.1); m.geometry.computeVertexNormals(); ekle(new THREE.SphereGeometry(.009, 10, 8), M.demir, x - sin(a) * .19, y + cos(a) * .19, .042 + i * .003, g); });
  }

  /* ---------- Albüm duvarı ---------- */
  [[-43.86, 1.98, .02], [-45.1, 2.0, -.025], [-43.9, 1.06, -.03], [-45.14, 1.08, .02]].forEach(([z, y, a], i) => tablo(`foto/album-${i + 1}.jpg`, -1, z, y, 1.02, .7, .07, i % 3 ? M.masif : M.altin, a).ic.emissiveIntensity = .5);

  /* ---------- Evin yıkılan duvarı ---------- */
  {
    const s = new THREE.Shape(); s.moveTo(-EN, 0); s.lineTo(-.82, 0);
    const yol = [[-.86, .3], [-.78, .62], [-.92, .95], [-.8, 1.3], [-.9, 1.62], [-.7, 1.9], [-.52, 2.0], [-.4, 2.2], [-.1, 2.14], [.14, 2.3], [.42, 2.18], [.56, 1.96], [.8, 1.84], [.76, 1.5], [.92, 1.2], [.84, .8], [.95, .5], [.86, .22]];
    let e = [-.82, 0]; for (const u of [...yol, [.88, 0]]) { for (let k = 1; k <= 4; k++) s.lineTo(kar(e[0], u[0], k / 4) + (k < 4 ? (r() - .5) * .07 : 0), max(0, kar(e[1], u[1], k / 4) + (k < 4 ? (r() - .5) * .07 : 0))); e = u; }
    s.lineTo(EN, 0); s.lineTo(EN, TAVAN); s.lineTo(-EN, TAVAN); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .24, bevelEnabled: false }); g.translate(0, 0, EVSON - .2); ekle(olcek(g, 2.3), [M.ust, M.tas]);
    boya(D.sayilar, .5, .88, -1.09, 1.55, EVSON + .046, sahne);
  }
  // Moloz ve taşlar
  const tasGeo = no => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = .62 + gur(v.x * 1.3 + no * 9, v.y * 1.3, v.z * 1.3) * .62; p.setXYZ(i, v.x * k, v.y * k * .72, v.z * k); } g.computeVertexNormals(); return olcek(g, 1.6); };
  for (let no = 0; no < 3; no++) {
    const yer = []; for (let i = 0; i < 16; i++) { const k = r() < .5 ? -1 : 1, z = EVSON + .5 - r() * r() * 1.8; yer.push([k * (.42 + r() * .72), z, .03 + r() * .1]); } for (let i = 0; i < 20; i++) { const k = r() < .5 ? -1 : 1; yer.push([k * (.8 + r() * .35), EVSON - 1 - r() * 11, .03 + r() * .13]); } for (let i = 0; i < 9; i++) { const k = r() < .5 ? -1 : 1; yer.push([k * (1.3 + r() * .9), SON + .4 + r() * 3, .04 + r() * .11]); }
    const m = new THREE.InstancedMesh(tasGeo(no), no ? M.tas : M.siva, yer.length), o = new THREE.Object3D(); yer.forEach(([x, z, b], i) => { o.position.set(x, b * .3, z); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(b); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = golge; sahne.add(m);
  }

  /* ---------- Kayaya oyulmuş tünel ---------- */
  const genis = z => kar(1.22, 2.4, yumusak(-60.4, -63.4, z)), yuksek = z => kar(2.45, 3.75, yumusak(-60.4, -63.4, z));
  {
    const nz = hafif ? 80 : 130, na = 48, p = [], uv = [], ix = [], z0 = EVSON - .02;
    for (let i = 0; i <= nz; i++) {
      const z = kar(z0, SON - .1, i / nz), w = genis(z), h = yuksek(z);
      for (let j = 0; j <= na; j++) {
        const a = PI * j / na, c = cos(a), s = sin(a), x = -w * Math.sign(c) * abs(c) ** .5, y = h * s ** .55, nx = x / w, ny = max(0, y / h - .45), u = Math.hypot(nx, ny) || 1;
        let d = (gur(x * 1.2 + 9, y * 1.2, z * 1.2) - .5) * .5 + (gur(x * 3.7, y * 3.7 + 5, z * 3.7) - .5) * .17 + sin(z * 9 + y * 4) * .008;
        if (x > 0 && y < 2) d *= 1 - .85 * (1 - yumusak(.9, 1.7, abs(z + 57.1)));
        p.push(x + nx / u * d, max(-.02, y + ny / u * d), z); uv.push(j / na * (2 * h + 2 * w) / 2.6, z / 2.4);
        if (i < nz && j < na) { const q = i * (na + 1) + j; ix.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); ekle(g, M.kaya).castShadow = false;
    const t = new THREE.PlaneGeometry(5.6, 17.4, 34, 110); t.rotateX(-PI / 2); t.translate(0, 0, EVSON - .02 - 8.7); const q = t.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, (gur(x * 2.2, 3, z * 2.2) - .55) * .09 + max(0, abs(x) - .75) ** 2 * .22); } t.computeVertexNormals(); ekle(olcek(t, 1.8), M.toprak).castShadow = false;
    // Tünelin sonu: kapı boşluğu bırakılmış kaya
    const s = new THREE.PlaneGeometry(6, 4.6, 60, 46); s.translate(0, 2.2, 0); const o = s.attributes.position, yeni = []; const bosluk = (x, y) => max(abs(x) - .88, y - 2.86 + .66 * min(1, abs(x) / .88) ** 2.5);
    for (let i = 0; i < o.count; i++) { const x = o.getX(i), y = o.getY(i), b = yumusak(.08, .8, bosluk(x, y)); o.setZ(i, (gur(x * 1.4, y * 1.4, 8) - .3) * .5 * b + (gur(x * 4, y * 4, 2) - .5) * .14 * b); }
    const id = s.index.array; for (let i = 0; i < id.length; i += 3) { const x = (o.getX(id[i]) + o.getX(id[i + 1]) + o.getX(id[i + 2])) / 3, y = (o.getY(id[i]) + o.getY(id[i + 1]) + o.getY(id[i + 2])) / 3; if (bosluk(x, y) > 0) yeni.push(id[i], id[i + 1], id[i + 2]); }
    s.setIndex(yeni); s.computeVertexNormals(); s.translate(0, 0, SON); ekle(olcek(s, 2.4), M.kaya).castShadow = false;
  }
  koy('sandalye-teker', sahne, -.62, 0, -52.7, 2.5);

  /* ---------- Hakkımızda: yeraltı köylerinin değirmen taşı kapısı ---------- */
  {
    const g = grup(.95, .88, -57.35); const c = new THREE.CylinderGeometry(.9, .9, .24, 64, 2); c.rotateZ(PI / 2);
    const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (gur(x * 3 + 4, y * 5, z * 5) - .5) * .05; p.setXYZ(i, x * (1 + (gur(y * 4, z * 4, 1) - .5) * .12), y * k, z * k); } c.computeVertexNormals(); const tas = ekle(olcek(c, 1.7), M.tas, 0, 0, 0, g); tas.rotation.z = -.05;
    for (const [a, b] of [[.13, .03], [.8, .02]]) ekle(new THREE.TorusGeometry(a, b, 8, 56), M.tas, -.12, 0, 0, g).rotation.y = PI / 2; const dl = ekle(new THREE.CircleGeometry(.12, 32), M.kara, -.128, 0, 0, g); dl.rotation.y = -PI / 2;
    boya(D.isaret, 1.25, 1.25, -.135, 0, 0, g, { polygonOffset: true, polygonOffsetFactor: -3 }).rotation.y = -PI / 2;
    const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(-.5, 1.3); s.quadraticCurveTo(-.46, 1.8, 0, 1.82); s.quadraticCurveTo(.46, 1.8, .5, 1.3); s.lineTo(.5, 0); ekle(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#020101' }), 1.13, 0, -56.0).rotation.y = -PI / 2;
    koy('fener', sahne, .52, .02, -56.35, .7, 1); mum(.86, .03, -56.2, .11, sahne); mum(.95, .03, -56.42, .06, sahne);
  }

  /* ---------- Zalhar'ın kapısı ---------- */
  const zkapi = grup(0, 0, SON + .04), kanatlar = [];
  model('kapi', m => {
    zkapi.add(m); m.updateMatrixWorld(true);
    for (const [ad, x, k] of [['right', .896, -1], ['left', -.987, 1]]) { const n = m.getObjectByName('large_castle_door_' + ad); if (!n) continue; const p = grup(x, 0, .02, 0, zkapi); p.updateMatrixWorld(true); p.attach(n); kanatlar.push({ p, k }); }
  });
  // Dört köşeden gelen zincirler ortadaki kilitte birleşir
  const kilit = grup(0, 1.3, .34, 0, zkapi); kutu(.15, .13, .06, M.demir, 0, 0, 0, kilit); ekle(new THREE.TorusGeometry(.05, .012, 8, 20, PI), M.dokme, 0, .06, 0, kilit); ekle(new THREE.CircleGeometry(.013, 12), M.kara, 0, -.01, .031, kilit);
  const baglar = [[-1.0, 2.35], [1.0, 2.35], [-1.0, .55], [1.0, .55]].map(([x, y], i) => ({ x, y, u: Math.hypot(x, y - 1.36), ust: i < 2, c: zincir(28, zkapi, 1.12), k: 0, h: 0 }));
  function baglariDiz(sarsinti = 0) {
    for (const b of baglar) { const k = b.k, ux = kar(sin(sarsinti) * .02, b.x * .98, k), uy = kar(1.38, max(.05, b.y - b.u), k), uz = kar(.34, .26, k); b.c.diz((t, o) => o.set(kar(b.x, ux, t), max(.03, kar(b.y, uy, t) - sin(PI * t) * (.07 + .05 * k) + sin(t * 9 + sarsinti * 3) * .012 * min(1, sarsinti)), kar(.24, uz, t) + sin(PI * t) * .02)); }
  }
  baglariDiz();
  // Kapının ardı: masadaki oyuncular. Fotoğraf derinliğine göre kabartılır, bakış oynadıkça canlı durur
  const masaMat = new THREE.MeshBasicMaterial({ map: resim('foto/masa.jpg', { once: false }), fog: false }), masaOda = grup(0, 0, SON - 1.95);
  {
    const W = 2.72, H = 3.32, g = new THREE.PlaneGeometry(W, H, 90, 110), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / W + .5, v = .5 - p.getY(i) / H, elips = (x, y, a, b) => 1 - yumusak(.72, 1.12, Math.hypot((u - x) / a, (v - y) / b));
      const govde = max(elips(.26, .74, .2, .27) * .3, elips(.265, .49, .1, .14) * .38, elips(.77, .74, .2, .27) * .3, elips(.73, .44, .09, .14) * .4), kenar = .715 + (u - .5) ** 2 * .36, m = sinirla((v - kenar) / (1 - kenar));
      p.setZ(i, max(govde * (1 - yumusak(0, .04, v - kenar)), m > 0 ? .38 + m * .75 : 0));
    }
    const m = new THREE.Mesh(g, masaMat); m.position.y = 1.5; masaOda.add(m);
    const kt = new THREE.Mesh(new THREE.BoxGeometry(4, 4.2, 2.4), new THREE.MeshBasicMaterial({ color: '#0b0202', side: THREE.BackSide })); kt.position.set(0, 1.6, .85); masaOda.add(kt); masaOda.visible = false;
  }

  /* ---------- Gölgedeki oyuncu, toz ve sis ---------- */
  const adam = oyuncu(1); adam.visible = false; sahne.add(adam); adam.userData.hep = true;
  const TN = hafif ? 130 : 300, tozP = new Float32Array(TN * 3), tozF = Array.from({ length: TN }, () => [r() * 2.4 - 1.2, r() * 2.7, r() * 7, r() * 6]);
  const tozG = new THREE.BufferGeometry(); tozG.setAttribute('position', new THREE.BufferAttribute(tozP, 3));
  const toz = new THREE.Points(tozG, new THREE.PointsMaterial({ size: .0095, color: '#ffd9bd', transparent: true, opacity: .36, depthWrite: false, map: hale })); toz.frustumCulled = false; toz.userData.hep = true; sahne.add(toz);
  const sisD = D.doku(D.sis), sisler = Array.from({ length: hafif ? 4 : 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisD, color: '#b0564a', transparent: true, depthWrite: false, fog: false, rotation: r() * 6 })); s.userData.hep = true; sahne.add(s); return { s, x: r() * 1.4 - .7, y: .5 + r() * 1.7, z: r() * 9, b: 2 + r() * 1.5, faz: r() * 9 }; });

  /* ---------- Duraklar: her bölüm için kamera ---------- */
  // p: kamera, h: baktığı nokta, y: yazının yanı (-1 sol, 1 sağ), a: görüş açısı
  const KAM = {
    giris: { p: [.36, 1.34, 2.98], h: [1.0, .93, 1.9], y: -1, a: 40, m: { p: [.5, 1.36, 3.05], a: 50 } },
    hikaye: { p: [-.62, 1.55, -4.8], h: [EN, 1.5, -6.5], y: -1 },
    zalhar: { p: [.72, 1.5, -10.3], h: [-EN, 1.4, -12], y: 1 },
    seviyeler: { p: [.72, 1.5, -16.3], h: [-EN, 1.2, -18], y: 1 },
    'seviye-2': { p: [-.72, 1.5, -21.3], h: [EN, 1.2, -23], y: -1 },
    'seviye-3': { p: [.72, 1.5, -26.3], h: [-EN, 1.25, -28], y: 1 },
    'seviye-4': { p: [-.72, 1.5, -31.3], h: [EN, 1.25, -33], y: -1 },
    kurallar: { p: [-.62, 1.55, -36.7], h: [EN, 1.52, -38.5], y: -1 },
    album: { p: [.85, 1.55, -42.9], h: [-EN, 1.55, -44.5], y: 1 },
    sss: { p: [.1, 1.5, -46.3], h: [0, 1.25, -56], y: -1, a: 50 },
    hakkinda: { p: [-.55, 1.45, -55.1], h: [.95, .95, -57.1], y: -1 },
    rezervasyon: { p: [0, 1.5, -61.3], h: [0, 1.5, SON], y: -1, a: 50, m: { p: [0, 1.5, -60.9], a: 62 } }
  };
  const bolumler = [...document.querySelectorAll('.durak')], N = bolumler.length, K = bolumler.map(b => KAM[b.id]), IX = Object.fromEntries(bolumler.map((b, i) => [b.id, i]));
  let sinirlar = [], G = 1, Y = 1, dar = false;
  function boyutla(zorla) {
    // Telefonda adres çubuğu gizlenince yükseklik az oynar; tuvali her seferinde yeniden kurma
    if (zorla === true || !dokunmatik || innerWidth !== G || abs(innerHeight - Y) > 140) {
      G = innerWidth; Y = innerHeight; dar = G < 760;
      cizer.setPixelRatio(min(devicePixelRatio, dokunmatik ? 1.5 : 1.75) * kalite); cizer.setSize(G, Y, false); kamera.aspect = G / Y; isleme?.boyutla();
    }
    const h = innerHeight; sinirlar = bolumler.map(b => { const u = b.offsetTop, a = u + h / 2; return [a, max(a, u + b.offsetHeight - h / 2)]; });
  }
  function konum() { // kaydırma -> hangi durak, ne kadar yol
    const t = scrollY + innerHeight / 2; if (t <= sinirlar[0][1]) return 0;
    for (let i = 0; i < N - 1; i++) { if (t <= sinirlar[i][1]) return i; if (t < sinirlar[i + 1][0]) return i + (t - sinirlar[i][1]) / (sinirlar[i + 1][0] - sinirlar[i][1]); }
    return N - 1;
  }
  const cam = i => { const k = K[i], p = dar && k.m ? k.m.p : k.p, dx = k.h[0] - p[0], dy = k.h[1] - p[1], dz = k.h[2] - p[2]; return { p, yaw: Math.atan2(-dx, -dz), pit: Math.atan2(dy, Math.hypot(dx, dz)), a: (dar ? k.m?.a ?? 66 : k.a ?? 56), y: k.y }; };

  // Uzaktaki parçaları çizme: her parçanın koridordaki aralığı bir kez hesaplanır
  function sinirBul(o) { if (o.isLight || o.isCamera || o.userData.hep) return; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) o.userData.ar = [b.min.z, b.max.z]; }
  sahne.children.forEach(sinirBul);

  /* ---------- Etkileşim ---------- */
  const fare = { x: 0, y: 0, hx: 0, hy: 0 }; let fareZaman = -9, gurultu = 0, sonScroll = scrollY;
  addEventListener('pointermove', e => { const x = e.clientX / G * 2 - 1, y = 1 - e.clientY / Y * 2; gurultu += Math.hypot(x - fare.hx, y - fare.hy) * .5; fare.hx = x; fare.hy = y; fareZaman = saatT; }, { passive: true });
  addEventListener('pointerdown', () => { gurultu += .35; }, { passive: true });
  let otomatik = false, cevap = 0, israr = 0, korku = false, adamEvre = 0, adamT = 0, karart = 0, sars = 0;
  function yuru(el, sure = 2600) {
    const hedef = el.offsetTop, bas = scrollY; if (sakin) { scrollTo(0, hedef); return; }
    let t0, dur = false; const kes = () => { dur = true; otomatik = false; }; otomatik = true;
    for (const o of ['wheel', 'touchstart', 'keydown']) addEventListener(o, kes, { once: true, passive: true });
    requestAnimationFrame(function a(t) { t0 ??= t; if (dur) return; const k = sinirla((t - t0) / sure); scrollTo(0, kar(bas, hedef, k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); if (k < 1) requestAnimationFrame(a); else setTimeout(() => { otomatik = false; }, 1500); });
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = document.getElementById(a.hash.slice(1)); if (!h) return; e.preventDefault(); history.replaceState(null, '', a.hash); const uz = abs(h.offsetTop - scrollY) / Y; yuru(h, min(4600, 900 + uz * 240)); h.tabIndex = -1; h.focus({ preventScroll: true }); });

  // Zalhar'ın adı: ilk ikisi zincirleri çözer, üçüncüsü kapıyı açar
  let cagri = 0, acilis = 0, acik = false, vurus = 0;
  function cagir() { cagri++; karart = .3 + cagri * .12; vurus = 1; sars = sakin ? 0 : .35; ses.vur(cagri); setTimeout(() => ses.zincir(), 260); if (cagri === 3) setTimeout(() => { acik = masaOda.visible = true; kok.classList.add('kapi-acik'); ses.gicirti(.26, 3); ses.fisilti(); }, sakin ? 0 : 1100); }
  dugmeler({ yuru, cagir, cevapla() { cevap = cevap || .001; korku = !sakin; ses.ahize(); setTimeout(() => ses.fisilti(), 700); }, israr() { israr = 1; } });
  const isin = new THREE.Raycaster(), dokun = (e, o) => { isin.setFromCamera(new THREE.Vector2(e.clientX / G * 2 - 1, 1 - e.clientY / Y * 2), kamera); return isin.intersectObject(o, true).length; };
  $('#sahne').addEventListener('click', e => { if (p < .3 && !cevap && dokun(e, tel)) $('#cevap').click(); else if (p > N - 1.2 && cagri < 3 && dokun(e, zkapi)) $('#an').click(); });

  /* ---------- Döngü ---------- */
  let kalite = dokunmatik ? .9 : 1, p = 0, saatT = 0, once = 0, yurunen = 0, zilT = 0, yavas = 0, sonX = 0, sonZ = 0, korDon = 0, kalpT = 0, tikT = 6;
  boyutla(true); p = konum();
  addEventListener('resize', () => boyutla()); new ResizeObserver(() => boyutla()).observe(document.querySelector('main'));
  document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => boyutla()));
  const v = new THREE.Vector3();
  const KAPIRENK = ['#ff9a4a', '#ff5a24', '#ff1220', '#8fa6b4'], KAPIGUC = [3.6, 7, 4.4, 6];

  function kare(simdi) {
    requestAnimationFrame(kare);
    const ham = (simdi - once) / 1000; once = simdi; if (document.hidden) return;
    const dt = min(.05, ham || .016); saatT += dt; const t = saatT;
    // Cihaz zorlanıyorsa çözünürlüğü düşür
    yavas = kar(yavas, ham > .03 ? 1 : 0, .02); if (yavas > .7 && kalite > .5 && t > 3) { kalite -= .2; yavas = 0; boyutla(true); }

    /* kamera */
    const hedefP = konum(); p = sakin ? Math.round(hedefP) : p + (hedefP - p) * (1 - exp(-min(ham || .016, .25) * 4.2)); if (abs(hedefP - p) < .0004) p = hedefP;
    const i = min(N - 2, floor(p)), f = p - i, A = cam(i), B = cam(i + 1), e = yumusak(0, 1, f), orta = sin(PI * f);
    const x = kar(A.p[0], B.p[0], e) * (1 - orta * .75), y = kar(A.p[1], B.p[1], e) + orta * .06, z = kar(A.p[2], B.p[2], e);
    yurunen += Math.hypot(x - sonX, z - sonZ); if (floor(yurunen / .78) !== floor((yurunen - Math.hypot(x - sonX, z - sonZ)) / .78) && t > .5) ses.adim(floor(yurunen / .78) % 2); sonX = x; sonZ = z;
    fare.x = kar(fare.x, fare.hx, 1 - exp(-dt * 5)); fare.y = kar(fare.y, fare.hy, 1 - exp(-dt * 5));
    const ileri = 1 - yumusak(0, .42, f) + yumusak(.58, 1, f), taraf = f < .5 ? A : B, salla = sakin ? 0 : 1, bakis = Math.sign(B.yaw) * min(.3, abs(B.yaw)) * (1 - ileri);
    sars = max(0, sars - dt * 1.5);
    kamera.position.set(x + sin(yurunen * PI / .78) * .018 * orta * salla, y + abs(sin(yurunen * PI / .78)) * -.03 * orta * salla + sin(t * .9) * .006 * salla, z);
    kamera.rotation.set(taraf.pit * ileri - .05 * (1 - ileri) + fare.y * .035 + (Math.random() - .5) * sars * .05, taraf.yaw * ileri + bakis - fare.x * .07 + (Math.random() - .5) * sars * .05, sin(yurunen * PI / .78) * .006 * orta * salla);
    kamera.fov = kar(A.a, B.a, e) + orta * 5; kamera.updateProjectionMatrix();
    const kay = kar(A.y, B.y, e) * (1 - orta * .9); // konu, yazının karşı tarafında dursun
    dar ? kamera.setViewOffset(G, Y, 0, Y * .2 * (1 - orta * .8), G, Y) : kamera.setViewOffset(G, Y, G * .19 * kay, 0, G, Y);
    for (const o of sahne.children) if (o.userData.ar && o !== adam) o.visible = o.userData.ar[1] > z - 21 && o.userData.ar[0] < z + 1.2;

    /* el feneri imleci izler, dokunmatikte hafifçe gezinir */
    const bos = t - fareZaman > 4, fx = bos || dokunmatik ? (dar ? 0 : -kay * .38) + sin(t * .5) * .1 * salla : fare.x, fy = bos || dokunmatik ? (dar ? .4 : 0) + sin(t * .37) * .08 * salla : fare.y;
    kamera.updateMatrixWorld(); v.set(sinirla(fx, -.9, .9), sinirla(fy, -.8, .8), .5).unproject(kamera).sub(kamera.position).normalize().multiplyScalar(5).add(kamera.position);
    fener.target.position.lerp(v, sakin ? 1 : 1 - exp(-dt * 7)); fener.target.updateMatrixWorld();

    /* ışıklar */
    karart = max(0, karart - dt); const sonuk = karart > 0 ? .02 : 1;
    fener.intensity = 21 * (karart > 0 ? .04 : 1) * (p < .3 ? .7 + p : 1);
    for (const a of fenerler) {
      // Yavaş titreme: ışığa duyarlı ziyaretçiler için saniyede üçten az
      const n = sin(t * 1.7 + a.faz) + sin(t * 2.9 + a.faz * 2.1) + sin(t * .53 + a.faz * 3);
      const hedef = sakin ? 1 : n > 2.1 ? .2 : .88 + n * .05; a.k += (hedef - a.k) * min(1, dt * 9);
      const g = a.son = a.k * a.guc * sonuk; a.alev.color.setRGB(9 * g, 4.6 * g, 1.3 * g); a.cam.opacity = .55 * g; a.h.material.opacity = .34 * g;
      a.h.position.copy(kamera.position).sub(a.uc).setLength(.32).add(a.uc); a.h.visible = a.z > z - 20 && a.z < z + .6; a.u = abs(a.z - (z - 1.2));
    }
    [...fenerler].sort((a, b) => a.u - b.u).slice(0, 3).forEach((a, j) => { const l = isiklar[j]; l.position.copy(a.isik); l.intensity = 9.5 * a.son * (1 - yumusak(5, 8.5, a.u)); });
    for (const a of alevler) { const n = sakin ? 1 : .86 + sin(t * 7 + a.faz) * .07 + sin(t * 11.3 + a.faz * 2) * .06; a.m.scale.y = 2.4 * n; a.s.material.opacity = .5 * n * sonuk; }

    /* telefon */
    const calma = !cevap && t % 3.2 < 1.25 && p < .8; if (calma && zilT !== floor(t / 3.2)) { zilT = floor(t / 3.2); ses.zil(); }
    if (cevap && cevap < 1) { cevap = min(1, cevap + dt / 1.5); const k = yumusak(0, 1, cevap); ahize.position.set(ahizeEv.x - .03 * k, ahizeEv.y + .13 * k, ahizeEv.z + .1 * k); ahize.rotation.set(-.9 * k, .25 * k, .5 * k); kordonCiz(); }
    else if (!cevap) { const s = calma && !sakin ? 1 + israr : 0; ahize.rotation.z = sin(t * 95) * .02 * s; ahize.position.y = ahizeEv.y + abs(sin(t * 70)) * .0022 * s; cark.rotation.z = sin(t * 80) * .008 * s; }
    nabizDoku.offset.x = -t * .16 * salla; hatMat.emissiveIntensity = (p < .6 && !cevap ? (calma ? 1.7 : .8) : 1.25);

    /* kapılar, mumlar ve kızıl ışık */
    let kg = 0; kizil.position.set(0, 1, 40);
    if (abs(p - IX.zalhar) < .7) { kg = 2.6 * (.9 + sin(t * 6.3) * .06 * salla) * (1 - yumusak(.4, .7, abs(p - IX.zalhar))) * sonuk; kizil.color.set('#ff7a30'); kizil.position.set(-.86, .42, -12); }
    if (abs(p - IX.hakkinda) < .7) { kg = 3.2 * (.92 + sin(t * 5.1) * .06 * salla) * (1 - yumusak(.4, .7, abs(p - IX.hakkinda))) * sonuk; kizil.color.set('#ff8a40'); kizil.position.set(.42, .5, -56.25); }
    for (const { s, k } of kelepceler) s.rotation.z = sin(t * 1.2 + k) * .035 * salla;
    kapilar.forEach((k, j) => {
      const d = IX.seviyeler + j, on = k.a; k.a += (yumusak(d - .42, d - .02, p) - k.a) * min(1, dt * 2.6); if (on < .06 && k.a >= .06) ses.gicirti();
      k.kanat.rotation.y = -k.q * k.a * k.aci; k.sallanan?.children.forEach((s, n) => s.rotation.set(sin(t * 1.3 + n) * .05 * salla, 0, sin(t * .9 + n * 2) * .07 * salla));
      if (abs(p - d) < .75) { kg = k.a * KAPIGUC[j] * (j === 0 ? .9 + sin(t * 6) * .06 * salla : 1) * sonuk; kizil.color.set(KAPIRENK[j]); kizil.position.set(k.yan * (EN + [.75, .7, .3, .45][j]), [1.05, 1.9, .95, 2.05][j], k.z - [.45, .5, .4, .3][j]); }
    });

    /* Realistic: oyuncu sizi görmez, sese döner */
    gurultu = max(0, gurultu + min(.25, abs(scrollY - sonScroll) / Y * .6) - dt * .5) ; gurultu = min(1.4, gurultu); sonScroll = scrollY;
    { const yakin = abs(p - IX['seviye-4']) < .3, hedef = yakin && gurultu > .45 ? 1 : 0; korDon += (hedef - korDon) * min(1, dt * (hedef ? 3.4 : .5)); const kr = oyuncular.kor; kr.rotation.y = kar(3.5, .55, yumusak(0, 1, korDon)); kr.position.z = -.86 + korDon * .22; kr.rotation.z = sin(t * 1.4) * .012 * salla;
      if (yakin && t - kalpT > 1.05) { kalpT = t; ses.kalp(); } if (hedef && !kr.duydu) { kr.duydu = true; ses.fisilti(); } else if (korDon < .1) kr.duydu = false; }
    oyuncular.azap.rotation.z = sin(t * .8) * .014 * salla;

    /* Zalhar'ın kapısı */
    if (p > IX.hakkinda + .4) {
      vurus = max(0, vurus - dt * 1.1); if (!acik && !cagri && p > N - 1.3 && t > tikT) { tikT = t + 11; vurus = .5; ses.vur(2); }
      for (const b of baglar) if (cagri >= (b.ust ? 1 : 2) && b.k < 1) { b.h += dt * 7; b.k = sakin ? 1 : min(1, b.k + b.h * dt); }
      if (cagri >= 3 && kilit.position.y > .08) { kilit.position.y = max(.08, kilit.position.y - dt * 3.4); kilit.rotation.z += dt * 3; }
      baglariDiz(vurus > 0 ? vurus * (1 + sin(t * 30) * .4) * salla : 0);
      if (acik) acilis += (1 - acilis) * min(1, dt * (sakin ? 60 : .85));
      for (const { p: m, k } of kanatlar) m.rotation.y = k * (acilis * 1.72 - vurus * abs(sin(t * 24)) * .014 * salla);
      const g = .92 + sin(t * 2.3) * .05 * salla + sin(t * 5.7) * .03 * salla; masaMat.color.setScalar(1.5 * g * acilis * sonuk);
      if (p > N - 1.6) { kg = (acik ? 7 * acilis : 1.2 + vurus * 5) * g; kizil.color.set('#ff1c1c'); kizil.position.set(0, acik ? 1.5 : .25, SON + (acik ? .75 : .5)); }
    }
    kizil.intensity = kg;

    /* oyuncu: SSS'de tünelin ucunda bekler, sonra kaybolur, sonra yakındadır */
    if (adamEvre < 2) { const g = p > IX.sss - .65 && p < IX.sss + .6; if (g) { adam.visible = true; adam.position.set(.1, 0, -54.6); adam.rotation.y = 0; adamEvre = 1; } else if (adamEvre === 1 && p >= IX.sss + .6) { adam.visible = false; karart = sakin ? 0 : .7; ses.fisilti(); adamEvre = 2; } else adam.visible = false; }
    else if (adamEvre === 2 && korku && !otomatik && f > .4 && f < .8 && i === IX.hakkinda) { adamEvre = 3; adamT = 0; karart = .75; }
    else if (adamEvre === 3) {
      adamT += dt;
      if (adamT > .75 && !adam.visible) { adam.visible = true; ses.ciglik(); sars = 1; }
      if (adam.visible) { kamera.getWorldDirection(v); const yk = .86 - yumusak(.75, 1.1, adamT) * .28; adam.position.set(kamera.position.x + v.x * yk, kamera.position.y - 1.7, kamera.position.z + v.z * yk); adam.rotation.set(0, Math.atan2(-v.x, -v.z), sin(adamT * 30) * .025); fener.target.position.set(adam.position.x, kamera.position.y, adam.position.z); fener.intensity = 2.2; }
      if (adamT > 1.65) { adam.visible = false; adam.rotation.z = 0; adamEvre = 4; karart = .5; $('#fisilti').classList.add('goster'); setTimeout(() => $('#fisilti').classList.remove('goster'), 2600); }
    }

    /* toz ve sis */
    for (let j = 0; j < TN; j++) { const q = tozF[j]; tozP[j * 3] = q[0] + sin(t * .22 + q[3]) * .12; tozP[j * 3 + 1] = (q[1] + t * .012 + sin(t * .3 + q[3] * 2) * .05) % 2.8; tozP[j * 3 + 2] = z - .9 - ((q[2] + z) % 7 + 7) % 7; }
    tozG.attributes.position.needsUpdate = true;
    for (const s of sisler) { const u = ((s.z + z) % 9 + 9) % 9; s.s.position.set(s.x + sin(t * .11 + s.faz) * .3, s.y, z - 1.4 - u); s.s.scale.setScalar(s.b); s.s.material.rotation = s.faz + t * .02 * salla; s.s.material.opacity = .075 * yumusak(0, 1.6, u) * (1 - yumusak(6.5, 9, u)) * sonuk; }

    isleme ? isleme.ciz(sahne, kamera, t) : cizer.render(sahne, kamera);
    if (!kok.classList.contains('hazir')) kok.classList.add('hazir');
  }
  // Kaplamalar insin, gölgelendiriciler hazırlansın, sonra perde açılsın
  await Promise.race([Promise.all(bekle), new Promise(ok => setTimeout(ok, 9000))]);
  if (isleme) cizer.setRenderTarget(isleme.hedef); await Promise.race([cizer.compileAsync(sahne, kamera).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]); cizer.setRenderTarget(null);
  requestAnimationFrame(kare);
}
