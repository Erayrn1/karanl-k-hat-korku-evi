/* Görüntü işleme: ışıkların taşması, film greni, köşe kararması ve hafif renk kayması */
import * as THREE from './three.module.min.js';

const DIKEY = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function islemeKur(cizer, { hafif, sakin }) {
  if (!cizer.extensions.has('EXT_color_buffer_float') && !cizer.extensions.has('EXT_color_buffer_half_float')) return null;
  const hedef = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const ana = hedef({ depthBuffer: true, samples: hafif ? 0 : 4 });
  const kat = (hafif ? [6, 14] : [4, 8, 18]).map(b => ({ b, x: hedef(), y: hedef() }));
  const mat = (kod, d) => new THREE.ShaderMaterial({ vertexShader: DIKEY, fragmentShader: 'varying vec2 u;' + kod, uniforms: Object.fromEntries(Object.entries(d).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false });

  const suz = mat(`uniform sampler2D t; uniform vec2 p; uniform float esik;
    void main(){ vec3 c = (texture2D(t, u + p * vec2(1., .5)).rgb + texture2D(t, u + p * vec2(-1., -.5)).rgb + texture2D(t, u + p * vec2(.5, -1.)).rgb + texture2D(t, u + p * vec2(-.5, 1.)).rgb) * .25;
      c = min(c, vec3(9.)); float e = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(esik, esik + .9, e), 1.); }`, { t: null, p: new THREE.Vector2(), esik: .55 });
  const bula = mat(`uniform sampler2D t; uniform vec2 y;
    void main(){ vec3 c = texture2D(t, u).rgb * .2270; c += (texture2D(t, u + y * 1.385).rgb + texture2D(t, u - y * 1.385).rgb) * .3162; c += (texture2D(t, u + y * 3.231).rgb + texture2D(t, u - y * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`, { t: null, y: new THREE.Vector2() });
  const son = mat(`uniform sampler2D t, a, b, c; uniform float zaman, gren; uniform vec3 pay;
    float rast(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec2 d = u - .5; float k = dot(d, d); vec2 s = d * k * .014;
      vec3 r = vec3(texture2D(t, u + s).r, texture2D(t, u).g, texture2D(t, u - s).b);
      r += texture2D(a, u).rgb * pay.x + texture2D(b, u).rgb * pay.y + texture2D(c, u).rgb * pay.z;
      r *= mix(1., .42, smoothstep(.08, .5, k));
      gl_FragColor = vec4(r, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float l = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
      gl_FragColor.rgb += (rast(gl_FragCoord.xy + fract(zaman) * 917.) - .5) * gren * (.35 + sqrt(l));
    }`, { t: null, a: null, b: null, c: null, zaman: 0, gren: hafif ? .07 : .085, pay: hafif ? new THREE.Vector3(.5, .55, 0) : new THREE.Vector3(.4, .4, .42) });

  const kare = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), oda = new THREE.Scene(), goz = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); kare.frustumCulled = false; oda.add(kare);
  const gec = (m, nereye) => { kare.material = m; cizer.setRenderTarget(nereye); cizer.render(oda, goz); };
  const boy = new THREE.Vector2();
  return {
    hedef: ana,
    boyutla() { cizer.getDrawingBufferSize(boy); ana.setSize(boy.x, boy.y); for (const k of kat) for (const h of [k.x, k.y]) h.setSize(Math.max(2, Math.round(boy.x / k.b)), Math.max(2, Math.round(boy.y / k.b))); },
    ciz(sahne, kamera, zaman) {
      cizer.setRenderTarget(ana); cizer.render(sahne, kamera);
      let once = ana.texture;
      kat.forEach((k, i) => {
        suz.uniforms.t.value = once; suz.uniforms.esik.value = i ? -1 : .55; suz.uniforms.p.value.set(1.5 / k.x.width / (i ? 2 : 1), 1.5 / k.x.height / (i ? 2 : 1)); gec(suz, k.x);
        bula.uniforms.t.value = k.x.texture; bula.uniforms.y.value.set(1 / k.x.width, 0); gec(bula, k.y);
        bula.uniforms.t.value = k.y.texture; bula.uniforms.y.value.set(0, 1 / k.x.height); gec(bula, k.x); once = k.x.texture;
      });
      son.uniforms.t.value = ana.texture; son.uniforms.a.value = kat[0].x.texture; son.uniforms.b.value = kat[1].x.texture; son.uniforms.c.value = (kat[2] || kat[1]).x.texture; son.uniforms.zaman.value = sakin ? 0 : zaman;
      gec(son, null);
    }
  };
}
