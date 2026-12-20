// Histoires : voyages guidés. Chaque étape : date [année, mois, jour], lieu [lat, lng], zoom, titre, texte.
// Date approximative : « annee » (négatif = av. J.-C.) et « quand » (texte affiché) à la place de « date ».
// Option « satellite » : étape à regarder sur les photos satellite d'archive (2014 et après).
window.HISTOIRES = [
  {
    id: 'prophetes', titre: 'Sur les pas des prophètes', pays: 'SA', icone: '🕌',
    resume: 'Ibrahim, Youssouf, Moussa, Dawoud et Soulayman, Issa, Mohammed : les lieux de leur histoire, selon les traditions et les historiens.',
    etapes: [
      {annee: -1800, quand: 'Vers 1800 av. J.-C. (date traditionnelle, incertaine)', lieu: [30.9626, 46.1031], zoom: 14, titre: 'Ibrahim (Abraham) quitte Ur',
       texte: 'Selon la Bible, Abraham est originaire d\'Ur, une grande cité de Mésopotamie (aujourd\'hui en Irak), dont on voit encore la ziggourat. Le Coran raconte qu\'Ibrahim rejeta les idoles de son peuple pour adorer un Dieu unique.'},
      {annee: -1750, quand: 'Vers 1750 av. J.-C. (selon la tradition)', lieu: [21.4225, 39.8262], zoom: 16, titre: 'Ibrahim et Ismaïl élèvent la Kaaba',
       texte: 'Selon la tradition musulmane, Ibrahim et son fils Ismaïl bâtissent la Kaaba à La Mecque, premier lieu consacré au culte du Dieu unique. Le pèlerinage rappelle aussi Hajar (Agar) cherchant de l\'eau entre Safa et Marwa.'},
      {annee: -1700, quand: 'Vers le XVIIe siècle av. J.-C. (selon la tradition)', lieu: [29.8447, 31.2508], zoom: 12, titre: 'Youssouf (Joseph) en Égypte',
       texte: 'Vendu par ses frères, Youssouf devient l\'intendant du pays d\'Égypte, sauve le peuple de la famine et pardonne à sa famille. Le Coran lui consacre une sourate entière, « la plus belle des histoires ».'},
      {annee: -1250, quand: 'Vers le XIIIe siècle av. J.-C. (datation des historiens, débattue)', lieu: [28.5394, 33.975], zoom: 13, titre: 'Moussa (Moïse) au mont Sinaï',
       texte: 'Après la sortie d\'Égypte, Moïse reçoit la Loi sur une montagne du désert. La tradition la situe au Djebel Moussa, dans le Sinaï, au pied duquel se trouve le monastère Sainte-Catherine.'},
      {annee: -970, quand: 'Vers 1000 - 930 av. J.-C.', lieu: [31.778, 35.2354], zoom: 16, titre: 'Dawoud (David) et Soulayman (Salomon) à Jérusalem',
       texte: 'David fait de Jérusalem sa capitale ; son fils Salomon, réputé pour sa sagesse, y fait construire le premier Temple. Tous deux sont des prophètes et des rois dans le Coran.'},
      {annee: -5, quand: 'Vers 6 - 4 av. J.-C.', lieu: [31.7043, 35.2073], zoom: 16, titre: 'La naissance d\'Issa (Jésus)',
       texte: 'Jésus naît, selon les Évangiles, à Bethléem. Le Coran raconte sa naissance miraculeuse de Maryam (Marie), sous un palmier. Les historiens placent sa naissance quelques années avant le début de notre ère.'},
      {annee: 30, quand: 'Vers 30 apr. J.-C.', lieu: [31.7784, 35.2296], zoom: 16, titre: 'Issa à Jérusalem',
       texte: 'Jésus prêche en Galilée puis à Jérusalem. Pour les chrétiens, il y est crucifié puis ressuscite ; selon le Coran, il n\'a pas été crucifié mais élevé auprès de Dieu.'},
      {annee: 570, quand: 'Vers 570', lieu: [21.4225, 39.8262], zoom: 15, titre: 'La naissance de Mohammed à La Mecque',
       texte: 'Mohammed naît à La Mecque, dans la tribu de Quraych. Orphelin très jeune, il est élevé par son grand-père puis par son oncle Abou Talib, et devient un commerçant connu pour son honnêteté.'},
      {annee: 610, quand: '610', lieu: [21.4576, 39.8612], zoom: 15, titre: 'La première révélation, dans la grotte de Hira',
       texte: 'Selon la tradition musulmane, l\'ange Jibril (Gabriel) apparaît à Mohammed dans une grotte du mont Al-Nour, près de La Mecque : ce sont les premiers versets du Coran.'},
      {date: [622, 7, 16], quand: '622 : l\'Hégire', lieu: [24.4672, 39.6111], zoom: 14, titre: 'L\'Hégire : le départ vers Médine',
       texte: 'Persécutés à La Mecque, Mohammed et ses compagnons partent pour Yathrib, qui devient Médine, « la ville du Prophète ». Cette année marque le début du calendrier musulman.'},
      {annee: 630, quand: '630', lieu: [21.4225, 39.8262], zoom: 16, titre: 'Le retour à La Mecque',
       texte: 'Mohammed revient à La Mecque presque sans combat. Les idoles de la Kaaba sont détruites ; la ville devient le centre de l\'islam.'},
      {date: [632, 6, 8], quand: '632', lieu: [24.4672, 39.6111], zoom: 16, titre: 'La mort du Prophète à Médine',
       texte: 'Après son pèlerinage d\'adieu, Mohammed meurt à Médine, où il est enterré dans la mosquée du Prophète. En quelques décennies, l\'islam s\'étend de l\'Espagne à l\'Asie centrale.'}
    ]
  },
  {
    id: 'revolution', titre: 'La Révolution française', pays: 'FR', icone: '🇫🇷',
    resume: 'De la réunion des États généraux au coup d\'État de Bonaparte : dix ans qui changent la France.',
    etapes: [
      {date: [1789, 5, 5], lieu: [48.8049, 2.1204], zoom: 15, titre: 'Les États généraux s\'ouvrent à Versailles',
       texte: 'Louis XVI réunit les députés du clergé, de la noblesse et du tiers état pour régler la crise financière du royaume. Le tiers état, qui représente l\'immense majorité des Français, réclame de voter « par tête » et non « par ordre ».'},
      {date: [1789, 6, 20], lieu: [48.8013, 2.1265], zoom: 16, titre: 'Le serment du Jeu de paume',
       texte: 'Trouvant leur salle fermée, les députés du tiers état se réunissent dans une salle de jeu de paume et jurent de ne pas se séparer avant d\'avoir donné une Constitution à la France.'},
      {date: [1789, 7, 14], lieu: [48.8532, 2.3692], zoom: 16, titre: 'La prise de la Bastille',
       texte: 'Les Parisiens, inquiets de l\'arrivée de troupes autour de la capitale, cherchent des armes et de la poudre. Ils s\'emparent de la Bastille, une forteresse-prison devenue le symbole du pouvoir absolu.'},
      {date: [1789, 8, 26], lieu: [48.8049, 2.1204], zoom: 15, titre: 'La Déclaration des droits de l\'homme et du citoyen',
       texte: '« Les hommes naissent et demeurent libres et égaux en droits. » L\'Assemblée adopte un texte qui pose les principes de la liberté, de l\'égalité devant la loi et de la souveraineté de la nation.'},
      {date: [1792, 9, 21], lieu: [48.8625, 2.3364], zoom: 16, titre: 'L\'abolition de la royauté',
       texte: 'La Convention, nouvelle assemblée élue, abolit la royauté. Le lendemain devient le premier jour de l\'an I de la République.'},
      {date: [1793, 1, 21], lieu: [48.8656, 2.3212], zoom: 16, titre: 'L\'exécution de Louis XVI',
       texte: 'Jugé pour trahison par la Convention, l\'ancien roi est guillotiné sur la place de la Révolution, l\'actuelle place de la Concorde.'},
      {date: [1794, 7, 27], lieu: [48.8565, 2.3524], zoom: 16, titre: 'La chute de Robespierre',
       texte: 'Le 9 thermidor an II, les députés renversent Robespierre, figure de la Terreur. Il est exécuté le lendemain : la période la plus violente de la Révolution prend fin.'},
      {date: [1799, 11, 9], lieu: [48.8433, 2.2193], zoom: 15, titre: 'Le coup d\'État de Bonaparte',
       texte: 'Le 18 brumaire an VIII, le général Napoléon Bonaparte prend le pouvoir avec l\'appui de l\'armée. Beaucoup considèrent que la Révolution s\'achève ici.'}
    ]
  },
  {
    id: 'maroc', titre: 'Le Maroc au temps du protectorat', pays: 'MA', icone: '🇲🇦',
    resume: 'De la visite de l\'empereur allemand à Tanger jusqu\'à l\'indépendance de 1956.',
    etapes: [
      {date: [1905, 3, 31], lieu: [35.7806, -5.8137], zoom: 13, titre: 'Guillaume II débarque à Tanger',
       texte: 'L\'empereur d\'Allemagne vient affirmer son soutien à l\'indépendance du sultan, face aux ambitions de la France. C\'est la première crise marocaine, qui inquiète toute l\'Europe.'},
      {date: [1906, 4, 7], lieu: [36.1408, -5.4562], zoom: 13, titre: 'La conférence d\'Algésiras',
       texte: 'Réunies en Espagne, les grandes puissances reconnaissent l\'indépendance du sultan mais confient à la France et à l\'Espagne un rôle de police au Maroc.'},
      {date: [1912, 3, 30], lieu: [34.0617, -4.9785], zoom: 14, titre: 'Le traité de Fès',
       texte: 'Le sultan Moulay Abdelhafid signe à Fès le traité qui place le Maroc sous protectorat français. L\'Espagne obtient une zone au nord et dans le sud.'},
      {date: [1921, 7, 22], lieu: [35.17, -3.6], zoom: 10, titre: 'La bataille d\'Anoual',
       texte: 'Dans le Rif, les combattants d\'Abdelkrim el-Khattabi infligent une lourde défaite à l\'armée espagnole. Abdelkrim fonde ensuite la République du Rif, vaincue en 1926 par la France et l\'Espagne.'},
      {date: [1944, 1, 11], lieu: [34.0209, -6.8416], zoom: 13, titre: 'Le manifeste de l\'indépendance',
       texte: 'Le parti de l\'Istiqlal réclame l\'indépendance du Maroc sous l\'autorité du sultan Mohammed ben Youssef.'},
      {date: [1953, 8, 20], lieu: [34.0209, -6.8416], zoom: 13, titre: 'L\'exil de Mohammed V',
       texte: 'Les autorités françaises déposent le sultan et l\'envoient en exil, en Corse puis à Madagascar. Le pays se soulève et réclame son retour.'},
      {date: [1955, 11, 16], lieu: [34.0209, -6.8416], zoom: 13, titre: 'Le retour du sultan',
       texte: 'Mohammed ben Youssef rentre triomphalement à Rabat, acclamé par une foule immense. La France accepte d\'ouvrir la voie à l\'indépendance.'},
      {date: [1956, 3, 2], lieu: [34.0209, -6.8416], zoom: 12, titre: 'L\'indépendance',
       texte: 'La France reconnaît l\'indépendance du Maroc ; l\'Espagne fait de même quelques semaines plus tard pour sa zone du nord. Mohammed V prendra le titre de roi en 1957.'}
    ]
  },
  {
    id: 'berlin', titre: 'Berlin, la ville coupée en deux', pays: 'DE', icone: '🇩🇪',
    resume: 'La construction du mur, les discours célèbres, sa chute et la réunification de l\'Allemagne.',
    etapes: [
      {date: [1961, 8, 13], lieu: [52.5163, 13.3777], zoom: 16, titre: 'Le mur sort de terre',
       texte: 'Dans la nuit, la RDA ferme la frontière entre Berlin-Est et Berlin-Ouest avec des barbelés, bientôt remplacés par un mur de béton. Des familles se retrouvent séparées du jour au lendemain.'},
      {date: [1963, 6, 26], lieu: [52.4851, 13.3443], zoom: 16, titre: '« Ich bin ein Berliner »',
       texte: 'Devant l\'hôtel de ville de Schöneberg, le président américain John F. Kennedy affirme sa solidarité avec Berlin-Ouest devant des centaines de milliers de personnes.'},
      {date: [1987, 6, 12], lieu: [52.5163, 13.3777], zoom: 16, titre: '« Abattez ce mur ! »',
       texte: 'Devant la porte de Brandebourg, le président américain Ronald Reagan interpelle le dirigeant soviétique Mikhaïl Gorbatchev : « Tear down this wall! »'},
      {date: [1989, 11, 9], lieu: [52.5547, 13.3977], zoom: 16, titre: 'La chute du mur',
       texte: 'Après une annonce confuse des autorités, des milliers de Berlinois de l\'Est se pressent aux postes-frontières. À la Bornholmer Straße, les gardes finissent par ouvrir les barrières.'},
      {date: [1990, 10, 3], lieu: [52.5186, 13.3762], zoom: 16, titre: 'La réunification',
       texte: 'La RDA rejoint la République fédérale : l\'Allemagne est de nouveau un seul pays. La fête a lieu devant le Reichstag.'},
      {date: [2016, 6, 1], lieu: [52.5351, 13.3903], zoom: 17, satellite: true, titre: 'Ce qu\'il en reste aujourd\'hui',
       texte: 'Sur la photo satellite, le long de la Bernauer Straße, on distingue le mémorial du Mur : une bande de terrain qui suit l\'ancien tracé de la frontière.'}
    ]
  },
  {
    id: 'dubai', titre: 'Dubaï vu du ciel : une ville qui sort du désert', pays: 'AE', icone: '🛰️',
    resume: 'Avec les photos satellite d\'archive, regardez la ville se construire année après année.',
    etapes: [
      {date: [2014, 3, 1], lieu: [25.1972, 55.2744], zoom: 15, satellite: true, titre: 'La plus haute tour du monde',
       texte: 'Au centre de la photo, le Burj Khalifa, inauguré en 2010 : 828 mètres de haut. Son ombre immense s\'étire sur le quartier.'},
      {date: [2014, 3, 1], lieu: [24.963, 55.148], zoom: 14, satellite: true, titre: 'Le désert de 2014',
       texte: 'Ici, en 2014, il n\'y a presque rien : du sable et quelques routes. C\'est l\'emplacement choisi pour l\'Exposition universelle.'},
      {date: [2019, 6, 1], lieu: [24.963, 55.148], zoom: 14, satellite: true, titre: 'Le chantier de l\'Expo',
       texte: 'Cinq ans plus tard, le site s\'est couvert de bâtiments et de pavillons. Utilisez « Avant / après » (dans Plus d\'options) pour comparer avec 2014.'},
      {date: [2022, 1, 15], lieu: [24.963, 55.148], zoom: 15, satellite: true, titre: 'L\'Exposition universelle',
       texte: 'L\'Expo 2020, repoussée d\'un an à cause du Covid, a lieu d\'octobre 2021 à mars 2022. Au centre, le grand dôme d\'Al Wasl Plaza.'},
      {date: [2014, 3, 1], lieu: [25.003, 54.99], zoom: 13, satellite: true, titre: 'Une île en forme de palmier, à l\'abandon',
       texte: 'Le Palm Jebel Ali est une île artificielle en forme de palmier. Commencé en 2002, le chantier s\'est arrêté avec la crise de 2008 : en 2014, le sable reste vide.'},
      {date: [2026, 6, 1], lieu: [25.003, 54.99], zoom: 13, satellite: true, titre: 'Le palmier reprend vie',
       texte: 'Le projet a été relancé en 2023. Comparez avec l\'étape précédente : de nouvelles constructions apparaissent sur les « feuilles » du palmier.'}
    ]
  }
];
