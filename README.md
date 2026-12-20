# Carte satellite du monde, dans l'espace et dans le temps

Carte du monde en vue satellite, zoomable jusqu'au niveau de la rue, avec une **frise du temps** : on zoome dans le temps comme on zoome sur la carte.

**En ligne : https://ghitaelk.github.io/carte-satellite/**

- Tenue traditionnelle : dans la fiche d'un pays, une photo d'un homme et d'une femme en tenue traditionnelle (Wikimedia Commons, catégories « Traditional clothing of … », demandées en direct), la plus proche possible de la date choisie, puis des personnes réelles de l'époque.
- Lien partageable : le lieu, le zoom, la date et la fiche ouverte sont dans l'adresse (#lieu=…&zoom=…&date=…&pays=…). Bouton « Partager », et le bouton Retour du navigateur revient à l'étape précédente.
- Fiche pays dans un panneau (onglets Infos, Journaux, Portraits) ; cliquer zoome sur le pays, puis la ville, le quartier, la rue.
- Frise allégée (« Plus d'options »), flèches ← → du clavier pour changer de jour, bouton 🎲 « Surprends-moi ».
- Avant / après : un curseur à faire glisser pour comparer deux photos satellite du même endroit.
- Petit guide à la première visite (bouton « ❓ Guide » pour le revoir).
- Barre « Où et quand ? » : « Paris 1789 », « Maroc XIXe siècle »… ; fil d'Ariane Monde › Continent › Pays › Ville · date.
- 📖 Histoires (voyages guidés : Prophètes, Révolution française, Maroc, Berlin, Dubaï vu du ciel), 🎯 Quiz (où ? quand ?) et 🏅 carnet d'explorateur (pays explorés, badges, gardé sur l'appareil).
- Style « carnet d'explorateur » : papier crème, encre brune, or.
- Noms des villes, villages, quartiers et monuments (dès le zoom 6), et des rues quand on zoome de près.

## Ce qu'on peut faire
- Zoomer partout sur la planète en vue satellite, chercher un lieu.
- Voir les pays (frontières, noms en français, capitales, fiche au clic).
- Voyager dans le temps avec la frise en bas : glisser pour avancer ou reculer, molette ou pincer pour zoomer (des millénaires jusqu'aux mois).
- Taper une date ou une période : `1789`, `500 av. J.-C.`, `XVe siècle`, `années 1960`, `1914-1918`, `mars 2020`, `Moyen Âge`, `Renaissance`…
  - Avant 2012 : frontières historiques (empires, royaumes, peuples) de la carte disponible la plus proche.
  - Depuis 2014 : archives d'images satellite, pour voir un lieu changer.
  - La vraie date de la photo satellite est affichée (avec le satellite et la résolution). Pour une date donnée, c'est la photo la plus récente prise au plus tard ce jour-là ; s'il n'en existe pas, la plus ancienne disponible.

## Fichiers
- `index.html` : la page
- `js/carte.js` : carte, pays actuels, recherche de lieux
- `js/temps.js` : frise du temps, cartes historiques, archives satellite
- `donnees/pays.js` : pays actuels et capitales
- `donnees/noms-historiques.js` : traductions françaises des noms historiques

## Sources
- Imagerie satellite et archives : Esri World Imagery et World Imagery Wayback (dates de prise de vue : métadonnées Wayback)
- Pays actuels et capitales : [Natural Earth](https://www.naturalearthdata.com/) (domaine public)
- Frontières historiques : [historical-basemaps](https://github.com/aourednik/historical-basemaps) d'André Ourednik (GPL-3.0), chargées depuis jsDelivr
- Recherche de lieux : OpenStreetMap Nominatim
- Bibliothèque de carte : [Leaflet](https://leafletjs.com/)
