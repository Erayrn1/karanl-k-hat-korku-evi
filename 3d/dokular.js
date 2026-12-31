/* Çizimler: gazeteler, duvardaki kırmızı boya, pano kâğıtları ve telefon kadranı tuvale çizilir.
   Duvar, ahşap ve taş kaplamaları ise doku/ klasöründeki gerçek yüzey fotoğraflarıdır. */
import * as THREE from './three.module.min.js';

// Her açılışta aynı koridor çıksın diye sabit tohumlu rastgele
export const rastgele = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r = rastgele(1987);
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


// Panodaki kâğıtlar
export const kagit = tohum => tuval(256, 340, (g, w, h) => {
  g.fillStyle = ['#b9ab8a', '#a89a7a', '#c4b797'][tohum % 3]; g.fillRect(0, 0, w, h); leke(g, w, h, [70, 42, 14], .75, 5, 7);
  g.fillStyle = '#2a1812'; g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.fillText(['KURAL', 'DİKKAT', 'YASAK'][tohum % 3], w / 2, 48);
  g.strokeStyle = 'rgba(30,18,12,.75)'; g.lineWidth = 2.4;
  for (let y = 84; y < 290; y += 23) { g.beginPath(); const son = ara(150, 226); for (let x = 26; x < son; x += 5) g.lineTo(x, y + ara(-4, 4) * (r() < .12 ? 0 : 1)); g.stroke(); }
  if (tohum % 2) { g.fillStyle = 'rgba(12,7,4,.95)'; g.beginPath(); g.moveTo(w, h); g.lineTo(w, h - ara(60, 120)); for (let i = 0; i < 9; i++) g.lineTo(w - i * 20, h - ara(12, 90 - i * 8)); g.lineTo(w - 180, h); g.fill(); }
});


// Kaba fırça: üst üste binen titrek kıllar
function firca(g, n, kal, renk) {
  g.strokeStyle = renk; g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < kal * 1.1; k++) {
    const o = ara(-.5, .5) * kal; g.globalAlpha = ara(.3, .9); g.lineWidth = ara(1, kal * .28); g.beginPath();
    n.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + o + ara(-1.5, 1.5), y + o * .55 + ara(-1.5, 1.5))); g.stroke();
  }
  g.globalAlpha = 1;
}
const damla = (g, x, y, u, en, renk) => { g.strokeStyle = renk; g.lineWidth = en; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ara(-3, 3), y + u); g.stroke(); };
const asindir = (g, w, h, n, a = .8) => { g.globalCompositeOperation = 'destination-out'; leke(g, w, h, [0, 0, 0], a, n, n, 3.2); g.globalCompositeOperation = 'source-over'; };
const yay = (x, y, rx, ry, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const KAN = '#8e0f14';

// Zalhar'ın işareti: masadaki yıldız ve göz
export const isaret = tuval(1024, 1024, (g, w) => {
  const m = w / 2, uc = Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 7; return [m + Math.cos(a) * 430, m + Math.sin(a) * 430]; });
  for (let i = 0; i < 7; i++) firca(g, [uc[i], uc[(i + 3) % 7]], 24, KAN);
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(m, m, 225, 128, 0, 0, 7); g.fill(); g.restore();
  firca(g, yay(m, m + 105, 235, 225, Math.PI * 1.13, Math.PI * 1.87), 26, KAN); firca(g, yay(m, m - 105, 235, 225, Math.PI * .13, Math.PI * .87), 26, KAN);
  firca(g, yay(m, m, 52, 52, 0, 6.6), 20, KAN); firca(g, [[m - 14, m], [m + 14, m]], 30, KAN);
  for (let i = 0; i < 16; i++) damla(g, ara(130, 894), ara(500, 760), ara(40, 190), ara(2, 7), KAN);
  asindir(g, w, w, 90); asindir(g, w, w, 22, .5);
});
// Duvara yazılmış sayılar
export const sayilar = tuval(512, 900, (g, w, h) => {
  g.font = '700 170px "Segoe Script", "Comic Sans MS", cursive'; g.textAlign = 'center'; g.fillStyle = '#9a8f86';
  ['745', '311', '910', '22', '11'].forEach((t, i) => { g.save(); g.translate(w / 2 + ara(-20, 20), 160 + i * 172); g.rotate(ara(-.09, .09)); g.fillText(t, 0, 0); g.restore(); });
  asindir(g, w, h, 80, .9);
});
export const kapiNo = n => tuval(256, 256, g => {
  const s = { 1: [[[96, 84], [134, 44], [134, 212]], [[92, 212], [176, 212]]], 2: [[...yay(128, 92, 48, 46, Math.PI, Math.PI * 2.15, 14), [82, 208], [182, 208]]], 3: [yay(122, 84, 44, 40, Math.PI * 1.15, Math.PI * 2.5, 16), yay(122, 164, 50, 44, Math.PI * 1.5, Math.PI * 2.85, 16)], 4: [[[140, 44], [76, 150], [188, 150]], [[152, 96], [152, 214]]] }[n];
  s.forEach(k => firca(g, k, 22, '#a5141a')); for (let i = 0; i < 5; i++) damla(g, ara(90, 176), ara(120, 200), ara(16, 50), ara(2, 5), '#a5141a'); asindir(g, 256, 256, 60, .7);
});

// 1987 gazeteleri: köyün ve peribacalarının solgun baskısı
export const gazete = no => tuval(512, 700, (g, w, h) => {
  const kenar = []; for (let i = 0; i <= 24; i++) kenar.push([i / 24 * w, ara(0, 9)]); for (let i = 1; i <= 30; i++) kenar.push([w - ara(0, 9), i / 30 * h]);
  for (let i = 1; i <= 24; i++) kenar.push([w - i / 24 * w, h - ara(0, no % 2 ? 60 : 14)]); for (let i = 1; i < 30; i++) kenar.push([ara(0, 9), h - i / 30 * h]);
  g.beginPath(); kenar.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip();
  g.fillStyle = ['#b7a883', '#a99a76', '#bfb190', '#ad9f80'][no % 4]; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b1510'; g.textAlign = 'center'; g.font = '700 40px Georgia, serif'; g.fillText('KÖY POSTASI', w / 2, 58); g.font = '18px Georgia, serif'; g.fillText('Nevşehir, 1987', w / 2, 86); g.fillRect(24, 96, w - 48, 3);
  const [ust, alt] = [['KARADERE', 'BOŞALTILDI'], ['KÖYLÜLER BİRER', 'BİRER KAYBOLUYOR'], ['BOŞ EVLERDE', 'TELEFON ÇALIYOR'], ['MEZARLIK', 'KAPATILDI']][no % 4];
  for (const [t, y] of [[ust, 146], [alt, 196]]) { let b = 60; do g.font = `700 ${b -= 2}px Georgia, serif`; while (g.measureText(t).width > w - 56); g.fillText(t, w / 2, y); }
  const fy = 222, fh = 210, k = g.createLinearGradient(0, fy, 0, fy + fh); k.addColorStop(0, '#6d6250'); k.addColorStop(1, '#93866a'); g.fillStyle = k; g.fillRect(28, fy, w - 56, fh);
  g.save(); g.beginPath(); g.rect(28, fy, w - 56, fh); g.clip();
  g.fillStyle = '#4a4132'; g.beginPath(); g.moveTo(0, fy + fh); for (let x = 0; x <= w; x += 32) g.lineTo(x, fy + 96 + Math.sin(x * .013 + no * 2) * 34 + ara(-7, 7)); g.lineTo(w, fy + fh); g.fill();
  for (let i = 0; i < 7; i++) { const x = ara(40, w - 40), t = ara(70, 130), e = ara(16, 30); g.fillStyle = '#2e2719'; g.beginPath(); g.moveTo(x - e, fy + fh); g.lineTo(x - e * .35, fy + fh - t); g.lineTo(x - e * .6, fy + fh - t - 6); g.lineTo(x, fy + fh - t - 34); g.lineTo(x + e * .6, fy + fh - t - 6); g.lineTo(x + e * .35, fy + fh - t); g.lineTo(x + e, fy + fh); g.fill(); }
  for (let i = 0; i < 6; i++) { const x = ara(30, w - 80), e = ara(40, 66); g.fillStyle = '#1f190f'; g.fillRect(x, fy + fh - ara(26, 42), e, 50); g.fillStyle = i === 2 ? '#d8c790' : '#0d0a06'; g.fillRect(x + e * .4, fy + fh - 20, 8, 10); }
  g.restore();
  g.fillStyle = 'rgba(27,21,16,.72)'; for (let s = 0; s < 3; s++) for (let y = 456; y < h - 26; y += 11) g.fillRect(28 + s * 156, y, (y - 456) % 77 > 64 ? ara(40, 110) : 142 - ara(0, 5), 4.4);
  leke(g, w, h, [66, 38, 12], .8, 5, 7); leke(g, w, h, [20, 12, 6], .5, 40, 54, 3);
  g.strokeStyle = 'rgba(40,28,14,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 2 + 4); g.lineTo(w, h / 2 - 3); g.moveTo(w / 2 + 5, 0); g.lineTo(w / 2 - 4, h); g.stroke();
  if (no % 4 === 2) firca(g, yay(w / 2, 176, 224, 66, .3, 6.9), 9, KAN);
});

// Yumuşak ışık halesi ve sis
export const hale = tuval(128, 128, g => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.2, 'rgba(255,255,255,.42)'); k.addColorStop(.5, 'rgba(255,255,255,.1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
export const sis = tuval(256, 256, (g, w) => { leke(g, w, w, [255, 255, 255], .8, 5, 5, 1); leke(g, w, w, [255, 255, 255], .4, 13, 13, 1); g.globalCompositeOperation = 'destination-in'; const k = g.createRadialGradient(128, 128, 10, 128, 128, 126); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); });
// Fener camındaki halkalar
export const fenerCami = tuval(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); const k = g.createRadialGradient(128, 128, 0, 128, 128, 126); [[0, 255], [.18, 236], [.26, 190], [.34, 226], [.5, 176], [.6, 150], [.66, 168], [.8, 84], [1, 0]].forEach(([d, v]) => k.addColorStop(d, `rgb(${v},${v},${v})`)); g.fillStyle = k; g.fillRect(0, 0, w, w); });
// Telefondaki toz ve parmak izleri (pürüzlülük haritası)
export const tozlu = tuval(256, 256, (g, w) => { g.fillStyle = '#383838'; g.fillRect(0, 0, w, w); leke(g, w, w, [210, 210, 210], .75, 7, 7, 2.4); leke(g, w, w, [190, 190, 190], .5, 90, 90, 3); });
