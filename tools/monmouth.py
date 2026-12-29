# Builds the Monmouth County map: data/monmouth-{routes,streets,ground,buildings}.json
# roads.json: NJOGIS road centerlines for the county (Tran_road, county 882910). *.parquet: Overture Maps buildings, water and land use for the same area.
# monroe-roads.json: the same centerlines around Monroe Township in Middlesex County (-74.535,40.245 to -74.335,40.395), for the Amazon depot there.
# usage: python monmouth.py <folder with those files> <data folder> routes, then monroe, streets, ground and buildings     needs pyarrow and shapely
import json, math, heapq, random, sys, re
from collections import defaultdict, Counter
import numpy as np, shapely, shapely.affinity, pyarrow.parquet as pq
from shapely.ops import linemerge, unary_union
from shapely.strtree import STRtree
SRC, OUT, PART = sys.argv[1:4]; random.seed(7)
LAT, LON = 40.28, -74.20; KX = 111320 * math.cos(math.radians(LAT)); KY = 111132
xy = lambda lo, la: ((lo - LON) * KX, (la - LAT) * KY)
meters = lambda g: shapely.transform(g, lambda a: np.column_stack(((a[:, 0] - LON) * KX, (a[:, 1] - LAT) * KY)))
def undelta(a, k=1):
    p, x, y = [], 0, 0
    for i in range(0, len(a), 2): x += a[i]; y += a[i + 1]; p.append((x / k, y / k))
    return p
def delta(p, k=1):
    q = [(round(x * k), round(y * k)) for x, y in p]; o = [*q[0]]
    for u, v in zip(q, q[1:]):
        if u != v: o += [v[0] - u[0], v[1] - u[1]]
    return o
save = lambda n, d: open(f'{OUT}/monmouth-{n}.json', 'w').write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))
SHORT = {'Street': 'St', 'Avenue': 'Ave', 'Road': 'Rd', 'Drive': 'Dr', 'Lane': 'Ln', 'Court': 'Ct', 'Place': 'Pl', 'Boulevard': 'Blvd', 'Terrace': 'Ter', 'Circle': 'Cir', 'Highway': 'Hwy', 'Parkway': 'Pkwy', 'North': 'N', 'South': 'S', 'East': 'E', 'West': 'W'}
def nice(n):
    w = (n or '').split()
    if len(w) > 1 and w[-1] in SHORT: w[-1] = SHORT[w[-1]]
    if len(w) > 2 and w[0] in ('North', 'South', 'East', 'West'): w[0] = SHORT[w[0]]
    return ' '.join(w).replace('State Highway', 'Route').replace('State Hwy', 'Route')

# roads
edges, out, zipof, big, small, doors = [], defaultdict(list), {}, [], [], set()
for r in [r for f in (['roads'] if PART == 'routes' else ['roads', 'monroe-roads']) for r in json.load(open(f'{SRC}/{f}.json'))]:
    a, c = r['attributes'], r['attributes']['ROADCLASS']
    if a['STATUSTYP'] in ('P', 'U') or c not in ('S1100', 'S1200', 'S1400', 'S1630', 'S1640', None): continue
    for l in r['geometry']['paths']:
        p = [xy(*q[:2]) for q in l]; L = sum(math.dist(u, v) for u, v in zip(p, p[1:]))
        if L < .5: continue
        (big if c in ('S1100', 'S1200', 'S1630') else small).append(shapely.LineString(p))
        if a['ACCESSSTYP'] == 'R': continue
        n0, n1 = (tuple(round(v) for v in e) for e in (p[0], p[-1])); i = len(edges); fast = c in ('S1100', 'S1630'); cost = L * (.55 if c == 'S1100' else .8 if c in ('S1200', 'S1630') else 1)
        edges.append((n0, n1, L, p, '' if fast else nice(a['PRIMENAME']), (a['FROMADDR_L'], a['TOADDR_L']), (a['FROMADDR_R'], a['TOADDR_R']), cost, fast))
        if a['ONEWAY'] in ('B', 'FT'): out[n0].append((n1, cost, i, 1))
        if a['ONEWAY'] in ('B', 'TF'): out[n1].append((n0, cost, i, 0))
        if c == 'S1400' and a['PRIMENAME']:
            if a['FROMADDR_R'] and a['TOADDR_R']: doors |= {n0, n1}
            for n in (n0, n1): zipof[n] = a['POSTCODE_R'] or a['POSTCODE_L']
if PART in ('routes', 'monroe'):
    def reach(g, a):
        seen = {a}; st = [a]
        while st:
            for w in g[st.pop()]:
                if w not in seen: seen.add(w); st.append(w)
        return seen
    f, b = defaultdict(list), defaultdict(list)
    for n, l in out.items():
        for w, *_ in l: f[n].append(w); b[w].append(n)
    ok = max((reach(f, n) & reach(b, n) for n in random.sample(sorted(f), 8)), key=len); out = {n: [e for e in l if e[0] in ok] for n, l in out.items() if n in ok}
    home = sorted(n for n in ok if n in zipof and n in doors); byzip = defaultdict(list)
    for n in home: byzip[zipof[n]].append(n)
    print('corners', len(ok), 'on local streets', len(home))
    arr = np.array(home); near = lambda p: home[int(np.argmin(((arr - p) ** 2).sum(1)))]
    def path(a, b, used):
        D = {a: 0}; prev = {}; q = [(0, 0, a)]; done = set()
        while q:
            _, d, u = heapq.heappop(q)
            if u == b: break
            if u in done: continue
            done.add(u)
            for v, w, e, f in out[u]:
                nd = d + w * (1 + .4 * used[e]) + 15
                if nd < D.get(v, 1e18): D[v] = nd; prev[v] = (u, e, f); heapq.heappush(q, (nd + math.dist(v, b) * .54, nd, v))
        o = []
        while b != a: u, e, f = prev[b]; o.append((e, f)); b = u
        return o[::-1]
    names, ix, routes = [''], {'': 0}, []
    def route(po, no, kind, start, pick, zone, used, every):
        order, cur = [], start
        while pick: nx = min(pick, key=lambda n: math.dist(n, cur)); pick.remove(nx); order.append(nx); cur = nx
        seq = []
        for u, v in zip([start] + order, order + [start]):
            if u != v:
                s = path(u, v, used); seq += s
                for e, _ in s: used[e] += 1
        pts, stops, d, last = [], [], 0, -999; z = shapely.MultiPoint(zone).buffer(170)
        shapely.prepare(z)
        for e, fw in seq:
            _, _, L, P, name, l, r, _, fast = edges[e]; P = P if fw else P[::-1]; lo, hi = r if fw else l
            if name and not fast and lo and hi and z.contains(shapely.Point(P[len(P) // 2])):
                if name not in ix: ix[name] = len(names); names.append(name)
                k = max(1, round(L / every))
                for i in range(k):
                    at = d + L * (i + .5) / k; u = (i + .5) / k; u = u if fw else 1 - u
                    if at - last >= every * .6: stops.append([round(at), ix[name], lo + 2 * round((hi - lo) * u / 2)]); last = at
            pts += P if not pts else P[1:]; d += L
        if len(stops) < 14: return False
        stops = stops[::math.ceil(len(stops) / 80)]; at = np.concatenate(([0], np.cumsum([math.dist(u, v) for u, v in zip(pts, pts[1:])]))); held = [0]; i = 0
        while i < len(pts) - 1: # drop points that sit within 1.6 m of the line, in runs of up to 14
            j = min(len(pts) - 1, i + 14)
            while j > i + 1 and max(shapely.distance(shapely.points(pts[i + 1:j]), shapely.LineString([pts[i], pts[j]]))) > 1.6: j -= 1
            held.append(j); i = j
        thin = [pts[i] for i in held]; new = np.concatenate(([0], np.cumsum([math.dist(u, v) for u, v in zip(thin, thin[1:])])))
        for s in stops: s[0] = round(float(np.interp(s[0], at[held], new)))
        routes.append(dict(po=po, no=no, k=kind, m=round(float(new[-1])), p=delta(thin, 5), s=stops)); return True
    def share(nodes, n): # n neighborhoods of about the same size
        P = np.array(nodes, float); mid = P[random.sample(range(len(P)), min(n, len(P)))]
        for _ in range(14):
            w = ((P[:, None] - mid[None]) ** 2).sum(2).argmin(1); mid = np.array([P[w == i].mean(0) if (w == i).any() else mid[i] for i in range(len(mid))])
        return [[nodes[j] for j in np.flatnonzero(w == i)] for i in range(len(mid))]
    if PART == 'monroe': # added to the finished routes, which stay as they are
        made = json.load(open(f'{OUT}/monmouth-routes.json')); pos = made['offices']; routes += made['routes']; names[:] = made['names']; ix.clear(); ix.update({n: i for i, n in enumerate(names)}); assert pos[-1]['name'] != 'Amazon Monroe'
        q = xy(-74.42991, 40.26503); pos.append(dict(name='Amazon Monroe', addr='6 Farrington Blvd', zip='08831', city='Monroe Township', x=round(q[0]), y=round(q[1]), t=0, by='Amazon')); start = near(q); used = defaultdict(int); n = 0 # the big warehouse at the end of the road
        zone = [h for h in home if zipof[h] in ('08831', '07726', '08535', '08510', '08555', '07728', '07763') and math.dist(h, q) < 13000]; print('corners near Monroe', Counter(zipof[h] for h in zone))
        for part in sorted((s for s in share(zone, 16) if len(s) > 8), key=lambda s: math.dist(np.mean(s, 0), q)): n += route(len(pos) - 1, f'{n + 1:02d}', 'AMZV', start, random.sample(part, 9), part, used, 130)
        pos[-1]['t'] = n; save('routes', dict(scale=5, names=names, offices=pos, routes=routes)); print('Monroe', n, 'routes', [(r['m'], len(r['s'])) for r in routes[-n:]]); raise SystemExit
    POST = '''Allentown|12 S Main St|08501|-74.58485|40.17769
Cream Ridge|163 Burlington Path Rd|08514|-74.52809|40.13264
Millstone Township|221 Millstone Rd|08535|-74.42991|40.22402
Clarksburg|424 Stagecoach Rd|08510|-74.42904|40.19206
Roosevelt|1 Farm Ln|08555|-74.47419|40.21796
Manalapan|9 Taylors Mills Rd|07726|-74.34204|40.29145
Tennent|420 Main St|07763|-74.33052|40.28129
Freehold|200 Village Center Dr|07728|-74.3082|40.24005
Adelphia|16 Wyckoff Mills Rd|07710|-74.25628|40.21772
Howell|4170 US Highway 9|07731|-74.22868|40.15145
Farmingdale|66 Main St|07727|-74.16652|40.19465
Marlboro|8 S Main St|07746|-74.25009|40.31463
Morganville|113 Tennent Rd|07751|-74.25694|40.37486
Wickatunk|248 Route 79|07765|-74.24924|40.35249
Colts Neck|420 Route 34|07722|-74.17544|40.29285
Holmdel|10 Crawfords Corner Rd|07733|-74.18586|40.38433
Matawan|155 Main St|07747|-74.23|40.41389
Cliffwood|349 Route 35|07721|-74.22414|40.43787
Keyport|95 W Front St|07735|-74.20526|40.43653
Hazlet|65 Hazlet Ave|07730|-74.18465|40.42148
Keansburg|230 Main St|07734|-74.12943|40.44383
Port Monmouth|3 Pulsch St|07758|-74.10387|40.42764
Belford|669 Route 36|07718|-74.08638|40.41939
Middletown|1601 Route 35|07748|-74.1275|40.4059
New Monmouth|33 Cherry Tree Farm Rd|07748|-74.10865|40.41401|Middletown
Leonardo|60 Thompson Ave|07737|-74.05882|40.41548
Atlantic Highlands|25 Railroad Ave|07716|-74.03879|40.41345
Navesink|2375 Route 36|07752|-74.00613|40.40587
Highlands|170 Bay Ave|07732|-73.98707|40.40184
Red Bank|171 Broad St|07701|-74.06472|40.34647
Red Bank, Shrewsbury Avenue|104 Shrewsbury Ave|07701|-74.07648|40.34737|Red Bank
Lincroft|774 Newman Springs Rd|07738|-74.13001|40.33219
Shrewsbury|562 Broad St|07702|-74.06321|40.3326
Little Silver|20 Church St|07739|-74.0414|40.33947
Fair Haven|592 River Rd|07704|-74.04173|40.36099
Rumson|6 Hunt St|07760|-74.01114|40.37725
Monmouth Beach|36 Beach Rd|07750|-73.98079|40.33064
Oceanport|285 E Main St|07757|-74.02585|40.31396
Long Branch|60 3rd Ave|07740|-73.98779|40.30246
Long Branch, Broadway|567 Broadway|07740|-74.0016|40.29999|Long Branch
Long Branch, Brighton Avenue|81 Brighton Ave|07740|-73.98577|40.28465|Long Branch
Long Branch, Lincoln Place|1175 Lincoln Pl|07740|-73.99648|40.2666|Long Branch
West Long Branch|183 Locust Ave|07764|-74.0181|40.28627
Eatontown|409 South St|07724|-74.05599|40.29412
Oakhurst|715 W Park Ave|07755|-74.04002|40.26587
Deal|92 Norwood Ave|07723|-74.00073|40.25529
Allenhurst|4 Main St|07711|-74.00514|40.2391
Asbury Park|801 Bangs Ave|07712|-74.01316|40.21792
Ocean Township|3305 Fairmont Ave|07712|-74.03635|40.2362|Asbury Park
Ocean Grove|59 Main Ave|07756|-74.00707|40.21239
Bradley Beach|515 Main St|07720|-74.01836|40.20274
Neptune|50 Neptune Blvd|07753|-74.03515|40.21136
Neptune City|105 3rd Ave|07753|-74.02929|40.2015|Neptune
Avon by the Sea|321 Main St|07717|-74.02236|40.19157
Belmar|1300 Main St|07719|-74.02641|40.17601
Wall|2510 Belmar Blvd|07719|-74.06214|40.17712|Belmar
Spring Lake Heights|2407 Route 71|07762|-74.03546|40.1634
Sea Girt|800 The Plaza|08750|-74.04146|40.13063
Manasquan|43 Abe Voorhees Dr|08736|-74.05169|40.1221
Brielle|412 Higgins Ave|08730|-74.05693|40.10696
Allenwood|3212 Allenwood Lakewood Rd|08720|-74.10212|40.14255'''
    pos, main = [], set()
    for l in POST.split('\n'):
        n, a, z, lo, la, *c = l.split('|'); x, y = xy(float(lo), float(la)); k = len(byzip[z]); t = 0
        if z not in main and k > 40: main.add(z); t = min(5, 1 + round(k / 330))
        pos.append(dict(name=n, addr=a, zip=z, city=c[0] if c else n, x=round(x), y=round(y), t=t))
    for pi, p in enumerate(pos):
        if not p['t']: continue
        mine = byzip[p['zip']]; start = near((p['x'], p['y'])); used = defaultdict(int)
        for t, part in enumerate(share(mine, p['t'])):
            if len(part) < 6: continue
            route(pi, f"{(int(p['zip'][-2:]) * 7 + t * 13) % 60 + 1:02d}", ['LLV', 'NGDV', 'NGDV', 'VAN', 'LLV'][(t + pi) % 5], start, random.sample(part, min(len(part), 9)), part, used, 90) or print('empty', p['name'], t)
    print('usps', len(routes))
    def locate(no, street):
        for n0, n1, L, P, name, l, r, *_ in edges:
            for (lo, hi), s in ((l, 1), (r, -1)):
                if name == street and lo and hi and min(lo, hi) <= no <= max(lo, hi) and lo % 2 == no % 2:
                    (ax, ay), (bx, by) = P[0], P[-1]; u = (no - lo) / ((hi - lo) or 1); D = math.dist(P[0], P[-1]) or 1; q = shapely.LineString(P).interpolate(u, normalized=True); return q.x - (by - ay) / D * 40 * s, q.y + (bx - ax) / D * 40 * s
        return None
    for by, name, addr, z, city, no, street, spot, n, kind in [('UPS', 'UPS Tinton Falls', '750 Hope Rd', '07724', 'Tinton Falls', 750, 'Hope Rd', None, 22, 'UPSV'), ('FedEx', 'FedEx Eatontown', '210 Industrial Way W', '07724', 'Eatontown', 0, '', (-74.05291, 40.27638), 15, 'FDXV'), ('Amazon', 'Amazon Tinton Falls', '1251 Jumping Brook Rd', '07753', 'Tinton Falls', 1251, 'Jumping Brook Rd', None, 22, 'AMZV')]:
        q = xy(*spot) if spot else locate(no, street)
        if not q: raise SystemExit('no block for ' + addr + str(sorted({(e[5], e[6]) for e in edges if e[4] == street})[:40]))
        pos.append(dict(name=name, addr=addr, zip=z, city=city, x=round(q[0]), y=round(q[1]), t=n, by=by)); start = near(q); used = defaultdict(int); print(name, q, 'lat', q[1] / KY + LAT, 'lon', q[0] / KX + LON)
        for t, part in enumerate(sorted((s for s in share(home, n) if len(s) > 8), key=lambda s: math.dist(np.mean(s, 0), q))): route(len(pos) - 1, f'{t + 1:02d}', kind, start, random.sample(part, 9), part, used, 130) or print('empty', name, t)
    save('routes', dict(scale=5, names=names, offices=pos, routes=routes)); print(len(pos), 'offices', len(routes), 'routes', sum(r['m'] for r in routes) // len(routes), 'm avg', sum(len(r['s']) for r in routes), 'stops', min((len(r['s']), r['no'], pos[r['po']]['name']) for r in routes))

# streets, joined up and thinned
def join(l, tol):
    g = linemerge(l); return [delta(p.coords) for p in (shapely.simplify(q, tol) for q in getattr(g, 'geoms', [g])) if p.length > 12]
if PART == 'streets': save('streets', dict(major=join(big, 3), minor=join(small, 2.5)))

# water and parks
if PART == 'ground':
    frame = shapely.box(-62000, -32000, 104000, 54000); county = shapely.concave_hull(shapely.MultiPoint([l.coords[0] for l in big + small]), ratio=.04).buffer(400)
    def polys(name, keep, tol, small_, clip):
        t = pq.read_table(f'{SRC}/{name}.parquet', columns=['subtype', 'class', 'names', 'geometry']).to_pydict(); g = [meters(shapely.from_wkb(w)) for w, s, c in zip(t['geometry'], t['subtype'], t['class']) if keep(s, c)]
        g = [shapely.make_valid(x) for x in g if shapely.get_dimensions(x) == 2]; u = shapely.simplify(unary_union(g).intersection(clip), tol); return [[delta(q.exterior.coords[:-1])] + [delta(h.coords[:-1]) for h in q.interiors if shapely.Polygon(h).area > small_] for q in getattr(u, 'geoms', [u]) if q.geom_type == 'Polygon' and q.area > small_]
    save('ground', dict(water=polys('water', lambda s, c: c not in ('swimming_pool', 'cape', 'wastewater', 'basin') and s != 'physical' or c in ('bay', 'strait'), 6, 2500, frame), park=polys('land_use', lambda s, c: s == 'park' or c in ('golf_course', 'recreation_ground', 'cemetery', 'park', 'state_park') or c == 'nature_reserve', 7, 5000, county)))

# buildings: the ones trucks pass, and town centers around the post offices; a house that is nearly a box is drawn as one
if PART == 'buildings':
    made = json.load(open(f'{OUT}/monmouth-routes.json')); pos = made['offices']; lines = [shapely.LineString(undelta(r['p'], 5)) for r in made['routes']]
    t = pq.read_table(f'{SRC}/building.parquet', columns=['height', 'num_floors', 'geometry']); high, floors = (np.nan_to_num(t[k].to_numpy().astype(float)) for k in ('height', 'num_floors')); g = shapely.from_wkb(t['geometry'].to_numpy()); del t; area = shapely.area(g) * KX * KY; way = unary_union([shapely.simplify(l, 6) for l in lines])
    c = shapely.centroid(g); cx, cy = (shapely.get_x(c) - LON) * KX, (shapely.get_y(c) - LAT) * KY; P = shapely.points(cx, cy); d = shapely.distance(P, shapely.MultiPoint([(p['x'], p['y']) for p in pos if p['t'] and 'by' not in p])) / 1050; d = np.minimum(d, shapely.distance(P, shapely.MultiPoint([(p['x'], p['y']) for p in pos])) / 380); parts = list(way.geoms); tree = STRtree(parts); nearway = np.zeros(len(g), bool); nearway[tree.query(P, predicate='dwithin', distance=64)[0]] = True
    pick = np.flatnonzero((area > 55) & (nearway | ((d < 1) & (area > 75)))); print('buildings', len(pick), 'by road', nearway.sum(), 'of', len(g))
    B = dict(scale=.5, tiles=[], n=[], h=[], first=[], d=[]); lx = ly = 0; pick = sorted(pick, key=lambda i: (cx[i] // 5000, cy[i] // 5000, cx[i] // 400, cy[i])); tile = None
    for i in pick:
        q = shapely.simplify(meters(g[i]), .9); q = max(q.geoms, key=lambda x: x.area) if q.geom_type == 'MultiPolygon' else q
        if q.is_empty: continue
        if q.area < 400 and q.area > .74 * (o := shapely.oriented_envelope(q)).area: q = shapely.affinity.scale(o, (q.area / o.area) ** .5, (q.area / o.area) ** .5)
        p = [(round(x * 2), round(y * 2)) for x, y in shapely.geometry.polygon.orient(q).exterior.coords[:-1]]; p = [v for k, v in enumerate(p) if v != p[k - 1]]
        if len(p) < 3 or len(p) > 40: continue
        if tile != (tile := (cx[i] // 5000, cy[i] // 5000)): B['tiles'].append(0)
        B['tiles'][-1] += 1; B['n'].append(len(p)); B['h'].append(round(max(3, high[i] or (floors[i] or 1.6) * 3.2))); B['first'] += [p[0][0] - lx, p[0][1] - ly]; lx, ly = p[0]
        for u, v in zip(p, p[1:]): B['d'] += [v[0] - u[0], v[1] - u[1]]
    save('buildings', B); print('kept', len(B['n']))
