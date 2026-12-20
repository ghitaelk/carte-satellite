"""Construit donnees/portraits.js : pour chaque pays actuel, des personnes réelles avec un portrait
(peinture, sculpture ou photo de Wikimedia Commons), classées par date de naissance et notoriété.

Source : Wikidata (query.wikidata.org). Le rattachement au pays actuel se fait par la nationalité :
le pays lui-même, plus les États historiques dont la capitale se trouve aujourd'hui dans ce pays
(ex. Royaume de France -> France, Empire ottoman -> Turquie).

Usage : python3 outils/portraits_wikidata.py DOSSIER_DE_TRAVAIL
Le script reprend là où il s'est arrêté (les réponses déjà reçues sont gardées dans le dossier de travail).
"""
import csv, hashlib, io, json, os, sys, time, urllib.parse, urllib.request, collections

WD = 'https://query.wikidata.org/sparql'
UA = 'carte-satellite-build/0.1 (https://github.com/ghitaelk/carte-satellite)'
TRAVAIL = sys.argv[1]
os.makedirs(TRAVAIL, exist_ok=True)
SORTIE = os.path.join(os.path.dirname(__file__), '..', 'donnees', 'portraits.js')
PARTIEL = os.environ.get('PARTIEL') == '1'   # PARTIEL=1 : écrit le fichier avec les pays déjà en cache
SEUIL = 12          # nombre minimal d'articles Wikipédia (toutes langues) : garde des personnes connues
PAR_TRANCHE = 3     # personnes gardées par pays, sexe et tranche de 10 ans de naissance


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def requete(sparql, cle, essais=8):
    """Renvoie les lignes TSV (liste de dicts) ou None si la réponse est tronquée après plusieurs essais."""
    chemin = os.path.join(TRAVAIL, cle + '.tsv')
    if os.path.exists(chemin):
        return lire(open(chemin, encoding='utf-8').read())
    if PARTIEL and cle.startswith('p_'):
        return []   # mode partiel : on n'utilise que les pays déjà récupérés
    attente = 20
    for i in range(essais):
        # POST : certaines requêtes (longues listes d'États) dépassent la taille maximale d'une URL
        corps = urllib.parse.urlencode({'query': sparql}).encode()
        req = urllib.request.Request(WD, data=corps, headers={'Accept': 'text/tab-separated-values', 'User-Agent': UA,
                                                             'Content-Type': 'application/x-www-form-urlencoded'})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                txt = r.read().decode('utf-8')
            if txt.endswith('\n') and 'java.' not in txt[-3000:]:
                open(chemin, 'w', encoding='utf-8').write(txt)
                return lire(txt)
            log(cle, 'réponse tronquée')
            return None
        except urllib.error.HTTPError as e:
            ra = e.headers.get('Retry-After')
            pause = int(ra) if ra and ra.isdigit() else attente
            log(cle, 'HTTP', e.code, '-> pause', pause, 's')
            time.sleep(pause); attente = min(attente * 2, 300)
        except Exception as e:
            log(cle, 'erreur', type(e).__name__, '-> pause', attente, 's')
            time.sleep(attente); attente = min(attente * 2, 300)
    return None


def lire(txt):
    rows = list(csv.reader(io.StringIO(txt), delimiter='\t', quoting=csv.QUOTE_NONE))
    if not rows: return []
    tete = [h.lstrip('?') for h in rows[0]]
    return [dict(zip(tete, r)) for r in rows[1:] if len(r) == len(tete)]


q = lambda v: v.strip('<>').rsplit('/', 1)[-1]   # <http://www.wikidata.org/entity/Q142> -> Q142


def annee(v):
    # "1789-07-14T00:00:00Z"^^<...>  ou  "-0500-01-01T00:00:00Z"^^<...>
    s = v.split('"')[1] if '"' in v else v
    neg = s.startswith('-'); s = s.lstrip('-+')
    try: y = int(s.split('-')[0])
    except ValueError: return None
    return -y if neg else y


# 1. Codes ISO des pays actuels
pays = {}
for r in requete('SELECT ?c ?iso WHERE { ?c wdt:P297 ?iso . }', 'iso') or []:
    pays[q(r['c'])] = r['iso'].strip('"')
log(len(pays), 'pays')

# 2. États historiques rattachés au pays actuel où se trouve leur capitale
etats = collections.defaultdict(set)
for c in pays: etats[c].add(c)
TYPES = ['Q3024240', 'Q48349', 'Q417175', 'Q1250464', 'Q133311', 'Q28171280', 'Q11514315', 'Q19953632',
         'Q15634554', 'Q1763527', 'Q164142', 'Q99541706']
for t in TYPES:
    rs = requete(f'SELECT DISTINCT ?st ?c WHERE {{ ?st wdt:P31 wd:{t} ; wdt:P36 ?cap . ?cap wdt:P17 ?c . }}', 'etats_' + t)
    for r in rs or []:
        if q(r['c']) in pays: etats[q(r['c'])].add(q(r['st']))
log(sum(len(v) for v in etats.values()), 'États rattachés')

# 3. Personnes par pays
def personnes(c, morceau=None):
    vals = ' '.join('wd:' + s for s in sorted(etats[c]))
    filtre = f'FILTER(STRENDS(STR(?p), "{morceau}"))' if morceau is not None else ''
    sparql = f'''SELECT ?p ?sex ?img ?b ?d ?sl WHERE {{
      VALUES ?st {{ {vals} }}
      ?p wdt:P27 ?st . {filtre}
      ?p wikibase:sitelinks ?sl . FILTER(?sl >= {SEUIL})
      ?p wdt:P18 ?img ; wdt:P569 ?b ; wdt:P21 ?sex .
      OPTIONAL {{ ?p wdt:P570 ?d }}
    }}'''
    return requete(sparql, f'p_{c}' + ('' if morceau is None else f'_{morceau}'))

SEXE = {'Q6581097': 'h', 'Q6581072': 'f'}
resultat = {}
liste = sorted(pays, key=lambda c: pays[c])
for i, c in enumerate(liste):
    rs = personnes(c)
    if rs is None:   # trop gros : on découpe en 10 morceaux
        rs = []
        for m in range(10):
            part = personnes(c, m)
            if part is None: log(c, 'morceau', m, 'abandonné'); continue
            rs += part
    garde = collections.defaultdict(list)
    vus = set()
    for r in rs:
        s = SEXE.get(q(r['sex'])); b = annee(r['b'])
        if not s or b is None or q(r['p']) in vus: continue
        vus.add(q(r['p']))
        img = urllib.parse.unquote(r['img'].strip('<>').rsplit('Special:FilePath/', 1)[-1])
        d = annee(r['d']) if r.get('d') else None
        garde[(s, b // 10)].append((int(r['sl'].strip('"').split('"')[0]), q(r['p']), b, d, img))
    choix = []
    for (s, _), l in garde.items():
        l.sort(reverse=True)
        choix += [(s,) + x for x in l[:PAR_TRANCHE]]
    resultat[pays[c]] = choix
    log(f'{i+1}/{len(liste)}', pays[c], len(rs), 'personnes ->', len(choix), 'gardées')
    time.sleep(1)

# 4. Noms et descriptions en français (ou anglais) des personnes gardées
ids = sorted({x[2] for l in resultat.values() for x in l})
noms = {}
for k in range(0, len(ids), 400):
    lot = ids[k:k + 400]
    rs = requete('''SELECT ?p ?fr ?en ?mul ?desc WHERE { VALUES ?p { %s }
      OPTIONAL { ?p rdfs:label ?fr FILTER(LANG(?fr) = "fr") } OPTIONAL { ?p rdfs:label ?en FILTER(LANG(?en) = "en") }
      OPTIONAL { ?p rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
      OPTIONAL { ?p schema:description ?desc FILTER(LANG(?desc) = "fr") } }''' % ' '.join('wd:' + i for i in lot),
      'noms2_' + hashlib.md5(' '.join(lot).encode()).hexdigest()[:12])
    for r in rs or []:
        val = lambda x: x.split('"')[1] if x and '"' in x else ''
        noms[q(r['p'])] = (val(r.get('fr')) or val(r.get('mul')) or val(r.get('en')), val(r.get('desc')))
    log('noms', k + len(lot), '/', len(ids))

# 5. Écriture : { ISO: [[sexe, QID, naissance, décès, fichier, notoriété, nom, description], ...] }
donnees = {}
for iso, l in resultat.items():
    if not l: continue
    # h : début du MD5 du nom de fichier, qui donne le chemin de la vignette sur upload.wikimedia.org
    h = lambda f: hashlib.md5(f.replace(' ', '_').encode()).hexdigest()[:2]
    donnees[iso] = sorted([[s, i, b, d, img, sl] + list(noms.get(i, ('', ''))) + [h(img)] for s, sl, i, b, d, img in l], key=lambda x: x[2])
with open(SORTIE, 'w', encoding='utf-8') as f:
    f.write('// Portraits de personnes réelles par pays actuel, générés par outils/portraits_wikidata.py\n')
    f.write('// Source : Wikidata et Wikimedia Commons. Format : [sexe, QID, naissance, décès, fichier Commons, nb d\'articles Wikipédia, nom, description, empreinte]\n')
    f.write('window.PORTRAITS = ' + json.dumps(donnees, ensure_ascii=False, separators=(',', ':')) + ';\n')
log('écrit', SORTIE, sum(len(v) for v in donnees.values()), 'personnes')
