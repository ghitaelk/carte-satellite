// Portraits : un homme et une femme réels du pays (actuel) à l'époque choisie sur la frise.
// Données : donnees/portraits.js (Wikidata + Wikimedia Commons), chargées à la première utilisation.
{
  const {esc} = window.Carte;
  let chargement = null;
  const charger = () => chargement ||= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'donnees/portraits.js?v=20261220o';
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

  // ---------- Tenues traditionnelles (Wikimedia Commons, demandé en direct par le navigateur) ----------
  // Catégorie « Traditional clothing of <pays> » et ses sous-catégories (kimono, caftan, dirndl…),
  // une recherche pour les femmes et une pour les hommes ; on garde la photo la plus proche de la date.
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const api = p => fetch(COMMONS + '?' + new URLSearchParams({...p, format: 'json', formatversion: '2', origin: '*'}), {signal: AbortSignal.timeout(15000)})
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const MOTS = {f: 'woman OR women OR girl OR girls OR bride OR femme OR femmes', h: 'man OR men OR boy OR boys OR groom OR homme OR hommes'};
  const FEMME = /\b(women|woman|girls?|female|bride|mother|lady|ladies|femmes?|fille|frau|frauen|mujer(es)?|donna|donne|mulher|kvinna|kobieta)\b/i;
  const HOMME = /\b(men|man|boys?|male|groom|father|gentleman|hommes?|garçon|mann|männer|hombres?|uomo|uomini|homem|mężczyzna)\b/i;
  const OBJET = /\b(dolls?|stamps?|museum|mus[ée]e|mannequins?|coins?|banknotes?|patterns?|embroider\w*|fabrics?|textiles?|shoes?|boots?|jewel\w*|close-?up|detail|sewing|exhibition|exposition|figurines?|statues?|sculptures?|logo|map|carte postale vierge)\b/i;
  const texte = h => (h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const cacheTenues = new Map();

  async function categorie(iso) {
    const noms = (window.NOMS_COMMONS || {})[iso] || [];
    const titres = noms.flatMap(n => [`Category:Traditional clothing of ${n}`, `Category:Traditional clothing of the ${n}`]);
    if (!titres.length) return null;
    const r = await api({action: 'query', prop: 'categoryinfo', titles: titres.join('|')});
    const ok = new Set((r.query?.pages || []).filter(p => !p.missing && (p.categoryinfo?.size || 0) > 0).map(p => p.title));
    return titres.find(t => ok.has(t)) || null;
  }
  async function photos(cat, sexe) {
    const nom = cat.slice(9), p = {action: 'query', generator: 'search', gsrnamespace: '6', gsrlimit: '50',
      gsrsearch: `deepcat:"${nom}" ${MOTS[sexe]} filetype:bitmap -doll -stamp -mannequin`,
      prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '330',
      iiextmetadatafilter: 'DateTimeOriginal|ImageDescription|ObjectName', iiextmetadatalanguage: 'fr'};
    let r = await api(p);
    // Catégorie trop grande pour « deepcat » : on cherche dans la catégorie elle-même
    if (!r.query?.pages?.length) { p.gsrsearch = p.gsrsearch.replace('deepcat:', 'incategory:'); r = await api(p); }
    const autre = sexe === 'f' ? HOMME : FEMME, meme = sexe === 'f' ? FEMME : HOMME;
    return (r.query?.pages || []).map(pg => {
      const ii = pg.imageinfo?.[0]; if (!ii || !ii.thumburl) return null;
      const m = ii.extmetadata || {}, titre = pg.title.slice(5);
      const desc = texte(m.ObjectName?.value) || texte(m.ImageDescription?.value);
      const tout = titre + ' ' + desc;
      if (OBJET.test(tout) || ii.width < 300 || ii.height < 300) return null;
      if (autre.test(tout) && !meme.test(tout)) return null;                 // c'est l'autre sexe
      const an = (texte(m.DateTimeOriginal?.value) + ' ' + titre).match(/\b(18[4-9]\d|19\d\d|20[0-2]\d)\b/);
      return {url: ii.thumburl, page: ii.descriptionurl, an: an ? +an[1] : 0, rang: pg.index || 99,
              portrait: ii.height >= ii.width * 0.9, legende: (desc || titre.replace(/\.[a-z]+$/i, '').replace(/_/g, ' ')).slice(0, 110)};
    }).filter(Boolean);
  }
  function tenues(iso) {
    if (!cacheTenues.has(iso)) cacheTenues.set(iso, (async () => {
      const cat = await categorie(iso); if (!cat) return null;
      const [f, h] = await Promise.all([photos(cat, 'f'), photos(cat, 'h')]);
      return f.length || h.length ? {cat, f, h} : null;
    })().catch(() => { cacheTenues.delete(iso); return null; }));
    return cacheTenues.get(iso);
  }
  // Les photos les plus proches de l'année choisie (date inconnue : après celles qui sont datées)
  const trier = (l, y) => [...l].sort((a, b) => {
    const da = a.an ? Math.abs(a.an - y) : 80, db = b.an ? Math.abs(b.an - y) : 80;
    return (da - db) || (b.portrait - a.portrait) || (a.rang - b.rang);
  });
  function carteTenue(p, titre) {
    return `<figure class="pt">
      <div class="pt-t">${esc(titre)}</div>
      <a href="${esc(p.page)}" target="_blank" rel="noopener"><img src="${esc(p.url)}" alt="${esc(p.legende)}" loading="lazy"></a>
      <figcaption><b>${p.an ? 'Photo de ' + p.an : 'Date inconnue'}</b><em>${esc(p.legende)}</em></figcaption></figure>`;
  }

  // Remplit le bloc .portraits d'une fiche
  // ── Portrait généré par IA (Pollinations, gratuit : 1 image toutes les 45 s par connexion) ──
  let prochainIA = 0;
  function siecle(y) { const c = Math.ceil(Math.abs(y) / 100); return c + (c % 10 === 1 && c !== 11 ? 'st' : c % 10 === 2 && c !== 12 ? 'nd' : c % 10 === 3 && c !== 13 ? 'rd' : 'th') + ' century' + (y < 1 ? ' BC' : ''); }
  function promptIA(pays, y, sexe) {
    const qui = sexe === 'f' ? 'a woman' : 'a man';
    const quand = y >= 1500 ? `in the year ${y}` : `in the ${siecle(y)}`;
    const style = y < 1839 ? 'museum-quality realistic oil painting' : y < 1900 ? 'authentic 19th-century sepia photograph'
      : y < 1965 ? `authentic black and white photograph from ${y}` : `realistic color photograph from ${y}`;
    return `Full-body portrait of ${qui} from ${pays} ${quand}, wearing the traditional clothing of ${pays} as it really was at that time, historically accurate fabrics, colours, jewellery and headwear, everyday setting typical of ${pays}, ${style}, natural light, detailed face, no text`;
  }
  function zoneIA(zone, iso, nomPays, y) {
    if (!Number.isFinite(y)) y = new Date().getFullYear();
    const pays = ((window.NOMS_COMMONS || {})[iso] || [])[0] || nomPays;
    let sexe = 'f', graine = (Math.abs(y) * 31 + iso.charCodeAt(0) * 7 + iso.charCodeAt(1)) % 100000, minuteur = 0;
    const lancer = () => {
      clearTimeout(minuteur);
      if (!zone.isConnected) return;
      const attente = prochainIA - Date.now();
      if (attente > 0) {
        zone.querySelector('.pt-ia-img').innerHTML = `<p class="pt-msg">Le service gratuit fait 1 image toutes les 45 secondes : la prochaine arrive dans ${Math.ceil(attente / 1000)} s…</p>`;
        minuteur = setTimeout(lancer, Math.min(attente, 1000) + 50);
        return;
      }
      prochainIA = Date.now() + 46000;
      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(promptIA(pays, y, sexe))
        + `?width=576&height=768&nologo=true&model=flux&seed=${graine}`;
      const boite = zone.querySelector('.pt-ia-img');
      boite.innerHTML = '<p class="pt-msg">Génération de l\'image en cours (10 à 30 s)…</p>';
      const im = new Image();
      im.alt = `${sexe === 'f' ? 'Femme' : 'Homme'} en tenue traditionnelle, ${nomPays}, ${an(y)} (image générée par IA)`;
      im.onload = () => { if (zone.isConnected) { boite.innerHTML = ''; boite.append(im); } };
      im.onerror = () => { prochainIA = Math.max(prochainIA, Date.now() + 46000); lancer(); };
      im.src = url;
    };
    zone.innerHTML = `<div class="pt-s">Image générée par IA</div><div class="pt-ia-img"></div>
      <p class="pt-src">⚠️ Image inventée par une intelligence artificielle (Pollinations) d'après le pays, l'époque et la tenue traditionnelle : ce n'est pas une vraie photo.
      <button type="button" class="pt-autre pt-ia-autre">${sexe === 'f' ? 'Voir un homme' : 'Voir une femme'}</button></p>`;
    zone.querySelector('.pt-ia-autre').onclick = ev => {
      ev.stopPropagation(); sexe = sexe === 'f' ? 'h' : 'f'; graine += 1;
      ev.currentTarget.textContent = sexe === 'f' ? 'Voir un homme' : 'Voir une femme'; lancer();
    };
    lancer();
  }

  async function remplir(bloc, iso, nomPays) {
    const y = Math.floor(window.Temps ? window.Temps.date() : new Date().getFullYear());
    const titre = `<div class="pt-h">À quoi ressemblaient les gens · ${esc(nomPays)}, ${esc(an(y))}</div>`;
    bloc.innerHTML = titre + '<div class="pt-zi"></div><div class="pt-zt"><p class="pt-msg">Recherche de photos en tenue traditionnelle…</p></div><div class="pt-zp"><p class="pt-msg">Chargement des portraits…</p></div>';
    const zt = bloc.querySelector('.pt-zt'), zp = bloc.querySelector('.pt-zp');
    zoneIA(bloc.querySelector('.pt-zi'), iso, nomPays, y);
    const brancher = zone => {
      zone.querySelectorAll('img').forEach(im => im.addEventListener('error', () => {
        if (im.dataset.secours && im.src !== im.dataset.secours) { im.src = im.dataset.secours; return; }
        im.replaceWith(Object.assign(document.createElement('div'), {className: 'pt-sans', textContent: 'Image indisponible'}));
      }));
    };
    // Les deux parties arrivent chacune à son rythme : l'une n'attend pas l'autre
    let restant = 2;
    const fini = (zone, vide) => { if (vide) zone.remove(); if (--restant === 0 && !bloc.querySelector('.pt-zi, .pt-zt, .pt-zp')) bloc.remove(); };

    const tenuesPrete = tenues(iso).then(tn => {
      if (!bloc.isConnected) return;
      const tf = tn ? trier(tn.f, y) : [], th = tn ? trier(tn.h, y) : [];
      if (!tf.length && !th.length) return fini(zt, true);
      const j = {f: 0, h: 0};
      const rendu = () => {
        const dt = th.length ? carteTenue(th[j.h % th.length], 'Un homme') : vide('Un homme', 'Pas de photo trouvée.');
        const df = tf.length ? carteTenue(tf[j.f % tf.length], 'Une femme') : vide('Une femme', 'Pas de photo trouvée.');
        const autres = tf.length > 1 || th.length > 1 ? '<button type="button" class="pt-autre">Voir d\'autres tenues</button>' : '';
        zt.innerHTML = `<div class="pt-s">La tenue traditionnelle</div><div class="pt-duo">${dt}${df}</div>
          <p class="pt-src">Photos de Wikimedia Commons (${esc(tn.cat.slice(9))}), choisies au plus près de ${esc(an(y))}. ${autres}</p>`;
        brancher(zt);
        const b = zt.querySelector('.pt-autre');
        if (b) b.onclick = ev => { ev.stopPropagation(); j.f++; j.h++; rendu(); };
      };
      rendu(); fini(zt, false);
    });

    const portraitsPrets = charger().catch(() => null).then(data => {
      if (!bloc.isConnected) return;
      const liste = data?.[iso] || [];
      if (!liste.length) return fini(zp, true);
      const f = choisir(liste, 'f', y), h = choisir(liste, 'h', y), i = {f: 0, h: 0};
      const msg = r => r.loin || !r.gens.length ? 'Aucun portrait connu pour cette époque.' : '';
      const rendu = () => {
        const cf = f.gens.length ? carte(f.gens[i.f % f.gens.length], 'Une femme') : vide('Une femme', msg(f));
        const ch = h.gens.length ? carte(h.gens[i.h % h.gens.length], 'Un homme') : vide('Un homme', msg(h));
        const note = f.proche || h.proche ? '<p class="pt-note">Pas de portrait exactement à cette date : voici les plus proches dans le temps.</p>' : '';
        const autres = f.gens.length > 1 || h.gens.length > 1 ? '<button type="button" class="pt-autre">Voir d\'autres personnes</button>' : '';
        zp.innerHTML = `<div class="pt-s">Des personnes réelles de l'époque</div><div class="pt-duo">${ch}${cf}</div>${note}
          <p class="pt-src">Personnes connues, nées ou citoyennes de ce territoire, avec les habits de leur temps (Wikidata, Wikimedia Commons). ${autres}</p>`;
        brancher(zp);
        const b = zp.querySelector('.pt-autre');
        if (b) b.onclick = ev => { ev.stopPropagation(); i.f++; i.h++; rendu(); };
      };
      rendu(); fini(zp, false);
    });
    await Promise.all([tenuesPrete, portraitsPrets]);
  }

  window.Portraits = {remplir, paysSous};
}
