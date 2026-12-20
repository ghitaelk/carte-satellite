// Explorer : fil d'Ariane « Monde › Continent › Pays › Ville · date », Histoires (voyages guidés),
// Quiz (où ? quand ?) et carnet d'explorateur (pays explorés, badges), gardé sur l'appareil.
{
  const C = window.Carte, map = C.map, esc = C.esc;
  const $ = id => document.getElementById(id);

  // ---------- Carnet : ce que l'explorateur a fait (localStorage) ----------
  const CLE = 'carte-satellite-carnet';
  const carnet = (() => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } })();
  carnet.pays ||= []; carnet.histoires ||= []; carnet.quiz ||= {};
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(carnet)); } catch {} };
  const BADGES = [
    {i: '👣', n: 'Premier pas', d: 'Ouvrir la fiche d\'un pays', ok: () => carnet.pays.length >= 1},
    {i: '🎒', n: 'Voyageur', d: 'Explorer 5 pays', ok: () => carnet.pays.length >= 5},
    {i: '🧭', n: 'Explorateur', d: 'Explorer 20 pays', ok: () => carnet.pays.length >= 20},
    {i: '🗺️', n: 'Grand explorateur', d: 'Explorer 50 pays', ok: () => carnet.pays.length >= 50},
    {i: '🌍', n: 'Tour du monde', d: 'Explorer 100 pays', ok: () => carnet.pays.length >= 100},
    {i: '📖', n: 'Conteur', d: 'Terminer une histoire', ok: () => carnet.histoires.length >= 1},
    {i: '📚', n: 'Historien', d: 'Terminer 10 histoires', ok: () => carnet.histoires.length >= 10},
    {i: '🎯', n: 'Géographe', d: '8/10 ou plus à « Où sommes-nous ? »', ok: () => (carnet.quiz.ou || 0) >= 8},
    {i: '⏳', n: 'Maître du temps', d: '8/10 ou plus à « En quelle année ? »', ok: () => (carnet.quiz.quand || 0) >= 8}
  ];
  const gagnes = () => BADGES.filter(b => b.ok()).map(b => b.n);
  function noter(f) {   // applique un changement au carnet et annonce les nouveaux badges
    const avant = gagnes(); f(); sauver();
    gagnes().filter(n => !avant.includes(n)).forEach((n, k) => {
      const b = BADGES.find(x => x.n === n);
      setTimeout(() => C.annoncer(`${b.i} Nouveau badge : ${b.n} !`), 1200 + k * 2600);
    });
  }
  // Chaque fiche de pays ouverte compte comme un pays exploré
  const ouvrirPanneau = window.Panneau.ouvrir;
  window.Panneau.ouvrir = o => {
    ouvrirPanneau(o);
    if (o.iso && /^[A-Z]{2}$/.test(o.iso) && !o.historique && !carnet.pays.includes(o.iso)) noter(() => carnet.pays.push(o.iso));
  };

  function montrerCarnet() {
    const noms = new Map(window.PAYS.features.map(f => [f.properties.iso, f.properties.n]));
    $('dc-corps').innerHTML = `
      <p class="dl-intro">${carnet.pays.length} pays explorés · ${carnet.histoires.length} histoire${carnet.histoires.length > 1 ? 's' : ''} terminée${carnet.histoires.length > 1 ? 's' : ''}
        · meilleurs scores au quiz : ${carnet.quiz.ou ?? '–'}/10 (où ?), ${carnet.quiz.quand ?? '–'}/10 (quand ?)</p>
      <div class="badges">${BADGES.map(b => `<div class="badge${b.ok() ? '' : ' verrou'}"><i aria-hidden="true">${b.i}</i><b>${esc(b.n)}</b><span>${esc(b.d)}</span>${b.ok() ? '' : '<span class="sr"> (pas encore)</span>'}</div>`).join('')}</div>
      <h3 class="titre-carnet" style="margin:6px 0 0">Pays explorés</h3>
      <p class="drapeaux">${carnet.pays.length ? carnet.pays.map(i => `<span title="${esc(noms.get(i) || i)}">${C.flag(i)}</span>`).join(' ') : '<span class="dl-intro" style="font-size:14px">Cliquez sur un pays de la carte pour commencer votre collection.</span>'}</p>
      <p class="dl-intro" style="font-size:12px">Ce carnet est gardé sur cet appareil uniquement.</p>`;
    $('d-carnet').showModal();
  }
  $('t-carnet').addEventListener('click', montrerCarnet);
  document.querySelectorAll('.dl [data-fermer]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('.dl').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // ---------- Fil d'Ariane : Monde › Continent › Pays › Ville · date ----------
  const fil = $('fil');
  const CENTRES = {Africa: [[2, 20], 3], Antarctica: [[-80, 0], 2], Asia: [[35, 90], 3], Europe: [[52, 15], 4], 'North America': [[45, -100], 3],
    Oceania: [[-22, 145], 3.5], 'South America': [[-18, -60], 3]};
  const villes = new Map(); let minuteurVille = 0, dernierFil = '';
  async function ville(c) {
    const k = c.lat.toFixed(2) + ',' + c.lng.toFixed(2);
    if (!villes.has(k)) villes.set(k, fetch(`https://nominatim.openstreetmap.org/reverse?format=json&accept-language=fr&zoom=10&lat=${c.lat}&lon=${c.lng}`)
      .then(r => r.json()).then(j => { const a = j.address || {}; return a.city || a.town || a.village || a.municipality || a.county || a.state || ''; })
      .catch(() => { villes.delete(k); return ''; }));
    return villes.get(k);
  }
  function majFil() {
    const c = map.getCenter(), z = map.getZoom();
    const p = z >= 3.5 && window.Portraits ? window.Portraits.paysSous(c.lat, c.lng) : null;
    const quand = ($('t-date')?.querySelector('b')?.textContent || '').trim();
    const parts = [`<button type="button" data-f="monde">🌍 Monde</button>`];
    if (p) {
      if (CENTRES[p.c]) parts.push(`<button type="button" data-f="cont" data-c="${esc(p.c)}">${esc(C.CONT[p.c] || p.c)}</button>`);
      parts.push(`<button type="button" data-f="pays" data-i="${esc(p.iso)}">${C.flag(p.iso)} ${esc(p.n)}</button>`);
    }
    const rendre = v => {
      const html = parts.concat(v ? [`<span>${esc(v)}</span>`] : []).join('<span class="sep" aria-hidden="true">›</span>') + (quand ? `<span class="quand">· ${esc(quand)}</span>` : '');
      if (html !== dernierFil) { fil.innerHTML = html; dernierFil = html; }
      fil.hidden = false;
    };
    rendre('');
    clearTimeout(minuteurVille);
    if (p && z >= 8) minuteurVille = setTimeout(() => ville(c).then(v => { if (map.getCenter().equals(c)) rendre(v); }), 900);
  }
  fil.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f === 'monde') { window.Panneau.fermer(); map.flyTo([30, 10], 3, {duration: 1.2}); }
    else if (b.dataset.f === 'cont') { const [ll, z] = CENTRES[b.dataset.c]; map.flyTo(ll, z, {duration: 1.2}); }
    else if (b.dataset.f === 'pays') { const l = C.couchePays(b.dataset.i); if (l) C.allerPays(l); }
  });
  map.on('moveend', majFil);
  new MutationObserver(majFil).observe($('t-date'), {childList: true, subtree: true, characterData: true});
  majFil();

  // ---------- Aller à une date et un lieu (histoires, quiz) ----------
  const O = C.options;
  async function voyager(date, lieu, zoom) {
    const n = ++O.garderFiche;
    window.Panneau.fermer();
    map.flyTo(lieu, zoom, {duration: 2});
    try {
      if (Array.isArray(date)) await window.Temps.allerJour(...date);
      else if (typeof date === 'number') await window.Temps.aller(date + 0.5, 30);   // année approximative
    }
    finally { if (n === O.garderFiche) O.garderFiche = 0; }
  }

  // ---------- Histoires ----------
  const recit = $('recit'); let histoire = null, etape = 0;
  // Année de départ d'une histoire (pour le tri et les époques)
  const anDe = h => { const e = h.etapes.find(x => x.date || x.annee != null); return !e ? -1e5 : e.date ? e.date[0] : e.annee; };
  const EPOQUES = [[-1e4, 'Aux origines'], [-3000, 'Antiquité'], [500, 'Moyen Âge'], [1492, 'Temps modernes'], [1789, 'De la Révolution à 1914'], [1914, 'Les guerres mondiales'], [1946, 'Depuis 1946']];
  const epoque = y => { let r = EPOQUES[0][1]; for (const [d, n] of EPOQUES) if (y >= d) r = n; return r; };
  const sansAccent = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let filtreH = 'toutes';
  function remplirHistoires() {
    const q = sansAccent($('dh-q').value.trim());
    const l = window.HISTOIRES.filter(h => (filtreH === 'toutes' || (filtreH === 'faites' ? carnet.histoires.includes(h.id) : (h.chaine || '') === filtreH))
      && (!q || sansAccent(h.titre + ' ' + h.resume + ' ' + h.etapes.map(e => e.titre).join(' ')).includes(q)))
      .sort((a, b) => anDe(a) - anDe(b));
    let ep = '';
    $('dh-liste').innerHTML = l.map(h => {
      const e = epoque(anDe(h)), tete = e !== ep ? `<h3 class="dh-ep">${esc(ep = e)}</h3>` : '';
      return tete + `<button type="button" data-h="${esc(h.id)}" class="${carnet.histoires.includes(h.id) ? 'fait' : ''}">
      <b>${h.icone} ${esc(h.titre)}</b><span>${esc(h.resume)}</span><span>${h.etapes.length} étapes${h.chaine ? ' · ▶ ' + esc(h.chaine) : ''}${carnet.histoires.includes(h.id) ? ' · ✔ terminée' : ''}</span></button>`;
    }).join('') || '<p>Aucune histoire ne correspond.</p>';
    $('dh-compte').textContent = `${l.length} histoire${l.length > 1 ? 's' : ''}`;
  }
  function listeHistoires() {
    const chaines = [...new Set(window.HISTOIRES.map(h => h.chaine).filter(Boolean))];
    $('dh-filtres').innerHTML = [['toutes', 'Toutes'], ...chaines.map(c => [c, '▶ ' + c]), ['faites', '✔ Terminées']]
      .map(([v, t]) => `<button type="button" data-f="${esc(v)}" aria-pressed="${v === filtreH}">${esc(t)}</button>`).join('');
    remplirHistoires();
    $('d-histoires').showModal();
  }
  $('dh-q').addEventListener('input', remplirHistoires);
  $('dh-filtres').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filtreH = b.dataset.f;
    $('dh-filtres').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    remplirHistoires();
  });
  $('dh-liste').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return;
    $('d-histoires').close(); fermerQuiz();
    histoire = window.HISTOIRES.find(h => h.id === b.dataset.h); etape = 0; montrerEtape();
  });
  $('b-histoires').addEventListener('click', listeHistoires);
  const texteDate = d => window.Journaux ? window.Journaux.texte({y: d[0], m: d[1], d: d[2]}) : d.join('-');
  function montrerEtape() {
    const h = histoire, e = h.etapes[etape], n = h.etapes.length, der = etape === n - 1;
    recit.innerHTML = `
      <div class="rc-haut"><span>${h.icone} ${esc(h.titre)}</span><b>· ${etape + 1}/${n}</b><button type="button" class="rc-x" aria-label="Quitter l'histoire">×</button></div>
      <div class="rc-barre" aria-hidden="true"><i style="width:${(etape + 1) / n * 100}%"></i></div>
      <div class="rc-haut"><b>${esc(e.quand || texteDate(e.date))}</b>${e.satellite ? '<span>· 🛰️ photo satellite de l\'époque</span>' : ''}</div>
      <h2 class="rc-titre">${esc(e.titre)}</h2>
      <p class="rc-texte">${esc(e.texte)}</p>
      ${h.source ? `<p class="qz-indice" style="font-size:12px">Source : ${h.lien ? `<a href="${esc(h.lien)}" target="_blank" rel="noopener">${esc(h.source)}</a>` : esc(h.source)}</p>` : ''}
      <div class="rc-nav"><button type="button" class="rc-av" ${etape ? '' : 'disabled'}>◀ Précédent</button>
        <button type="button" class="rc-ap b-principal">${der ? 'Terminer ✔' : 'Suivant ▶'}</button></div>`;
    recit.hidden = false;
    recit.querySelector('.rc-x').onclick = fermerRecit;
    recit.querySelector('.rc-av').onclick = () => { etape--; montrerEtape(); };
    recit.querySelector('.rc-ap').onclick = () => {
      if (!der) { etape++; montrerEtape(); return; }
      if (!carnet.histoires.includes(h.id)) noter(() => carnet.histoires.push(h.id));
      fermerRecit(); C.annoncer(`📖 Histoire terminée : ${h.titre}`);
    };
    recit.querySelector('.rc-ap').focus({preventScroll: true});
    voyager(e.date || e.annee, e.lieu, e.zoom);
  }
  function fermerRecit() { recit.hidden = true; histoire = null; }

  // ---------- Quiz ----------
  const quiz = $('quiz'); let jeu = null;
  const hasard = l => l[Math.floor(Math.random() * l.length)];
  const melanger = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  function questionOu() {
    // Une capitale au hasard, vue du ciel, avec les frontières mais sans aucun nom
    for (let essai = 0; essai < 50; essai++) {
      const [ville, lat, lng] = hasard(window.CAPITALES), p = window.Portraits.paysSous(lat, lng);
      if (!p || jeu.deja.includes(p.iso)) continue;
      const memes = window.PAYS.features.map(f => f.properties).filter(x => x.iso !== p.iso && /^[A-Z]{2}$/.test(x.iso) && x.pop > 300000);
      const proches = memes.filter(x => x.c === p.c);
      const autres = melanger(proches.length >= 3 ? proches : memes).slice(0, 3);
      jeu.deja.push(p.iso);
      return {q: 'Quel est ce pays ?', indice: 'Son nom et ceux des villes sont cachés. Zoomez ou déplacez la carte si besoin.',
        bon: p.n, choix: melanger([p.n, ...autres.map(x => x.n)]), lieu: [lat, lng], zoom: 5, apres: `C'était ${C.flag(p.iso)} ${p.n} (capitale : ${ville}).`};
    }
  }
  async function sourceQuand() {
    // Les grands événements du monde (Wikidata), sinon les faits divers choisis à la main
    if (!window.EVENEMENTS_MONDE) await new Promise(ok => { const s = document.createElement('script'); s.src = 'donnees/evenements/monde.js'; s.onload = s.onerror = ok; document.head.append(s); });
    const l = (window.EVENEMENTS_MONDE || []).filter(e => e[4] >= 25 && e[7] != null).map(e => ({date: e[0], titre: e[2], desc: e[3], lat: e[7], lng: e[8]}));
    if (l.length >= 30) return l;
    const geo = {Paris: [48.8566, 2.3522]};
    return (window.FAITS_DIVERS?.FR || []).map(([date, lieu, titre, desc]) => ({date, titre, desc: lieu, lat: (geo[lieu] || [46.6, 2.4])[0], lng: (geo[lieu] || [46.6, 2.4])[1]}));
  }
  function questionQuand() {
    for (let essai = 0; essai < 50; essai++) {
      const e = hasard(jeu.source); if (jeu.deja.includes(e.titre)) continue;
      jeu.deja.push(e.titre);
      const y = +e.date.slice(0, 4), ecarts = new Set();
      while (ecarts.size < 3) { const d = (Math.random() < .5 ? -1 : 1) * (3 + Math.floor(Math.random() * (y < 1800 ? 120 : 40))); if (y + d <= new Date().getFullYear()) ecarts.add(y + d); }
      const [a, m, j] = e.date.split('-').map(Number);
      return {q: e.titre.charAt(0).toUpperCase() + e.titre.slice(1), indice: e.desc ? `${e.desc} — en quelle année ?` : 'En quelle année ?',
        bon: String(y), choix: melanger([String(y), ...[...ecarts].map(String)]), date: [a, m, j], lieu: [e.lat, e.lng], zoom: 6,
        apres: `C'était le ${texteDate([a, m, j])}.`};
    }
  }
  async function lancerQuiz(type) {
    $('d-quiz').close(); fermerRecit();
    jeu = {type, n: 0, score: 0, deja: []};
    if (type === 'quand') jeu.source = await sourceQuand();
    if (type === 'ou') { C.masquerNoms(true); document.body.classList.add('quiz-ou'); window.Temps.chercher('aujourd\'hui'); }
    questionSuivante();
  }
  function questionSuivante() {
    if (jeu.n >= 10) return finQuiz();
    const q = jeu.type === 'ou' ? questionOu() : questionQuand();
    if (!q) return finQuiz();
    jeu.n++; jeu.q = q;
    quiz.innerHTML = `
      <div class="rc-haut"><span>${jeu.type === 'ou' ? '🗺️ Où sommes-nous ?' : '⏳ En quelle année ?'}</span><b>· ${jeu.n}/10 · score ${jeu.score}</b><button type="button" class="rc-x" aria-label="Arrêter le quiz">×</button></div>
      <div class="rc-barre" aria-hidden="true"><i style="width:${jeu.n * 10}%"></i></div>
      <p class="qz-q">${esc(q.q)}</p><p class="qz-indice">${esc(q.indice)}</p>
      <div class="qz-choix">${q.choix.map(c => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <p class="qz-res" hidden></p>`;
    quiz.hidden = false;
    quiz.querySelector('.rc-x').onclick = fermerQuiz;
    quiz.querySelectorAll('[data-c]').forEach(b => b.onclick = () => repondre(b));
    if (jeu.type === 'ou') { window.Panneau.fermer(); map.flyTo(q.lieu, q.zoom, {duration: 1.5}); }
    quiz.querySelector('[data-c]').focus({preventScroll: true});
  }
  function repondre(b) {
    const q = jeu.q, ok = b.dataset.c === q.bon;
    if (ok) jeu.score++;
    quiz.querySelectorAll('[data-c]').forEach(x => { x.disabled = true; if (x.dataset.c === q.bon) x.classList.add('bon'); });
    if (!ok) b.classList.add('faux');
    const res = quiz.querySelector('.qz-res');
    res.innerHTML = `${ok ? '✅ Bravo !' : '❌ Raté.'} ${esc(q.apres)}`; res.hidden = false;
    const s = document.createElement('div'); s.className = 'rc-nav';
    s.innerHTML = `<button type="button" class="b-principal">${jeu.n >= 10 ? 'Voir mon score' : 'Question suivante ▶'}</button>${q.date ? '<button type="button">📍 Voir sur la carte</button>' : ''}`;
    quiz.append(s);
    s.firstChild.onclick = questionSuivante; s.firstChild.focus({preventScroll: true});
    if (q.date) s.lastChild.onclick = () => voyager(q.date, q.lieu, q.zoom);
    quiz.querySelector('.rc-haut b').textContent = `· ${jeu.n}/10 · score ${jeu.score}`;
  }
  function finQuiz() {
    const {type, score} = jeu;
    noter(() => { carnet.quiz[type] = Math.max(carnet.quiz[type] || 0, score); });
    if (type === 'ou') { C.masquerNoms(false); document.body.classList.remove('quiz-ou'); }
    const msg = score >= 9 ? 'Exceptionnel !' : score >= 7 ? 'Très bien !' : score >= 5 ? 'Pas mal !' : 'Continuez à explorer !';
    quiz.innerHTML = `<div class="rc-haut"><span>🎯 Quiz terminé</span><button type="button" class="rc-x" aria-label="Fermer">×</button></div>
      <p class="qz-q">${score}/10 · ${msg}</p><p class="qz-indice">Meilleur score : ${carnet.quiz[type]}/10</p>
      <div class="rc-nav"><button type="button" class="b-principal">Rejouer</button><button type="button">🏅 Mon carnet</button></div>`;
    quiz.querySelector('.rc-x').onclick = fermerQuiz;
    const [rejouer, voir] = quiz.querySelectorAll('.rc-nav button');
    rejouer.onclick = () => lancerQuiz(type); voir.onclick = () => { fermerQuiz(); montrerCarnet(); };
    jeu = null;
  }
  function fermerQuiz() {
    if (jeu?.type === 'ou') { C.masquerNoms(false); document.body.classList.remove('quiz-ou'); }
    jeu = null; quiz.hidden = true;
  }
  $('t-quiz').addEventListener('click', () => {
    document.querySelectorAll('.dq-score').forEach(s => s.textContent = carnet.quiz[s.dataset.s] != null ? `Meilleur score : ${carnet.quiz[s.dataset.s]}/10` : '');
    $('d-quiz').showModal();
  });
  document.querySelectorAll('[data-quiz]').forEach(b => b.addEventListener('click', () => lancerQuiz(b.dataset.quiz)));

  window.Explorer = {carnet, montrerCarnet, listeHistoires, lancerQuiz};
}
