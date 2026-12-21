#!/usr/bin/env python3
"""Événements du jour, par pays, depuis Wikidata (pour l'onglet Journaux).

Pour chaque jour, on prend les événements datés exactement de ce jour (P585 « date », ou P580
« date de début ») qui ont un article dans au moins 2 Wikipédias, et on garde les plus
populaires (nombre de Wikipédias qui en parlent) pour chaque pays actuel.

Usage : python3 -I outils/evenements_wikidata.py DOSSIER_CACHE
Écrit donnees/evenements/<ISO>.js et donnees/evenements/monde.js
  <ISO>.js : (window.EVENEMENTS ||= {}).FR = [[date, QID, titre, description, popularité, article frwiki, image, lat, lng], …]
  monde.js : l'événement le plus populaire de chaque jour, tous pays confondus (même format + code pays)
"""
import datetime, hashlib, json, os, re, sys, time, urllib.parse, urllib.request

WD = 'https://query.wikidata.org/sparql'
UA = 'carte-satellite-outil/1.0 (outil personnel, faible volume)'
CACHE = sys.argv[1] if len(sys.argv) > 1 else '.cache-evenements'
os.makedirs(CACHE, exist_ok=True)
ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, '..', 'donnees', 'evenements')
PAR_JOUR = 3           # événements gardés par jour et par pays
DEBUT, FIN = int(os.environ.get("DEBUT", 1)), int(os.environ.get("FIN", datetime.date.today().year))

# Ce qui n'est pas un événement (pages de dates, séries télé, saisons sportives, œuvres…)
EXCLURE = {'Q47150325', 'Q4167836', 'Q5398426', 'Q27020041', 'Q21191270', 'Q11424', 'Q482994', 'Q134556', 'Q7725634',
           'Q13406463', 'Q7889', 'Q15416', 'Q1539532', 'Q577', 'Q205892', 'Q5', 'Q16521', 'Q3305213', 'Q571', 'Q1002697',
           'Q24856', 'Q63952888', 'Q117467246', 'Q3464665', 'Q14406742', 'Q1366722', 'Q215380', 'Q105543609', 'Q169930',
           'Q24634210', 'Q3331189', 'Q47461344', 'Q2031291', 'Q838795', 'Q178651', 'Q1259759', 'Q65770283', 'Q27560760'}


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


def requete(sparql, essais=10):
    cle = os.path.join(CACHE, hashlib.md5(sparql.encode()).hexdigest() + '.json')
    if os.path.exists(cle):
        with open(cle, encoding='utf-8') as f:
            return json.load(f)
    attente = 10
    for _ in range(essais):
        try:
            req = urllib.request.Request(WD, data=urllib.parse.urlencode({'query': sparql}).encode(),
                                         headers={'Accept': 'application/sparql-results+json', 'User-Agent': UA,
                                                  'Content-Type': 'application/x-www-form-urlencoded'})
            with urllib.request.urlopen(req, timeout=90) as r:
                res = json.loads(r.read().decode('utf-8'))['results']['bindings']
            with open(cle, 'w', encoding='utf-8') as f:
                json.dump(res, f)
            time.sleep(1)
            return res
        except Exception as e:
            log('  erreur', getattr(e, 'code', e), '-> pause', attente, 's')
            time.sleep(attente)
            attente = min(300, attente * 2)
    raise RuntimeError('échec de la requête')


val = lambda b, k: b[k]['value'] if k in b else None
qid = lambda u: u.rsplit('/', 1)[1]


# ---------- 1. Les événements de chaque jour ----------
def jours(annee):
    d, f = datetime.date(annee, 1, 1), datetime.date(annee + 1, 1, 1) if annee < 9999 else datetime.date(annee, 12, 31)
    while d < f:
        yield d
        d += datetime.timedelta(1)


def evenements_annee(annee):
    vals = ' '.join(f'"{annee:04d}-{d.month:02d}-{d.day:02d}T00:00:00Z"^^xsd:dateTime' for d in jours(annee))
    q = f'''SELECT ?e ?jour ?sl WHERE {{
      VALUES ?jour {{ {vals} }}
      ?v wikibase:timeValue ?jour ; wikibase:timePrecision 11 .
      {{ ?st psv:P585 ?v . ?e p:P585 ?st . }} UNION {{ ?st psv:P580 ?v . ?e p:P580 ?st . }}
      ?e wikibase:sitelinks ?sl . FILTER(?sl > 1)
    }}'''
    return [(qid(val(b, 'e')), val(b, 'jour')[:10], int(val(b, 'sl'))) for b in requete(q)]


# ---------- 2. Détails des événements ----------
def details(qids):
    vals = ' '.join('wd:' + q for q in qids)
    q = f'''SELECT ?e (SAMPLE(?lf) AS ?fr) (SAMPLE(?le) AS ?en) (SAMPLE(?df) AS ?dfr) (SAMPLE(?de) AS ?den)
      (SAMPLE(?art) AS ?article) (SAMPLE(?img) AS ?image) (SAMPLE(?iso0) AS ?iso) (SAMPLE(?c) AS ?coord)
      (SAMPLE(?cc) AS ?coordPays) (GROUP_CONCAT(DISTINCT ?cl; separator=" ") AS ?classes) WHERE {{
      VALUES ?e {{ {vals} }}
      OPTIONAL {{ ?e wdt:P31 ?cl }}
      OPTIONAL {{ ?e rdfs:label ?lf . FILTER(LANG(?lf) = "fr") }}
      OPTIONAL {{ ?e rdfs:label ?le . FILTER(LANG(?le) = "en") }}
      OPTIONAL {{ ?e schema:description ?df . FILTER(LANG(?df) = "fr") }}
      OPTIONAL {{ ?e schema:description ?de . FILTER(LANG(?de) = "en") }}
      OPTIONAL {{ ?art schema:about ?e ; schema:isPartOf <https://fr.wikipedia.org/> }}
      OPTIONAL {{ ?e wdt:P18 ?img }}
      OPTIONAL {{ ?e wdt:P17/wdt:P297 ?iso0 }}
      OPTIONAL {{ ?e wdt:P625 ?c1 }} OPTIONAL {{ ?e wdt:P276/wdt:P625 ?c2 }} OPTIONAL {{ ?e wdt:P131/wdt:P625 ?c3 }}
      BIND(COALESCE(?c1, ?c2, ?c3) AS ?c)
      OPTIONAL {{ ?e wdt:P17/wdt:P36/wdt:P625 ?cc }}
    }} GROUP BY ?e'''
    res = {}
    for b in requete(q):
        res[qid(val(b, 'e'))] = b
    return res


# ---------- 3. Pays actuel d'un point (mêmes contours que la carte) ----------
def charger_pays():
    with open(os.path.join(ICI, '..', 'donnees', 'pays.js'), encoding='utf-8') as f:
        src = f.read()
    m = re.search(r'window\.PAYS\s*=\s*(\{.*?\});\s*\n', src, re.S)
    geo = json.loads(m.group(1))
    out = []
    for ft in geo['features']:
        g = ft['geometry']
        polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        boites = []
        for p in polys:
            xs, ys = [c[0] for c in p[0]], [c[1] for c in p[0]]
            boites.append((min(xs), min(ys), max(xs), max(ys), p))
        out.append((ft['properties']['iso'], boites))
    return out


def dans(x, y, r):
    d, j = False, len(r) - 1
    for i in range(len(r)):
        xi, yi = r[i]; xj, yj = r[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            d = not d
        j = i
    return d


def pays_du_point(PAYS, lng, lat):
    for iso, boites in PAYS:
        for x0, y0, x1, y1, p in boites:
            if x0 <= lng <= x1 and y0 <= lat <= y1 and dans(lng, lat, p[0]) and not any(dans(lng, lat, t) for t in p[1:]):
                return iso
    return None


def point(wkt):
    m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', wkt or '')
    return (float(m.group(1)), float(m.group(2))) if m else None


def main():
    PAYS = charger_pays()
    tous = {}
    for a in range(DEBUT, FIN + 1):
        try:
            ev = evenements_annee(a)
        except Exception as e:
            log(a, 'abandon :', e); continue
        for q, j, sl in ev:
            if q not in tous or j < tous[q][0]:
                tous[q] = (j, sl)
        if a % 25 == 0 or a > 1900:
            log(f'année {a} : {len(ev)} événements, total {len(tous)}')
    log('événements :', len(tous))
    # Allège : un événement cité par une seule Wikipédia n'est gardé que si sa date en a moins de 3
    par_date = {}
    for q, (j, sl) in tous.items():
        par_date[j] = par_date.get(j, 0) + 1
    tous = {q: v for q, v in tous.items() if v[1] >= 2 or par_date[v[0]] < 3}
    log('après tri :', len(tous))

    qids = sorted(tous)
    det = {}
    for i in range(0, len(qids), 250):
        try:
            det.update(details(qids[i:i + 250]))
        except Exception as e:
            log('détails abandon :', e)
        if i % 5000 == 0:
            log(f'détails {i} / {len(qids)}')

    par_pays, monde = {}, {}
    for q, (j, sl) in tous.items():
        b = det.get(q)
        if not b:
            continue
        if set((val(b, 'classes') or '').replace('http://www.wikidata.org/entity/', '').split()) & EXCLURE:
            continue
        titre = val(b, 'fr') or val(b, 'en')
        if not titre or re.fullmatch(r'Q\d+', titre):
            continue
        desc = val(b, 'dfr') or val(b, 'den') or ''
        art = val(b, 'article')
        art = urllib.parse.unquote(art.rsplit('/wiki/', 1)[1]) if art else ''
        img = val(b, 'image')
        img = urllib.parse.unquote(img.rsplit('/', 1)[1]).replace('_', ' ') if img else ''
        pt = point(val(b, 'coord'))
        # Le lieu d'abord (pays actuel où ça s'est passé), sinon le pays indiqué par Wikidata
        iso = pays_du_point(PAYS, *pt) if pt else None
        iso = iso or val(b, 'iso')
        if not iso:
            cp = point(val(b, 'coordPays'))
            iso = pays_du_point(PAYS, *cp) if cp else None
        lng, lat = (round(pt[0], 3), round(pt[1], 3)) if pt else (None, None)
        e = [j, q, titre, desc, sl, art, img, lat, lng]
        if iso:
            par_pays.setdefault(iso, {}).setdefault(j, []).append(e)
        if j not in monde or sl > monde[j][4]:
            monde[j] = e + [iso or '']

    os.makedirs(SORTIE, exist_ok=True)
    total = 0
    for iso, jrs in par_pays.items():
        liste = []
        for j in sorted(jrs):
            liste += sorted(jrs[j], key=lambda e: -e[4])[:PAR_JOUR]
        total += len(liste)
        with open(os.path.join(SORTIE, iso + '.js'), 'w', encoding='utf-8') as f:
            f.write(f'// Événements du jour ({iso}), générés par outils/evenements_wikidata.py — source : Wikidata.\n')
            f.write(f'// [date, QID, titre, description, nb de Wikipédias, article frwiki, image Commons, lat, lng]\n')
            f.write(f'(window.EVENEMENTS ||= {{}})[{json.dumps(iso)}] = ' + json.dumps(liste, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(SORTIE, 'monde.js'), 'w', encoding='utf-8') as f:
        # Seulement les jours dont l'événement est connu (≥ 10 Wikipédias) : le fichier reste léger
        monde = {j: e for j, e in monde.items() if e[4] >= 10}
        f.write('// Événement le plus populaire de chaque jour, tous pays confondus, s\'il est dans au moins 10 Wikipédias (outils/evenements_wikidata.py, Wikidata).\n')
        f.write('// [date, QID, titre, description, nb de Wikipédias, article frwiki, image, lat, lng, pays]\n')
        f.write('window.EVENEMENTS_MONDE = ' + json.dumps([monde[j] for j in sorted(monde)], ensure_ascii=False, separators=(',', ':')) + ';\n')
    log('écrit', len(par_pays), 'pays,', total, 'événements ;', len(monde), 'jours dans monde.js')


if __name__ == '__main__':
    main()
