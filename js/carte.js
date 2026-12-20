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
    worldCopyJump:true, keyboard:false, zoomSnap:0.5, wheelPxPerZoomLevel:90});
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

  // Bouton « vue du monde » : revient à la carte entière et ferme la fiche ouverte
  const Monde = L.Control.extend({options:{position:'topleft'}, onAdd(){
    const b = L.DomUtil.create('button','leaflet-bar loc-btn monde-btn');
    b.type = 'button'; b.title = 'Revenir à la vue du monde'; b.setAttribute('aria-label', 'Revenir à la vue du monde'); b.textContent = '🌍';
    L.DomEvent.on(b,'click', e => { L.DomEvent.stop(e); if (window.Panneau) window.Panneau.fermer(); map.flyTo([30,10], 3, {duration:1.2}); });
    return b; }});
  map.addControl(new Monde());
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
        click(e){ cliquer(layer, e.latlng, () => select(layer), () => isoOuvert === f.properties.iso); }
      });
    }
  });

  // ---------- Clic : on zoome d'un cran (pays → ville → quartier → rue) ----------
  const toast = document.getElementById('toast');
  function annoncer(txt) {
    toast.textContent = txt; toast.hidden = false;
    clearTimeout(annoncer.m); annoncer.m = setTimeout(() => toast.hidden = true, 2200);
  }
  // Marge pour que le panneau ne cache pas l'endroit visé
  function marges() {
    const pn = document.getElementById('panneau');
    if (!pn || pn.hidden) return {paddingTopLeft: [20, 70], paddingBottomRight: [20, 20]};
    return innerWidth <= 700 ? {paddingTopLeft: [20, 70], paddingBottomRight: [20, pn.offsetHeight + 20]}
                             : {paddingTopLeft: [20, 70], paddingBottomRight: [pn.offsetWidth + 30, 20]};
  }
  // Niveaux : jusqu'à quel zoom on est « à l'échelle » de ce niveau, niveau Nominatim, zoom visé au plus
  const NIVEAUX = [{jusque: 9, nom: 10, z: 12, quoi: 'ville'}, {jusque: 13, nom: 14, z: 15, quoi: 'quartier'}, {jusque: 16.5, nom: 17, z: 18.5, quoi: 'rue'}];
  let enCours = 0;
  async function zoomerDansLieu(latlng) {
    const z = map.getZoom(), n = NIVEAUX.find(n => z < n.jusque);
    if (!n) return;
    const ici = ++enCours;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&accept-language=fr&zoom=${n.nom}&lat=${latlng.lat}&lon=${latlng.lng}`).then(r => r.json());
      if (ici !== enCours) return;
      const b = r.boundingbox && r.boundingbox.map(Number);
      const nom = r.name || (r.display_name || '').split(',')[0];
      if (b) {
        const bornes = L.latLngBounds([b[0], b[2]], [b[1], b[3]]);
        // La zone trouvée doit nous rapprocher, sinon on zoome simplement sur le point cliqué
        if (map.getBoundsZoom(bornes) > z + 0.7) map.flyToBounds(bornes, {...marges(), maxZoom: n.z, duration: 1.2});
        else map.flyTo(latlng, Math.min(n.z, z + 3), {duration: 1.2});
      } else map.flyTo(latlng, Math.min(n.z, z + 3), {duration: 1.2});
      if (nom) annoncer(nom);
    } catch { map.flyTo(latlng, Math.min(19, z + 3), {duration: 1.2}); }
  }
  // Clic sur un pays (ou un État ancien) : d'abord le pays entier, puis la ville, etc.
  // ouvrir : ouvre sa fiche ; memePays(p) : vrai si la fiche ouverte est déjà la sienne
  function cliquer(layer, latlng, ouvrir, memePays) {
    const zPays = map.getBoundsZoom(layer.getBounds(), false, L.point(40, 120));
    if (map.getZoom() < zPays - 0.5) {
      ouvrir();   // d'abord la fiche : la marge tient compte du panneau
      map.flyToBounds(layer.getBounds(), {...marges(), duration: 1.3, maxZoom: 12});
    } else {
      if (!(window.Panneau && window.Panneau.ouvert() && memePays())) ouvrir();
      zoomerDansLieu(latlng);
    }
  }

  // Sélection commune (pays actuels et entités historiques) ; renvoie la fonction qui annule le surlignage
  function surligner(layer, styleRepos) {
    selected = layer; selBase = styleRepos;
    layer.setStyle({fillOpacity:0.3, weight:3, color:'#fff', fillColor:'#1a73e8'});
    return () => { layer.setStyle(styleRepos); if (selected === layer) selected = null; };
  }
  // Pays dont la fiche est ouverte (pour le lien partageable)
  let isoOuvert = null;
  const ficheOuverte = iso => { isoOuvert = iso; if (window.Partage) window.Partage.noter(); };

  function select(layer) {
    const p = layer.feature.properties;
    const annuler = surligner(layer, base);
    window.Panneau.ouvrir({
      titre: `<span class="fl">${flag(p.iso)}</span>${esc(p.n)}`, iso: p.iso, nomPays: p.n, onFermer: annuler,
      infos: `<table class="pn-table">
        <tr><td>Capitale</td><td>${p.cap.length ? p.cap.map(esc).join(', ') : '—'}</td></tr>
        <tr><td>Continent</td><td>${esc(CONT[p.c] || p.c)}</td></tr>
        <tr><td>Région</td><td>${esc(SUB[p.s] || p.s)}</td></tr>
        <tr><td>Population</td><td>${fmt(p.pop)}</td></tr></table>
        <button type="button" class="pn-bouton">Zoomer sur le pays</button>
        <a class="pn-lien" href="https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(p.n)}" target="_blank" rel="noopener">En savoir plus sur Wikipédia</a>`,
      apresInfos: c => c.querySelector('button').onclick = () => map.flyToBounds(layer.getBounds(), {duration:1.5, maxZoom:12})
    });
  }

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
      .bindTooltip(esc(n), {direction:'right', offset:[6,0]})
      .on('click', e => { L.DomEvent.stopPropagation(e); map.flyTo([la, lo], Math.max(map.getZoom() + 1, 12), {duration: 1.3}); annoncer(n); }));
  map.on('zoomend', () => capitales.forEach(l => l.setRadius(map.getZoom() >= 5 ? 5 : 3.5)));

  // garderFiche : vrai pendant qu'une fiche fait voyager la frise (la fiche reste ouverte)
  const options = {garderFiche: 0}; // compteur : > 0 tant qu'une fiche fait voyager la frise
  // ---------- Bascule d'époque ----------
  let epoque = null;
  function afficherModerne() {
    if (epoque === 'moderne') return;
    epoque = 'moderne'; if (window.Panneau) window.Panneau.changementEpoque();
    grpFrontieres.clearLayers(); grpFrontieres.addLayer(pays);
    grpCapitales.clearLayers(); capitales.forEach(c => grpCapitales.addLayer(c));
    setEtiquettes(etiquettesModernes);
  }
  function afficherHistorique(couche, liste) {
    if (epoque === couche) return;
    epoque = couche; if (window.Panneau) window.Panneau.changementEpoque();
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
  // « Où et quand ? » : on sépare la date (à la fin ou au début) du lieu. « Paris 1789 », « Maroc XIXe siècle », « 1789 »…
  function decouper(s) {
    const mots = s.split(/\s+/);
    if (!window.Temps) return {lieu: s, quand: ''};
    for (let k = mots.length; k >= 1; k--) {
      const fin = mots.slice(-k).join(' '), debut = mots.slice(0, k).join(' ');
      if (window.Temps.lire(fin, true)) return {lieu: mots.slice(0, -k).join(' '), quand: fin};
      if (window.Temps.lire(debut, true)) return {lieu: mots.slice(k).join(' '), quand: debut};
    }
    return {lieu: s, quand: ''};
  }
  function allerPays(l) {
    map.flyToBounds(l.getBounds(), {duration:1.5, maxZoom:12, ...marges()});
    if (epoque === 'moderne') map.once('moveend', () => select(l));
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const s0 = q.value.trim(); if (!s0) return;
    const {lieu, quand} = decouper(s0);
    const s = lieu.replace(/[\s,]+(en|a|à|au|aux|le|la|les|dans)$/i, '').replace(/^(en|a|à|au|aux)\s+/i, '').trim();
    if (quand) window.Temps.chercher(quand, true);
    if (!s) { res.style.display = 'none'; return; }
    res.style.display = 'block'; res.textContent = 'Recherche…';
    const loc = [];
    pays.eachLayer(l => { if (norm(l.feature.properties.n).includes(norm(s))) loc.push(l); });
    // Nom exact d'un pays : on y va directement
    const exact = loc.find(l => norm(l.feature.properties.n) === norm(s));
    if (exact) { res.style.display = 'none'; allerPays(exact); return; }
    let data = [];
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=fr&q=' + encodeURIComponent(s));
      data = await r.json();
    } catch { if (!loc.length) { res.textContent = 'Erreur de recherche'; return; } }
    const allerA = p => { const [s1,n1,w1,e1] = p.boundingbox.map(Number); map.flyToBounds([[s1,w1],[n1,e1]], {maxZoom:18, duration:2}); res.style.display = 'none'; };
    // Avec une date, on va tout de suite au premier lieu trouvé
    if (quand && data.length && !loc.length) { allerA(data[0]); return; }
    res.innerHTML = '';
    loc.slice(0,4).forEach(l => {
      const p = l.feature.properties, d = document.createElement('div');
      d.textContent = flag(p.iso) + '  ' + p.n + ' (pays actuel)';
      d.onclick = () => { res.style.display = 'none'; allerPays(l); };
      res.appendChild(d);
    });
    if (!data.length && !loc.length) { res.textContent = quand ? 'Lieu introuvable (la date a bien été choisie)' : 'Aucun résultat'; return; }
    data.forEach(p => {
      const d = document.createElement('div');
      d.textContent = p.display_name;
      d.onclick = () => allerA(p);
      res.appendChild(d);
    });
  });
  map.on('click', () => res.style.display = 'none');

  // Ouvre la fiche d'un pays actuel à partir de son code (FR, MA…)
  function ouvrirPays(iso) {
    let trouve = null; pays.eachLayer(l => { if (l.feature.properties.iso === iso) trouve = l; });
    if (trouve) select(trouve);
    return !!trouve;
  }
  function couchePays(iso) { let t = null; pays.eachLayer(l => { if (l.feature.properties.iso === iso) t = l; }); return t; }
  // Quiz : cacher les noms (pays, capitales, villes) pour ne pas donner la réponse
  function masquerNoms(oui) {
    [grpNoms, grpCapitales, labels, roads].forEach(g => oui ? map.removeLayer(g) : map.addLayer(g));
  }
  window.Carte = {flag, CONT, couchePays, allerPays, masquerNoms, map, canvas, esc, element, options, cliquer, annoncer, marges, ficheOuverte, iso: () => isoOuvert, ouvrirPays, etiquette, surligner, afficherModerne, afficherHistorique};
}
