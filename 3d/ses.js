/* Sesler: hepsi Web Audio ile üretilir. Yalnızca ziyaretçi "Cevap ver" ya da "Ses" düğmesine basınca başlar. */
let ctx, ana, acik = false;
const gurultu = sn => { const b = ctx.createBuffer(1, ctx.sampleRate * sn, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; };
const zarf = (tepe, giris, cikis, hedef = ana, t = ctx.currentTime) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(tepe, t + giris); g.gain.exponentialRampToValueAtTime(.0001, t + giris + cikis); g.connect(hedef); return g; };
const suzgec = (tip, f, q = 1) => { const s = ctx.createBiquadFilter(); s.type = tip; s.frequency.value = f; s.Q.value = q; return s; };

function kur() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  ctx = new AC(); ana = ctx.createGain(); ana.gain.value = 0; ana.connect(ctx.destination);
  // Taş tünelin yankısı: sesler evin içindeymiş gibi duyulur
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.4); }
  const yanki = ctx.createConvolver(), yg = ctx.createGain(), ys = suzgec('lowpass', 2600); yanki.buffer = ir; yg.gain.value = .5; ana.connect(yanki); yanki.connect(ys); ys.connect(yg); yg.connect(ctx.destination);
  // Evin uğultusu
  const ug = ctx.createGain(); ug.gain.value = .16; const alcak = suzgec('lowpass', 170); alcak.connect(ug); ug.connect(ana);
  for (const f of [41, 43.4, 61.7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(alcak); o.start(); }
  const ruzgar = gurultu(4), rs = suzgec('bandpass', 320, 1.4), rg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  ruzgar.loop = true; rg.gain.value = .05; l.frequency.value = .07; lg.gain.value = 170; l.connect(lg); lg.connect(rs.frequency); ruzgar.connect(rs); rs.connect(rg); rg.connect(ana); ruzgar.start(); l.start();
  return true;
}
export const sesAcik = () => acik;
export function sesAyarla(d) {
  if (d && !ctx && !kur()) return false;
  acik = d; if (!ctx) return false;
  if (d) ctx.resume(); ana.gain.setTargetAtTime(d ? .8 : 0, ctx.currentTime, .25); return acik;
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : acik && ctx.resume(); });

export const ses = {
  vur(n = 3) { if (!acik) return; const t = ctx.currentTime; for (let i = 0; i < n; i++) { const a = t + i * .34, o = ctx.createOscillator(), v = gurultu(.2), s = suzgec('lowpass', 210); o.frequency.setValueAtTime(96, a); o.frequency.exponentialRampToValueAtTime(38, a + .22); o.connect(zarf(.95, .004, .32, ana, a)); o.start(a); o.stop(a + .4); v.connect(s); s.connect(zarf(.8, .003, .13, ana, a)); v.start(a); } },
  zincir() { if (!acik) return; const t = ctx.currentTime; for (let i = 0; i < 26; i++) { const a = t + Math.pow(i / 26, .7) * 1.1 + Math.random() * .03; for (const f of [1900, 3170, 4680]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (.8 + Math.random() * .4); o.connect(zarf(.028 * (1 - i / 34), .001, .05 + Math.random() * .06, ana, a)); o.start(a); o.stop(a + .14); } } },
  kalp() { if (!acik) return; const t = ctx.currentTime; for (const k of [0, .24]) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(62, t + k); o.frequency.exponentialRampToValueAtTime(36, t + k + .16); o.connect(zarf(k ? .3 : .45, .012, .2, ana, t + k)); o.start(t + k); o.stop(t + k + .3); } },
  zil() { if (!acik) return; const t = ctx.currentTime; for (let k = 0; k < 20; k++) for (const f of [1180, 1475, 2960]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(zarf(f > 2000 ? .012 : .035, .003, .12, ana, t + k * .05)); o.start(t + k * .05); o.stop(t + k * .05 + .14); } },
  ahize() { if (!acik) return; const n = gurultu(.08), s = suzgec('bandpass', 1900, 2); n.connect(s); s.connect(zarf(.5, .003, .07)); n.start(); },
  adim(k) { if (!acik) return; const n = gurultu(.2), s = suzgec('lowpass', 150 + k * 60); n.connect(s); s.connect(zarf(.6, .008, .15)); n.start(); if (Math.random() < .22) this.gicirti(.05, .5); },
  gicirti(g = .13, sure = 1.7) { if (!acik) return; const t = ctx.currentTime, o = ctx.createOscillator(), s = suzgec('bandpass', 700, 7); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); for (let i = 1; i < 8; i++) o.frequency.linearRampToValueAtTime(60 + Math.random() * 90, t + sure * i / 8); s.frequency.linearRampToValueAtTime(1300, t + sure); o.connect(s); s.connect(zarf(g, sure * .3, sure * .7)); o.start(); o.stop(t + sure + .1); },
  fisilti() { if (!acik) return; const t = ctx.currentTime; for (let i = 0; i < 7; i++) { const n = gurultu(.3), s = suzgec('bandpass', 900 + Math.random() * 2200, 5), a = t + i * .19 + Math.random() * .06; n.connect(s); s.connect(zarf(.16, .05, .16, ana, a)); n.start(a); } },
  ciglik() { if (!acik) return; const t = ctx.currentTime, n = gurultu(1.3), s = suzgec('bandpass', 1500, .7), g = zarf(.75, .02, 1.1); s.frequency.exponentialRampToValueAtTime(260, t + 1.1); n.connect(s); s.connect(g); n.start(); for (const f of [233, 247, 370, 392]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + 1.1); o.connect(s); o.start(); o.stop(t + 1.2); } }
};
