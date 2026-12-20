// Carte satellite : fonds d'images, pays actuels, capitales, recherche de lieux.
// Expose window.Carte pour la frise du temps (js/temps.js).
{
  const T = {maxNativeZoom:19, maxZoom:22};
  const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {...T, attribution:'Imagerie © Esri, Maxar, Earthstar Geographics'});
  const clarity = L.tileLayer('https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {...T, attribution:'Imagerie © Esri World Imagery (Clarity)'});
  // Noms des villes, villages, quartiers, monuments (dès le zoom 6, avant ce sont les noms des pays en français)
  const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    {...T, zIndex:10, minZoom:6, attribution:'Noms © Esri'});
  // Noms des rues, ponts, stations (quand on zoome de près)
  const roads = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', {...T, zIndex:10, minZoom:14});

  const map = L.map('map', {center:[30,10], zoom:3, minZoom:2, maxZoom:22, layers:[clarity, labels, roads],
    worldCopyJump:true, zoomSnap:0.5, wheelPxPerZoomLevel:90});
  L.control.scale({imperial:false}).addTo(map);
  // Si une tuile « haute netteté » manque, on prend l'imagerie standard (une seule fois)
  clarity.on('tileerror', e => { if (e.tile.src.includes('clarity.maptiles')) e.tile.src = e.tile.src.replace('clarity.maptiles.arcgis.com','server.arcgisonline.com'); });

  const z = document.getElementById('z');
  const majZoom = () => z.textContent = map.getZoom();
  map.on('zoomend', majZoom); majZoom();

  // Bouton "ma position"
  const Loc = L.Control.extend({options:{position:'topleft'}, onAdd(){
    const b = L.DomUtil.create('div','leaflet-bar loc-btn');
    b.title = 'Me localiser'; b.textContent = '◎';
    L.DomEvent.on(b,'click', e => { L.DomEvent.stop(e); map.locate({setView:true, maxZoom:18}); });
    return b; }});
  map.addControl(new Loc());
  map.on('locationerror', () => alert('Position indisponible.'));

  // ---------- Outils ----------
  const CONT = {'Africa':'Afrique','Antarctica':'Antarctique','Asia':'Asie','Europe':'Europe','North America':'Amérique du Nord','Oceania':'Océanie','South America':'Amérique du Sud','Seven seas (open ocean)':'Océans'};
  const SUB = {'Australia and New Zealand':'Australie et Nouvelle-Zélande','Caribbean':'Caraïbes','Central America':'Amérique centrale','Central Asia':'Asie centrale','Eastern Africa':"Afrique de l'Est",'Eastern Asia':"Asie de l'Est",'Eastern Europe':"Europe de l'Est",'Melanesia':'Mélanésie','Micronesia':'Micronésie','Middle Africa':'Afrique centrale','Northern Africa':'Afrique du Nord','Northern America':'Amérique du Nord','Northern Europe':'Europe du Nord','Polynesia':'Polynésie','South America':'Amérique du Sud','South-Eastern Asia':'Asie du Sud-Est','Southern Africa':'Afrique australe','Southern Asia':'Asie du Sud','Southern Europe':'Europe du Sud','Western Africa':"Afrique de l'Ouest",'Western Asia':"Asie de l'Ouest",'Western Europe':"Europe de l'Ouest",'Antarctica':'Antarctique','Seven seas (open ocean)':'Océans'};
  const flag = iso => /^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(...[...iso].map(c => 127397 + c.charCodeAt(0))) : '🏳️';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => n ? n.toLocaleString('fr-FR') + ' hab.' : '—';
  const canvas = L.canvas({padding:0.5});

  // Conteneurs : leur contenu change selon l'époque affichée (actuelle ou historique)
  const grpFrontieres = L.layerGroup().addTo(map);
  const grpNoms = L.layerGroup().addTo(map);
  const grpCapitales = L.layerGroup().addTo(map);

  // ---------- Pays actuels ----------
  const base = {color:'#ffd400', weight:1.3, opacity:0.9, fill:true, fillColor:'#ffd400', fillOpacity:0};
  let selected = null, selBase = base;
  const pays = L.geoJSON(window.PAYS, {
    renderer: canvas, style: () => base,
    onEachFeature(f, layer) {
      layer.bindTooltip(esc(f.properties.n), {sticky:true, direction:'top', offset:[0,-8]});
      layer.on({
        mouseover(){ if (layer !== selected) layer.setStyle({fillOpacity:0.15, weight:2.5}); },
        mouseout(){ if (layer !== selected) layer.setStyle(base); },
        click(e){ select(layer, e.latlng); }
      });
    }
  });

  // Sélection commune (pays actuels et entités historiques)
  function surligner(layer, styleRepos) {
    map.closePopup();
    selected = layer; selBase = styleRepos;
    layer.setStyle({fillOpacity:0.3, weight:3, color:'#fff', fillColor:'#1a73e8'});
  }
  // Pays dont la fiche est ouverte (pour le lien partageable)
  let isoOuvert = null;
  const ficheOuverte = iso => { isoOuvert = iso; if (window.Partage) window.Partage.noter(); };
  map.on('popupclose', () => { if (selected) { selected.setStyle(selBase); selected = null; } ficheOuverte(null); });

  function select(layer, latlng) {
    surligner(layer, base);
    const p = layer.feature.properties;
    const html = `<div class="pp"><h3><span class="fl">${flag(p.iso)}</span>${esc(p.n)}</h3><table>
      <tr><td>Capitale</td><td>${p.cap.length ? p.cap.map(esc).join(', ') : '—'}</td></tr>
      <tr><td>Continent</td><td>${esc(CONT[p.c] || p.c)}</td></tr>
      <tr><td>Région</td><td>${esc(SUB[p.s] || p.s)}</td></tr>
      <tr><td>Population</td><td>${fmt(p.pop)}</td></tr></table>
      <button type="button">Zoomer sur le pays</button><div class="journaux"></div><div class="portraits"></div></div>`;
    const pop = fiche().setLatLng(latlng || [p.ly, p.lx]).setContent(element(html)).openOn(map);
    ficheOuverte(p.iso);
    pop.getElement().querySelector('button').onclick = () => map.flyToBounds(layer.getBounds(), {duration:1.5, maxZoom:12});
    const blocP = pop.getElement().querySelector('.portraits');
    const majPortraits = () => window.Portraits && window.Portraits.remplir(blocP, p.iso, p.n).then(() => pop.update());
    majPortraits();
    const jx = pop.getElement().querySelector('.journaux');
    if (window.Journaux) { window.Journaux.remplir(jx, p.iso, () => { majPortraits(); pop.update(); }); pop.update(); } else jx.remove();
  }

  // Fiche : jamais plus haute que la carte (sinon le bas passe sous la frise) ; on fait défiler son contenu
  const fiche = () => L.popup({maxWidth:400, maxHeight:Math.max(220, map.getSize().y - 100), autoPanPaddingTopLeft:[10,70], autoPanPaddingBottomRight:[10,10]});

  // Contenu de fiche en élément (et non en texte) : pop.update() le garde tel quel, portraits compris
  const element = html => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };

  // ---------- Noms sur la carte (selon le zoom) ----------
  let etiquettes = [];          // [{m: marker, ml: zoom minimal}]
  const etiquette = (lat, lng, texte, ml, grand) => ({ml, m: L.marker([lat, lng], {interactive:false, keyboard:false,
    icon: L.divIcon({className:'', html:`<div class="pays-lbl${grand ? ' big' : ''}">${esc(texte)}</div>`, iconSize:[0,0]})})});
  function majNoms() {
    const z = map.getZoom();
    // Avec les noms Esri affichés, les noms des pays en français s'arrêtent là où ceux d'Esri commencent
    const zMax = map.hasLayer(labels) ? 5.5 : 10;
    etiquettes.forEach(({m, ml}) => { const show = z >= ml - 0.5 && z <= zMax; show ? grpNoms.addLayer(m) : grpNoms.removeLayer(m); });
  }
  map.on('zoomend', majNoms);
  map.on('overlayadd overlayremove', e => { if (e.layer === labels) majNoms(); });
  function setEtiquettes(liste) { grpNoms.clearLayers(); etiquettes = liste; majNoms(); }
  const etiquettesModernes = window.PAYS.features.map(({properties:p}) => etiquette(p.ly, p.lx, p.n, p.ml, p.ml < 3));

  // ---------- Capitales ----------
  const capitales = window.CAPITALES.map(([n, la, lo]) =>
    L.circleMarker([la, lo], {renderer:canvas, radius:4, color:'#fff', weight:1.5, fillColor:'#e53935', fillOpacity:1})
      .bindTooltip(esc(n), {direction:'right', offset:[6,0]}));
  map.on('zoomend', () => capitales.forEach(l => l.setRadius(map.getZoom() >= 5 ? 5 : 3.5)));

  // garderFiche : vrai pendant qu'une fiche fait voyager la frise (la fiche reste ouverte)
  const options = {garderFiche: 0}; // compteur : > 0 tant qu'une fiche fait voyager la frise
  // ---------- Bascule d'époque ----------
  let epoque = null;
  function afficherModerne() {
    if (epoque === 'moderne') return;
    epoque = 'moderne'; if (!options.garderFiche) map.closePopup();
    grpFrontieres.clearLayers(); grpFrontieres.addLayer(pays);
    grpCapitales.clearLayers(); capitales.forEach(c => grpCapitales.addLayer(c));
    setEtiquettes(etiquettesModernes);
  }
  function afficherHistorique(couche, liste) {
    if (epoque === couche) return;
    epoque = couche; if (!options.garderFiche) map.closePopup();
    grpFrontieres.clearLayers(); grpFrontieres.addLayer(couche);
    grpCapitales.clearLayers();
    setEtiquettes(liste);
  }
  afficherModerne();

  L.control.layers(
    {'Satellite (haute netteté)':clarity, 'Satellite (standard)':esri},
    {'Frontières des pays':grpFrontieres, 'Noms des pays':grpNoms, 'Capitales (époque actuelle)':grpCapitales,
     'Noms des villes et villages':labels, 'Noms des rues':roads},
    {position:'topright'}).addTo(map);

  // ---------- Recherche de lieux (OpenStreetMap Nominatim) ----------
  const form = document.getElementById('bar'), q = document.getElementById('q'), res = document.getElementById('results');
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const s = q.value.trim(); if (!s) return;
    // Une date ou une période tapée ici est envoyée à la frise du temps
    if (window.Temps && window.Temps.chercher(s, true)) { res.style.display = 'none'; return; }
    res.style.display = 'block'; res.textContent = 'Recherche…';
    const loc = [];
    pays.eachLayer(l => { if (norm(l.feature.properties.n).includes(norm(s))) loc.push(l); });
    let data = [];
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=fr&q=' + encodeURIComponent(s));
      data = await r.json();
    } catch { if (!loc.length) { res.textContent = 'Erreur de recherche'; return; } }
    res.innerHTML = '';
    loc.slice(0,4).forEach(l => {
      const p = l.feature.properties, d = document.createElement('div');
      d.textContent = flag(p.iso) + '  ' + p.n + ' (pays actuel)';
      d.onclick = () => { res.style.display = 'none'; map.flyToBounds(l.getBounds(), {duration:1.5, maxZoom:12});
        if (epoque === 'moderne') map.once('moveend', () => select(l)); };
      res.appendChild(d);
    });
    if (!data.length && !loc.length) { res.textContent = 'Aucun résultat'; return; }
    data.forEach(p => {
      const d = document.createElement('div');
      d.textContent = p.display_name;
      d.onclick = () => {
        const [s1,n1,w1,e1] = p.boundingbox.map(Number);
        map.flyToBounds([[s1,w1],[n1,e1]], {maxZoom:18, duration:2});
        res.style.display = 'none';
      };
      res.appendChild(d);
    });
  });
  map.on('click', () => res.style.display = 'none');

  // Ouvre la fiche d'un pays actuel à partir de son code (FR, MA…)
  function ouvrirPays(iso, latlng) {
    let trouve = null; pays.eachLayer(l => { if (l.feature.properties.iso === iso) trouve = l; });
    if (trouve) select(trouve, latlng);
    return !!trouve;
  }
  window.Carte = {map, canvas, esc, element, fiche, options, ficheOuverte, iso: () => isoOuvert, ouvrirPays, etiquette, surligner, afficherModerne, afficherHistorique};
}
