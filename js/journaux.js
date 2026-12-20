// « Dans les journaux » : un fait divers réel proche de la date de la frise, et les journaux du jour sur Gallica.
// Données : donnees/faits-divers.js (FAITS_DIVERS, JOURNAUX), par pays actuel (code ISO).
{
  const {esc} = window.Carte;
  const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

  // Date de la frise (année décimale) -> {y, m, d}
  function versJour(t) {
    const y = Math.floor(t), bis = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    let n = Math.floor((t - y) * (bis ? 366 : 365));
    const jm = [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let m = 0; while (m < 11 && n >= jm[m]) n -= jm[m++];
    return {y, m: m + 1, d: n + 1};
  }
  const lire = s => { const [y, m, d] = s.split('-').map(Number); return {y, m, d}; };
  const jours = j => Date.UTC(2000, j.m - 1, j.d) / 864e5 + (j.y - 2000) * 365.2425;   // approximatif, suffisant pour comparer
  const texte = j => `${j.d === 1 ? '1er' : j.d} ${MOIS[j.m - 1]} ${j.y < 1 ? (1 - j.y) + ' av. J.-C.' : j.y}`;
  const lendemain = j => { const x = new Date(Date.UTC(2000, j.m - 1, j.d + 1)); return {y: j.y + x.getUTCFullYear() - 2000, m: x.getUTCMonth() + 1, d: x.getUTCDate()}; };
  const code = j => `${j.y}${String(j.m).padStart(2, '0')}${String(j.d).padStart(2, '0')}`;

  function ecart(a, b) {
    const n = Math.round(jours(b) - jours(a)), abs = Math.abs(n), sens = n > 0 ? 'après' : 'avant';
    if (!n) return 'Le jour même';
    if (abs < 60) return `${abs} jour${abs > 1 ? 's' : ''} ${sens} votre date`;
    if (abs < 730) return `${Math.round(abs / 30.4)} mois ${sens} votre date`;
    return `${Math.round(abs / 365.25)} ans ${sens} votre date`;
  }

  // Liens vers les journaux d'un jour donné (Gallica, Le Monde, Library of Congress, ANNO, New York Times…)
  const MOIS_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function adresse(modele, j) {
    if (/^cb\w+$/.test(modele)) return `https://gallica.bnf.fr/ark:/12148/${modele}/date${code(j)}`;
    const p = n => String(n).padStart(2, '0');
    return modele.replace(/\{Y\}/g, j.y).replace(/\{MM\}/g, p(j.m)).replace(/\{DD\}/g, p(j.d)).replace(/\{mon\}/g, MOIS_EN[j.m - 1]);
  }
  function liensJournaux(iso, j) {
    const fin = new Date(); const passe = j.y < fin.getFullYear() || (j.y === fin.getFullYear() && j.m * 40 + j.d < (fin.getMonth() + 1) * 40 + fin.getDate());
    if (!passe) return [];
    return [...(window.JOURNAUX?.[iso] || []), ...(window.JOURNAUX_MONDE || [])].filter(([, , a, b]) => j.y >= a && j.y <= b)
      .map(([titre, modele]) => `<a href="${esc(adresse(modele, j))}" target="_blank" rel="noopener">${esc(titre)}</a>`);
  }

  // ---------- Données : événements du jour (Wikidata, par pays) + faits divers choisis à la main ----------
  const scripts = new Map();
  const chargerScript = src => {
    if (!scripts.has(src)) scripts.set(src, new Promise(ok => {
      const s = document.createElement('script'); s.src = src + '?v=20261220x';
      s.onload = () => ok(true); s.onerror = () => { scripts.delete(src); ok(false); };
      document.head.appendChild(s);
    }));
    return scripts.get(src);
  };
  // Un événement : {j: {y,m,d}, cle: 'AAAA-MM-JJ', titre, desc, pop, article, image, lat, lng, lieu, main (choisi à la main)}
  const versEv = e => ({j: lire(e[0]), cle: e[0], q: e[1], titre: e[2], desc: e[3], pop: e[4], article: e[5], image: e[6], lat: e[7], lng: e[8], iso: e[9]});
  const cache = new Map();
  function evenements(iso) {
    if (!cache.has(iso)) cache.set(iso, chargerScript(`donnees/evenements/${iso}.js`).then(() => {
      const auto = (window.EVENEMENTS?.[iso] || []).map(versEv);
      const main = (window.FAITS_DIVERS?.[iso] || []).map(([d, lieu, titre, resume]) =>
        ({j: lire(d), cle: d, titre, desc: resume, pop: 1e6, lieu, main: true, article: ''}));
      // Un fait divers choisi à la main remplace l'événement automatique du même jour qui porte le même nom
      const tout = [...main, ...auto.filter(a => !main.some(m => m.cle === a.cle && m.titre.toLowerCase().includes(a.titre.toLowerCase().slice(0, 12))))];
      const parJour = new Map();
      tout.forEach(e => { if (!parJour.has(e.cle)) parJour.set(e.cle, []); parJour.get(e.cle).push(e); });
      parJour.forEach(l => l.sort((a, b) => b.pop - a.pop));
      return {parJour, jours: [...parJour.keys()].sort((a, b) => cmp(lire(a), lire(b)))};
    }));
    return cache.get(iso);
  }
  const cmp = (a, b) => a.y - b.y || a.m - b.m || a.d - b.d;
  const cleDe = j => `${j.y < 0 ? '-' : ''}${String(Math.abs(j.y)).padStart(4, '0')}-${String(j.m).padStart(2, '0')}-${String(j.d).padStart(2, '0')}`;
  let monde = null;
  const evMonde = () => monde ||= chargerScript('donnees/evenements/monde.js').then(() => {
    const m = new Map(); (window.EVENEMENTS_MONDE || []).forEach(e => m.set(e[0], versEv(e))); return m;
  });

  // Résumé Wikipédia (en français) : premières phrases, image et adresse de l'article.
  // Sans article connu, on cherche le titre de l'événement dans Wikipédia.
  const WP = 'https://fr.wikipedia.org';
  const resumes = new Map();
  const json = u => fetch(u, {signal: AbortSignal.timeout(10000)}).then(r => r.ok ? r.json() : null);
  function resume(e) {
    const cle = e.article || '?' + e.titre;
    if (!resumes.has(cle)) resumes.set(cle, (async () => {
      let titre = e.article;
      if (!titre) {
        const q = await json(`${WP}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(e.titre)}&srlimit=1&srprop=&format=json&origin=*`);
        titre = q?.query?.search?.[0]?.title;
        if (!titre) return null;
      }
      const r = await json(`${WP}/api/rest_v1/page/summary/${encodeURIComponent(titre.replace(/ /g, '_'))}`);
      return r && r.extract ? r : null;
    })().catch(() => { resumes.delete(cle); return null; }));
    return resumes.get(cle);
  }
  const imageCommons = f => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=330';

  // petit : version courte (autres événements du même jour), sans image
  function article(e, choix, petit) {
    const lien = e.article ? `${WP}/wiki/${encodeURIComponent(e.article.replace(/ /g, '_'))}`
      : e.q ? `https://www.wikidata.org/wiki/${e.q}` : `${WP}/w/index.php?search=${encodeURIComponent(e.titre)}`;
    const pop = e.main ? '' : ` · <span title="Nombre de Wikipédias qui en parlent">${e.pop} langues</span>`;
    return `<article class="jx${petit ? ' jx-petit' : ''}" data-cle="${esc(e.cle)}" data-t="${esc(e.titre)}">
      <div class="jx-d">${esc(texte(e.j))}${e.lieu ? ' · ' + esc(e.lieu) : ''}${choix ? ` <span>(${esc(ecart(choix, e.j))})</span>` : ''}${pop}</div>
      <h4>${esc(e.titre.charAt(0).toUpperCase() + e.titre.slice(1))}</h4>
      ${petit ? '' : '<div class="jx-img"></div>'}
      <p class="jx-r">${esc(e.desc || '')}</p>
      <p class="jx-src">Source : <a class="jx-w" href="${lien}" target="_blank" rel="noopener">${e.article ? 'Wikipédia, « ' + esc(e.article) + ' »' : e.q ? 'Wikidata' : 'recherche Wikipédia'}</a></p>
    </article>`;
  }
  // « Lire la suite » quand le résumé est coupé
  function suite(a) {
    const r = a.querySelector('.jx-r'); if (!r || a.querySelector('.jx-suite') || r.classList.contains('ouvert')) return;
    requestAnimationFrame(() => {
      if (r.scrollHeight <= r.clientHeight + 2 || a.querySelector('.jx-suite')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'jx-suite'; b.textContent = 'Lire la suite';
      b.onclick = ev => { ev.stopPropagation(); const o = r.classList.toggle('ouvert'); b.textContent = o ? 'Réduire' : 'Lire la suite'; };
      r.after(b);
    });
  }
  // Complète un article avec le résumé Wikipédia (quelques lignes), son image et la source exacte
  function enrichir(bloc, e) {
    const a = [...bloc.querySelectorAll('article.jx')].find(x => x.dataset.cle === e.cle && x.dataset.t === e.titre); if (!a) return;
    const montrerImage = src => { const z = a.querySelector('.jx-img'); if (!z) return; z.innerHTML = `<img src="${esc(src)}" alt="" loading="lazy">`;
      z.querySelector('img').onerror = function () { this.remove(); }; };
    resume(e).then(r => {
      if (!a.isConnected) return;
      if (r) {
        a.querySelector('.jx-r').textContent = r.extract;
        const url = r.content_urls?.desktop?.page || `${WP}/wiki/${encodeURIComponent(r.title)}`;
        a.querySelector('.jx-src').innerHTML = `Source : <a class="jx-w" href="${esc(url)}" target="_blank" rel="noopener">Wikipédia, « ${esc(r.title)} »</a>`;
      }
      const src = r?.thumbnail?.source || (e.image ? imageCommons(e.image) : '');
      if (src) montrerImage(src);
      suite(a);
    });
    suite(a);
  }

  // Échelle de la frise : un jour, une année ou un siècle, selon le zoom dans le temps
  function periode() {
    const t = window.Temps.date(), s = window.Temps.etat().span;
    if (s <= 2) { const j = versJour(t); return {mode: 'jour', cle: cleDe(j), j, onglet: 'Ce jour-là', titre: texte(j)}; }
    const y = Math.floor(t);
    if (s <= 40) { const an = y < 1 ? `${1 - y} av. J.-C.` : String(y); return {mode: 'annee', cle: 'a' + y, de: y, a: y + 1, onglet: 'En ' + an, titre: 'En ' + an, centre: y + 0.5, span: 16}; }
    const de = Math.floor((y - 1) / 100) * 100 + 1, nom = window.Temps.siecle(de);
    return {mode: 'siecle', cle: 's' + de, de, a: de + 100, onglet: 'Au ' + nom, titre: 'Au ' + nom, centre: de + 50, span: 160};
  }

  // Une année ou un siècle : les événements les plus connus de la période
  function remplirPeriode(bloc, iso, apres, p, d, m) {
    const dans = k => { const y = lire(k).y; return y >= p.de && y < p.a; };
    const top = (l, n) => l.sort((a, b) => b.pop - a.pop).slice(0, n);
    const ici = top(d.jours.filter(dans).flatMap(k => d.parJour.get(k)), p.mode === 'annee' ? 8 : 10);
    let html = `<div class="jx-h">Ce qui s'est passé · ${esc(p.titre)}</div>`;
    if (!ici.length) html += `<p class="jx-note">Aucun événement connu dans ce pays ${p.mode === 'annee' ? 'cette année-là' : 'pendant ce siècle'}.</p>`;
    html += ici.map(e => article(e, null)).join('');
    const ailleurs = ici.length >= 3 ? [] : top([...m.values()].filter(e => e.j.y >= p.de && e.j.y < p.a && !ici.some(i => i.cle === e.cle && i.titre === e.titre)), 5 - ici.length);
    if (ailleurs.length) html += `<div class="jx-s">Ailleurs dans le monde</div>` + ailleurs.map(e => article(e, null)).join('');
    // Période d'avant / d'après qui a des événements dans ce pays
    const yAvant = [...d.jours].reverse().map(k => lire(k).y).find(y => y < p.de), yApres = d.jours.map(k => lire(k).y).find(y => y >= p.a);
    const unite = p.mode === 'annee' ? 'Année' : 'Siècle';
    html += `<div class="jx-nav"><button type="button" data-y="${yAvant ?? ''}" ${yAvant != null ? '' : 'disabled'}>◀ ${unite} précédent${p.mode === 'annee' ? 'e' : ''}</button>
      <button type="button" data-y="${yApres ?? ''}" ${yApres != null ? '' : 'disabled'}>${unite} suivant${p.mode === 'annee' ? 'e' : ''} ▶</button></div>`;
    html += '<p class="pt-src">Événements de Wikidata et Wikipédia, du plus connu au moins connu (nombre de Wikipédias qui en parlent).</p>';
    bloc.innerHTML = html;
    [...ici, ...ailleurs].forEach(e => enrichir(bloc, e));
    bloc.querySelectorAll('.jx-nav button').forEach(b => b.onclick = ev => {
      ev.stopPropagation();
      const y = +b.dataset.y, c = p.mode === 'annee' ? y + 0.5 : Math.floor((y - 1) / 100) * 100 + 51;
      const O = window.Carte.options, n = ++O.garderFiche;
      window.Temps.aller(c, p.span).finally(() => { if (n !== O.garderFiche) return; O.garderFiche = 0; if (apres) apres(); });
    });
  }

  // apres : appelé quand la frise a fini d'aller à la date d'un autre fait (pour mettre à jour la fiche)
  function remplir(bloc, iso, apres) {
    if (!window.Temps) { bloc.remove(); return; }
    const p = periode();
    let choix = versJour(window.Temps.date());
    bloc.innerHTML = `<div class="jx-h">Ce qui s'est passé · ${esc(p.titre)}</div><p class="pt-msg">Recherche des événements…</p>`;
    Promise.all([evenements(iso), evMonde()]).then(([d, m]) => {
      if (!bloc.isConnected) return;
      if (p.mode !== 'jour') return remplirPeriode(bloc, iso, apres, p, d, m);
      const rendu = () => {
        const cle = cleDe(choix), duJour = d.parJour.get(cle) || [];
        // Jours avec un événement, avant et après la date choisie
        const apresJ = d.jours.find(k => cmp(lire(k), choix) > 0), avantJ = [...d.jours].reverse().find(k => cmp(lire(k), choix) < 0);
        let html = `<div class="jx-h">Ce qui s'est passé · ${esc(texte(choix))}</div>`;
        const montres = [];
        if (duJour.length) {
          html += article(duJour[0], choix); montres.push(duJour[0]);
          if (duJour.length > 1) {
            html += `<div class="jx-s">Aussi ce jour-là</div>` + duJour.slice(1).map(e => article(e, null, true)).join('');
            montres.push(...duJour.slice(1));
          }
        } else {
          // Rien ce jour-là dans ce pays : le plus proche dans le temps, et ce qui se passait ailleurs
          const proche = [apresJ, avantJ].filter(Boolean).map(k => d.parJour.get(k)[0])
            .sort((a, b) => Math.abs(jours(a.j) - jours(choix)) - Math.abs(jours(b.j) - jours(choix)))[0];
          html += `<p class="jx-note">Aucun événement connu ce jour-là dans ce pays.${proche ? ' Le plus proche :' : ''}</p>`;
          if (proche) { html += article(proche, choix); montres.push(proche); }
          const mo = m.get(cle);
          if (mo) { html += `<div class="jx-s">Ailleurs dans le monde ce jour-là</div>` + article(mo, choix); montres.push(mo); }
        }
        html += `<div class="jx-nav"><button type="button" data-k="${esc(avantJ || '')}" ${avantJ ? '' : 'disabled'}>◀ Précédent</button>
          <button type="button" data-k="${esc(apresJ || '')}" ${apresJ ? '' : 'disabled'}>Suivant ▶</button></div>`;
        const presse = liensJournaux(iso, lendemain(choix)), duJourG = liensJournaux(iso, choix);
        if (duJourG.length) html += `<div class="jx-l">Lire les journaux du ${esc(texte(choix))} : ${duJourG.join(' · ')}</div>`;
        if (presse.length) html += `<div class="jx-l">La presse du lendemain : ${presse.join(' · ')}</div>`;
        html += '<p class="pt-src">Événements de Wikidata et Wikipédia, du plus connu au moins connu (nombre de Wikipédias qui en parlent).</p>';
        bloc.innerHTML = html;
        montres.forEach(e => enrichir(bloc, e));
        // Précédent / Suivant : la frise va au jour d'avant ou d'après qui a un événement ; la fiche reste ouverte
        bloc.querySelectorAll('.jx-nav button').forEach(b => b.onclick = ev => {
          ev.stopPropagation();   // le bouton est remplacé : sans ça, un clic « traverse » vers la carte
          choix = lire(b.dataset.k); rendu();
          const O = window.Carte.options, n = ++O.garderFiche;
          window.Temps.allerJour(choix.y, choix.m, choix.d).finally(() => {
            if (n !== O.garderFiche) return;   // un autre clic a pris le relais
            O.garderFiche = 0; if (apres) apres();
          });
        });
      };
      rendu();
    });
  }

  // ---------- Surprends-moi : un événement célèbre au hasard, son lieu et sa date ----------
  async function surprise() {
    const m = await evMonde();
    const l = [...m.values()].filter(e => e.lat != null && e.pop >= 8 && e.iso);
    if (!l.length) return false;
    const e = l[Math.floor(Math.random() * l.length)];
    const map = window.Carte.map;
    map.flyTo([e.lat, e.lng], 11, {duration: 2});
    const O = window.Carte.options; O.garderFiche++;
    try {
      await window.Temps.allerJour(e.j.y, e.j.m, e.j.d);
      window.Carte.ouvrirPays(e.iso);
      if (window.Panneau) window.Panneau.onglet('journaux');
    } finally { O.garderFiche--; }
    window.Carte.annoncer(e.titre);
    return true;
  }

  document.getElementById('t-surprise').addEventListener('click', async () => {
    window.Carte.annoncer('🎲 Je cherche un événement au hasard…');
    if (!await surprise()) window.Carte.annoncer('Les événements ne sont pas encore disponibles.');
  });

  window.Journaux = {periode, remplir, versJour, texte, surprise};
}
