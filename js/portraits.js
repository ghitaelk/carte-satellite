// Portraits : un homme et une femme réels du pays (actuel) à l'époque choisie sur la frise.
// Données : donnees/portraits.js (Wikidata + Wikimedia Commons), chargées à la première utilisation.
{
  const {esc} = window.Carte;
  let chargement = null;
  const charger = () => chargement ||= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'donnees/portraits.js?v=20261220f';
    s.onload = () => window.PORTRAITS ? ok(window.PORTRAITS) : ko();
    s.onerror = () => { chargement = null; ko(); };
    document.head.appendChild(s);
  });

  // Pays actuel sous un point (pour les entités historiques)
  function dansAnneau(x, y, r) {
    let dedans = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dedans = !dedans;
    }
    return dedans;
  }
  function paysSous(lat, lng) {
    lng = ((lng + 180) % 360 + 360) % 360 - 180;
    for (const f of window.PAYS.features) {
      const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      if (polys.some(p => dansAnneau(lng, lat, p[0]) && !p.slice(1).some(t => dansAnneau(lng, lat, t)))) return f.properties;
    }
    return null;
  }

  // Choix des personnes : adultes à la date voulue, les plus connues d'abord
  function choisir(liste, sexe, y) {
    const l = liste.filter(p => p[0] === sexe);
    if (!l.length) return {gens: []};
    const vivant = p => p[2] <= y - 18 && p[2] >= y - 70 && (p[3] == null || p[3] >= y);
    let gens = l.filter(vivant);
    let proche = false;
    if (!gens.length) {
      // Sinon : les personnes dont l'âge adulte (≈ 35 ans) est le plus proche de la date
      const d = p => Math.abs(p[2] + 35 - y);
      const min = Math.min(...l.map(d));
      if (min > 400) return {gens: [], loin: true};
      gens = l.filter(p => d(p) <= min + 25);
      proche = true;
    }
    return {gens: gens.sort((a, b) => b[5] - a[5]), proche};
  }

  const an = y => y < 1 ? `${Math.max(1, -y)} av. J.-C.` : String(y);
  // Vignette directe sur upload.wikimedia.org (chemin donné par l'empreinte MD5 du nom), sinon redirection Commons
  const secours = f => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=330';
  function img(f, h) {
    const n = f.replace(/ /g, '_'), e = (n.split('.').pop() || '').toLowerCase();
    if (!h) return secours(f);
    const base = `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h}/${encodeURIComponent(n)}/`;
    if (['jpg','jpeg','png','gif','webp'].includes(e)) return base + '330px-' + encodeURIComponent(n);
    if (e === 'svg') return base + '330px-' + encodeURIComponent(n) + '.png';
    if (e === 'tif' || e === 'tiff') return base + 'lossy-page1-330px-' + encodeURIComponent(n) + '.jpg';
    return secours(f);
  }
  const lien = q => 'https://www.wikidata.org/wiki/Special:GoToLinkedPage/frwiki/' + q;

  function carte(p, titre) {
    const [, q, b, d, fichier, , nom, desc, h] = p;
    const vie = d != null ? `${an(b)} – ${an(d)}` : `né${p[0] === 'f' ? 'e' : ''} en ${an(b)}`;
    return `<figure class="pt">
      <div class="pt-t">${esc(titre)}</div>
      <a href="${lien(q)}" target="_blank" rel="noopener"><img src="${img(fichier, h)}" data-secours="${esc(secours(fichier))}" alt="${esc(nom || 'Portrait')}" loading="lazy"></a>
      <figcaption><b>${esc(nom || q)}</b><span>${esc(vie)}</span>${desc ? `<em>${esc(desc)}</em>` : ''}</figcaption></figure>`;
  }
  const vide = (titre, msg) => `<figure class="pt pt-vide"><div class="pt-t">${esc(titre)}</div><p>${esc(msg)}</p></figure>`;

  // Remplit le bloc .portraits d'une fiche
  async function remplir(bloc, iso, nomPays) {
    const y = Math.floor(window.Temps ? window.Temps.date() : new Date().getFullYear());
    bloc.innerHTML = `<div class="pt-h">À quoi ressemblaient les gens · ${esc(nomPays)}, ${esc(an(y))}</div><p class="pt-msg">Chargement des portraits…</p>`;
    let data;
    try { data = await charger(); } catch { bloc.remove(); return; }   // données absentes : pas de bloc portraits
    const liste = data[iso] || [];
    if (!liste.length) { bloc.remove(); return; }   // pays sans données : pas de bloc
    const f = choisir(liste, 'f', y), h = choisir(liste, 'h', y);
    let i = {f: 0, h: 0};
    const msg = r => r.loin || !r.gens.length ? 'Aucun portrait connu pour cette époque.' : '';
    const rendu = () => {
      const cf = f.gens.length ? carte(f.gens[i.f % f.gens.length], 'Une femme') : vide('Une femme', msg(f));
      const ch = h.gens.length ? carte(h.gens[i.h % h.gens.length], 'Un homme') : vide('Un homme', msg(h));
      const note = f.proche || h.proche ? '<p class="pt-note">Pas de portrait exactement à cette date : voici les plus proches dans le temps.</p>' : '';
      const autres = f.gens.length > 1 || h.gens.length > 1 ? '<button type="button" class="pt-autre">Voir d\'autres personnes</button>' : '';
      bloc.innerHTML = `<div class="pt-h">À quoi ressemblaient les gens · ${esc(nomPays)}, ${esc(an(y))}</div>
        <div class="pt-duo">${ch}${cf}</div>${note}
        <p class="pt-src">Personnes réelles et connues, nées ou citoyennes de ce territoire (Wikidata, Wikimedia Commons). ${autres}</p>`;
      bloc.querySelectorAll('img[data-secours]').forEach(im => im.addEventListener('error', () => {
        if (im.src !== im.dataset.secours) im.src = im.dataset.secours; }, {once: true}));
      const b = bloc.querySelector('.pt-autre');
      if (b) b.onclick = ev => { ev.stopPropagation(); i.f++; i.h++; rendu(); };
    };
    rendu();
  }

  window.Portraits = {remplir, paysSous};
}
