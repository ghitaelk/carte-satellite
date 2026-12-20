// Avant / après : deux archives satellite superposées au même endroit, séparées par un curseur à faire glisser.
// À gauche « avant », à droite « après ». La vraie date de chaque photo (au centre de la vue) est affichée.
{
  const {map, esc} = window.Carte;
  const barre = document.getElementById('cmp'), ligne = document.getElementById('cmp-ligne');
  const selA = document.getElementById('cmp-avant'), selB = document.getElementById('cmp-apres');
  const dateA = document.getElementById('cmp-date-a'), dateB = document.getElementById('cmp-date-b');
  let actif = false, coucheA = null, coucheB = null, x = 0.5;
  const jour = d => d.toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}).replace(/^1 /, '1er ');

  function couche(r, z) {
    return L.tileLayer(r.url, {maxNativeZoom: 19, maxZoom: 22, zIndex: z}).addTo(map);
  }
  // Découpe : chaque couche ne se dessine que de son côté de la ligne
  function decouper() {
    if (!actif) return;
    const t = map.getSize(), px = Math.round(t.x * x);
    const nw = map.containerPointToLayerPoint([0, 0]), se = map.containerPointToLayerPoint(t), c = map.containerPointToLayerPoint([px, 0]).x;
    if (coucheA) coucheA.getContainer().style.clip = `rect(${nw.y}px, ${c}px, ${se.y}px, ${nw.x}px)`;
    if (coucheB) coucheB.getContainer().style.clip = `rect(${nw.y}px, ${se.x}px, ${se.y}px, ${c}px)`;
    ligne.style.left = px + 'px';
    ligne.setAttribute('aria-valuenow', String(Math.round(x * 100)));
  }
  async function dates() {
    const W = window.Temps.wayback(), c = map.getCenter(), z = map.getZoom(), lng = ((c.lng + 540) % 360) - 180;
    for (const [sel, el] of [[selA, dateA], [selB, dateB]]) {
      const r = W.find(w => w.num === sel.value); if (!r) continue;
      el.textContent = 'Archive du ' + jour(r.date);
      const p = await window.Temps.photoA(r, c.lat, lng, z).catch(() => null);
      if (p?.date && sel.value === r.num) el.textContent = 'Photo du ' + jour(p.date);
      else if (!p?.date && z < 10) el.textContent = 'Zoomez pour la date de la photo';
    }
  }
  function changer() {
    const W = window.Temps.wayback();
    const a = W.find(w => w.num === selA.value), b = W.find(w => w.num === selB.value);
    if (coucheA) map.removeLayer(coucheA); if (coucheB) map.removeLayer(coucheB);
    coucheA = a ? couche(a, 7) : null; coucheB = b ? couche(b, 6) : null;
    decouper(); dates();
  }
  function ouvrir() {
    const o = document.getElementById('t-options'); if (o && !o.hidden) document.getElementById('t-opts').click();
    const W = window.Temps.wayback();
    if (!W.length) { window.Carte.annoncer('Les archives satellite ne sont pas encore chargées, réessayez dans un instant.'); return; }
    const opt = W.map(w => `<option value="${esc(w.num)}">${esc(jour(w.date))}</option>`).join('');
    selA.innerHTML = opt; selB.innerHTML = opt;
    selA.value = W[0].num; selB.value = W[W.length - 1].num;
    actif = true; barre.hidden = false; ligne.hidden = false; x = 0.5;
    if (map.getZoom() < 12) window.Carte.annoncer('Zoomez sur un endroit (une ville, un quartier) pour bien voir les changements.');
    changer();
  }
  function fermer() {
    actif = false; barre.hidden = true; ligne.hidden = true;
    if (coucheA) map.removeLayer(coucheA); if (coucheB) map.removeLayer(coucheB); coucheA = coucheB = null;
  }
  document.getElementById('t-compare').addEventListener('click', () => actif ? fermer() : ouvrir());
  document.getElementById('cmp-fermer').addEventListener('click', fermer);
  selA.addEventListener('change', changer); selB.addEventListener('change', changer);
  map.on('move zoom resize', decouper);
  map.on('moveend', () => { if (actif) dates(); });

  // Glisser la ligne (souris, doigt) ou la déplacer au clavier
  const poignee = ligne.querySelector('.cmp-poignee');
  let glisse = false;
  const bouger = e => { if (!glisse) return; const r = map.getContainer().getBoundingClientRect();
    x = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)); decouper(); e.preventDefault(); };
  poignee.addEventListener('pointerdown', e => { glisse = true; poignee.setPointerCapture(e.pointerId); map.dragging.disable(); e.preventDefault(); });
  poignee.addEventListener('pointermove', bouger);
  const fin = () => { if (glisse) { glisse = false; map.dragging.enable(); } };
  poignee.addEventListener('pointerup', fin); poignee.addEventListener('pointercancel', fin);
  ligne.addEventListener('keydown', e => {
    const k = {ArrowLeft: -0.05, ArrowRight: 0.05}[e.key]; if (!k) return;
    x = Math.min(0.98, Math.max(0.02, x + k)); decouper(); e.preventDefault(); e.stopPropagation();
  });
  ['pointerdown', 'wheel', 'dblclick', 'click'].forEach(t => L.DomEvent.disableClickPropagation(ligne));

  window.Comparer = {ouvrir, fermer};
}
