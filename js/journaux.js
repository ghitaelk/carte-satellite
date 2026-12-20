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

  // Liens vers les numéros d'un jour donné sur Gallica
  function liensJournaux(iso, j) {
    return (window.JOURNAUX?.[iso] || []).filter(([, , a, b]) => j.y >= a && j.y <= b)
      .map(([titre, ark]) => `<a href="https://gallica.bnf.fr/ark:/12148/${ark}/date${code(j)}" target="_blank" rel="noopener">${esc(titre)}</a>`);
  }

  // apres : appelé quand la frise a fini d'aller à la date d'un autre fait divers (pour mettre à jour la fiche)
  function remplir(bloc, iso, apres) {
    const liste = window.FAITS_DIVERS?.[iso];
    if (!liste || !window.Temps) { bloc.remove(); return; }
    let choix = versJour(window.Temps.date());
    // Fait divers le plus proche de la date choisie
    const faits = liste.map(f => ({f, j: lire(f[0])}));
    let i = 0, best = Infinity;
    faits.forEach((x, k) => { const e = Math.abs(jours(x.j) - jours(choix)); if (e < best) { best = e; i = k; } });

    const rendu = () => {
      const {f: [, lieu, titre, resume], j} = faits[i];
      const duJour = liensJournaux(iso, choix);
      const presse = liensJournaux(iso, lendemain(j));
      bloc.innerHTML = `<div class="jx-h">Dans les journaux · ${esc(texte(choix))}</div>
        <article class="jx">
          <div class="jx-d">${esc(texte(j))} · ${esc(lieu)} <span>(${esc(ecart(choix, j))})</span></div>
          <h4>${esc(titre)}</h4>
          <p>${esc(resume)}</p>
          ${presse.length ? `<div class="jx-l">La presse du lendemain : ${presse.join(' · ')}</div>` : ''}
          <a class="jx-w" href="https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(titre)}" target="_blank" rel="noopener">En savoir plus</a>
        </article>
        <div class="jx-nav"><button type="button" data-d="-1" ${i ? '' : 'disabled'}>◀ Précédent</button>
          <button type="button" data-d="1" ${i < faits.length - 1 ? '' : 'disabled'}>Suivant ▶</button></div>
        ${duJour.length ? `<div class="jx-l">Les journaux du ${esc(texte(choix))} sur Gallica : ${duJour.join(' · ')}</div>` : ''}`;
      // Précédent / Suivant : la frise va à la date de ce fait divers, la fiche reste ouverte
      bloc.querySelectorAll('.jx-nav button').forEach(b => b.onclick = ev => {
        ev.stopPropagation(); // le bouton est remplacé : sans ça, Leaflet croit à un clic sur la carte et ferme la fiche
        i += +b.dataset.d; choix = faits[i].j; rendu();
        const O = window.Carte.options, n = ++O.garderFiche;
        window.Temps.allerJour(choix.y, choix.m, choix.d).finally(() => {
          if (n !== O.garderFiche) return; // un autre clic a pris le relais
          O.garderFiche = 0; if (apres) apres();
        });
      });
    };
    rendu();
  }

  window.Journaux = {remplir, versJour, texte};
}
