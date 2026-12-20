// Petit guide à la première visite : trois bulles (chercher un lieu, voyager dans le temps, cliquer sur un pays).
// Il ne revient pas ensuite (mémorisé dans le navigateur) ; le bouton « Guide » des options le rejoue.
{
  const ETAPES = [
    {cible: '#q', titre: 'Où et quand ?', texte: 'Tapez un lieu, une date, ou les deux : « Paris 1789 », « Maroc XIXe siècle », « Tour Eiffel ». La carte et la frise vous y emmènent.'},
    {cible: '#t-frise', titre: 'Voyagez dans le temps', texte: 'Faites glisser la frise (ou utilisez les flèches ← → du clavier) : les frontières, les photos satellite et les événements changent avec la date.'},
    {cible: '#map', titre: 'Cliquez sur un pays', texte: 'La carte zoome sur le pays et sa fiche s\'ouvre : ce qui s\'est passé à cette date, portraits. Cliquez encore pour zoomer sur la ville, puis sur le quartier.', centre: true},
    {cible: '#b-histoires', titre: 'Suivez une histoire', texte: 'Des voyages guidés (Révolution française, Maroc, Berlin, Dubaï…). Dans « Plus d\'options » : un quiz et votre carnet d\'explorateur.'}
  ];
  const CLE = 'carte-satellite-guide-vu';
  let bulle = null, anneau = null, i = 0;

  function fermer() {
    bulle?.remove(); anneau?.remove(); bulle = anneau = null;
    try { localStorage.setItem(CLE, '1'); } catch {}
    removeEventListener('resize', placer);
  }
  function placer() {
    if (!bulle) return;
    const e = ETAPES[i], c = document.querySelector(e.cible).getBoundingClientRect();
    const b = bulle.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    let x, y, fleche;
    if (e.centre) {
      x = (W - b.width) / 2; y = Math.max(80, (c.top + c.bottom) / 2 - b.height - 30); fleche = 'bas';
      anneau.style.cssText = `left:${W / 2 - 22}px;top:${y + b.height + 14}px;width:44px;height:44px;border-radius:50%`;
    } else {
      const dessous = c.bottom + b.height + 16 < H;
      y = dessous ? c.bottom + 14 : c.top - b.height - 14; fleche = dessous ? 'haut' : 'bas';
      x = Math.min(W - b.width - 10, Math.max(10, c.left + c.width / 2 - b.width / 2));
      anneau.style.cssText = `left:${c.left - 4}px;top:${c.top - 4}px;width:${c.width + 8}px;height:${c.height + 8}px;border-radius:12px`;
    }
    bulle.style.left = x + 'px'; bulle.style.top = y + 'px'; bulle.dataset.fleche = fleche;
    const fx = e.centre ? W / 2 : c.left + c.width / 2;
    bulle.style.setProperty('--fx', Math.min(b.width - 20, Math.max(20, fx - x)) + 'px');
  }
  function montrer() {
    const e = ETAPES[i], dernier = i === ETAPES.length - 1;
    bulle.innerHTML = `<div class="gd-n">${i + 1} / ${ETAPES.length}</div><h3>${e.titre}</h3><p>${e.texte}</p>
      <div class="gd-b"><button type="button" class="gd-passer">Passer</button><button type="button" class="gd-ok">${dernier ? 'C\'est parti !' : 'Suivant'}</button></div>`;
    bulle.querySelector('.gd-passer').onclick = fermer;
    bulle.querySelector('.gd-ok').onclick = () => { if (dernier) fermer(); else { i++; montrer(); } };
    if (dernier) bulle.querySelector('.gd-passer').hidden = true;
    requestAnimationFrame(placer);
    bulle.querySelector('.gd-ok').focus();
  }
  function lancer() {
    fermer(); i = 0;
    anneau = Object.assign(document.createElement('div'), {className: 'gd-anneau'});
    bulle = Object.assign(document.createElement('div'), {className: 'gd-bulle'});
    bulle.setAttribute('role', 'dialog'); bulle.setAttribute('aria-label', 'Guide');
    document.body.append(anneau, bulle);
    addEventListener('resize', placer);
    montrer();
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && bulle) fermer(); });
  document.getElementById('t-guide')?.addEventListener('click', lancer);

  let vu = false; try { vu = !!localStorage.getItem(CLE); } catch {}
  // Pas pendant l'ouverture d'un lien partagé (la personne sait déjà ce qu'elle regarde)
  if (!vu && !location.hash) setTimeout(lancer, 1200);
  window.Guide = {lancer};
}
