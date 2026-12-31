/* Dokular: hepsi tuvale kodla çizilir, dışarıdan resim yüklenmez. */
import * as THREE from './three.module.min.js';

// Her açılışta aynı koridor çıksın diye sabit tohumlu rastgele
export const rastgele = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r = rastgele(1940);
const ara = (a, b) => a + r() * (b - a);

export function tuval(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h); return c;
}
export function doku(c, tekrar = false, renk = true) {
  const t = new THREE.CanvasTexture(c);
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (renk) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}

// Döşenebilir lekeler (rutubet, kir)
function leke(g, w, h, rgb, alfa, nx, ny = nx, us = 1.6) {
  const c = tuval(nx + 1, ny + 1, k => {
    const d = k.createImageData(nx + 1, ny + 1);
    const v = Array.from({ length: nx * ny }, () => Math.pow(r(), us));
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
      const i = (y * (nx + 1) + x) * 4;
      d.data[i] = rgb[0]; d.data[i + 1] = rgb[1]; d.data[i + 2] = rgb[2];
      d.data[i + 3] = 255 * alfa * v[(y % ny) * nx + x % nx];
    }
    k.putImageData(d, 0, 0);
  });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, .5, .5, nx, ny, 0, 0, w, h);
}

function ahsap(g, x, y, w, h, taban, dikey = true, yogun = 1) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = taban; g.fillRect(x, y, w, h);
  const en = dikey ? w : h, boy = dikey ? h : w, n = en * .55 * yogun;
  for (let i = 0; i < n; i++) {
    const p = ara(0, en), dalga = ara(1, 5), faz = ara(0, 6);
    g.strokeStyle = r() < .6 ? `rgba(8,4,2,${ara(.05, .28)})` : `rgba(210,160,110,${ara(.02, .09)})`;
    g.lineWidth = ara(.5, 2.2); g.beginPath();
    for (let s = 0; s <= 10; s++) {
      const a = boy * s / 10, b = p + Math.sin(s * .8 + faz) * dalga;
      dikey ? g.lineTo(x + b, y + a) : g.lineTo(x + a, y + b);
    }
    g.stroke();
  }
  g.restore();
}

function yaprak(g, x0, y0, ax, ay, x1, y1, bx, by) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(ax, ay, x1, y1); g.quadraticCurveTo(bx, by, x0, y0); g.fill(); }
function motif(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  yaprak(g, 0, .5, .2, .05, 0, -.5, -.2, .05);
  for (const k of [1, -1]) {
    g.save(); g.scale(k, 1);
    yaprak(g, .02, .42, .34, .46, .4, .06, .14, .2);
    yaprak(g, .04, .16, .34, .14, .34, -.24, .1, -.06);
    yaprak(g, .03, -.14, .24, -.18, .2, -.46, .05, -.3);
    for (const [cx, cy, cr] of [[.42, .02, .035], [.35, -.29, .03], [.2, -.51, .025]]) { g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill(); }
    g.restore();
  }
  g.restore();
}

// Yırtık kâğıt parçası: altından sıva görünür
function yirtik(g, x, y, w, h) {
  const n = 90, p = [], f = [ara(0, 6), ara(0, 6), ara(0, 6)];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = .82 + .16 * Math.sin(a * 2 + f[0]) + .1 * Math.sin(a * 5 + f[1]) + .05 * Math.sin(a * 11 + f[2]) + ara(-.035, .035); p.push([x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]); }
  const yol = (dx = 0, dy = 0) => { g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a + dx, b + dy) : g.moveTo(a + dx, b + dy)); g.closePath(); };
  yol(); g.fillStyle = '#5d564a'; g.fill();
  g.save(); yol(); g.clip();
  leke(g, g.canvas.width, g.canvas.height, [16, 12, 9], .95, 60, 40);
  for (let k = 9; k > 0; k--) { g.strokeStyle = `rgba(6,5,4,.16)`; g.lineWidth = k * 5; yol(3, 5); g.stroke(); }
  g.strokeStyle = 'rgba(10,8,6,.75)'; g.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) { let a = x + ara(-w, w), b = y - h; g.beginPath(); g.moveTo(a, b); while (b < y + h) { a += ara(-16, 16); b += ara(8, 26); g.lineTo(a, b); } g.stroke(); }
  g.restore();
  // Yalnız alt kenarda kıvrılan kâğıt ışık alır
  g.strokeStyle = 'rgba(140,136,112,.5)'; g.lineWidth = 2; g.beginPath(); p.slice(4, 42).forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
}

// 4 m x 1,95 m duvar kâğıdı
export const duvarKagidi = tuval(2048, 1000, (g, w, h) => {
  g.fillStyle = '#4b5445'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#434c3f' : '#535c4b'; g.fillRect(i * 128, 0, 128, h); g.fillStyle = '#2f352b'; g.fillRect(i * 128 - 2, 0, 3, h); }
  g.fillStyle = 'rgba(150,146,104,.62)';
  for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) motif(g, i * 128 + 64, j * 170 + (i % 2 ? 85 : 0) + 15, 104);
  leke(g, w, h, [20, 17, 9], .85, 9, 5); leke(g, w, h, [58, 40, 16], .6, 26, 14, 2.4); leke(g, w, h, [8, 7, 5], .5, 120, 60);
  for (let i = 0; i < 46; i++) { // yukarıdan süzülen rutubet
    const x = ara(0, w), b = ara(120, h), en = ara(6, 40), k = g.createLinearGradient(0, 0, 0, b);
    k.addColorStop(0, `rgba(18,12,5,${ara(.25, .6)})`); k.addColorStop(1, 'rgba(18,12,5,0)'); g.fillStyle = k; g.fillRect(x, 0, en, b);
  }
  yirtik(g, 420, 190, 130, 150); yirtik(g, 1330, 660, 190, 120); yirtik(g, 1800, 120, 90, 110); yirtik(g, 820, 860, 80, 90);
});

// 4 m x 0,95 m lambri; kabartma haritası ayrı
const lambriCiz = kabartma => (g, w, h) => {
  kabartma ? (g.fillStyle = '#999', g.fillRect(0, 0, w, h)) : ahsap(g, 0, 0, w, h, '#33211a');
  for (let i = 0; i < 6; i++) {
    const x = i * w / 6 + 44, y = 60, pw = w / 6 - 88, ph = h - 130;
    if (kabartma) {
      for (let k = 0; k < 22; k++) { g.fillStyle = `hsl(0 0% ${60 - k * 2.2}%)`; g.fillRect(x + k, y + k, pw - 2 * k, ph - 2 * k); }
      for (let k = 0; k < 22; k++) { g.fillStyle = `hsl(0 0% ${12 + k * 2}%)`; g.fillRect(x + 40 + k, y + 40 + k, pw - 80 - 2 * k, ph - 80 - 2 * k); }
    } else {
      ahsap(g, x, y, pw, ph, '#2b1b15');
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y, pw, 9); g.fillRect(x, y, 9, ph);
      g.fillStyle = 'rgba(220,170,120,.16)'; g.fillRect(x, y + ph - 6, pw, 6); g.fillRect(x + pw - 6, y, 6, ph);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 7; g.strokeRect(x + 40, y + 40, pw - 80, ph - 80);
    }
  }
  if (!kabartma) { leke(g, w, h, [5, 3, 2], .8, 14, 5); leke(g, w, h, [96, 84, 66], .22, 70, 20, 3); }
};
export const lambri = tuval(2048, 486, lambriCiz(false));
export const lambriKabartma = tuval(2048, 486, lambriCiz(true));

// 2,7 m x 4 m döşeme
export const doseme = tuval(1024, 1536, (g, w, h) => {
  const n = 13, en = w / n;
  for (let i = 0; i < n; i++) {
    const ek = ara(.1, .9) * h, ton = () => `hsl(${ara(16, 24)} ${ara(26, 36)}% ${ara(13, 20)}%)`;
    ahsap(g, i * en, 0, en, ek, ton()); ahsap(g, i * en, ek, en, h - ek, ton());
    g.fillStyle = '#050302'; g.fillRect(i * en - 2, 0, 4, h); g.fillRect(i * en, ek - 2, en, 4);
    for (const y of [ek - 16, ek + 16]) for (const x of [16, en - 16]) { g.beginPath(); g.arc(i * en + x, y, 3, 0, 7); g.fill(); }
  }
  leke(g, w, h, [4, 3, 2], .85, 7, 10); leke(g, w, h, [110, 98, 80], .2, 60, 90, 3);
  g.strokeStyle = 'rgba(190,160,130,.14)';
  for (let i = 0; i < 40; i++) { g.lineWidth = ara(.5, 1.6); const x = ara(0, w), y = ara(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ara(-60, 60), y + ara(20, 160)); g.stroke(); }
});

export const tavan = tuval(512, 768, (g, w, h) => {
  g.fillStyle = '#5a5448'; g.fillRect(0, 0, w, h);
  leke(g, w, h, [22, 16, 8], .95, 5, 7); leke(g, w, h, [70, 46, 16], .6, 12, 16, 2.6); leke(g, w, h, [5, 4, 3], .5, 70, 100);
});

export const koyuAhsap = tuval(512, 1024, (g, w, h) => { ahsap(g, 0, 0, w, h, '#3b241a'); leke(g, w, h, [4, 2, 1], .7, 5, 9); });
export const siva = tuval(512, 512, (g, w, h) => { g.fillStyle = '#6a6156'; g.fillRect(0, 0, w, h); leke(g, w, h, [14, 10, 7], .95, 6); leke(g, w, h, [5, 4, 3], .6, 50); });

// Telefon kadranı: numaralar 1'den 0'a
export const KADRAN = Array.from({ length: 10 }, (_, i) => (62 + i * 28) * Math.PI / 180);
export const kadran = tuval(512, 512, (g, w) => {
  const m = w / 2; g.fillStyle = '#d9cdb0'; g.beginPath(); g.arc(m, m, m, 0, 7); g.fill();
  leke(g, w, w, [80, 50, 20], .5, 8); g.fillStyle = '#17100c'; g.font = '700 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  KADRAN.forEach((a, i) => g.fillText(String((i + 1) % 10), m + Math.cos(a) * m * .75, m - Math.sin(a) * m * .75 + 3));
});
export const kadranEtiket = tuval(256, 256, (g, w) => {
  g.fillStyle = '#b30d1f'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  g.fillStyle = '#f5e9da'; g.font = '700 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAT', 128, 134);
});

// İki kardeşin portresi: yüzleri kazınmış
export const portre = tuval(640, 820, (g, w, h) => {
  const z = g.createRadialGradient(w / 2, h * .4, 40, w / 2, h * .45, h * .7);
  z.addColorStop(0, '#8d7a58'); z.addColorStop(.6, '#4a3b28'); z.addColorStop(1, '#17110b'); g.fillStyle = z; g.fillRect(0, 0, w, h);
  const cocuk = (x, y, s, sac, giysi, uzun) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = giysi; g.beginPath(); g.moveTo(-170, 420); g.quadraticCurveTo(-165, 170, -62, 142); g.lineTo(62, 142); g.quadraticCurveTo(165, 170, 170, 420); g.fill();
    if (uzun) { g.fillStyle = sac; g.beginPath(); g.ellipse(0, 45, 108, 138, 0, 0, 7); g.fill(); }
    g.fillStyle = '#a58f6d'; g.fillRect(-30, 90, 60, 66);
    g.fillStyle = '#d6cba9'; g.beginPath(); g.moveTo(-64, 142); g.lineTo(0, 205); g.lineTo(64, 142); g.lineTo(30, 128); g.lineTo(-30, 128); g.fill();
    const y1 = g.createRadialGradient(-20, 0, 10, 0, 20, 110); y1.addColorStop(0, '#cdb78f'); y1.addColorStop(1, '#7d6848');
    g.fillStyle = y1; g.beginPath(); g.ellipse(0, 22, 72, 92, 0, 0, 7); g.fill();
    g.fillStyle = sac; g.beginPath(); g.moveTo(-82, 20); g.quadraticCurveTo(-92, -92, 0, -92); g.quadraticCurveTo(92, -92, 82, 20); g.quadraticCurveTo(66, -38, 10, -40); g.quadraticCurveTo(-58, -36, -82, 20); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 80; i++) { g.strokeStyle = r() < .7 ? `rgba(10,6,4,${ara(.4, .95)})` : 'rgba(196,176,140,.6)'; g.lineWidth = ara(1, 6); const a = ara(0, 6.3), k = ara(10, 74); g.beginPath(); g.moveTo(Math.cos(a) * k, 18 + Math.sin(a) * k); g.lineTo(ara(-66, 66), ara(-46, 84)); g.stroke(); }
    g.restore();
  };
  cocuk(400, 300, 1.08, '#1d130c', '#2b241c', false); cocuk(225, 440, .92, '#2a1a0f', '#5c5140', true);
  leke(g, w, h, [12, 7, 3], .8, 6, 8); leke(g, w, h, [200, 180, 140], .16, 90, 110, 3);
});

// Panodaki kâğıtlar
export const kagit = tohum => tuval(256, 340, (g, w, h) => {
  g.fillStyle = ['#b9ab8a', '#a89a7a', '#c4b797'][tohum % 3]; g.fillRect(0, 0, w, h); leke(g, w, h, [70, 42, 14], .75, 5, 7);
  g.fillStyle = '#2a1812'; g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.fillText(['KURAL', 'DİKKAT', 'YASAK'][tohum % 3], w / 2, 48);
  g.strokeStyle = 'rgba(30,18,12,.75)'; g.lineWidth = 2.4;
  for (let y = 84; y < 290; y += 23) { g.beginPath(); const son = ara(150, 226); for (let x = 26; x < son; x += 5) g.lineTo(x, y + ara(-4, 4) * (r() < .12 ? 0 : 1)); g.stroke(); }
  if (tohum % 2) { g.fillStyle = 'rgba(12,7,4,.95)'; g.beginPath(); g.moveTo(w, h); g.lineTo(w, h - ara(60, 120)); for (let i = 0; i < 9; i++) g.lineTo(w - i * 20, h - ara(12, 90 - i * 8)); g.lineTo(w - 180, h); g.fill(); }
});

// Saat kadranı
export const saatYuz = tuval(512, 512, (g, w) => {
  const m = w / 2; g.fillStyle = '#c9bd9c'; g.fillRect(0, 0, w, w); leke(g, w, w, [66, 40, 14], .75, 7);
  g.fillStyle = '#160e0a'; g.font = '700 46px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * Math.PI / 6; g.save(); g.translate(m + Math.sin(a) * 196, m - Math.cos(a) * 196); g.rotate(a); g.fillText(t, 0, 0); g.restore(); });
  g.lineWidth = 6; g.strokeStyle = '#160e0a'; g.beginPath(); g.arc(m, m, 242, 0, 7); g.stroke();
});

// Yüz: çökmüş gözler, dişler, çatlamış deri, önüne düşen saçlar
export const yuz = tuval(768, 1080, (g, w, h) => {
  g.translate(w / 2, h / 2); g.scale(1.5, 1.5);
  const kafa = () => { g.beginPath(); g.moveTo(0, -340); g.bezierCurveTo(210, -340, 225, -90, 178, 60); g.bezierCurveTo(158, 190, 96, 330, 0, 338); g.bezierCurveTo(-96, 330, -158, 190, -178, 60); g.bezierCurveTo(-225, -90, -210, -340, 0, -340); };
  const t = g.createRadialGradient(-30, -120, 20, 0, 0, 340); t.addColorStop(0, '#a89c88'); t.addColorStop(.5, '#6f6455'); t.addColorStop(1, '#15100d');
  g.save(); kafa(); g.fillStyle = t; g.fill(); g.clip();
  const golge = (x, y, rx, ry, a, koyu = 1, renk = '6,3,2') => { g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry); const k = g.createRadialGradient(0, 0, .1, 0, 0, 1); k.addColorStop(0, `rgba(${renk},${koyu})`); k.addColorStop(.55, `rgba(${renk},${koyu * .85})`); k.addColorStop(1, `rgba(${renk},0)`); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  for (let i = 0; i < 260; i++) golge(ara(-200, 200), ara(-330, 330), ara(6, 46), ara(6, 40), ara(0, 3), ara(.05, .3), r() < .4 ? '70,20,16' : '20,14,10');
  golge(-120, 90, 56, 130, .25, .85); golge(120, 90, 56, 130, -.25, .85); // çökük yanaklar
  golge(-80, -62, 92, 70, .22); golge(80, -62, 92, 70, -.22); golge(-80, -62, 62, 46, .22); golge(80, -62, 62, 46, -.22);
  golge(-14, 44, 15, 24, .3); golge(14, 44, 15, 24, -.3); golge(0, -10, 14, 60, 0, .35);
  golge(0, 176, 118, 112, 0, .9); // ağız
  g.fillStyle = '#050202'; g.beginPath(); g.moveTo(-92, 138); g.bezierCurveTo(-60, 104, 60, 104, 92, 138); g.bezierCurveTo(88, 236, 44, 282, 0, 282); g.bezierCurveTo(-44, 282, -88, 236, -92, 138); g.fill();
  for (let i = 0; i < 11; i++) { // üst ve alt dişler
    const x = -72 + i * 14.4, u = ara(16, 34), a = ara(12, 26), ye = 118 + Math.abs(x) * .16, ya = 274 - Math.abs(x) ** 2 * .011;
    g.fillStyle = `hsl(38 ${ara(20, 34)}% ${ara(30, 50)}%)`;
    g.beginPath(); g.moveTo(x - 6, ye); g.lineTo(x + 6, ye); g.lineTo(x + ara(-3, 3), ye + u); g.fill();
    if (Math.abs(x) < 62) { g.beginPath(); g.moveTo(x - 5, ya); g.lineTo(x + 5, ya); g.lineTo(x + ara(-3, 3), ya - a); g.fill(); }
  }
  g.strokeStyle = 'rgba(18,7,5,.7)';
  for (let i = 0; i < 70; i++) { g.lineWidth = ara(.5, 2); let a = ara(-190, 190), b = ara(-320, 260); g.beginPath(); g.moveTo(a, b); for (let k = 0; k < 6; k++) g.lineTo(a += ara(-14, 14), b += ara(4, 24)); g.stroke(); }
  for (const x of [-78, 78]) { g.fillStyle = '#d9cdb4'; g.beginPath(); g.arc(x, -56, 8, 0, 7); g.fill(); g.fillStyle = '#0a0505'; g.beginPath(); g.arc(x, -55, 3, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { // ıslak saç telleri
    const x = ara(-210, 210), son = Math.abs(x) > 110 ? ara(80, 330) : ara(-250, 40) * (r() < .16 ? 1 : .2) - 120; g.strokeStyle = `rgba(8,5,4,${ara(.6, 1)})`; g.lineWidth = ara(1, 6);
    g.beginPath(); g.moveTo(x * .5, -345); g.quadraticCurveTo(x * 1.12, -240, x + ara(-16, 16), son); g.stroke();
  }
  g.restore();
});
