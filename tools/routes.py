# Builds data/routes.json: example mail routes over Manhattan's real one-way streets (NYC Centerline), Hoboken and Jersey City (street graph from the map).
# usage: python3 -I routes.py cscl.json postoffices.json streets.json out.json
import json, math, heapq, random, sys
from collections import defaultdict
CS, PO, ST, OUT = sys.argv[1:5]
random.seed(11)
LAT, LON = 40.728, -74.06; KX = 111320 * math.cos(math.radians(LAT)); KY = 111132
xy = lambda lo, la: ((lo - LON) * KX, (la - LAT) * KY)
hn = lambda s: int(''.join(c for c in str(s or '').split('-')[0] if c.isdigit()) or 0)
SMALL = {'AVE': 'Ave', 'ST': 'St', 'PL': 'Pl', 'SQ': 'Sq', 'BLVD': 'Blvd', 'LN': 'Ln', 'DR': 'Dr'}
def nice(n):
    out = []
    for w in n.split():
        if w in SMALL and out: out.append(SMALL[w])
        elif w in ('OF', 'THE') and out: out.append(w.lower())
        elif w == 'FDR': out.append(w)
        elif w.isdigit():
            k = int(w); suf = 'th' if 10 <= k % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(k % 10, 'th'); out.append(w + suf)
        elif w.startswith('MAC') and len(w) > 5: out.append('Mac' + w[3:].title())
        else: out.append(w.title())
    return ' '.join(out)
class Net:
    def __init__(s): s.out = defaultdict(list); s.edges = []
    def add(s, pts, name, fw, bw, a=None, b=None):
        L = sum(math.dist(p, q) for p, q in zip(pts, pts[1:]))
        if L < 1: return
        n0, n1 = tuple(round(v) for v in pts[0]), tuple(round(v) for v in pts[-1]); i = len(s.edges); s.edges.append((n0, n1, L, pts, name, a, b, fw, bw))
        if fw: s.out[n0].append((n1, L, i, 1))
        if bw: s.out[n1].append((n0, L, i, 0))
    def trim(s): # keep the part where every corner can reach every other
        def reach(g, a):
            seen = {a}; st = [a]
            while st:
                for w in g[st.pop()]:
                    if w not in seen: seen.add(w); st.append(w)
            return seen
        f = defaultdict(list); r = defaultdict(list)
        for a, l in s.out.items():
            for b, *_ in l: f[a].append(b); r[b].append(a)
        best = set()
        for a in random.sample(sorted(f), 25):
            c = reach(f, a) & reach(r, a)
            if len(c) > len(best): best = c
        s.ok = best; s.out = defaultdict(list, {a: [e for e in l if e[0] in best] for a, l in s.out.items() if a in best})
    def near(s, p): return min(s.ok, key=lambda n: math.dist(n, p))
    def path(s, a, b, used):
        D = {a: 0}; prev = {}; q = [(0, a)]
        while q:
            d, u = heapq.heappop(q)
            if u == b: break
            if d > D[u]: continue
            for v, L, e, f in s.out[u]:
                nd = d + L * (1 + .5 * used[e]) + 12
                if nd < D.get(v, 1e18): D[v] = nd; prev[v] = (u, e, f); heapq.heappush(q, (nd, v))
        out = []
        while b != a: u, e, f = prev[b]; out.append((e, f)); b = u
        return out[::-1]
man = Net()
for r in json.load(open(CS)):
    if r['rw_type'].strip() != '1' or r['trafdir'] == 'NV' or r['status'].strip() != '2': continue
    for l in r['the_geom']['coordinates']:
        man.add([xy(*c[:2]) for c in l], nice(r['full_street_name']), r['trafdir'] in ('FT', 'TW'), r['trafdir'] in ('TF', 'TW'), (hn(r.get('l_low_hn')), hn(r.get('l_high_hn'))), (hn(r.get('r_low_hn')), hn(r.get('r_high_hn'))))
man.trim()
nj = Net(); g = json.load(open(ST)); cut = defaultdict(int); lines = []
for l in g['major'] + g['minor']:
    x = y = 0; p = []
    for i in range(0, len(l), 2): x += l[i]; y += l[i + 1]; p.append((x, y))
    if all(-1200 < a < 3100 and -2600 < b < 2700 for a, b in p):
        lines.append(p)
        for q in p: cut[q] += 1
for p in lines:
    s = 0
    for i in range(1, len(p)):
        if i == len(p) - 1 or cut[p[i]] > 1:
            if math.dist(p[s], p[i]) < 420: nj.add(p[s:i + 1], '', True, True)
            s = i
nj.trim(); print('corners', len(man.ok), len(nj.ok))
# the post offices trucks leave from: (name in the city's list, trucks)
FLEET = {'James A. Farley': 5, 'Murray Hill Finance': 3, 'Grand Central Station': 4, 'Midtown Station': 4, 'Times Square Station': 3, 'Radio City Station': 4, 'FDR Station': 4, 'Old Chelsea Station': 4, 'London Terrace': 2, 'Madison Square': 4, 'Patchin': 3, 'West Village': 3, 'Village Station': 3, 'Cooper Station': 4, 'Peter Stuyvesant Station': 3, 'Tompkins Square': 3, 'Pitt': 3, 'Knickerbocker Station': 3, 'Canal Street Station': 3, 'Church Street Station': 3, 'Peck Slip Station': 3, 'Prince Station': 3}
pos = []
for r in json.load(open(PO)):
    x, y = xy(*r['the_geom']['coordinates'])
    if not (3000 < x < 8300 and -3200 < y < 4150): continue
    if r['zip'].startswith('112'): continue
    pos.append(dict(name=r['name'].replace('Macys', 'Macy’s'), addr=f"{r['housenum']} {nice(r['streetname'].replace('AVENUE', 'AVE').replace('STREET', 'ST').replace('PLACE', 'PL'))}", zip=r['zip'], x=round(x), y=round(y), t=FLEET.get(r['name'], 0), net='m'))
for n, a, z, la, lo, t in [('Hoboken', '89 River St', '07030', 40.7364, -74.0291, 5), ('Jersey City Main', '69 Montgomery St', '07302', 40.7166, -74.0362, 5)]:
    x, y = xy(lo, la); pos.append(dict(name=n, addr=a, zip=z, x=round(x), y=round(y), t=t, net='j'))
names = ['']; ix = {'': 0}; routes = []
def build(net, legs, start, used):
    seq = []
    for a, b in zip([start] + legs, legs + [start]):
        if a == b: continue
        p = net.path(a, b, used); seq += p
        for e, _ in p: used[e] += 1
    return seq
def pack(net, seq, every):
    pts = []; stops = []; d = 0; last = -80; n = 0
    for e, f in seq:
        n0, n1, L, P, name, a, b, *_ = net.edges[e]; P = P if f else P[::-1]
        if name not in ix: ix[name] = len(names); names.append(name)
        if every:
            k = max(1, round(L / every))
            for i in range(k):
                at = d + L * (i + .5) / k
                if at - last < every * .6: continue
                num = 0
                if b:
                    lo, hi = b if f else a # the curb on the right
                    if lo and hi >= lo: u = (i + .5) / k; u = u if f else 1 - u; num = lo + 2 * round((hi - lo) * u / 2)
                stops.append([round(at), ix[name], num]); last = at
        for p in P if not pts else P[1:]: pts.append(p)
        d += L
    q = [(round(x * 10), round(y * 10)) for x, y in pts]; out = [q[0][0], q[0][1]]
    for u, v in zip(q, q[1:]):
        if u != v: out += [v[0] - u[0], v[1] - u[1]]
    return out, stops, round(d)
def walk(path, d): # the point d metres along a packed path
    x, y = path[0], path[1]; d *= 10
    for i in range(2, len(path), 2):
        L = math.hypot(path[i], path[i + 1])
        if d <= L: return (x + path[i] * d / L) / 10, (y + path[i + 1] * d / L) / 10
        x += path[i]; y += path[i + 1]; d -= L
    return x / 10, y / 10
usedm, usedj = defaultdict(int), defaultdict(int)
for pi, p in enumerate(pos):
    if not p['t']: continue
    net, used = (man, usedm) if p['net'] == 'm' else (nj, usedj); start = net.near((p['x'], p['y']))
    mine = [n for n in net.ok if len(net.out[n]) >= 1 and math.dist(n, (p['x'], p['y'])) < (1500 if p['net'] == 'j' else 1100) and min(((q['x'] - n[0]) ** 2 + (q['y'] - n[1]) ** 2, j) for j, q in enumerate(pos) if q['t'] and q['net'] == p['net'])[1] == pi and (p['net'] == 'm' and n[1] < 4120 or p['net'] == 'j')]
    if len(mine) < 12: print('few', p['name'], len(mine))
    mine.sort(key=lambda n: math.atan2(n[1] - p['y'], n[0] - p['x']) + random.random() * .05)
    for t in range(p['t']):
        part = mine[len(mine) * t // p['t']:len(mine) * (t + 1) // p['t']]
        pick = random.sample(part, min(len(part), 9)); order = []; cur = start
        while pick: nx = min(pick, key=lambda n: math.dist(n, cur)); pick.remove(nx); order.append(nx); cur = nx
        seq = build(net, order, start, used); path, stops, L = pack(net, seq, 95)
        kind = ['LLV', 'NGDV', 'LLV', 'VAN', 'NGDV'][(t + pi) % 5]
        routes.append(dict(po=pi, no=f"{(int(p['zip'][-2:]) * 7 + t * 13) % 60 + 1:02d}", k=kind, m=L, p=path, s=stops))
morgan = (xy(-73.9982, 40.7512)); hub = man.near(morgan)
pos.append(dict(name='Morgan mail processing center', addr='341 9th Ave', zip='10199', x=round(morgan[0]), y=round(morgan[1]), t=0, net='m', plant=1)); mi = len(pos) - 1
byname = {p['name']: i for i, p in enumerate(pos)}
for t, tour in enumerate([['Times Square Station', 'Radio City Station', 'Midtown Station'], ['Grand Central Station', 'FDR Station', 'Murray Hill Finance'], ['Old Chelsea Station', 'West Village', 'Village Station', 'Canal Street Station'], ['Madison Square', 'Peter Stuyvesant Station', 'Tompkins Square', 'Cooper Station'], ['Prince Station', 'Church Street Station', 'Peck Slip Station', 'Knickerbocker Station', 'Pitt'], ['James A. Farley', 'London Terrace', 'Patchin']]):
    ks = [byname[n] for n in tour]; legs = [man.near((pos[k]['x'], pos[k]['y'])) for k in ks]; cum = 0; seq = []; stops = []; cur = hub
    for k, n in zip(ks, legs):
        q = man.path(cur, n, defaultdict(int)) if cur != n else []; seq += q; cum += sum(man.edges[e][2] for e, _ in q); stops.append([round(cum), -1 - k, 0]); cur = n
    seq += man.path(cur, hub, defaultdict(int)); path, _, L = pack(man, seq, 0)
    routes.append(dict(po=mi, no=f'H{t + 1}', k='BOX', m=L, p=path, s=stops))
# the other carriers: one Manhattan depot each, placed on its block by house number, and routes that share out everything below 60th Street
def block(street, no):
    for r in json.load(open(CS)):
        if ' '.join(r['full_street_name'].split()) != street: continue
        for side in 'lr':
            lo, hi = hn(r.get(side + '_low_hn')), hn(r.get(side + '_high_hn'))
            if lo and lo <= no <= hi and lo % 2 == no % 2:
                l = [xy(*c[:2]) for c in r['the_geom']['coordinates'][0]]; u = (no - lo) / max(1, hi - lo); (ax, ay), (bx, by) = l[0], l[-1]; L = math.dist(l[0], l[-1]); k = 13 if side == 'l' else -13
                return ax + (bx - ax) * u - (by - ay) / L * k, ay + (by - ay) * u + (bx - ax) / L * k
    raise SystemExit('no block for ' + street)
land = sorted(n for n in man.ok if n[1] < 4120)
for by, name, addr, zip_, street, no, n, kind, legs in [('UPS', 'UPS West 43rd Street', '643 W 43rd St', '10036', 'W 43 ST', 643, 20, 'UPSV', 8), ('FedEx', 'FedEx West 42nd Street', '560 W 42nd St', '10036', 'W 42 ST', 560, 15, 'FDXV', 8), ('Amazon', 'Amazon 11th Avenue', '706 11th Ave', '10019', '11 AVE', 706, 18, 'AMZV', 9)]:
    x, y = block(street, no); pos.append(dict(name=name, addr=addr, zip=zip_, x=round(x), y=round(y), t=n, net='m', by=by)); pi = len(pos) - 1; start = man.near((x, y)); used = defaultdict(int)
    mid = random.sample(land, n) # share the corners out into n neighborhoods of about the same size
    for _ in range(12):
        own = [[] for _ in mid]
        for q in land: own[min(range(n), key=lambda i: math.dist(q, mid[i]))].append(q)
        mid = [(sum(a for a, _ in o) / len(o), sum(b for _, b in o) / len(o)) if o else random.choice(land) for o in own]
    for t, part in enumerate(sorted((o for o in own if len(o) > 8), key=lambda o: -sum(b for _, b in o) / len(o))):
        pick = random.sample(part, min(len(part), legs)); order = []; cur = start
        while pick: nx = min(pick, key=lambda q: math.dist(q, cur)); pick.remove(nx); order.append(nx); cur = nx
        seq = build(man, order, start, used); path, stops, L = pack(man, seq, 110)
        # nothing is dropped off on the drive out and the drive home
        near = [s for s in stops if min(math.dist(q, at) for q in part[::3] for at in [walk(path, s[0])]) < 260]
        routes.append(dict(po=pi, no=f"{t + 1:02d}", k=kind, m=L, p=path, s=near))
for p in pos: p.pop('net')
json.dump(dict(names=names, offices=pos, routes=routes), open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(pos), 'offices', len(routes), 'routes', sum(r['m'] for r in routes) / len(routes), 'm avg', sum(len(r['s']) for r in routes), 'stops', min((r['m'], r['no'], pos[r['po']]['name']) for r in routes))
print([(names[s[1]], s[2]) for s in routes[3]['s'][:14]])
