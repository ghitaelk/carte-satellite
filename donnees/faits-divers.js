// Faits divers et événements qui ont fait la une des journaux, par pays actuel (code ISO).
// Format : [date AAAA-MM-JJ, lieu, titre, résumé]. Affaires célèbres et documentées (voir Wikipédia).
// Pour ajouter un pays : une nouvelle clé (ex. "BE") avec la même structure.
window.FAITS_DIVERS = {
  FR: [
    ['1610-05-14', 'Paris', "Assassinat d'Henri IV", "Rue de la Ferronnerie, le roi Henri IV est poignardé dans son carrosse par François Ravaillac."],
    ['1676-07-16', 'Paris', "Exécution de la marquise de Brinvilliers", "Convaincue d'avoir empoisonné son père et ses frères, la marquise est décapitée puis brûlée place de Grève. Le début de l'« affaire des poisons »."],
    ['1680-02-22', 'Paris', "La Voisin brûlée vive", "Catherine Monvoisin, dite la Voisin, vendeuse de poisons et de messes noires à la cour de Louis XIV, est exécutée place de Grève."],
    ['1757-01-05', 'Versailles', "Damiens frappe Louis XV", "Robert-François Damiens blesse le roi d'un coup de canif. Son supplice, en mars, fera horreur à toute l'Europe."],
    ['1762-03-10', 'Toulouse', "Exécution de Jean Calas", "Accusé à tort d'avoir tué son fils, le négociant protestant est roué vif. Voltaire obtiendra sa réhabilitation en 1765."],
    ['1764-06-30', 'Gévaudan (Lozère)', "Première victime de la Bête du Gévaudan", "Une jeune bergère est tuée par une bête mystérieuse. Pendant trois ans, une centaine d'attaques terrifient la région."],
    ['1785-08-15', 'Versailles', "L'affaire du collier de la reine", "Le cardinal de Rohan est arrêté à Versailles : une escroquerie autour d'un collier de diamants éclabousse Marie-Antoinette."],
    ['1800-12-24', 'Paris', "La machine infernale de la rue Saint-Nicaise", "Une charrette piégée explose au passage du Premier consul Bonaparte, qui se rend à l'Opéra. Il en sort indemne ; on compte de nombreuses victimes."],
    ['1835-07-28', 'Paris', "L'attentat de Fieschi", "Boulevard du Temple, une « machine infernale » de 25 canons de fusil tire sur le cortège de Louis-Philippe. Le roi est épargné, 18 personnes meurent."],
    ['1840-01-14', 'Le Glandier (Corrèze)', "L'affaire Lafarge", "Charles Lafarge meurt ; sa jeune épouse Marie est accusée de l'avoir empoisonné à l'arsenic. Son procès passionne la France."],
    ['1842-05-08', 'Meudon', "La catastrophe ferroviaire de Meudon", "Un train de retour de Versailles déraille et prend feu, les voyageurs sont enfermés dans les wagons. L'explorateur Dumont d'Urville figure parmi les morts."],
    ['1847-08-18', 'Paris', "L'assassinat de la duchesse de Choiseul-Praslin", "La duchesse est retrouvée tuée dans son hôtel du faubourg Saint-Honoré. Son mari, pair de France, est soupçonné et s'empoisonne."],
    ['1858-01-14', 'Paris', "L'attentat d'Orsini", "Devant l'Opéra, rue Le Peletier, des bombes sont lancées sur la voiture de Napoléon III et de l'impératrice. Le couple s'en sort, on relève des dizaines de victimes."],
    ['1869-09-20', 'Pantin', "L'affaire Troppmann", "Les corps d'une mère et de ses enfants de la famille Kinck sont découverts dans un champ. Le Petit Journal, qui suit l'enquête, voit ses ventes exploser."],
    ['1887-03-17', 'Paris', "Le triple meurtre de la rue Montaigne", "Une demi-mondaine, sa femme de chambre et la fille de celle-ci sont assassinées. Henri Pranzini sera condamné et guillotiné."],
    ['1887-05-25', 'Paris', "L'incendie de l'Opéra-Comique", "Pendant une représentation de Mignon, un décor prend feu. L'incendie fait plus de 80 morts, surtout parmi le public des étages."],
    ['1893-12-09', 'Paris', "Une bombe à la Chambre des députés", "L'anarchiste Auguste Vaillant lance une bombe depuis la tribune du public. Les députés sont blessés, la séance continue."],
    ['1894-02-12', 'Paris', "La bombe du café Terminus", "Près de la gare Saint-Lazare, l'anarchiste Émile Henry jette une bombe dans un café bondé."],
    ['1894-06-24', 'Lyon', "Assassinat du président Sadi Carnot", "En visite à l'Exposition de Lyon, le président de la République est poignardé par l'anarchiste italien Caserio."],
    ['1895-10-22', 'Paris', "Le train qui traversa la gare Montparnasse", "Lancée trop vite, une locomotive défonce la façade de la gare et bascule sur la place. Une passante est tuée."],
    ['1897-05-04', 'Paris', "L'incendie du Bazar de la Charité", "Une vente de bienfaisance de la haute société prend feu à cause d'une projection de cinématographe. Plus de 120 morts, surtout des femmes."],
    ['1906-03-10', 'Courrières (Pas-de-Calais)', "La catastrophe de Courrières", "Un coup de poussier ravage la mine : 1 099 mineurs meurent. Vingt jours plus tard, treize rescapés ressortent seuls des galeries."],
    ['1910-01-28', 'Paris', "La grande crue de la Seine", "La Seine atteint 8,62 m au pont d'Austerlitz. Paris circule en barque, le métro est inondé."],
    ['1911-08-21', 'Paris', "Vol de la Joconde au Louvre", "Le tableau disparaît du Salon carré ; on ne s'en aperçoit que le lendemain. Il sera retrouvé à Florence en 1913."],
    ['1911-12-21', 'Paris', "La bande à Bonnot attaque rue Ordener", "Des anarchistes attaquent un garçon de recette et s'enfuient en automobile : le premier braquage motorisé de l'histoire."],
    ['1914-03-16', 'Paris', "Madame Caillaux tue le directeur du Figaro", "L'épouse du ministre des Finances abat Gaston Calmette dans son bureau. Elle sera acquittée en juillet."],
    ['1914-07-31', 'Paris', "Assassinat de Jean Jaurès", "Au café du Croissant, le dirigeant socialiste, opposé à la guerre, est tué par Raoul Villain. La France entre en guerre trois jours plus tard."],
    ['1919-04-12', 'Paris', "Arrestation de Landru", "Henri Désiré Landru est arrêté rue de Rivoli. On le soupçonne d'avoir fait disparaître dix femmes rencontrées par petites annonces."],
    ['1922-02-25', 'Versailles', "Exécution de Landru", "Condamné pour onze meurtres, Landru est guillotiné sans jamais avoir avoué."],
    ['1927-05-21', 'Le Bourget', "Lindbergh atterrit au Bourget", "Après 33 heures de vol en solitaire depuis New York, Charles Lindbergh est accueilli par une foule immense."],
    ['1932-05-06', 'Paris', "Assassinat du président Paul Doumer", "À une vente de livres d'anciens combattants, le président est abattu par Paul Gorgulov."],
    ['1933-02-02', 'Le Mans', "Le crime des sœurs Papin", "Deux domestiques, Christine et Léa Papin, tuent leur patronne et sa fille. L'affaire fascine les écrivains et les psychiatres."],
    ['1934-01-08', 'Chamonix', "Mort de Stavisky", "L'escroc Alexandre Stavisky est retrouvé mourant. Le scandale de ses relations politiques mène aux émeutes du 6 février."],
    ['1939-06-17', 'Versailles', "La dernière exécution publique", "Eugen Weidmann est guillotiné devant la prison. Les scènes de foule choquent : les exécutions se feront désormais à huis clos."],
    ['1944-03-11', 'Paris', "L'affaire Petiot", "Un feu de cheminée révèle des restes humains rue Le Sueur, chez le docteur Marcel Petiot."],
    ['1952-08-05', 'Lurs (Alpes-de-Haute-Provence)', "L'affaire Dominici", "Une famille de touristes anglais est assassinée près de la ferme de la Grand'Terre. Gaston Dominici sera condamné, l'affaire reste discutée."],
    ['1959-12-02', 'Fréjus', "Rupture du barrage de Malpasset", "Le barrage cède : une vague submerge la vallée et Fréjus, faisant plus de 400 morts."],
    ['1962-08-22', 'Clamart', "L'attentat du Petit-Clamart", "La voiture du général de Gaulle est mitraillée par un commando de l'OAS. Le président et son épouse sont indemnes."],
    ['1970-11-01', 'Saint-Laurent-du-Pont (Isère)', "L'incendie du dancing le 5-7", "Un incendie ravage une discothèque aux issues bloquées : 146 jeunes meurent."],
    ['1976-07-19', 'Nice', "Le casse du siècle à la Société générale", "On découvre que la salle des coffres a été vidée par un tunnel creusé depuis les égouts. L'organisateur présumé, Albert Spaggiari, s'évadera."],
    ['1979-11-02', 'Paris', "Mort de Jacques Mesrine", "L'« ennemi public numéro un » est abattu par la police porte de Clignancourt."],
    ['1980-10-03', 'Paris', "L'attentat de la rue Copernic", "Une bombe explose devant la synagogue de la rue Copernic, faisant quatre morts."],
    ['1984-10-16', 'Docelles (Vosges)', "L'affaire Grégory", "Le petit Grégory Villemin, 4 ans, est retrouvé mort dans la Vologne. L'enquête durera des décennies."],
    ['1992-05-05', 'Bastia', "La catastrophe de Furiani", "Une tribune provisoire du stade s'effondre avant une demi-finale de Coupe de France : 19 morts et plus de 2 000 blessés."],
    ['1995-07-25', 'Paris', "L'attentat de la station Saint-Michel", "Une bombe explose dans le RER B : 8 morts et plus de 100 blessés."],
    ['1999-03-24', 'Chamonix', "L'incendie du tunnel du Mont-Blanc", "Un camion prend feu dans le tunnel : 39 personnes meurent."],
    ['2000-07-25', 'Gonesse', "Le crash du Concorde", "Peu après son décollage de Roissy, le Concorde d'Air France s'écrase sur un hôtel : 113 morts."],
    ['2001-09-21', 'Toulouse', "L'explosion de l'usine AZF", "Un stock de nitrate d'ammonium explose : 31 morts et des milliers de blessés."],
    ['2005-10-27', 'Clichy-sous-Bois', "Mort de Zyed et Bouna", "Deux adolescents poursuivis par la police meurent électrocutés dans un transformateur. Trois semaines d'émeutes suivent."],
    ['2010-02-28', 'Vendée et Charente-Maritime', "La tempête Xynthia", "La tempête et une submersion marine font 47 morts, notamment à La Faute-sur-Mer."],
    ['2015-01-07', 'Paris', "L'attentat contre Charlie Hebdo", "Deux terroristes tuent douze personnes dans les locaux du journal satirique."],
    ['2015-11-13', 'Paris et Saint-Denis', "Les attentats du 13 Novembre", "Des attaques au Bataclan, sur des terrasses et au Stade de France font 130 morts."],
    ['2016-07-14', 'Nice', "L'attentat de la promenade des Anglais", "Un camion fonce sur la foule du feu d'artifice : 86 morts."],
    ['2019-04-15', 'Paris', "L'incendie de Notre-Dame", "La flèche et la toiture de la cathédrale s'effondrent sous les yeux du monde entier."]
  ]
};

// Journaux numérisés consultables au jour près (Gallica, BnF) : [titre, ark, première année, dernière année]
// Archives de presse consultables par jour. Modèle : un identifiant Gallica (cb…) ou une adresse avec {Y} {MM} {DD} {mon}.
window.JOURNAUX = {
  FR: [
    ['Journal des débats', 'cb39294634r', 1789, 1944],
    ['Le Figaro', 'cb34355551z', 1854, 1952],
    ['Le Temps', 'cb34431794k', 1861, 1942],
    ['Le Petit Journal', 'cb32895690j', 1863, 1944],
    ['Le Petit Parisien', 'cb34419111x', 1876, 1944],
    ['Le Matin', 'cb328123058', 1884, 1944],
    ["L'Humanité", 'cb327877302', 1904, 1944],
    ['Le Monde', 'https://www.lemonde.fr/archives-du-monde/{DD}-{MM}-{Y}/', 1944, 9999]
  ],
  US: [
    ['Journaux américains (Library of Congress)', 'https://www.loc.gov/collections/chronicling-america/?dates={Y}-{MM}-{DD}/{Y}-{MM}-{DD}', 1756, 1963]
  ],
  AT: [
    ['Wiener Zeitung', 'https://anno.onb.ac.at/cgi-content/anno?aid=wrz&datum={Y}{MM}{DD}', 1703, 1939],
    ['Neue Freie Presse', 'https://anno.onb.ac.at/cgi-content/anno?aid=nfp&datum={Y}{MM}{DD}', 1864, 1939]
  ],
  GB: [
    ['The Guardian', 'https://www.theguardian.com/theguardian/{Y}/{mon}/{DD}', 1999, 9999]
  ]
};
// Maroc : la presse française de l'époque (protectorat 1912-1956) parlait chaque jour du Maroc
window.JOURNAUX.MA = window.JOURNAUX.FR.slice();
// Presse internationale, proposée pour tous les pays
window.JOURNAUX_MONDE = [
  ['The New York Times', 'https://www.nytimes.com/sitemap/{Y}/{MM}/{DD}/', 1851, 9999]
];
