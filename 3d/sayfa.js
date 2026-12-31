/* Sayfa davranışları: menü, albüm, pencereler. 3D olmadan da çalışır. */
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  const menu = $('#menu'), menuAc = $('#menu-ac');
  const menuDurum = acik => { menu.classList.toggle('acik', acik); menuAc.setAttribute('aria-expanded', acik); };
  menuAc.addEventListener('click', () => menuDurum(!menu.classList.contains('acik')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) menuDurum(false); });

  // Albüm: yana kaydırma, büyütme ve açılmayan fotoğraflar
  const fotolar = $('#fotolar'), buyuk = $('#buyuk');
  const kaydir = yon => fotolar.scrollBy({ left: yon * fotolar.clientWidth * .84, behavior: 'smooth' });
  $$('[data-kaydir]').forEach(b => b.addEventListener('click', () => kaydir(+b.dataset.kaydir)));
  fotolar.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); kaydir(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); kaydir(-1); }
  });
  $$('#fotolar img').forEach(img => {
    const b = img.closest('button');
    const yok = () => { b.classList.add('yok'); b.textContent = 'Bu fotoğraf yüklenemedi'; b.disabled = true; };
    if (img.complete && !img.naturalWidth) yok(); else img.addEventListener('error', yok);
    b.addEventListener('click', () => { const g = buyuk.querySelector('img'); g.src = img.src; g.alt = img.alt; buyuk.showModal(); });
  });

  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.kapat')) d.close(); }));

  // Harita yalnızca sayfa kendi adresinde açıkken gömülür
  if (self === top) {
    const m = document.createElement('iframe');
    m.title = 'Karanlık Hat Korku Evi konumu'; m.loading = 'lazy';
    m.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Namık Kemal, 15. Sk. No:1 D:1, 34513 Esenyurt/İstanbul') + '&output=embed';
    $('#harita').append(m);
  }

  // Menüde bulunduğun durağı işaretle
  const linkler = $$('#menu a');
  const izle = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.id.startsWith('seviye') ? 'seviyeler' : e.target.id === 'zalhar' ? 'hikaye' : e.target.id;
    linkler.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -45%' });
  $$('.durak').forEach(d => izle.observe(d));
}
