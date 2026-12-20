// Lien partageable : le lieu, le zoom, la date et la fiche ouverte sont écrits dans l'adresse.
//   #lieu=48.8584,2.2945&zoom=17&date=1897-05-04&pays=FR
// - Ouvrir un tel lien remet la carte exactement dans cet état.
// - Le bouton Retour du navigateur revient à la date ou au lieu précédent.
// - Le bouton « Partager » copie le lien (ou ouvre le menu de partage du téléphone).
{
  const {map} = window.Carte, T = window.Temps;
  const pad = (n, k = 2) => String(n).padStart(k, '0');

  // ---------- Date <-> texte de l'adresse ----------
  // Jour : 1897-05-04 · mois : 1897-05 · année : 1789 (avec &ans= si la frise montre une autre largeur)
  // Années avant J.-C. : nombre négatif (-52 = 52 av. J.-C.), comme pour la frise.
  function dateVersTexte({centre, span}) {
    if (span <= 1.5 && window.Journaux) {
      const j = window.Journaux.versJour(centre);
      return {date: `${j.y}-${pad(j.m)}-${pad(j.d)}`};
    }
    const y = Math.floor(centre);
    if (span <= 4) return {date: `${y}-${pad(Math.min(12, Math.floor((centre - y) * 12) + 1))}`};
    const ans = Math.round(span);
    return {date: String(y), ans: ans === 16 ? null : String(ans)};
  }
  function texteVersDate(date, ans) {
    let m = date.match(/^(-?\d+)-(\d{1,2})-(\d{1,2})$/);
    if (m) return {t: T.versT(+m[1], +m[2] - 1, +m[3]), span: 0.15};
    m = date.match(/^(-?\d+)-(\d{1,2})$/);
    if (m) return {t: +m[1] + (+m[2] - 0.5) / 12, span: 1.5};
    m = date.match(/^-?\d+$/);
    if (m) return {t: +date + 0.5, span: Math.max(0.05, +ans || 16)};
    return null;
  }

  // ---------- État actuel -> adresse ----------
  function lire() {
    const c = map.getCenter(), z = map.getZoom(), e = T.etat();
    const p = new URLSearchParams();
    const prec = z >= 12 ? 5 : z >= 6 ? 3 : 2;
    p.set('lieu', `${c.lat.toFixed(prec)},${(((c.lng + 540) % 360) - 180).toFixed(prec)}`);
    p.set('zoom', String(Math.round(z * 2) / 2));
    // « Aujourd'hui » n'est pas écrit : le lien reste à jour avec le temps
    if (!(Math.abs(e.centre - e.maintenant) < 0.01 && e.span > 4)) {
      const d = dateVersTexte(e); p.set('date', d.date); if (d.ans) p.set('ans', d.ans);
    }
    const iso = window.Carte.iso(); if (iso) p.set('pays', iso);
    return p;
  }
  const lienDe = p => location.href.split('#')[0] + '#' + decodeURIComponent(p.toString());

  // ---------- Écriture dans l'historique ----------
  // Un changement de date ou un grand déplacement crée une étape (le bouton Retour y revient) ;
  // un petit déplacement remplace simplement l'adresse.
  let minuteur = null, enRestauration = false, dernier = null;
  function noter() {
    if (enRestauration) return;
    clearTimeout(minuteur); minuteur = setTimeout(ecrire, 700);
  }
  function ecrire() {
    if (enRestauration) return;
    const p = lire(), lien = lienDe(p);
    if (lien === location.href) { dernier = p; return; }
    const etape = !dernier || dernier.get('date') !== p.get('date') || dernier.get('pays') !== p.get('pays') ||
      Math.abs(+dernier.get('zoom') - +p.get('zoom')) >= 2 || loin(dernier, p);
    history[etape ? 'pushState' : 'replaceState'](null, '', lien);
    dernier = p;
  }
  function loin(a, b) {
    const [la1, lo1] = a.get('lieu').split(',').map(Number), [la2, lo2] = b.get('lieu').split(',').map(Number);
    const p1 = map.project([la1, lo1]), p2 = map.project([la2, lo2]);
    return p1.distanceTo(p2) > Math.max(map.getSize().x, map.getSize().y);
  }
  map.on('moveend', noter);

  // ---------- Adresse -> état ----------
  async function appliquer(anime) {
    const p = new URLSearchParams(location.hash.slice(1));
    if (![...p.keys()].length) return false;
    enRestauration = true;
    try {
      const [lat, lng] = (p.get('lieu') || '').split(',').map(Number), z = +p.get('zoom');
      if (isFinite(lat) && isFinite(lng) && p.get('lieu')) {
        const zz = isFinite(z) && z > 0 ? Math.min(22, Math.max(2, z)) : map.getZoom();
        anime ? map.flyTo([lat, lng], zz, {duration: 1.2}) : map.setView([lat, lng], zz, {animate: false});
      }
      const d = p.get('date') ? texteVersDate(p.get('date'), p.get('ans')) : {t: T.etat().maintenant, span: 30};
      const iso = p.get('pays');
      // La fiche ne doit pas se fermer pendant le changement de cartes historiques
      const O = window.Carte.options; O.garderFiche++;
      try {
        if (!iso && window.Panneau) window.Panneau.fermer();
        if (d) await (anime ? T.aller(d.t, d.span) : T.placer(d.t, d.span));
        if (iso) window.Carte.ouvrirPays(iso);   // (ré)ouverte pour la nouvelle date
      } finally { O.garderFiche--; }
    } finally {
      // on laisse passer les « moveend » de la restauration avant de réécouter
      setTimeout(() => { enRestauration = false; dernier = lire(); }, 1500);
    }
    return true;
  }
  addEventListener('popstate', () => appliquer(true));
  addEventListener('hashchange', () => { if (!enRestauration && location.href !== (dernier && lienDe(dernier))) appliquer(true); });

  // ---------- Bouton Partager ----------
  const bouton = document.getElementById('partager'), toast = document.getElementById('toast');
  function message(txt) {
    toast.textContent = txt; toast.hidden = false;
    clearTimeout(message.m); message.m = setTimeout(() => toast.hidden = true, 2500);
  }
  bouton.addEventListener('click', async () => {
    clearTimeout(minuteur); ecrire();
    const lien = location.href;
    const date = document.querySelector('#t-date b')?.textContent || '';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({title: 'Carte satellite', text: date ? `La carte au ${date}` : 'Carte satellite', url: lien}); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(lien); message('Lien copié ! Collez-le pour le partager.'); }
    catch { prompt('Copiez ce lien :', lien); }
  });

  window.Partage = {noter, lire: () => lienDe(lire())};

  // Au chargement : ouvrir l'état décrit par l'adresse
  appliquer(false).then(ok => { if (!ok) noter(); });
}
