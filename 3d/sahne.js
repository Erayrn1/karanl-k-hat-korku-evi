/* Karanlık Hat koridoru. Sayfayı kaydırdıkça kamera koridorda yürür,
   kırmızı hat telefondan çıkıp yol boyunca dolaba kadar gider. Ölçüler metre. */
import * as THREE from './three.module.min.js';
import * as D from './dokular.js';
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
try { cizer = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: !dokunmatik, powerPreference: 'high-performance' }); }
catch { kok.classList.add('duz'); }
if (cizer) baslat();
else dugmeler({ yuru: el => el.scrollIntoView() });

/* ---------- Düğmeler (3D olmasa da çalışır) ---------- */
function dugmeler({ yuru, cevapla = () => {}, israr = () => {} }) {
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
    mesaj.textContent = s === 'cevap' ? '“Geç kaldın. O zaten senin arkanda.”' : 'Hat kapandı. Ama telefon hâlâ çalıyor.';
    s === 'cevap' ? ses.fisilti() : ses.gicirti();
  });
}

function baslat() {
  const BAS = 4.2, SON = -60.9, EN = 1.35, TAVAN = 2.9, LAMBRI = .95;
  const r = D.rastgele(13);
  cizer.toneMapping = THREE.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.15;
  const golge = !dokunmatik; cizer.shadowMap.enabled = golge; cizer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#040303'); sahne.fog = new THREE.FogExp2('#040303', .085);
  const kamera = new THREE.PerspectiveCamera(56, 1, .04, 60); kamera.rotation.order = 'YXZ'; sahne.add(kamera);

  /* ---------- Malzemeler ---------- */
  const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
  const M = {
    kagit: std({ map: D.doku(D.duvarKagidi, true), bumpMap: D.doku(D.duvarKagidi, true, false), bumpScale: 1.6 }),
    lambri: std({ map: D.doku(D.lambri, true), bumpMap: D.doku(D.lambriKabartma, true, false), bumpScale: 5, roughness: .6 }),
    doseme: std({ map: D.doku(D.doseme, true), bumpMap: D.doku(D.doseme, true, false), bumpScale: 2.4, roughness: .5 }),
    tavan: std({ map: D.doku(D.tavan, true) }),
    siva: std({ map: D.doku(D.siva, true) }),
    ahsap: std({ map: D.doku(D.koyuAhsap), bumpMap: D.doku(D.koyuAhsap, false, false), bumpScale: 1.4, roughness: .55 }),
    kasa: std({ map: D.doku(D.koyuAhsap), color: '#a08a7c', roughness: .6 }),
    yaldiz: std({ color: '#7d5f2c', roughness: .42, metalness: .7 }),
    pirinc: std({ color: '#a5813f', roughness: .3, metalness: .95 }),
    demir: std({ color: '#2d2a28', roughness: .5, metalness: .85 }),
    ic: std({ color: '#3a2a14', roughness: .6 }),
    kara: std({ color: '#050405', roughness: 1 }),
    kumas: std({ color: '#15100f', roughness: 1 }),
    bakalit: new THREE.MeshPhysicalMaterial({ color: '#0b0909', roughness: .2, clearcoat: 1, clearcoatRoughness: .1 }),
    krom: std({ color: '#b9b2a8', roughness: .18, metalness: 1 })
  };
  // Telefon ve pirinçte yansıyacak küçük ışık odası
  {
    const oda = new THREE.Scene(), p = new THREE.PMREMGenerator(cizer);
    oda.background = new THREE.Color('#050303');
    const panel = (renk, guc, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); };
    panel('#ffd9ad', 9, -2, 3, 1.5, 1.6, .5); panel('#ff1a30', 7, 3, .8, -1.5, .6, 2.6); panel('#8fa7a0', 1.6, -3, .5, -1, .5, 2.5);
    const env = p.fromScene(oda, .02).texture;
    for (const m of [M.bakalit, M.krom, M.pirinc, M.yaldiz]) { m.envMap = env; m.envMapIntensity = m === M.bakalit ? 1.5 : .6; }
  }

  /* ---------- Yapı taşları ---------- */
  const ekle = (geo, mat, x = 0, y = 0, z = 0, ust = sahne) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = golge; ust.add(m); return m; };
  const kutu = (w, h, d, mat, x, y, z, ust) => ekle(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ust);
  const silindir = (a, b, h, mat, x, y, z, ust, n = 20) => ekle(new THREE.CylinderGeometry(a, b, h, n), mat, x, y, z, ust);
  const grup = (x, y, z, ry = 0, ust = sahne) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; ust.add(g); return g; };

  // Yan duvar parçası; doku koordinatı dünyadan gelir ki parçalar birbirini tutsun
  const KAPILAR = [{ z: -15, yan: -1, aci: 1.0 }, { z: -20, yan: 1, aci: 1.3 }, { z: -25, yan: -1, aci: 1.85 }];
  const KE = 1.0, KB = 2.12;
  function duvarParca(yan, z0, z1, y0, y1, mat, taban, boy) {
    const g = new THREE.PlaneGeometry(z0 - z1, y1 - y0), uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) { const u = uv.getX(i), v = uv.getY(i), z = yan < 0 ? kar(z0, z1, 1 - u) : kar(z0, z1, u); uv.setXY(i, z / 4 + (yan > 0 ? .37 : 0), (kar(y0, y1, v) - taban) / boy); }
    const m = ekle(g, mat, yan * EN, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.y = -yan * PI / 2; m.castShadow = false;
  }
  for (const yan of [-1, 1]) {
    let z = BAS;
    const dolu = (a, b) => { duvarParca(yan, a, b, LAMBRI, TAVAN, M.kagit, LAMBRI, TAVAN - LAMBRI); duvarParca(yan, a, b, 0, LAMBRI, M.lambri, 0, LAMBRI); const u = a - b, o = (a + b) / 2; kutu(.05, .05, u, M.kasa, yan * (EN - .02), LAMBRI, o); kutu(.03, .13, u, M.kasa, yan * (EN - .012), .065, o); };
    for (const k of KAPILAR.filter(k => k.yan === yan)) { dolu(z, k.z + KE / 2); duvarParca(yan, k.z + KE / 2, k.z - KE / 2, KB, TAVAN, M.kagit, LAMBRI, TAVAN - LAMBRI); z = k.z - KE / 2; }
    dolu(z, SON);
    kutu(.09, .1, BAS - SON, M.kasa, yan * (EN - .04), TAVAN - .05, (BAS + SON) / 2);
  }
  const yatay = (mat, y, rx, tk) => { const g = new THREE.PlaneGeometry(2 * EN, BAS - SON); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * (BAS - SON) / tk); const m = ekle(g, mat, 0, y, (BAS + SON) / 2); m.rotation.x = rx; m.castShadow = false; };
  yatay(M.doseme, 0, -PI / 2, 4); yatay(M.tavan, TAVAN, PI / 2, 4);
  ekle(new THREE.PlaneGeometry(2 * EN, TAVAN), M.siva, 0, TAVAN / 2, SON);
  ekle(new THREE.PlaneGeometry(2 * EN, TAVAN), M.siva, 0, TAVAN / 2, BAS).rotation.y = PI;

  /* ---------- Çevirmeli telefon ---------- */
  const masa = grup(1.04, 0, 1.86, -PI / 2);
  kutu(.72, .035, .42, M.ahsap, 0, .785, 0, masa); kutu(.64, .11, .35, M.ahsap, 0, .715, 0, masa); kutu(.34, .075, .01, M.kasa, 0, .715, .18, masa);
  ekle(new THREE.SphereGeometry(.013, 16, 12), M.pirinc, 0, .715, .195, masa);
  for (const x of [-.29, .29]) for (const z of [-.14, .14]) silindir(.022, .012, .67, M.ahsap, x, .335, z, masa, 10);

  const tel = grup(1.0, .803, 1.9, -.62); tel.scale.setScalar(1.55);
  {
    const s = new THREE.Shape(); s.moveTo(-.085, 0); s.lineTo(.108, 0); s.quadraticCurveTo(.12, .004, .114, .018); s.lineTo(.035, .098); s.quadraticCurveTo(.025, .108, .008, .108); s.lineTo(-.05, .108); s.quadraticCurveTo(-.068, .106, -.07, .09); s.quadraticCurveTo(-.072, .03, -.09, .012); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .17, bevelEnabled: true, bevelSize: .009, bevelThickness: .012, bevelSegments: 6, curveSegments: 14 });
    g.translate(0, 0, -.085); g.rotateY(-PI / 2); ekle(g, M.bakalit, 0, .009, 0, tel);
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

  /* ---------- Kırmızı hat ---------- */
  const DOLAP = -60.15;
  const hatP = [[1.1, .83, 1.78], [1.27, .8, 1.72], [1.3, .5, 1.7], [1.24, .06, 1.62], [.95, .016, 1.2], [.45, .016, .3], [.25, .016, -1]];
  for (let z = -2.6; z > DOLAP + 3; z -= 1.5) hatP.push([sin(z * .55) * .34 + (r() - .5) * .36, .016, z]);
  hatP.push([.1, .016, DOLAP + 1.6], [0, .02, DOLAP + .6], [0, .16, DOLAP + .22], [0, .17, DOLAP - .02], [.3, .3, DOLAP - .1], [.34, 1.2, DOLAP - .1], [.18, 1.98, DOLAP - .06], [0, 1.95, DOLAP - .04], [0, 1.5, DOLAP - .02]);
  const hatEgri = new THREE.CatmullRomCurve3(hatP.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
  const nabizDoku = D.doku(D.tuval(256, 4, (g, w, h) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h); const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(.86, 'rgba(255,255,255,1)'); k.addColorStop(.92, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(w * .6, 0, w * .4, h); }), true, false);
  nabizDoku.repeat.set(9, 1);
  const hatMat = std({ color: '#c20d20', emissive: '#ff1028', emissiveIntensity: 1.1, emissiveMap: nabizDoku, roughness: .5 });
  ekle(new THREE.TubeGeometry(hatEgri, 1500, .0125, 7), hatMat).receiveShadow = false;

  /* ---------- Ampuller ---------- */
  const ampulZ = [-1.6, -7.6, -13.2, -17.6, -22.6, -30.2, -36.2, -42.5, -48, -53, -58];
  const abajur = new THREE.LatheGeometry([[.018, .1], [.03, .085], [.05, .06], [.13, 0], [.135, -.006]].map(p => new THREE.Vector2(...p)), 28);
  const ampuller = ampulZ.map((z, i) => {
    const g = grup((r() - .5) * .3, TAVAN, z); silindir(.004, .004, .5, M.kara, 0, -.25, 0, g, 6);
    const ab = std({ color: '#26352f', roughness: .4, metalness: .4, side: 2 }); ekle(abajur, ab, 0, -.6, 0, g);
    const cam = new THREE.MeshBasicMaterial({ color: '#ffc27a' }); const c = ekle(new THREE.SphereGeometry(.036, 16, 12), cam, 0, -.6, 0, g); c.castShadow = false;
    return { g, cam, z, faz: r() * 20, guc: i > 6 ? .62 : 1, k: 1 };
  });
  const isiklar = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb273', 0, 10, 1.6); sahne.add(l); return l; });
  sahne.add(new THREE.HemisphereLight('#5a6b66', '#2a0f0c', .42));
  const fener = new THREE.SpotLight('#fff0dc', 26, 15, .5, .75, 1.7); fener.position.set(.22, -.22, .1); kamera.add(fener); sahne.add(fener.target);
  if (golge) { fener.castShadow = true; fener.shadow.mapSize.set(1024, 1024); fener.shadow.camera.near = .15; fener.shadow.bias = -.0015; fener.shadow.normalBias = .01; }
  const kizil = new THREE.PointLight('#ff1b26', 0, 8, 1.6); sahne.add(kizil);

  /* ---------- Hikâye: iki kardeşin portresi ---------- */
  function cerceve(w, h, ic, mat, kal = .07) {
    const g = new THREE.Group();
    for (const k of [-1, 1]) { kutu(w + 2 * kal, kal, .05, mat, 0, k * (h + kal) / 2, .025, g); kutu(kal, h, .05, mat, k * (w + kal) / 2, 0, .025, g); }
    for (const k of [-1, 1]) { kutu(w + .015, .012, .056, M.ic, 0, k * h / 2, .03, g); kutu(.012, h, .056, M.ic, k * w / 2, 0, .03, g); }
    ekle(new THREE.PlaneGeometry(w, h), ic, 0, 0, .012, g); return g;
  }
  const portre = cerceve(.86, 1.1, std({ map: D.doku(D.portre), roughness: .45 }), M.yaldiz, .1);
  portre.position.set(EN - .005, 1.68, -8.7); portre.rotation.set(0, -PI / 2, .045, 'YXZ'); sahne.add(portre);
  // Yerde yanmış kâğıt parçaları
  for (let i = 0; i < 16; i++) { const m = ekle(new THREE.PlaneGeometry(.13, .17), std({ map: D.doku(D.kagit(i % 4)), side: 2 }), (r() - .5) * 1.9, .008 + i * .0006, -6.6 - r() * 5); m.rotation.set(-PI / 2, 0, r() * 6); m.castShadow = false; }

  /* ---------- Üç kapı ---------- */
  const kapilar = KAPILAR.map((k, i) => {
    const g = grup(k.yan * EN, 0, k.z, -k.yan * PI / 2);
    for (const s of [-1, 1]) kutu(.1, KB + .1, .1, M.kasa, s * (KE / 2 + .02), (KB + .1) / 2, .01, g);
    kutu(KE + .22, .12, .12, M.kasa, 0, KB + .04, .012, g); kutu(KE + .3, .035, .16, M.kasa, 0, KB + .115, .02, g);
    // Kapının ardındaki oda
    const oda = ekle(new THREE.BoxGeometry(1.7, 2.5, 2), std({ map: M.siva.map, color: ['#c9a98a', '#9c5a48', '#8d2622'][i], side: THREE.BackSide }), -k.yan * .35, 1.25, -1.02, g); oda.castShadow = false;
    // Menteşe uzak kenarda: kapı açılınca gelen kişi içeriyi görür
    const q = k.yan, kanat = grup(-q * (KE / 2 - .03), 0, .02, 0, g), W = KE - .06, H = KB - .03;
    kutu(W, H, .045, M.ahsap, q * W / 2, H / 2, 0, kanat);
    for (const [x, y, w, h] of [[.27, .5, .3, .62], [.67, .5, .3, .62], [.27, 1.42, .3, .92], [.67, 1.42, .3, .92]]) { kutu(w, h, .012, M.kasa, q * x, y, .026, kanat); kutu(w - .09, h - .09, .02, M.ahsap, q * x, y, .03, kanat); }
    ekle(new THREE.SphereGeometry(.032, 20, 14), M.pirinc, q * (W - .07), 1.0, .065, kanat); silindir(.012, .012, .06, M.pirinc, q * (W - .07), 1, .035, kanat).rotation.x = PI / 2;
    const plaka = D.tuval(128, 128, (c, w) => { c.fillStyle = '#8f7038'; c.fillRect(0, 0, w, w); c.strokeStyle = '#1c1208'; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, w - 16); c.fillStyle = '#1c1208'; c.font = '700 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 64, 70); });
    ekle(new THREE.PlaneGeometry(.13, .13), std({ map: D.doku(plaka), roughness: .4, metalness: .5 }), q * W / 2, 1.76, .06, kanat);
    // Odadaki eşya
    let sallanan;
    const e = grup(-k.yan * .5, 0, 0, 0, g);
    if (i === 0) { kutu(.5, .03, .4, M.ahsap, 0, .7, -1, e); for (const x of [-.2, .2]) kutu(.04, .7, .3, M.ahsap, x, .35, -1, e); for (const [x, y] of [[-.12, .16], [.02, .1], [.14, .2]]) { silindir(.018, .02, y, std({ color: '#d8ccb0' }), x, .715 + y / 2, -.95, e, 12); const a = ekle(new THREE.SphereGeometry(.013, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd08a' }), x, .74 + y, -.95, e); a.scale.y = 2; a.castShadow = false; } }
    if (i === 1) { sallanan = grup(.05, 2.4, -.7, 0, e); const hl = new THREE.TorusGeometry(.028, .0075, 8, 14); for (const x of [-.24, .04, .27]) for (let j = 0; j < 26 - abs(x) * 20; j++) { const h = ekle(hl, M.demir, x, -j * .044, 0, sallanan); h.scale.y = 1.25; h.rotation.y = j % 2 * PI / 2; } }
    if (i === 2) { const f = golgeAdam(); f.position.set(.04, 0, -.85); f.yuz.visible = false; e.add(f); }
    return { ...k, g, q, kanat, sallanan, a: 0 };
  });

  /* ---------- Gölge adam ---------- */
  function golgeAdam() {
    const g = new THREE.Group();
    const govde = ekle(new THREE.LatheGeometry([[.24, 0], [.25, .1], [.2, .6], [.17, 1.05], [.2, 1.4], [.215, 1.58], [.15, 1.68], [.055, 1.72], [.05, 1.8]].map(p => new THREE.Vector2(...p)), 24), M.kara, 0, 0, 0, g); govde.scale.z = .62;
    const bas = ekle(new THREE.SphereGeometry(.115, 24, 20), M.kara, 0, 1.92, 0, g); bas.scale.set(.92, 1.36, .95);
    for (const k of [-1, 1]) { const kol = ekle(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.19, 1.6, 0], [.3, 1.25, .02], [.29, .85, .08], [.27, .62, .12]].map(([x, y, z]) => new THREE.Vector3(k * x, y, z))), 20, .034, 8), M.kara, 0, 0, 0, g); kol.castShadow = golge; for (let i = 0; i < 4; i++) { const p = ekle(new THREE.CapsuleGeometry(.008, .15, 4, 6), M.kara, k * (.245 + i * .017), .53, .13, g); p.rotation.z = k * (i - 1.5) * .09; } }
    const yg = new THREE.PlaneGeometry(.215, .305, 12, 12), p = yg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -4.5 * p.getX(i) ** 2 - 1.2 * p.getY(i) ** 2); yg.computeVertexNormals();
    g.yuz = ekle(yg, std({ map: D.doku(D.yuz), transparent: true, alphaTest: .3, roughness: .8 }), 0, 1.925, .125, g); g.yuz.castShadow = false;
    return g;
  }
  const adam = golgeAdam(); adam.visible = false; sahne.add(adam);

  /* ---------- Kurallar panosu ---------- */
  {
    const g = grup(EN - .02, 1.58, -31.2, -PI / 2);
    kutu(1.7, 1.12, .035, M.ahsap, 0, 0, 0, g); for (const k of [-1, 1]) { kutu(1.8, .07, .06, M.kasa, 0, k * .57, .01, g); kutu(.07, 1.2, .06, M.kasa, k * .87, 0, .01, g); }
    [[-.55, .2, .1], [-.13, .24, -.06], [.34, .18, .05], [.63, -.1, -.14], [-.5, -.27, -.08], [.05, -.24, .07]].forEach(([x, y, a], i) => { const m = ekle(new THREE.PlaneGeometry(.33, .44, 6, 6), std({ map: D.doku(D.kagit(i)), side: 2 }), x, y, .03 + i * .003, g); m.rotation.z = a; const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, max(0, -p.getY(j) - .08) ** 2 * 1.1); ekle(new THREE.SphereGeometry(.009, 10, 8), M.demir, x - sin(a) * .19, y + cos(a) * .19, .042 + i * .003, g); });
  }

  /* ---------- Albüm duvarı ---------- */
  const resimYukle = new THREE.TextureLoader(), afisler = [...document.querySelectorAll('#fotolar img')].map(i => i.src);
  [[0, 1.66, .7, .95], [.93, 1.72, .54, .74], [-.9, 1.74, .52, .7], [1.72, 1.62, .5, .68], [-1.62, 1.6, .5, .68]].forEach(([x, y, w, h], i) => {
    const ic = std({ color: '#1a1410', roughness: .38 });
    const c = cerceve(w, h, ic, i % 2 ? M.ahsap : M.yaldiz, .05); c.position.set(-EN + .005, y, -37.3 - x); c.rotation.set(0, PI / 2, (r() - .5) * .09, 'YXZ'); sahne.add(c);
    if (afisler[i]) resimYukle.load(afisler[i], t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = t.image.width / t.image.height, k = w / h; // çerçeveye kırparak sığdır
      o > k ? (t.repeat.x = k / o, t.offset.x = (1 - k / o) / 2) : (t.repeat.y = o / k, t.offset.y = (1 - o / k) / 2);
      // Afişler koyu renkli; karanlıkta okunsun diye hafifçe kendinden aydınlık
      ic.map = ic.emissiveMap = t; ic.color.set('#ffffff'); ic.emissive.set('#ffffff'); ic.emissiveIntensity = .55; ic.needsUpdate = true;
    });
  });

  /* ---------- Hakkımızda: geri giden saat ---------- */
  const saat = grup(EN - .23, 0, -49.2, -PI / 2);
  kutu(.56, .5, .36, M.ahsap, 0, .25, 0, saat); kutu(.4, 1.02, .28, M.ahsap, 0, 1.0, 0, saat); kutu(.56, .56, .36, M.ahsap, 0, 1.78, 0, saat);
  kutu(.64, .06, .42, M.kasa, 0, 2.08, 0, saat); kutu(.62, .06, .4, M.kasa, 0, .5, 0, saat); kutu(.46, .05, .32, M.kasa, 0, 1.49, 0, saat); kutu(.27, .84, .01, M.kara, 0, 1.0, .141, saat);
  ekle(new THREE.CircleGeometry(.215, 48), std({ map: D.doku(D.saatYuz), roughness: .5 }), 0, 1.78, .184, saat); ekle(new THREE.TorusGeometry(.222, .014, 12, 48), M.pirinc, 0, 1.78, .186, saat);
  const ibre = (u, k) => { const g = grup(0, 1.78, .19, 0, saat); kutu(k, u, .004, M.kara, 0, u / 2 - .02, 0, g); return g; };
  const akrep = ibre(.13, .016), yelkovan = ibre(.19, .01);
  const sarkac = grup(0, 1.4, .155, 0, saat); kutu(.009, .62, .005, M.pirinc, 0, -.31, 0, sarkac); silindir(.062, .062, .014, M.pirinc, 0, -.64, 0, sarkac, 32).rotation.x = PI / 2;

  /* ---------- Dolap: hattın ucu ---------- */
  const dolap = grup(0, 0, DOLAP), DW = 1.9, DH = 2.35, DD = .62;
  for (const k of [-1, 1]) { kutu(.06, DH, DD, M.ahsap, k * (DW / 2 - .03), DH / 2 + .1, -DD / 2, dolap); kutu(.12, .12, .12, M.kasa, k * (DW / 2 - .08), .06, -.08, dolap); }
  kutu(DW, .06, DD, M.ahsap, 0, .13, -DD / 2, dolap); kutu(DW, .06, DD, M.ahsap, 0, DH + .08, -DD / 2, dolap); kutu(DW, DH, .03, std({ map: M.ahsap.map, color: '#6b3a34' }), 0, DH / 2 + .1, -DD + .02, dolap);
  kutu(DW + .16, .08, DD + .1, M.kasa, 0, DH + .14, -DD / 2, dolap); kutu(DW + .06, .1, DD + .04, M.kasa, 0, DH + .22, -DD / 2, dolap);
  silindir(.014, .014, DW - .1, M.pirinc, 0, 2.05, -.36, dolap, 12).rotation.z = PI / 2;
  for (const x of [-.72, -.5, -.3, .5, .7]) { const b = 1 + r() * .35, m = ekle(new THREE.LatheGeometry([[.17, 0], [.15, b * .5], [.12, b * .85], [.045, b], [.01, b + .05]].map(p => new THREE.Vector2(...p)), 14), M.kumas, x, 2.02 - b, -.38, dolap); m.scale.x = .55; m.rotation.y = r(); }
  const kanatlar = [-1, 1].map(k => {
    const g = grup(k * (DW / 2 - .01), .16, .01, 0, dolap), w = DW / 2 - .015, h = DH - .1;
    kutu(w, h, .04, M.ahsap, -k * w / 2, h / 2, 0, g);
    for (const [y, b] of [[.45, .62], [1.5, 1.3]]) { kutu(w - .2, b, .014, M.kasa, -k * w / 2, y, .024, g); kutu(w - .32, b - .12, .022, M.ahsap, -k * w / 2, y, .03, g); }
    ekle(new THREE.SphereGeometry(.024, 16, 12), M.pirinc, -k * (w - .07), 1.05, .05, g); return { g, k };
  });
  const ikinciAhize = ahize.clone(); ikinciAhize.position.set(0, 1.27, DOLAP - .02); ikinciAhize.rotation.set(0, 0, PI / 2); ikinciAhize.scale.setScalar(2.2); sahne.add(ikinciAhize);
  let dolapA = 0;

  /* ---------- Toz ---------- */
  const TN = dokunmatik ? 140 : 320, tozP = new Float32Array(TN * 3), tozF = Array.from({ length: TN }, () => [r() * 2.4 - 1.2, r() * 2.7, r() * 7, r() * 6]);
  const tozG = new THREE.BufferGeometry(); tozG.setAttribute('position', new THREE.BufferAttribute(tozP, 3));
  const toz = new THREE.Points(tozG, new THREE.PointsMaterial({ size: .011, color: '#e8d6bd', transparent: true, opacity: .34, depthWrite: false, map: D.doku(D.tuval(32, 32, g => { const k = g.createRadialGradient(16, 16, 0, 16, 16, 16); k.addColorStop(0, '#fff'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 32, 32); })) })); toz.frustumCulled = false; sahne.add(toz);

  /* ---------- Duraklar: her bölüm için kamera ---------- */
  // p: kamera, h: baktığı nokta, y: yazının yanı (-1 sol, 1 sağ), a: görüş açısı
  const KAM = {
    giris: { p: [.36, 1.34, 2.98], h: [1.0, .93, 1.9], y: -1, a: 40, m: { p: [.5, 1.36, 3.05], a: 50 } },
    hikaye: { p: [-.62, 1.55, -7.0], h: [EN, 1.6, -8.7], y: -1 },
    seviyeler: { p: [.72, 1.5, -13.3], h: [-EN, 1.2, -15], y: 1 },
    'seviye-2': { p: [-.72, 1.5, -18.3], h: [EN, 1.2, -20], y: -1 },
    'seviye-3': { p: [.72, 1.5, -23.3], h: [-EN, 1.2, -25], y: 1 },
    kurallar: { p: [-.62, 1.55, -29.4], h: [EN, 1.52, -31.2], y: -1 },
    album: { p: [.75, 1.55, -35.5], h: [-EN, 1.55, -37.3], y: 1 },
    sss: { p: [.1, 1.5, -42.6], h: [0, 1.35, -52], y: -1, a: 50 },
    hakkinda: { p: [-.6, 1.5, -47.2], h: [EN - .2, 1.25, -49.2], y: -1 },
    rezervasyon: { p: [0, 1.5, -56.3], h: [0, 1.25, DOLAP], y: -1, a: 52 }
  };
  const bolumler = [...document.querySelectorAll('.durak')], N = bolumler.length;
  const K = bolumler.map(b => KAM[b.id]);
  let sinirlar = [], G = 1, Y = 1, dar = false;
  function boyutla(zorla) {
    // Telefonda adres çubuğu gizlenince yükseklik az oynar; tuvali her seferinde yeniden kurma
    if (zorla === true || !dokunmatik || innerWidth !== G || abs(innerHeight - Y) > 140) {
      G = innerWidth; Y = innerHeight; dar = G < 760;
      cizer.setPixelRatio(min(devicePixelRatio, dokunmatik ? 1.5 : 1.75) * kalite); cizer.setSize(G, Y, false); kamera.aspect = G / Y;
    }
    const h = innerHeight; sinirlar = bolumler.map(b => { const u = b.offsetTop, a = u + h / 2; return [a, max(a, u + b.offsetHeight - h / 2)]; });
  }
  function konum() { // kaydırma -> hangi durak, ne kadar yol
    const t = scrollY + innerHeight / 2; if (t <= sinirlar[0][1]) return 0;
    for (let i = 0; i < N - 1; i++) { if (t <= sinirlar[i][1]) return i; if (t < sinirlar[i + 1][0]) return i + (t - sinirlar[i][1]) / (sinirlar[i + 1][0] - sinirlar[i][1]); }
    return N - 1;
  }
  const cam = i => { const k = K[i], p = dar && k.m ? k.m.p : k.p, dx = k.h[0] - p[0], dy = k.h[1] - p[1], dz = k.h[2] - p[2]; return { p, yaw: Math.atan2(-dx, -dz), pit: Math.atan2(dy, Math.hypot(dx, dz)), a: (dar ? k.m?.a ?? 66 : k.a ?? 56), y: k.y }; };

  /* ---------- Etkileşim ---------- */
  const fare = { x: 0, y: 0, hx: 0, hy: 0 }; let fareZaman = -9;
  addEventListener('pointermove', e => { fare.hx = e.clientX / G * 2 - 1; fare.hy = 1 - e.clientY / Y * 2; fareZaman = saatT; }, { passive: true });
  let otomatik = false, cevap = 0, israr = 0, korku = false, adamEvre = 0, adamT = 0, karart = 0, sars = 0;
  function yuru(el, sure = 2600) {
    const hedef = el.offsetTop, bas = scrollY; if (sakin) { scrollTo(0, hedef); return; }
    let t0, dur = false; const kes = () => { dur = true; otomatik = false; }; otomatik = true;
    for (const o of ['wheel', 'touchstart', 'keydown']) addEventListener(o, kes, { once: true, passive: true });
    requestAnimationFrame(function a(t) { t0 ??= t; if (dur) return; const k = sinirla((t - t0) / sure); scrollTo(0, kar(bas, hedef, k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); if (k < 1) requestAnimationFrame(a); else setTimeout(() => { otomatik = false; }, 1500); });
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = document.getElementById(a.hash.slice(1)); if (!h) return; e.preventDefault(); history.replaceState(null, '', a.hash); const uz = abs(h.offsetTop - scrollY) / Y; yuru(h, min(4200, 900 + uz * 260)); h.tabIndex = -1; h.focus({ preventScroll: true }); });
  dugmeler({ yuru, cevapla() { cevap = cevap || .001; korku = !sakin; ses.ahize(); setTimeout(() => ses.fisilti(), 700); }, israr() { israr = 1; } });
  const isin = new THREE.Raycaster();
  $('#sahne').addEventListener('click', e => { if (p > .3 || cevap) return; isin.setFromCamera(new THREE.Vector2(e.clientX / G * 2 - 1, 1 - e.clientY / Y * 2), kamera); if (isin.intersectObject(tel, true).length) $('#cevap').click(); });

  /* ---------- Döngü ---------- */
  let kalite = 1, p = 0, saatT = 0, once = 0, yurunen = 0, zilT = 0, yavas = 0, sonX = 0, sonZ = 0;
  boyutla(true); p = konum();
  addEventListener('resize', () => boyutla()); new ResizeObserver(() => boyutla()).observe(document.querySelector('main'));
  document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => boyutla()));
  const v = new THREE.Vector3();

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
    const ileri = 1 - yumusak(0, .42, f) + yumusak(.58, 1, f), taraf = f < .5 ? A : B, salla = sakin ? 0 : 1;
    sars = max(0, sars - dt * 1.5);
    kamera.position.set(x + sin(yurunen * PI / .78) * .018 * orta * salla, y + abs(sin(yurunen * PI / .78 / 1)) * -.03 * orta * salla + sin(t * .9) * .006 * salla, z);
    kamera.rotation.set(taraf.pit * ileri - .05 * (1 - ileri) + fare.y * .035 + (Math.random() - .5) * sars * .05, taraf.yaw * ileri - fare.x * .07 + (Math.random() - .5) * sars * .05, sin(yurunen * PI / .78) * .006 * orta * salla);
    kamera.fov = kar(A.a, B.a, e) + orta * 5; kamera.updateProjectionMatrix();
    const kay = kar(A.y, B.y, e) * (1 - orta * .9); // konu, yazının karşı tarafında dursun
    dar ? kamera.setViewOffset(G, Y, 0, Y * .2 * (1 - orta * .8), G, Y) : kamera.setViewOffset(G, Y, G * .19 * kay, 0, G, Y);

    /* fener imleci izler, dokunmatikte hafifçe gezinir */
    const bos = t - fareZaman > 4, fx = bos || dokunmatik ? (dar ? 0 : -kay * .38) + sin(t * .5) * .1 : fare.x, fy = bos || dokunmatik ? (dar ? .4 : 0) + sin(t * .37) * .08 : fare.y;
    kamera.updateMatrixWorld(); v.set(sinirla(fx, -.9, .9), sinirla(fy, -.8, .8), .5).unproject(kamera).sub(kamera.position).normalize().multiplyScalar(5).add(kamera.position);
    fener.target.position.lerp(v, sakin ? 1 : 1 - exp(-dt * 7)); fener.target.updateMatrixWorld();

    /* ışıklar */
    karart = max(0, karart - dt); const sonuk = karart > 0 ? .02 : 1;
    fener.intensity = 24 * (karart > 0 ? .04 : 1) * (p < .3 ? .7 + p : 1);
    for (const a of ampuller) {
      // Yavaş titreme: ışığa duyarlı ziyaretçiler için saniyede üçten az
      const n = sin(t * 1.7 + a.faz) + sin(t * 2.9 + a.faz * 2.1) + sin(t * .53 + a.faz * 3);
      const hedef = sakin ? 1 : n > 2.05 ? .18 : .86 + n * .05; a.k += (hedef - a.k) * min(1, dt * 9);
      const g = a.k * a.guc * sonuk; a.cam.color.setRGB(2.6 * g, 1.65 * g, .8 * g); a.son = g;
      a.g.rotation.z = salla * sin(t * 1.1 + a.faz) * .05; a.g.rotation.x = salla * cos(t * .9 + a.faz) * .035; a.u = abs(a.z - (z - 1.2));
    }
    [...ampuller].sort((a, b) => a.u - b.u).slice(0, 3).forEach((a, j) => { const l = isiklar[j]; a.g.updateMatrixWorld(); l.position.set(0, -.68, 0).applyMatrix4(a.g.matrixWorld); l.intensity = 9 * a.son * (1 - yumusak(5, 8, a.u)); });

    /* telefon */
    const calma = !cevap && t % 3.2 < 1.25 && p < .8; if (calma && zilT !== floor(t / 3.2)) { zilT = floor(t / 3.2); ses.zil(); }
    if (cevap && cevap < 1) { cevap = min(1, cevap + dt / 1.5); const k = yumusak(0, 1, cevap); ahize.position.set(ahizeEv.x - .03 * k, ahizeEv.y + .13 * k, ahizeEv.z + .1 * k); ahize.rotation.set(-.9 * k, .25 * k, .5 * k); kordonCiz(); }
    else if (!cevap) { const s = calma && !sakin ? 1 + israr : 0; ahize.rotation.z = sin(t * 95) * .02 * s; ahize.position.y = ahizeEv.y + abs(sin(t * 70)) * .0022 * s; cark.rotation.z = sin(t * 80) * .008 * s; }
    nabizDoku.offset.x = -t * .16 * salla; hatMat.emissiveIntensity = (p < .6 && !cevap ? (calma ? 1.7 : .8) : 1.35);

    /* kapılar ve dolap */
    let kg = 0; kizil.position.set(0, 1, 40);
    kapilar.forEach((k, j) => {
      const d = 2 + j, on = k.a; k.a += (yumusak(d - .42, d - .02, p) - k.a) * min(1, dt * 2.6); if (on < .06 && k.a >= .06) ses.gicirti();
      k.kanat.rotation.y = -k.q * k.a * k.aci; if (k.sallanan) k.sallanan.rotation.set(sin(t * 1.3) * .05, 0, sin(t * .9) * .07);
      if (abs(p - d) < .75) { kg = k.a * [3, 5, 13][j] * (j === 0 ? .9 + sin(t * 6) * .06 : 1); kizil.color.set(['#ff9a4a', '#ff4a20', '#ff1220'][j]); kizil.position.set(k.yan * (EN + (j === 2 ? 1.6 : .8)), j === 2 ? 1.5 : 1.25, k.z - (j === 2 ? .75 : .3)); }
    });
    { const on = dolapA; dolapA += (yumusak(8.55, 9, p) - dolapA) * min(1, dt * 1.5); if (on < .05 && dolapA >= .05) ses.gicirti(.2, 2.4); kanatlar.forEach(({ g, k }) => { g.rotation.y = k * dolapA * (k > 0 ? 1.75 : 1.95); }); ikinciAhize.rotation.x = sin(t * 1.1) * .08 * salla; if (p > 8.4) { kg = 6 * dolapA * (.85 + .15 * sin(t * 2.2)); kizil.color.set('#ff1a26'); kizil.position.set(0, 1.25, DOLAP + .05); } }
    kizil.intensity = kg;

    /* saat geri gider */
    sarkac.rotation.z = sin(t * 2.6) * .13 * (sakin ? 0 : 1); yelkovan.rotation.z = t * .5; akrep.rotation.z = 1 + t * .5 / 12;

    /* gölge adam: SSS'de koridorun ucunda bekler, sonra kaybolur, sonra yakındadır */
    if (adamEvre < 2) { const g = p > 6.35 && p < 7.6; if (g) { adam.visible = true; adam.position.set(.12, 0, -51.2); adam.rotation.y = 0; adamEvre = 1; } else if (adamEvre === 1 && p >= 7.6) { adam.visible = false; karart = sakin ? 0 : .7; ses.fisilti(); adamEvre = 2; } else adam.visible = false; }
    else if (adamEvre === 2 && korku && !otomatik && f > .42 && f < .8 && i === 8) { adamEvre = 3; adamT = 0; karart = .75; }
    else if (adamEvre === 3) {
      adamT += dt;
      if (adamT > .75 && !adam.visible) { adam.visible = true; ses.ciglik(); sars = 1; }
      if (adam.visible) { kamera.getWorldDirection(v); const yk = .78 - yumusak(.75, 1.1, adamT) * .3; adam.position.set(kamera.position.x + v.x * yk, kamera.position.y - 1.94, kamera.position.z + v.z * yk); adam.rotation.set(0, Math.atan2(-v.x, -v.z), sin(adamT * 30) * .025); fener.target.position.set(adam.position.x, kamera.position.y, adam.position.z); fener.intensity = 1.5; }
      if (adamT > 1.65) { adam.visible = false; adam.rotation.z = 0; adamEvre = 4; karart = .5; $('#fisilti').classList.add('goster'); setTimeout(() => $('#fisilti').classList.remove('goster'), 2600); }
    }

    /* toz */
    for (let j = 0; j < TN; j++) { const q = tozF[j]; tozP[j * 3] = q[0] + sin(t * .22 + q[3]) * .12; tozP[j * 3 + 1] = (q[1] + t * .012 + sin(t * .3 + q[3] * 2) * .05) % 2.8; tozP[j * 3 + 2] = z - .3 - ((q[2] + z) % 7 + 7) % 7; }
    tozG.attributes.position.needsUpdate = true;

    cizer.render(sahne, kamera);
    if (!kok.classList.contains('hazir')) kok.classList.add('hazir');
  }
  requestAnimationFrame(kare);
}
