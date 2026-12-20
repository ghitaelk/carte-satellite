// « Je voyage » : une vidéo accélérée (timelapse) de la vue actuelle de la carte, entre deux dates.
// - Vue large (zoom ≤ 9) : une image par jour, NASA GIBS (MODIS Terra, depuis le 24 février 2000)
// - Vue zoomée : les archives Esri World Imagery Wayback (une nouvelle image tous les quelques mois, depuis 2014)
// La vidéo est fabriquée dans le navigateur (canvas + MediaRecorder), rien n'est envoyé à un serveur.
{
  const {map, esc} = window.Carte;
  const $ = id => document.getElementById(id);
  const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const NASA_DEBUT = '2000-02-24', NASA_ZOOM = 9;
  const nasa = (jour, z, y, x) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${jour}/GoogleMapsCompatible_Level9/${z}/${y}/${x}.jpg`;

  const dlg = $('voyage'), etat = $('v-etat'), barre = $('v-barre'), sortie = $('v-sortie');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lireDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const joli = d => `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;

  // ---------- Ouverture du panneau ----------
  function source() {
    const s = $('v-source').value;
    return s === 'auto' ? (map.getZoom() <= NASA_ZOOM ? 'nasa' : 'esri') : s;
  }
  function majInfos() {
    const s = source(), z = map.getZoom();
    $('v-zone').textContent = `La vidéo filme exactement la vue actuelle de la carte (zoom ${z}). Pour changer d'endroit, fermez ce panneau, déplacez ou zoomez la carte, puis rouvrez « Je voyage ».`;
    $('v-src-info').textContent = s === 'nasa'
      ? `Une image par jour (satellite Terra de la NASA, environ 250 m par pixel, depuis le 24 février 2000). Idéal pour un pays, une région, les nuages, la neige, les saisons.${z > NASA_ZOOM ? ' Votre vue est très zoomée : les images seront floues, car elles ne vont pas plus loin que le zoom 9.' : ''}`
      : `Archives Esri : de vraies images très détaillées, mais une nouvelle image seulement tous les quelques mois pour un même endroit (depuis 2014). Les images identiques sont retirées : la vidéo ne garde que les vrais changements.`;
    $('v-cadence-l').hidden = s !== 'nasa';
    $('v-debut').min = s === 'nasa' ? NASA_DEBUT : '2014-02-20';
  }
  $('t-voyage').onclick = () => {
    const hier = new Date(); hier.setDate(hier.getDate() - 1);
    if (!$('v-fin').value) $('v-fin').value = iso(hier);
    if (!$('v-debut').value) { const d = new Date(hier); d.setDate(d.getDate() - 60); $('v-debut').value = iso(d); }
    $('v-fin').max = iso(hier);
    majInfos();
    sortie.innerHTML = ''; etat.textContent = ''; barre.value = 0; $('v-creer').disabled = false;   // nouveau voyage
    dlg.showModal();
  };
  $('v-source').onchange = majInfos;
  $('v-fermer').onclick = () => { annuler = true; dlg.close(); };
  dlg.addEventListener('close', () => { annuler = true; });

  // ---------- Géométrie : quelles tuiles couvrent la vue ----------
  function cadrage(zMax) {
    const taille = map.getSize();
    const ech = Math.min(1, 1280 / taille.x);                    // vidéo de 1280 px de large au plus
    const W = Math.round(taille.x * ech / 2) * 2, H = Math.round(taille.y * ech / 2) * 2;
    const z = Math.max(0, Math.min(zMax, Math.floor(map.getZoom())));
    const k = 2 ** (map.getZoom() - z) * ech;                    // agrandissement des tuiles dans la vidéo
    const c = map.project(map.getCenter(), z);
    const x0 = c.x - W / 2 / k, y0 = c.y - H / 2 / k, n = 2 ** z;
    const tuiles = [];
    for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H / k) / 256); ty++) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W / k) / 256); tx++)
        tuiles.push({x: ((tx % n) + n) % n, y: ty, dx: (tx * 256 - x0) * k, dy: (ty * 256 - y0) * k, t: 256 * k});
    }
    return {W, H, z, tuiles};
  }

  // ---------- Téléchargement avec plusieurs requêtes en parallèle ----------
  let annuler = false;
  async function enParallele(taches, n, auFil) {
    let i = 0, faits = 0;
    const res = new Array(taches.length);
    await Promise.all(Array.from({length: n}, async () => {
      while (i < taches.length && !annuler) { const k = i++; res[k] = await taches[k](); auFil(++faits); }
    }));
    return res;
  }
  async function image(url) {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      return {url: r.url, bmp: await createImageBitmap(await r.blob())};
    } catch { return null; }
  }

  // ---------- Fabrication de la vidéo ----------
  $('v-form').addEventListener('submit', async e => {
    e.preventDefault();
    annuler = false; sortie.innerHTML = ''; barre.value = 0;
    const s = source(), d1 = lireDate($('v-debut').value), d2 = lireDate($('v-fin').value);
    if (!(d1 < d2)) { etat.textContent = 'La date de fin doit être après la date de début.'; return; }
    const fps = +$('v-vitesse').value, avecDate = $('v-date').checked;
    const {W, H, z, tuiles} = cadrage(s === 'nasa' ? NASA_ZOOM : 19);
    $('v-creer').disabled = true;

    // Liste des dates à filmer
    let dates = [];
    if (s === 'nasa') {
      const jours = Math.round((d2 - d1) / 864e5) + 1;
      let pas = +$('v-cadence').value || Math.max(1, Math.ceil(jours / 365));
      for (let d = new Date(d1); d <= d2; d.setDate(d.getDate() + pas)) {
        const jour = iso(d);
        dates.push({date: new Date(d), url: t => nasa(jour, z, t.y, t.x)});
      }
    } else {
      const wb = (window.Temps?.wayback() || []).filter(r => r.date >= d1 && r.date <= d2);
      dates = wb.map(r => ({date: r.date, rel: r, url: t => r.url.replace('{z}', z).replace('{y}', t.y).replace('{x}', t.x)}));
    }
    if (!dates.length) { etat.textContent = 'Aucune image disponible entre ces deux dates.'; $('v-creer').disabled = false; return; }

    // 1. Télécharger et composer chaque image
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const total = dates.length * tuiles.length;
    etat.textContent = `Téléchargement des images : 0 / ${dates.length}`;
    const images = [];
    let precedent = '', datePrec = '';
    for (let i = 0; i < dates.length && !annuler; i++) {
      const res = await enParallele(tuiles.map(t => () => image(dates[i].url(t))), 8, f => barre.value = (i * tuiles.length + f) / total);
      if (res.every(r => !r)) continue;                           // jour sans aucune image
      const signature = res.map(r => r?.url).join('|');
      if (s === 'esri' && signature === precedent) continue;      // archive identique à la précédente
      precedent = signature;
      // Archives Esri : la vraie date de prise de vue au centre de l'image
      let texteDate = joli(dates[i].date);
      if (s === 'esri' && window.Temps?.photoA) {
        const c = window.Carte.map.getCenter(), lng = ((c.lng + 540) % 360) - 180;
        const p = await window.Temps.photoA(dates[i].rel, c.lat, lng, z) || await window.Temps.photoA(dates[i].rel, c.lat, lng, z);
        texteDate = 'Archive du ' + joli(dates[i].date);           // si Esri ne donne pas la date de la photo
        if (p?.date) {
          if (p.date > d2) { res.forEach(r => r?.bmp.close()); continue; } // photo prise après la date de fin
          if (iso(p.date) === datePrec) { res.forEach(r => r?.bmp.close()); continue; } // même photo, déjà filmée
          datePrec = iso(p.date); texteDate = 'Photo du ' + joli(p.date);
        }
      }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      res.forEach((r, k) => { if (r) { const t = tuiles[k]; ctx.drawImage(r.bmp, t.dx, t.dy, t.t + 0.5, t.t + 0.5); r.bmp.close(); } });
      if (avecDate) legende(ctx, W, H, texteDate, s);
      images.push(await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.9)));
      etat.textContent = `Téléchargement des images : ${i + 1} / ${dates.length}` + (s === 'esri' ? ` (${images.length} différentes)` : '');
    }
    if (annuler) { etat.textContent = 'Annulé.'; $('v-creer').disabled = false; return; }
    if (!images.length) { etat.textContent = 'Aucune image n\'a pu être téléchargée pour cette zone.'; $('v-creer').disabled = false; return; }

    // 2. Enregistrer la vidéo, image par image
    etat.textContent = `Enregistrement de la vidéo (${images.length} images, ${Math.ceil(images.length / fps)} s)… gardez cet onglet ouvert.`;
    const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const type = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) { etat.textContent = 'Ce navigateur ne sait pas enregistrer de vidéo. Essayez Chrome, Edge, Firefox ou Safari récent.'; $('v-creer').disabled = false; return; }
    const flux = cv.captureStream(fps), rec = new MediaRecorder(flux, {mimeType: type, videoBitsPerSecond: 8e6});
    const morceaux = []; rec.ondataavailable = ev => ev.data.size && morceaux.push(ev.data);
    const fini = new Promise(ok => rec.onstop = ok);
    rec.start();
    for (let i = 0; i < images.length && !annuler; i++) {
      const bmp = await createImageBitmap(images[i]); ctx.drawImage(bmp, 0, 0); bmp.close();
      barre.value = (i + 1) / images.length;
      await new Promise(ok => setTimeout(ok, 1000 / fps));
    }
    await new Promise(ok => setTimeout(ok, 1000 / fps));
    rec.stop(); await fini;
    $('v-creer').disabled = false;
    if (annuler) { etat.textContent = 'Annulé.'; return; }

    // 3. Montrer et proposer le téléchargement
    const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
    const blob = new Blob(morceaux, {type: type.split(';')[0]}), url = URL.createObjectURL(blob);
    const nom = `voyage-${iso(d1)}-${iso(d2)}.${ext}`;
    sortie.innerHTML = `<video src="${url}" controls autoplay loop muted playsinline></video>
      <a class="v-dl" href="${url}" download="${esc(nom)}">Télécharger la vidéo (${ext.toUpperCase()}, ${(blob.size / 1e6).toFixed(1)} Mo)</a>`;
    etat.textContent = `Vidéo prête : ${images.length} images, du ${joli(dates[0].date)} au ${joli(dates[dates.length - 1].date)}.`;
  });

  function legende(ctx, W, H, texte, s) {
    const t = Math.max(16, Math.round(H / 18));
    ctx.font = `600 ${t}px system-ui, sans-serif`; ctx.textBaseline = 'bottom';
    const w = ctx.measureText(texte).width;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(12, H - t * 1.6 - 12, w + t, t * 1.6);
    ctx.fillStyle = '#ffd400'; ctx.fillText(texte, 12 + t / 2, H - 12 - t * 0.3);
    ctx.font = `${Math.round(t * 0.5)}px system-ui, sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.85)';
    const credit = s === 'nasa' ? 'NASA GIBS · MODIS Terra' : 'Esri World Imagery Wayback';
    ctx.fillText(credit, W - ctx.measureText(credit).width - 10, H - 8);
  }
}
