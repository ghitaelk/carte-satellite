// Fiche d'un pays dans un panneau : sur le côté (ordinateur) ou en tiroir qui monte du bas (téléphone).
// Trois onglets : Infos, Journaux (fait divers du jour), Portraits (tenues traditionnelles et personnes réelles).
// Les onglets Journaux et Portraits suivent la date de la frise.
{
  const el = document.getElementById('panneau'), titre = document.getElementById('pn-titre');
  const corps = {infos: el.querySelector('[data-p="infos"]'), journaux: el.querySelector('[data-p="journaux"]'), portraits: el.querySelector('[data-p="portraits"]')};
  const onglets = [...el.querySelectorAll('.pn-onglets button')];
  let courant = null, ongletActif = 'infos', derniereDate = null;

  function montrerOnglet(nom) {
    ongletActif = nom;
    onglets.forEach(b => { const a = b.dataset.o === nom; b.setAttribute('aria-selected', String(a)); b.tabIndex = a ? 0 : -1; });
    Object.entries(corps).forEach(([k, c]) => c.hidden = k !== nom);
    el.querySelector('.pn-corps').scrollTop = 0;
    el.classList.remove('replie');
  }
  onglets.forEach(b => b.addEventListener('click', () => montrerOnglet(b.dataset.o)));
  el.querySelector('.pn-onglets').addEventListener('keydown', e => {
    const i = onglets.findIndex(b => b.dataset.o === ongletActif), n = onglets.length;
    const k = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!k) return;
    let j = i; do { j = (j + k + n) % n; } while (onglets[j].hidden && j !== i);
    montrerOnglet(onglets[j].dataset.o); onglets[j].focus(); e.preventDefault(); e.stopPropagation();
  });

  // Contenu qui dépend de la date : refait à chaque changement de date
  function remplirDate() {
    if (!courant) return;
    derniereDate = window.Temps ? window.Temps.date() : null;
    const {iso, nomPays} = courant, ici = courant;
    const jx = document.createElement('div'); jx.className = 'journaux';
    corps.journaux.replaceChildren(jx);
    if (iso && window.Journaux) window.Journaux.remplir(jx, iso, null, nomPays);
    else jx.remove();
    if (!jx.isConnected) corps.journaux.innerHTML = '<p class="pn-vide">Pas de fait divers pour ce pays à cette date.</p>';
    const pt = document.createElement('div'); pt.className = 'portraits';
    corps.portraits.replaceChildren(pt);
    if (iso && window.Portraits) window.Portraits.remplir(pt, iso, nomPays).then(() => {
      if (courant === ici && !pt.isConnected) corps.portraits.innerHTML = '<p class="pn-vide">Pas de portrait pour ce pays.</p>';
    });
    else corps.portraits.innerHTML = '<p class="pn-vide">Pas de portrait pour ce lieu.</p>';
  }

  // o : {titre (html), infos (html), iso, nomPays, historique (bool), onFermer, onglet}
  function ouvrir(o) {
    if (courant) fermer(true);
    courant = o;
    titre.innerHTML = o.titre;
    corps.infos.innerHTML = o.infos;
    if (o.apresInfos) o.apresInfos(corps.infos);
    el.hidden = false; el.classList.remove('replie');
    document.body.classList.add('avec-panneau');
    remplirDate();
    montrerOnglet(o.onglet || ongletActif || 'infos');
    if (window.Carte) window.Carte.ficheOuverte(o.iso || null);
  }
  function fermer(remplace) {
    if (!courant) return;
    const c = courant; courant = null;
    if (c.onFermer) c.onFermer();
    if (!remplace) {
      el.hidden = true; document.body.classList.remove('avec-panneau');
      if (window.Carte) window.Carte.ficheOuverte(null);
    }
  }
  document.getElementById('pn-fermer').addEventListener('click', () => fermer());
  addEventListener('keydown', e => { if (e.key === 'Escape' && courant && !document.querySelector('dialog[open]')) fermer(); });
  // Téléphone : toucher la poignée replie ou déplie le tiroir
  el.querySelector('.pn-tete').addEventListener('click', e => { if (e.target.closest('button')) return; el.classList.toggle('replie'); });

  // Appelé par la frise après chaque changement de date
  function majDate() {
    if (!courant || !window.Temps) return;
    const d = window.Temps.date();
    if (derniereDate !== null && Math.abs(d - derniereDate) < 1 / 730) return;   // même jour
    remplirDate();
  }
  // Changement de carte historique : la fiche d'un État ancien n'a plus de sens, celle d'un pays actuel reste
  function changementEpoque() {
    if (courant && courant.historique && !(window.Carte && window.Carte.options.garderFiche)) fermer();
  }

  window.Panneau = {ouvrir, fermer, majDate, changementEpoque, onglet: montrerOnglet, ouvert: () => !!courant, iso: () => courant?.iso || null};
}
