// Frise du temps : on zoome dans le temps comme on zoome sur la carte.
// - Passé lointain → 2011 : frontières historiques (historical-basemaps, A. Ourednik, chargées depuis jsDelivr)
// - Depuis 2012 : pays actuels (Natural Earth)
// - Depuis février 2014 : archives d'images satellite Esri Wayback
{
  const {map, canvas: rendu, esc, etiquette, surligner} = window.Carte;
  const NOMS = window.NOMS_FR || {};

  // ---------- Dates ----------
  const auj = new Date();
  const MAINTENANT = auj.getFullYear() + (auj.getMonth() + (auj.getDate() - 1) / 31) / 12;
  const MIN_T = -125000, MIN_SPAN = 0.05, MAX_SPAN = 140000;
  const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  const MOIS_LONG = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const nombre = n => Math.abs(n).toLocaleString('fr-FR');
  const an = y => y < 1 ? `${nombre(Math.max(1, -y))} av. J.-C.` : String(y);
  function romain(n) {
    const v = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    let r = ''; for (const [k, s] of v) while (n >= k) { r += s; n -= k; } return r;
  }
  function siecle(y) {
    if (y < -3000) { const k = Math.ceil(-y / 1000); return `${romain(k)}e millénaire av. J.-C.`; }
    if (y >= 1) { const c = Math.ceil(y / 100); return `${romain(c)}${c === 1 ? 'er' : 'e'} siècle`; }
    const c = Math.ceil(Math.max(1, -y) / 100); return `${romain(c)}${c === 1 ? 'er' : 'e'} siècle av. J.-C.`;
  }

  // ---------- Grandes époques et périodes (affichées sur la frise, et cherchables) ----------
  const EPOQUES = [
    ['Préhistoire', MIN_T, -3300, '#7a5c3e'], ['Antiquité', -3300, 476, '#b0702c'], ['Moyen Âge', 476, 1492, '#4b6c9e'],
    ['Époque moderne', 1492, 1789, '#3f8a5c'], ['Époque contemporaine', 1789, MAINTENANT, '#a3485c']];
  const PERIODES = [
    ['Paléolithique', MIN_T, -10000], ['Mésolithique', -10000, -6000], ['Néolithique', -6000, -3300], ['Âge du bronze', -3300, -1200], ['Âge du fer', -1200, -50],
    ['Égypte antique', -3150, -30], ['Mésopotamie', -3500, -539], ['Grèce antique', -800, -146], ['Rome antique', -753, 476], ['Empire romain', -27, 476],
    ['République romaine', -509, -27], ['Alexandre le Grand', -336, -323], ['Empire perse', -550, -330], ['Chine impériale', -221, 1912],
    ['Haut Moyen Âge', 476, 1000], ['Bas Moyen Âge', 1000, 1492], ['Empire carolingien', 800, 888], ['Croisades', 1096, 1291], ['Empire mongol', 1206, 1368],
    ['Guerre de Cent Ans', 1337, 1453], ['Renaissance', 1400, 1600], ['Grandes découvertes', 1415, 1600], ['Empire ottoman', 1299, 1922],
    ['Louis XIV', 1643, 1715], ['Lumières', 1715, 1789], ['Révolution française', 1789, 1799], ['Empire napoléonien', 1804, 1815],
    ['Révolution industrielle', 1760, 1900], ['Colonisation', 1830, 1914], ['Première Guerre mondiale', 1914, 1918.9], ['Entre-deux-guerres', 1918.9, 1939.7],
    ['Seconde Guerre mondiale', 1939.7, 1945.7], ['Guerre froide', 1947, 1991], ['Décolonisation', 1945, 1975], ['Chute du mur de Berlin', 1989.8, 1989.9],
    ['Archives satellite', 2014.1, MAINTENANT]];
  const ALIAS = {'prehistoire':'Préhistoire','antiquite':'Antiquité','moyen age':'Moyen Âge','moyen-age':'Moyen Âge','epoque moderne':'Époque moderne','temps modernes':'Époque moderne',
    'epoque contemporaine':'Époque contemporaine','14-18':'Première Guerre mondiale','grande guerre':'Première Guerre mondiale','ww1':'Première Guerre mondiale',
    'ww2':'Seconde Guerre mondiale','39-45':'Seconde Guerre mondiale','deuxieme guerre mondiale':'Seconde Guerre mondiale','1ere guerre mondiale':'Première Guerre mondiale',
    '2e guerre mondiale':'Seconde Guerre mondiale','napoleon':'Empire napoléonien','revolution':'Révolution française','rome':'Rome antique','egypte':'Égypte antique',
    'grece':'Grèce antique','renaissance':'Renaissance','satellite':'Archives satellite'};
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
  const TOUTES = [...EPOQUES, ...PERIODES];
  document.getElementById('t-liste').innerHTML = TOUTES.map(p => `<option value="${esc(p[0])}">`).join('')
    + '<option value="XVe siècle"><option value="1789"><option value="500 av. J.-C."><option value="années 1960"><option value="mars 2020"><option value="Aujourd\'hui">';

  // Jour précis -> année décimale (mo : 0 à 11)
  const bissextile = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const joursMois = y => [31, bissextile(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const versT = (y, mo, d) => y + (joursMois(y).slice(0, mo).reduce((a, b) => a + b, 0) + d - 0.5) / (bissextile(y) ? 366 : 365);

  // ---------- Lecture d'une date / période tapée ----------
  const deRomain = s => { const v = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000}; let n = 0;
    for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
  // strict : depuis la recherche de lieux, on n'accepte que des dates claires (pas « Rome » ni « Égypte »)
  function lire(texte, strict) {
    const s = norm(texte);
    if (!s) return null;
    if (/^(aujourd hui|maintenant|actuel(le)?|present)$/.test(s)) return {t: MAINTENANT, span: 30};
    const nom = ALIAS[s] && !strict ? norm(ALIAS[s]) : s;
    const p = TOUTES.find(p => norm(p[0]) === nom) || (!strict && s.length >= 4 && TOUTES.find(p => norm(p[0]).includes(s)));
    if (p) return {debut: p[1], fin: p[2], nom: p[0]};
    const av = /(av\.?\s*j\.?\s*-?\s*c\.?|avant j\.?\s*-?\s*c\.?|avant notre ere|bc|bce|av\.? n\.? e\.?)$/.test(s);
    const sansAv = s.replace(/(av\.?\s*j\.?\s*-?\s*c\.?|avant j\.?\s*-?\s*c\.?|avant notre ere|bce|bc|av\.? n\.? e\.?)$/, '').trim();
    const signe = av ? -1 : 1;
    // Siècle : "XVe siècle", "15e siècle", "15ème s."
    let m = sansAv.match(/^([ivxlcdm]+|\d+)\s*(e|eme|er|ere|°)?\s*(siecle|s\.?)$/);
    if (m) { const c = /\d/.test(m[1]) ? +m[1] : deRomain(m[1].toUpperCase()); if (c > 0 && c < 200)
      return signe > 0 ? {debut: (c - 1) * 100 + 1, fin: c * 100 + 1, nom: siecle(c * 100)} : {debut: -c * 100, fin: -(c - 1) * 100 - 1, nom: siecle(-c * 100)}; }
    // Millénaire
    m = sansAv.match(/^([ivxlcdm]+|\d+)\s*(e|eme|er|ere)?\s*millenaire$/);
    if (m) { const c = /\d/.test(m[1]) ? +m[1] : deRomain(m[1].toUpperCase()); if (c > 0 && c < 130)
      return signe > 0 ? {debut: (c - 1) * 1000 + 1, fin: c * 1000 + 1} : {debut: -c * 1000, fin: -(c - 1) * 1000 - 1}; }
    // Années 1960 / années 60
    m = s.match(/^annees\s*(\d{2,4})$/);
    if (m) { let d = +m[1]; if (d < 100) d += 1900; return {debut: d, fin: d + 10}; }
    // Intervalle : 1914-1918, de 1914 à 1918
    m = sansAv.match(/^(?:de\s+)?(-?\d{1,6})\s*(?:-|–|a|à|au|jusqu a)\s*(-?\d{1,6})$/);
    if (m) { let a = +m[1] * signe, b = +m[2] * signe; if (a > b) [a, b] = [b, a]; return {debut: a, fin: b + 1}; }
    // Date précise : 14 juillet 1789, 1er mai 1897, 14/07/1789, 1789-07-14
    m = s.match(/^(\d{1,2})(?:er)?\s+([a-zû.]+)\s+(\d{1,4})$/);
    if (m) { const i = MOIS_LONG.findIndex(x => norm(x).startsWith(m[2].replace('.', '').slice(0, 4)));
      if (i >= 0 && +m[1] >= 1 && +m[1] <= 31) return {t: versT(+m[3], i, +m[1]), span: 0.15}; }
    m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{3,4})$/) || s.match(/^(\d{3,4})-(\d{1,2})-(\d{1,2})$/);
    if (m) { const [y, mo, d] = m[1].length > 2 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return {t: versT(y, mo - 1, d), span: 0.15}; }
    // Mois + année : mars 2020
    m = s.match(/^([a-zéû.]+)\s+(\d{4})$/);
    if (m) { const i = MOIS_LONG.findIndex(x => norm(x).startsWith(m[1].replace('.', '').slice(0, 4)));
      if (i >= 0) return {t: +m[2] + (i + 0.5) / 12, span: 1.5}; }
    // Année seule : 1789, -500, 500 av. J.-C., 10 000 av. J.-C.
    m = sansAv.replace(/(\d)\s+(?=\d{3}\b)/g, '$1').match(/^(?:en\s+|an\s+)?(-?\d{1,6})$/);
    if (m && !(strict && !av && !/^(en|an)\s/.test(sansAv) && (m[1].length > 4 || m[1].startsWith('-') === false && +m[1] > MAINTENANT)))
      return {t: +m[1] * signe + 0.5, span: 16};
    return null;
  }

  // ---------- État de la frise ----------
  let centre = MAINTENANT, span = 400;
  const borner = () => { span = Math.min(MAX_SPAN, Math.max(MIN_SPAN, span)); centre = Math.min(MAINTENANT, Math.max(MIN_T, centre)); };

  // ---------- Dessin de la frise ----------
  const cv = document.getElementById('t-frise'), ctx = cv.getContext('2d');
  const dateEl = document.getElementById('t-date'), infoEl = document.getElementById('t-etat');
  let W = 0, H = 0;
  function taille() { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); dessiner(); }
  new ResizeObserver(taille).observe(cv);
  const X = t => W / 2 + (t - centre) / span * W;
  const PAS = [1/12, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];

  function dessiner() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const debut = centre - span / 2, fin = centre + span / 2;
    // Futur grisé
    if (fin > MAINTENANT) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(X(MAINTENANT), 0, W, H); }
    // Grandes époques (bande du haut)
    ctx.font = '600 12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
    for (const [nom, a, b, coul] of EPOQUES) {
      const x1 = Math.max(0, X(a)), x2 = Math.min(W, X(b)); if (x2 <= x1) continue;
      ctx.fillStyle = coul; ctx.fillRect(x1, 0, x2 - x1 - 1, 18);
      ctx.fillStyle = '#fff'; const tw = ctx.measureText(nom).width;
      if (x2 - x1 > tw + 10) ctx.fillText(nom, Math.min(Math.max(x1 + 5, W / 2 - tw / 2), x2 - tw - 5), 9);
    }
    // Périodes plus fines (bande du milieu), visibles quand elles ont la place
    ctx.font = '12px system-ui, sans-serif';
    let lignes = [[], []];
    for (const [nom, a, b] of PERIODES) {
      const x1 = X(a), x2 = X(b); if (x2 < 0 || x1 > W || x2 - x1 < 3) continue;
      const tw = ctx.measureText(nom).width, xa = Math.max(0, x1), xb = Math.min(W, x2);
      const ligne = lignes.findIndex(l => !l.some(([p, q]) => xa < q + 4 && xb + (xb - xa > tw + 8 ? 0 : tw + 8) > p - 4));
      if (ligne < 0) continue;
      const y = 22 + ligne * 17; lignes[ligne].push([xa, xb + (xb - xa > tw + 8 ? 0 : tw + 8)]);
      ctx.fillStyle = 'rgba(255,212,0,.22)'; ctx.fillRect(xa, y, Math.max(3, xb - xa), 15);
      ctx.fillStyle = '#ffe680'; ctx.fillText(nom, xb - xa > tw + 8 ? Math.min(Math.max(xa + 4, W / 2 - tw / 2), xb - tw - 4) : xb + 4, y + 8);
    }
    // Graduations
    const pas = PAS.find(p => p / span * W >= 55) || 100000;
    const yG = H - 26;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.beginPath(); ctx.moveTo(0, yG); ctx.lineTo(W, yG); ctx.stroke();
    // Zoom au jour près : graduations sur de vrais jours (1, 2, 7 ou 14 jours d'écart)
    const pasJ = [1, 2, 7, 14].find(k => k / 365 / span * W >= 52);
    if (span < 0.5 && pasJ) {
      for (let y = Math.floor(debut); y <= Math.floor(fin); y++) for (let mo = 0; mo < 12; mo++)
        for (let d = 1; d <= joursMois(y)[mo]; d++) {
          if (pasJ > 1 && ((d - 1) % pasJ || joursMois(y)[mo] - d + 1 < pasJ * 0.6)) continue;   // pas trop près du 1er suivant
          const x = X(versT(y, mo, d)); if (x < -40 || x > W + 40) continue;
          ctx.beginPath(); ctx.moveTo(x, yG - 6); ctx.lineTo(x, yG); ctx.stroke();
          const lab = d === 1 ? `1er ${MOIS[mo]}` : `${d} ${MOIS[mo]}`, tw = ctx.measureText(lab).width;
          ctx.fillText(lab, x - tw / 2, yG + 5);
        }
    } else
    for (let t = Math.ceil(debut / pas) * pas; t <= fin; t += pas) {
      const x = X(t); ctx.beginPath(); ctx.moveTo(x, yG - 6); ctx.lineTo(x, yG); ctx.stroke();
      let lab;
      if (pas < 1) { const y = Math.floor(t + 1e-6), mo = Math.round((t - y) * 12) % 12; lab = mo === 0 ? `${MOIS[0]} ${y}` : MOIS[mo]; }
      else lab = an(Math.round(t));
      const tw = ctx.measureText(lab).width; ctx.fillText(lab, x - tw / 2, yG + 5);
    }
    // Repères des données disponibles : cartes historiques (jaune) et images satellite (bleu)
    for (const [y] of CARTES) { const x = X(y); if (x >= 0 && x <= W) { ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.arc(x, yG, 3.5, 0, 7); ctx.fill(); } }
    for (const r of WAYBACK) { const x = X(r.t); if (x >= 0 && x <= W) { ctx.fillStyle = '#4fa3ff'; ctx.fillRect(x - 1, yG - 10, 2, 10); } }
    afficherDate();
    majCases();
  }

  function afficherDate() {
    const y = Math.floor(centre);
    let txt;
    if (span <= 1.5 && window.Journaux) txt = window.Journaux.texte(window.Journaux.versJour(centre));
    else if (span <= 4) { const mo = Math.min(11, Math.floor((centre - y) * 12)); txt = `${MOIS_LONG[mo]} ${y}`; }
    else txt = an(y);
    const ep = EPOQUES.find(e => centre >= e[1] && centre < e[2] + 0.01);
    dateEl.innerHTML = `<b>${esc(txt)}</b><span>${esc(siecle(y))}${ep ? ' · ' + esc(ep[0]) : ''}</span>`;
  }

  // ---------- Case « date précise » : jour, mois, année ----------
  const pForm = document.getElementById('t-precis'), pJ = document.getElementById('t-jour'), pM = document.getElementById('t-mois'),
        pA = document.getElementById('t-annee'), pE = document.getElementById('t-ere');
  pM.innerHTML = '<option value="">Mois</option>' + MOIS_LONG.map((m, i) => `<option value="${i}">${m}</option>`).join('');
  pJ.innerHTML = '<option value="">Jour</option>' + Array.from({length: 31}, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  // Les cases suivent la frise tant qu'on n'est pas en train de les remplir
  function majCases() {
    if (pForm.contains(document.activeElement)) return;
    const y = Math.floor(centre);
    pA.value = Math.abs(y < 1 ? Math.max(1, -y) : y); pE.value = y < 1 ? 'av' : 'ap';
    if (span <= 4 && y >= 1) {
      const n = Math.floor((centre - y) * (bissextile(y) ? 366 : 365)), jm = joursMois(y);
      let mo = 0, d = n; while (mo < 11 && d >= jm[mo]) d -= jm[mo++];
      pM.value = mo; pJ.value = span <= 1.5 ? d + 1 : '';
    } else { pM.value = ''; pJ.value = ''; }
  }
  pForm.addEventListener('submit', e => {
    e.preventDefault();
    let y = parseInt(pA.value, 10);
    if (!y) { pA.setCustomValidity('Indiquez une année'); pA.reportValidity(); return; }
    if (pE.value === 'av') y = -y;
    const mo = pM.value === '' ? null : +pM.value, d = pJ.value === '' ? null : +pJ.value;
    if (d && mo === null) { pM.setCustomValidity('Choisissez aussi le mois'); pM.reportValidity(); return; }
    if (d && d > joursMois(y)[mo]) { pJ.setCustomValidity(`Ce mois n'a que ${joursMois(y)[mo]} jours`); pJ.reportValidity(); return; }
    pForm.querySelector('button').focus();
    if (d) aller(versT(y, mo, d), 0.15);
    else if (mo !== null) aller(y + (mo + 0.5) / 12, 1.5);
    else aller(y + 0.5, 16);
  });
  [pA, pM, pJ].forEach(c => c.addEventListener('input', () => c.setCustomValidity('')));

  // ---------- Interaction : glisser, molette, pincer, clavier ----------
  const pointeurs = new Map(); let pinch = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pointeurs.set(e.pointerId, e.clientX); stopAnim(); });
  cv.addEventListener('pointermove', e => {
    if (!pointeurs.has(e.pointerId)) return;
    const avant = pointeurs.get(e.pointerId); pointeurs.set(e.pointerId, e.clientX);
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()], d = Math.abs(a - b);
      if (pinch) span *= pinch / Math.max(20, d);
      pinch = Math.max(20, d);
    } else centre -= (e.clientX - avant) / W * span;
    borner(); dessiner(); bientot();
  });
  const fin = e => { pointeurs.delete(e.pointerId); pinch = null; };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', e => {
    e.preventDefault(); stopAnim();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) centre += e.deltaX / W * span;
    else span *= Math.exp(e.deltaY * 0.0015);
    borner(); dessiner(); bientot();
  }, {passive:false});
  const zoomer = f => aller(centre, span * f);
  document.getElementById('t-plus').onclick = () => zoomer(1 / 3);
  document.getElementById('t-moins').onclick = () => zoomer(3);
  document.getElementById('t-auj').onclick = () => aller(MAINTENANT, 30);
  cv.addEventListener('keydown', e => {
    const k = {'+': () => zoomer(1 / 3), '-': () => zoomer(3)}[e.key];
    if (k) { e.preventDefault(); k(); }
  });
  // Flèches ← → (partout sauf dans un champ) : jour d'avant / d'après ; vue large : on avance d'un dixième de la frise
  function pasDeTemps(sens) {
    if (span <= 1.5 && window.Journaux) {
      const j = window.Journaux.versJour(centre), d = new Date(0);
      d.setUTCFullYear(j.y, j.m - 1, j.d + sens);
      return aller(versT(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), 0.15);
    }
    return aller(centre + sens * span / 10, span);
  }
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target.closest && e.target.closest('input, select, textarea, [contenteditable], [role="tablist"], [role="slider"]')) return;
    if (document.querySelector('dialog[open]')) return;
    e.preventDefault(); pasDeTemps(e.key === 'ArrowLeft' ? -1 : 1);
  });
  // Plus d'options
  const opts = document.getElementById('t-opts'), zoneOpts = document.getElementById('t-options');
  opts.onclick = () => { const o = zoneOpts.hidden; zoneOpts.hidden = !o; opts.setAttribute('aria-expanded', String(o)); opts.textContent = o ? 'Moins d\'options' : 'Plus d\'options'; };
  // Double-clic : zoom sur l'endroit cliqué
  cv.addEventListener('dblclick', e => { const r = cv.getBoundingClientRect(); aller(centre + (e.clientX - r.left - W / 2) / W * span, span / 3); });

  // Animation (comme flyTo sur la carte)
  let anim = null;
  let finAnim = null; // promesse de l'animation en cours, tenue même si elle est interrompue
  const stopAnim = () => { if (anim) cancelAnimationFrame(anim); anim = null; if (finAnim) { finAnim(); finAnim = null; } };
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Renvoie une promesse tenue quand l'animation est finie et la carte mise à jour
  function aller(c2, s2) {
    stopAnim();
    s2 = Math.min(MAX_SPAN, Math.max(MIN_SPAN, s2)); c2 = Math.min(MAINTENANT, Math.max(MIN_T, c2));
    if (calme) { centre = c2; span = s2; dessiner(); return majCarte(); }
    return new Promise(ok => {
      finAnim = ok;
      const c1 = centre, l1 = Math.log(span), l2 = Math.log(s2), t0 = performance.now(), D = 1100;
      // On dézoome d'abord si on part loin, puis on rezoome (comme un vol sur la carte)
      const lMax = Math.max(l1, l2, Math.log(Math.abs(c2 - c1) * 1.6 || 1));
      const pas = now => {
        const k = Math.min(1, (now - t0) / D), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        const l = (1 - e) * l1 + e * l2 + (lMax - Math.max(l1, l2)) * Math.sin(Math.PI * e);
        span = Math.exp(l); centre = c1 + (c2 - c1) * e; dessiner();
        if (k < 1) anim = requestAnimationFrame(pas); else { anim = null; finAnim = null; majCarte().then(ok, ok); }
      };
      anim = requestAnimationFrame(pas);
    });
  }

  function chercher(texte, strict) {
    const r = lire(texte, strict); if (!r) return false;
    if (r.t !== undefined) aller(r.t, r.span);
    else aller((r.debut + r.fin) / 2, Math.max(1.2, (r.fin - r.debut) * 1.3));
    return true;
  }
  const tForm = document.getElementById('t-form'), tQ = document.getElementById('t-q');
  tForm.addEventListener('submit', e => { e.preventDefault();
    if (!chercher(tQ.value)) { tQ.setCustomValidity('Essayez : 1789, XVe siècle, 500 av. J.-C., années 1960, Moyen Âge…'); tQ.reportValidity(); } });
  tQ.addEventListener('input', () => tQ.setCustomValidity(''));
  document.getElementById('t-chips').innerHTML = ['Préhistoire','Antiquité','Moyen Âge','Renaissance','Époque moderne','XIXe siècle','Première Guerre mondiale','Seconde Guerre mondiale','Guerre froide','Archives satellite']
    .map(n => `<button type="button">${esc(n)}</button>`).join('');
  document.getElementById('t-chips').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') chercher(e.target.textContent); });

  // ---------- Cartes historiques ----------
  const SOURCE = 'https://cdn.jsdelivr.net/gh/aourednik/historical-basemaps@2bc211ee968eef5706857a171e68c199ae47c80f/geojson/';
  const CARTES = [[-123000,'bc123000'],[-10000,'bc10000'],[-8000,'bc8000'],[-5000,'bc5000'],[-4000,'bc4000'],[-3000,'bc3000'],[-2000,'bc2000'],[-1500,'bc1500'],[-1000,'bc1000'],[-700,'bc700'],[-500,'bc500'],[-400,'bc400'],[-323,'bc323'],[-300,'bc300'],[-200,'bc200'],[-100,'bc100'],[-1,'bc1'],[100,'100'],[200,'200'],[300,'300'],[400,'400'],[500,'500'],[600,'600'],[700,'700'],[800,'800'],[900,'900'],[1000,'1000'],[1100,'1100'],[1200,'1200'],[1279,'1279'],[1300,'1300'],[1400,'1400'],[1492,'1492'],[1500,'1500'],[1530,'1530'],[1600,'1600'],[1650,'1650'],[1700,'1700'],[1715,'1715'],[1783,'1783'],[1800,'1800'],[1815,'1815'],[1878,'1878'],[1880,'1880'],[1900,'1900'],[1914,'1914'],[1920,'1920'],[1930,'1930'],[1938,'1938'],[1945,'1945'],[1960,'1960'],[1994,'1994'],[2000,'2000'],[2010,'2010']];
  const DEBUT_ACTUEL = 2012;
  const cache = new Map();

  const REGLES = [[/^Kingdom of (.+)$/,'Royaume de $1'],[/^Sultanate of (.+)$/,'Sultanat de $1'],[/^Empire of (.+)$/,'Empire de $1'],[/^Grand Duchy of (.+)$/,'Grand-duché de $1'],
    [/^Duchy of (.+)$/,'Duché de $1'],[/^Principality of (.+)$/,'Principauté de $1'],[/^Republic of (.+)$/,'République de $1'],[/^Emirate of (.+)$/,'Émirat de $1'],
    [/^Khanate of (.+)$/,'Khanat de $1'],[/^Caliphate of (.+)$/,'Califat de $1'],[/^(.+) Empire$/,'Empire $1'],[/^(.+) Kingdom$/,'Royaume $1'],[/^(.+) Kingdoms$/,'Royaumes $1'],
    [/^(.+) Caliphate$/,'Califat $1'],[/^(.+) Khanate$/,'Khanat $1'],[/^(.+) Emirate$/,'Émirat $1'],[/^(.+) Sultanate$/,'Sultanat $1'],[/^(.+) [Cc]ulture$/,'Culture $1'],
    [/^(.+) Complex$/,'Complexe $1'],[/^(.+) States$/,'États $1'],[/^(.+) city-states$/,'Cités-États $1'],[/^(.+) hunter-gatherers$/,'Chasseurs-cueilleurs ($1)'],
    [/\(UK\)$/,'(R.-U.)'],[/\(Indian princely state\)$/,'(État princier indien)'],[/\(FR\)$/,'(France)'],[/\(Italy\)$/,'(Italie)'],[/\(IT\)$/,'(Italie)'],
    [/\(Spain\)$/,'(Espagne)'],[/\(Netherlands\)$/,'(Pays-Bas)'],[/\(USA\)$/,'(États-Unis)'],[/\(Egypt\)$/,'(Égypte)'],[/\(Britain\)$/,'(Royaume-Uni)']];
  function fr(nom) {
    if (!nom) return nom;
    nom = nom.trim();
    if (NOMS[nom]) return NOMS[nom];
    for (const [re, rep] of REGLES) if (re.test(nom)) return nom.replace(re, rep);
    return nom;
  }
  function teinte(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }
  const PRECISION = {1: 'approximatives', 2: 'assez précises', 3: 'précises'};

  function charger(cle, annee) {
    if (!cache.has(cle)) cache.set(cle, telecharger(cle, annee).catch(e => { cache.delete(cle); throw e; }));
    return cache.get(cle);
  }
  async function telecharger(cle, annee) {
    infoEl.textContent = `Chargement de la carte de ${an(annee)}…`;
    const r = await fetch(SOURCE + 'world_' + cle + '.geojson');
    if (!r.ok) throw new Error(r.status);
    // Progression réelle (octets reçus)
    const lecteur = r.body.getReader(), morceaux = []; let recu = 0;
    for (;;) { const {done, value} = await lecteur.read(); if (done) break; morceaux.push(value); recu += value.length;
      infoEl.textContent = `Chargement de la carte de ${an(annee)}… ${Math.round(recu / 1024).toLocaleString('fr-FR')} Ko`; }
    const geo = JSON.parse(await new Blob(morceaux).text());
    return construire(geo, annee);
  }

  function construire(geo, annee) {
    const style = f => { const n = f.properties.NAME;
      return n ? {color:'#fff', weight:1.2, opacity:.85, fillColor:`hsl(${teinte(n)} 70% 55%)`, fillOpacity:.28}
               : {color:'#fff', weight:.5, opacity:.4, fillOpacity:0}; };
    const meilleurs = new Map();   // pour une seule étiquette par nom : le plus grand morceau
    const couche = L.geoJSON(geo, {
      renderer: rendu, style,
      onEachFeature(f, layer) {
        const p = f.properties; if (!p.NAME) return;
        const nom = fr(p.NAME);
        layer.bindTooltip(esc(nom), {sticky:true, direction:'top', offset:[0,-8]});
        layer.on({
          mouseover(){ layer.setStyle({fillOpacity:.45, weight:2.4}); },
          mouseout(){ if (!layer._choisi) layer.setStyle(style(f)); },
          click(e){ window.Carte.cliquer(layer, e.latlng, () => fiche(layer, nom, p, annee, e.latlng, style(f)), () => layer._choisi); }
        });
        // Étiquette au centre du plus grand polygone
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        for (const poly of polys) {
          const ring = poly[0]; let a = 0, cx = 0, cy = 0, x0 = 180, x1 = -180, y0 = 90, y1 = -90;
          for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i], [xj, yj] = ring[j], k = xj * yi - xi * yj; a += k; cx += (xi + xj) * k; cy += (yi + yj) * k;
            x0 = Math.min(x0, xi); x1 = Math.max(x1, xi); y0 = Math.min(y0, yi); y1 = Math.max(y1, yi);
          }
          const aire = Math.abs(a / 2); if (!aire) continue;
          const prec = meilleurs.get(nom);
          if (!prec || aire > prec.aire) meilleurs.set(nom, {aire, lng: cx / (3 * a), lat: cy / (3 * a), taille: Math.max(x1 - x0, y1 - y0)});
        }
      }
    });
    couche._etiquettes = [...meilleurs].map(([nom, m]) => {
      const ml = Math.min(9, Math.max(1.5, Math.log2(360 / Math.max(0.3, m.taille)) - 1.6));
      return etiquette(m.lat, m.lng, nom, ml, m.taille > 25);
    });
    return couche;
  }

  function fiche(layer, nom, p, annee, latlng, styleRepos) {
    const annuler = surligner(layer, styleRepos); layer._choisi = true;
    const orig = p.NAME.trim() !== nom ? `<div class="orig">${esc(p.NAME)}</div>` : '';
    const sujet = p.SUBJECTO && p.SUBJECTO !== p.NAME ? `<tr><td>Sous l'autorité de</td><td>${esc(fr(p.SUBJECTO))}</td></tr>` : '';
    const partie = p.PARTOF && p.PARTOF !== p.NAME && p.PARTOF !== p.SUBJECTO ? `<tr><td>Fait partie de</td><td>${esc(fr(p.PARTOF))}</td></tr>` : '';
    // Journaux et portraits : pays actuel situé sous le point cliqué
    const actuel = window.Portraits && window.Portraits.paysSous(latlng.lat, latlng.lng);
    window.Panneau.ouvrir({
      titre: esc(nom), iso: actuel ? actuel.iso : null, nomPays: actuel ? actuel.n : '', historique: true,
      onFermer: () => { layer._choisi = false; annuler(); },
      infos: `${orig}<table class="pn-table">
        <tr><td>Carte de</td><td>${esc(an(annee))}</td></tr>${sujet}${partie}
        <tr><td>Frontières</td><td>${esc(PRECISION[p.BORDERPRECISION] || '—')}</td></tr>
        ${actuel ? `<tr><td>Aujourd'hui</td><td>${esc(actuel.n)}</td></tr>` : ''}</table>
        <a class="pn-lien" href="https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(nom)}" target="_blank" rel="noopener">En savoir plus sur Wikipédia</a>`
    });
  }

  // ---------- Archives satellite Esri Wayback ----------
  let WAYBACK = [], couche_wb = null, release_wb = null;
  fetch('https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json').then(r => r.json()).then(cfg => {
    WAYBACK = Object.entries(cfg).map(([num, c]) => {
      const m = (c.itemTitle || '').match(/(\d{4})-(\d{2})-(\d{2})/); if (!m) return null;
      return {num, date: new Date(+m[1], m[2] - 1, +m[3]), t: +m[1] + (m[2] - 1 + (m[3] - 1) / 31) / 12, meta: c.metadataLayerUrl,
              url: c.itemURL.replace('{level}', '{z}').replace('{row}', '{y}').replace('{col}', '{x}')};
    }).filter(Boolean).sort((a, b) => a.t - b.t);
    dessiner(); majCarte();
  }).catch(() => {});

  // ---------- Date réelle de prise de vue (métadonnées Esri) ----------
  // Chaque archive Wayback a un service de métadonnées : pour un point et une échelle,
  // il donne la date de la photo, le satellite et la résolution.
  const ECHELLES = [106, 212, 425, 850, 1700, 3400, 6800, 13500, 27000, 54000, 108000, 216000, 432000];
  const SATELLITES = {WV01:'WorldView-1', WV02:'WorldView-2', WV03:'WorldView-3', WV04:'WorldView-4', GE01:'GeoEye-1',
    QB02:'QuickBird', IK02:'IKONOS', LG01:'WorldView Legion', LG02:'WorldView Legion', LG03:'WorldView Legion', LG04:'WorldView Legion', LG05:'WorldView Legion', LG06:'WorldView Legion', PL:'Pléiades', PHR:'Pléiades', SPOT:'SPOT', AERIAL:'Photo aérienne', Aerial:'Photo aérienne'};
  const nomCapteur = s => !s ? '' : SATELLITES[s] || SATELLITES[s.split(/[_ -]/)[0]] ||
    (/^(UC|DMC|ADS|Ultra)/i.test(s) ? 'Photo aérienne (avion)' : s);
  const cacheMeta = new Map();
  function couche(zoom) {
    const echelle = 591657527.591555 / 2 ** Math.min(19, Math.round(zoom));
    const i = ECHELLES.findIndex(e => echelle <= e);
    return i < 0 ? 13 : i;
  }
  // → {date: Date|null, res, satellite, fournisseur} ou null
  function photoA(rel, lat, lng, zoom) {
    const id = couche(zoom), cle = `${rel.num}|${id}|${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (!cacheMeta.has(cle)) cacheMeta.set(cle, fetch(`${rel.meta}/${id}/query?geometry=${lng},${lat}&geometryType=esriGeometryPoint&inSR=4326` +
      '&spatialRel=esriSpatialRelIntersects&outFields=SRC_DATE2,SRC_RES,SRC_DESC,NICE_DESC&returnGeometry=false&f=json',
      {signal: AbortSignal.timeout(15000)})
      .then(r => r.json()).then(j => {
        const a = j.features?.[0]?.attributes; if (!a) return null;
        const d = a.SRC_DATE2 ? new Date(a.SRC_DATE2) : null;
        return {date: d && new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), res: a.SRC_RES,
                satellite: nomCapteur(a.SRC_DESC), fournisseur: a.NICE_DESC || ''};
      }).catch(() => { cacheMeta.delete(cle); return null; }));
    return cacheMeta.get(cle);
  }
  const tDate = d => d.getFullYear() + (d.getMonth() + (d.getDate() - 1) / 31) / 12;
  // Parmi les archives publiées un peu avant ou après la date, garde la photo prise le plus tard
  // possible sans dépasser la date ; s'il n'y en a aucune, la plus ancienne qui existe.
  async function choisirPhoto(t, lat, lng, zoom) {
    if (!WAYBACK.length) return null;
    const avant = WAYBACK.filter(w => w.t <= t).pop();
    const limite = Math.max(t, WAYBACK[0].t) + 1;   // les archives publiées jusqu'à un an après
    const candidates = [...(avant ? [avant] : []), ...WAYBACK.filter(w => w.t > t && w.t <= limite)].slice(0, 24);
    const infos = await Promise.all(candidates.map(rel => photoA(rel, lat, lng, zoom).then(p => ({rel, p}))));
    const datees = infos.filter(x => x.p?.date);
    if (!datees.length) return {rel: avant || WAYBACK[0], p: infos[0]?.p || null, exacte: false};
    const ok = datees.filter(x => tDate(x.p.date) <= t + 1e-9);
    if (ok.length) return {...ok.reduce((a, b) => b.p.date > a.p.date ? b : a), exacte: true};
    return {...datees.reduce((a, b) => b.p.date < a.p.date ? b : a), exacte: false};
  }

  const badge = document.getElementById('photo');
  let demandePhoto = 0, minuteurPhoto = null;
  map.on('moveend', () => { clearTimeout(minuteurPhoto); minuteurPhoto = setTimeout(majPhoto, 350); });
  async function majPhoto() {
    if (!WAYBACK.length) { badge.hidden = true; return; }
    const n = ++demandePhoto, c = map.getCenter(), z = map.getZoom(), t = centre;
    const lat = c.lat, lng = ((c.lng + 540) % 360) - 180;
    // 1. Tout de suite : l'archive publiée à cette date (une seule requête)
    const avant = WAYBACK.filter(w => w.t <= t).pop() || WAYBACK[0];
    const p0 = await photoA(avant, lat, lng, z);
    if (n !== demandePhoto) return;
    const suite = p0?.date && WAYBACK.some(w => w.t > t && w.t <= Math.max(t, WAYBACK[0].t) + 1);
    montrerPhoto(t, {rel: avant, p: p0, exacte: !!p0?.date && tDate(p0.date) <= t + 1e-9}, suite);
    if (!suite) return;
    // 2. Puis : une photo plus récente (mais toujours d'avant la date) publiée dans une archive suivante ?
    const choix = await choisirPhoto(t, lat, lng, z);
    if (n !== demandePhoto) return;
    montrerPhoto(t, choix || {rel: avant, p: p0, exacte: true}, false);
  }
  function montrerPhoto(t, choix, recherche) {
    const dernier = WAYBACK[WAYBACK.length - 1];
    // Couche à afficher : l'archive choisie, ou l'image actuelle si c'est la plus récente
    const r = !(t >= dernier.t && choix.rel === dernier) ? choix.rel : null;
    if (r !== release_wb) {
      const ancienne = couche_wb;
      couche_wb = r ? L.tileLayer(r.url, {maxNativeZoom:19, maxZoom:22, zIndex:5, attribution:'Archives © Esri World Imagery Wayback'}).addTo(map) : null;
      // On retire l'ancienne couche seulement quand la nouvelle est chargée (pas d'écran vide)
      if (ancienne) {
        const retirer = () => map.removeLayer(ancienne);
        if (couche_wb) { couche_wb.once('load', retirer); setTimeout(retirer, 5000); } else retirer();
      }
      release_wb = r;
    }
    const p = choix.p, jour = d => Journaux_texte(tDate(d) + 1e-6);
    if (!p || !p.date) {
      badge.innerHTML = '📷 Vue d\'ensemble : mosaïque de plusieurs photos.<br><small>Zoomez pour voir la date de la photo.</small>';
    } else {
      const details = [p.fournisseur, p.satellite, p.res ? (p.res < 1 ? Math.round(p.res * 100) + ' cm' : String(p.res).replace('.', ',') + ' m') + ' par pixel' : '']
        .filter(Boolean).join(' · ');
      const memeJour = Math.abs(tDate(p.date) - t) < 1 / 730;
      const note = memeJour ? 'Prise ce jour-là' : choix.exacte ? `La plus récente au ${Journaux_texte(t)}` : 'Aucune photo avant cette date ici : la plus ancienne disponible';
      badge.innerHTML = `📷 Photo prise le <b>${jour(p.date)}</b><br><small>${note}${details ? ' · ' + window.Carte.esc(details) : ''}` +
        `${recherche ? '<br><i>Recherche d\'une photo plus récente…</i>' : ''}</small>`;
    }
    badge.hidden = false;
  }
  const Journaux_texte = t => window.Journaux ? window.Journaux.texte(window.Journaux.versJour(t)) : String(Math.floor(t));

  // ---------- Mise à jour de la carte selon la date ----------
  let minuteur = null, demande = 0;
  const bientot = () => { clearTimeout(minuteur); minuteur = setTimeout(majCarte, 250); };
  async function majCarte() {
    const n = ++demande, y = Math.floor(centre);
    const infos = [];
    // Images satellite : la photo la plus récente prise au plus tard ce jour-là (voir choisirPhoto)
    majPhoto().catch(e => console.error('majPhoto', e));
    const jour = d => d.toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'});
    if (!WAYBACK.length) infos.push('Images satellite actuelles');
    else if (centre < WAYBACK[0].t) infos.push(`Pas de photo satellite avant ${jour(WAYBACK[0].date)} : la plus ancienne disponible est affichée`);
    else infos.push('Photo satellite la plus récente à cette date');
    // Frontières
    if (y >= DEBUT_ACTUEL) {
      window.Carte.afficherModerne();
      infos.unshift('Frontières actuelles');
    } else {
      const c = CARTES.filter(c => c[0] <= y).pop() || CARTES[0];
      try {
        const couche = await charger(c[1], c[0]);
        if (n !== demande) return;
        window.Carte.afficherHistorique(couche, couche._etiquettes);
        infos.unshift(`Frontières : carte de ${an(c[0])}`);
      } catch {
        if (n !== demande) return;
        infos.unshift(`Impossible de charger la carte de ${an(c[0])}`);
      }
    }
    if (n === demande) infoEl.textContent = infos.join(' · ');
    if (window.Partage) window.Partage.noter();
    if (window.Panneau) window.Panneau.majDate();
  }

  // ---------- Masquer / afficher la frise ----------
  const panneau = document.getElementById('temps'), bascule = document.getElementById('t-bascule');
  bascule.onclick = () => { const cache = panneau.classList.toggle('replie'); bascule.textContent = cache ? 'Afficher la frise du temps' : 'Masquer';
    bascule.setAttribute('aria-expanded', String(!cache)); hauteur(); };
  function hauteur() { document.documentElement.style.setProperty('--th', panneau.offsetHeight + 'px'); map.invalidateSize(); }
  new ResizeObserver(hauteur).observe(panneau);

  // allerJour(année, mois 1-12, jour) : place la frise sur ce jour précis
  const allerJour = (y, m, d) => aller(versT(y, m - 1, d), 0.15);
  // placer(t, s) : sans animation (pour ouvrir un lien partagé) ; renvoie une promesse
  const placer = (t, s) => { stopAnim(); centre = t; span = s; borner(); dessiner(); return majCarte(); };
  window.Temps = {siecle, chercher, lire, allerJour, choisirPhoto, photoA, placer, aller, versT, etat: () => ({centre, span, maintenant: MAINTENANT}), date: () => centre, wayback: () => WAYBACK};
  taille(); majCarte();
}
