"""실제 동네를 지도에서 받아 거리 자료로 만든다. (OpenStreetMap, 가입이나 인증키 없이)

python3 scripts/place.py <이름> --from 37.5444,127.0557 --to 37.5423,127.0560 [--radius 200] [--title "성수동 연무장길"]

나오는 것
  src/place/data/<이름>.json   건물, 길, 인도, 횡단보도, 가로수, 가게, 걸어가는 길 (미터 단위. 출발→도착이 +x)
  output/place/<이름>.png      위에서 본 지도 그림. 3D를 만들기 전에 이 그림으로 길이 맞는지 본다
                               초록 선: 지나가는 길, 파란 건물: 지도에 높이가 있음, 갈색 건물: 높이를 어림함, 주황 테두리: 길에 닿은 앞면(진한 것은 가게 이름이 있음)
받은 지도는 output/place/<이름>.osm.json 에 남겨 두고 다시 쓴다. 새로 받으려면 --fresh.
높이와 건물이 비어 있는 곳이 많아서, 빠진 건물은 오버추어(Overture Maps) 공개 자료로 채운다. (--no-fill 로 끈다)
필요: pip install pillow shapely pyarrow
"""
import argparse, heapq, io, json, math, os, random, re, struct, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 지도에 폭이 없을 때 쓰는 차도 폭(m)과 인도 폭
ROADS = {"motorway": (24, 0), "trunk": (28, 5), "primary": (26, 5), "secondary": (20, 4.5), "tertiary": (12, 3), "residential": (7, 0), "unclassified": (7, 0), "living_street": (6, 0), "service": (4.5, 0), "pedestrian": (8, 0)}
WALKS = {"footway", "path", "steps", "corridor", "track"}
SHOPS = {"cafe", "restaurant", "bar", "pub", "fast_food", "bank", "pharmacy", "clinic", "dentist", "ice_cream", "post_office"}
FLOOR = 3.4  # 한 층 높이(m)

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("name"); ap.add_argument("--from", dest="a", required=True); ap.add_argument("--to", dest="b", required=True)
ap.add_argument("--radius", type=float, default=200); ap.add_argument("--title", default=""); ap.add_argument("--fresh", action="store_true"); ap.add_argument("--side", choices=["가운데", "오른쪽", "왼쪽"], default="가운데", help="큰길에서 비행기와 카메라가 지나는 쪽"); ap.add_argument("--no-fill", action="store_true"); ap.add_argument("--list", action="store_true", help="길가 건물 목록을 보여 준다")
o = ap.parse_args()
(la1, lo1), (la2, lo2) = [tuple(float(v) for v in p.split(",")) for p in (o.a, o.b)]
raw = f"{HERE}/output/place/{o.name}.osm.json"; os.makedirs(os.path.dirname(raw), exist_ok=True); os.makedirs(f"{HERE}/src/place/data", exist_ok=True)

# ---- 좌표: 출발과 도착의 가운데가 원점, 출발→도착이 +x, 화면 쪽(오른쪽)이 +z
la0, lo0 = (la1 + la2) / 2, (lo1 + lo2) / 2; KY, KX = 110950, 111320 * math.cos(math.radians(la0))
e, n = (lo2 - lo1) * KX, (la2 - la1) * KY; L = math.hypot(e, n)
if L < 20: raise SystemExit("출발과 도착이 너무 가깝습니다. 20m 넘게 떨어진 두 곳을 주세요.")
ue, un = e / L, n / L
def xz(la, lo): e, n = (lo - lo0) * KX, (la - la0) * KY; return (e * ue + n * un, e * un - n * ue)

m = o.radius + 60; dy, dx = m / KY, m / KX; BOX = (min(lo1, lo2) - dx, min(la1, la2) - dy, max(lo1, lo2) + dx, max(la1, la2) + dy)
if o.fresh or not os.path.exists(raw):
    u = "https://api.openstreetmap.org/api/0.6/map.json?bbox=" + ",".join(f"{v:.6f}" for v in BOX)
    print("지도를 받습니다:", u); d = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "place-map/1.0"}), timeout=60).read(); json.loads(d); open(raw, "wb").write(d)
E = json.load(open(raw, encoding="utf8"))["elements"]

def overture():
    """오픈스트리트맵에 없는 건물의 윤곽. 전 세계 자료를 다 받지 않고, 파일마다 붙은 위치 표만 읽어 이 동네가 든 조각만 받는다"""
    import pyarrow.parquet as pq
    from shapely import from_wkb
    S3 = "https://overturemaps-us-west-2.s3.amazonaws.com/"; W, S, Ea, N = BOX
    def get(u, a=None, b=None):
        h = {"User-Agent": "place-map/1.0"}
        if a is not None: h["Range"] = f"bytes={a}-{b}"
        for k in range(3):
            try: return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=40).read()
            except OSError as e: err = e
        raise err
    class Web(io.RawIOBase):  # 필요한 자리만 받아 오는 파일
        def __init__(s, k, n): s.k, s.n, s.p = k, n, 0; s.a = n - (struct.unpack("<I", get(S3 + k, n - 8, n - 5))[0] + 8); s.end = get(S3 + k, s.a, n - 1)
        def seekable(s): return True
        def readable(s): return True
        def tell(s): return s.p
        def seek(s, v, w=0): s.p = v if w == 0 else s.p + v if w == 1 else s.n + v; return s.p
        def read(s, n=-1):
            n = s.n - s.p if n is None or n < 0 else min(n, s.n - s.p)
            if n <= 0: return b""
            d = s.end[s.p - s.a:s.p - s.a + n] if s.p >= s.a else get(S3 + s.k, s.p, s.p + n - 1); s.p += len(d); return d
    rel = sorted(re.findall(r"<Prefix>release/([^<]+)/</Prefix>", get(S3 + "?list-type=2&prefix=release/&delimiter=/").decode()))[-1]
    keys = [(k, int(n)) for k, n in re.findall(r"<Key>([^<]+parquet)</Key>.*?<Size>(\d+)</Size>", get(S3 + f"?list-type=2&prefix=release/{rel}/theme=buildings/type=building/").decode())]
    keys = [keys[i] for i in sorted(range(len(keys)), key=lambda i: abs(i / len(keys) - 0.985))]  # 서울은 끝쪽 파일에 있다. 거기서부터 찾는다
    def hits(k):
        P = pq.ParquetFile(Web(*k)); M = P.metadata; c = {M.schema.column(i).path: i for i in range(M.num_columns)}; out = []
        for g in range(M.num_row_groups):
            a, b, d, e = (M.row_group(g).column(c["bbox." + v]).statistics for v in ("xmin", "xmax", "ymin", "ymax"))
            if a.min <= Ea and b.max >= W and d.min <= N and e.max >= S: out.append(g)
        return P, out
    for i in range(0, len(keys), 8):
        with ThreadPoolExecutor(4) as ex: found = [h for h in ex.map(hits, keys[i:i + 8]) if h[1]]
        if found: break
    out = []
    for P, gs in found:
        for x in P.read_row_groups(gs, columns=["geometry", "bbox", "height", "num_floors", "sources"]).to_pylist():
            b = x["bbox"]
            if b["xmin"] > Ea or b["xmax"] < W or b["ymin"] > N or b["ymax"] < S or x["sources"][0]["dataset"] == "OpenStreetMap": continue
            q = from_wkb(x["geometry"]); out += [{"p": [list(c[:2]) for c in g.exterior.coords], "h": x["height"], "lv": x["num_floors"]} for g in getattr(q, "geoms", [q])]
    return out
fill = raw.replace(".osm.json", ".fill.json")
if not o.no_fill and (o.fresh or not os.path.exists(fill)):
    print("지도에 빠진 건물을 찾습니다 (오버추어, 1분 안쪽)")
    try: json.dump(overture(), open(fill, "w"))
    except Exception as e: print("  건너뜁니다:", type(e).__name__, str(e)[:160])
node = {x["id"]: xz(x["lat"], x["lon"]) for x in E if x["type"] == "node"}; way = {x["id"]: x for x in E if x["type"] == "way"}
line = lambda w: [node[i] for i in w["nodes"] if i in node]
tag = lambda x: x.get("tags", {})
def num(v):
    try: return float(str(v).split(";")[0].replace("m", "").strip())
    except ValueError: return None
P0, P1 = xz(la1, lo1), xz(la2, lo2); area = LineString([P0, P1]).buffer(o.radius); near = LineString([P0, P1]).buffer(o.radius * 0.75)

# ---- 건물
shapes = []
for x in E:
    t = tag(x)
    if t.get("building", "no") == "no" and "building:part" not in t or t.get("location") == "underground" or "building" not in t: continue
    if x["type"] == "way": rings = [line(x)]
    elif x["type"] == "relation": rings = [line(way[m["ref"]]) for m in x.get("members", []) if m["type"] == "way" and m.get("role") == "outer" and m["ref"] in way]
    else: continue
    for r in rings:
        if len(r) < 4: continue
        p = Polygon(r).buffer(0); p = max(p.geoms, key=lambda g: g.area) if p.geom_type == "MultiPolygon" else p
        if p.area < 12 or not p.intersects(area): continue
        h = num(t.get("height")); lv = num(t.get("building:levels")); shapes.append({"id": f"{x['type'][0]}{x['id']}", "p": p.simplify(0.15), "h": h or (lv * FLOOR + 1.2 if lv else None), "name": t.get("name", ""), "known": bool(h or lv)})
tree = STRtree([s["p"] for s in shapes])

# ---- 길
walls = unary_union([s["p"] for s in shapes]); PW = prep(walls)
def clear(l, w):  # 길 가운데에서 양쪽 건물까지의 거리. 지도 위의 길이 건물을 파고들지 않게 폭을 줄인다
    d = sorted(walls.distance(Point(l.interpolate(s))) for s in [l.length * (i + 0.5) / 12 for i in range(12)]); return d[2] * 2
roads, foot, rails = [], [], []
for w in way.values():
    t = tag(w); k = t.get("highway", "").replace("_link", ""); c = line(w)
    if len(c) < 2: continue
    l = LineString(c); under = t.get("tunnel", "no") != "no" or (num(t.get("layer")) or 0) < 0
    if t.get("railway") in ("rail", "subway", "light_rail", "monorail") and not under and (t.get("bridge", "no") != "no" or (num(t.get("layer")) or 0) > 0):
        if l.intersects(area): rails.append(l.intersection(area))
    if not k or under or t.get("area") == "yes" or not l.intersects(area): continue
    if k in WALKS: foot.append((w, l)); continue
    if k not in ROADS: continue
    one = t.get("oneway") == "yes"; W, side = ROADS[k]; lanes = num(t.get("lanes")); wide = num(t.get("width")) or (lanes * 3.2 + 0.8 if lanes else W * (0.55 if one and k in ("primary", "secondary", "trunk") else 1))
    c = clear(l, wide)
    if side: s = min(side, max(1.5, (c - 6) / 5)); wide = min(wide, max(6, c - 2 * s))
    else: s = 0; wide = min(wide, max(2.8, c - 0.6))
    roads.append({"id": w["id"], "l": l, "w": wide, "s": s, "kind": k, "one": one, "lanes": int(lanes or 0), "name": t.get("name", ""), "nodes": w["nodes"]})
if not roads: raise SystemExit("이 근처에서 길을 찾지 못했습니다. 좌표를 확인하세요.")
# 오가는 길이 따로 그려진 큰길은 지도에서 사이가 벌어져 있다. 가운데 녹지가 없을 만큼 좁으면 실제처럼 중앙선에서 맞붙인다
moved = {}
def shift(r):
    pair = [x["l"] for x in roads if x is not r and x["one"] and x["name"] == r["name"] and x["kind"] == r["kind"]]
    if not (r["one"] and r["s"] and r["name"] and pair): return 0
    pts = [r["l"].interpolate(r["l"].length * (i + 0.5) / 9) for i in range(9)]; d = sorted(min(p.distance(q) for q in pair) for p in pts)[4]; g = d - r["w"]
    if not 0.5 < g < 13: return 0
    near_side = sum((r["l"].offset_curve(k).interpolate(0.5, normalized=True)).distance(unary_union(pair)) * k for k in (1, -1)); return (-1 if near_side > 0 else 1) * g / 2
for r, k in [(r, shift(r)) for r in roads]:
    r["join"] = 0
    if not k: continue
    c = r["l"].offset_curve(k, join_style="mitre")
    if c.geom_type != "LineString": continue
    r["l"], r["join"] = c, 1 if k > 0 else -1
    for i in r["nodes"]:
        if i in node and i not in moved: q = c.interpolate(c.project(Point(node[i]))); moved[i] = (q.x, q.y)
road = unary_union([r["l"].buffer(r["w"] / 2) for r in roads]); road = road.buffer(2.5).buffer(-2.5).intersection(area)
walk = unary_union([r["l"].buffer(r["w"] / 2 + r["s"]) for r in roads if r["s"]] or [Polygon()]).difference(road).intersection(area)
block = area.difference(road).difference(walk)

if not o.no_fill and os.path.exists(fill):  # 빠진 건물 채우기. 길을 물고 있으면 그만큼 잘라 낸다
    keep = road.union(walk).buffer(0.6); n0 = len(shapes); lk = f"{HERE}/src/place/data/{o.name}.look.json"
    named = [k for k in (json.load(open(lk)).get("buildings", {}) if os.path.exists(lk) else {}) if re.fullmatch(r"f\d+_\d+", k)]
    def spot_id(q):  # 번호는 위치로 매긴다. 자료를 새로 받아도, 생김새를 적어 둔 건물은 5m 안이면 같은 번호를 쓴다
        c = Polygon(q).centroid; a, b = round(c.y * 1e5), round(c.x * 1e5); d = lambda k: max(abs(int(k[1:].split("_")[0]) - a), abs(int(k.split("_")[1]) - b)); k = min(named, key=d, default=None)
        if k and d(k) <= 5: named.remove(k); return k
        return f"f{a}_{b}"
    for x in json.load(open(fill)):
        p0 = Polygon([xz(la, lo) for lo, la in x["p"]]).buffer(0)
        if p0.area < 25 or not p0.intersects(area) or p0.intersection(walls).area > 0.15 * p0.area: continue
        p = p0.difference(keep).difference(walls.buffer(0.3)).buffer(-0.4).buffer(0.4, join_style="mitre"); p = max(p.geoms, key=lambda g: g.area) if hasattr(p, "geoms") else p
        if p.geom_type != "Polygon" or p.area < 0.6 * p0.area: continue
        h = x["h"] or (x["lv"] * FLOOR + 1.2 if x["lv"] else None); shapes.append({"id": spot_id(x["p"]), "p": p.simplify(0.3), "h": h, "name": "", "known": bool(h)})
    tree = STRtree([s["p"] for s in shapes]); walls = unary_union([s["p"] for s in shapes]); PW = prep(walls); print(f"빠진 건물 {len(shapes) - n0}채를 채웠습니다")

# ---- 걸어가는 길: 지도 위의 길을 따라 가장 짧은 길
g, spot = {}, {i: moved.get(i, node[i]) for i in node}
def link(i, j, d): g.setdefault(i, []).append((d, j)); g.setdefault(j, []).append((d, i))
for ids, cost in [(r["nodes"], 1) for r in roads] + [(w["nodes"], 1.05) for w, _ in foot]:
    ids = [i for i in ids if i in node]
    for i, j in zip(ids, ids[1:]):  # 긴 길은 10m마다 나눠서, 길 중간에서도 출발하고 도착할 수 있게 한다
        a, b = spot[i], spot[j]; d = math.dist(a, b); n = max(1, int(d // 10)); row = [i, *((i, j, k) for k in range(1, n)), j]
        for k in range(1, n): spot[(i, j, k)] = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
        for u, v in zip(row, row[1:]): link(u, v, d / n * cost)
for v, p in (("A", P0), ("B", P1)):  # 출발과 도착은 가까운 길 가운데 돌아가지 않는 쪽에 붙인다
    for i in sorted((i for i in g if i not in ("A", "B")), key=lambda i: math.dist(spot[i], p))[:60]:
        if math.dist(spot[i], p) < 45: link(v, i, 2.2 * math.dist(spot[i], p))
best, prev, q, k = {"A": 0}, {}, [(0, 0, "A")], 0
while q:
    d, _, i = heapq.heappop(q)
    if i == "B": break
    if d > best[i]: continue
    for c, j in g.get(i, []):
        if d + c < best.get(j, 1e18): best[j] = d + c; prev[j] = i; k += 1; heapq.heappush(q, (d + c, k, j))
if "B" not in best: raise SystemExit("두 곳을 잇는 길이 지도에 없습니다. 가까운 길 위의 좌표로 바꿔 보세요.")
ids = [prev["B"]]
while prev[ids[-1]] != "A": ids.append(prev[ids[-1]])
route = LineString([spot[i] for i in ids[::-1]]).simplify(0.4)
for r in roads: r["on"] = r["l"].buffer(1).intersection(route).length > 8
wide = max([r["w"] / 2 + max(r["s"], 1) * 0.9 for r in roads if r["on"]], default=0)
if o.side != "가운데" and wide > 5:  # 큰길에서는 찻길 한가운데 대신 인도 위로 간다
    c = route.simplify(1.5).offset_curve(wide if o.side == "오른쪽" else -wide, join_style="mitre"); c = max(c.geoms, key=lambda g: g.length) if hasattr(c, "geoms") else c; route = c if math.dist(c.coords[0], route.coords[0]) < math.dist(c.coords[-1], route.coords[0]) else LineString(c.coords[::-1])

# ---- 높이를 모르는 건물은 크기와 둘레로 어림한다. 지도에 높이가 적힌 것은 대개 고층이라, 둘레 건물은 조금만 반영한다
big = unary_union([r["l"].buffer(r["w"] / 2 + 16) for r in roads if r["s"] > 3] or [Polygon()])
for b in shapes:
    if b["h"]: continue
    r = random.Random(b["id"]); a = b["p"].area; base = 1.6 if a < 60 else 2.8 if a < 140 else 3.6 if a < 400 else 3.2
    like = sorted(x["h"] / FLOOR for x in (shapes[i] for i in tree.query(b["p"].centroid.buffer(70))) if x["known"] and 0.4 < x["p"].area / a < 2.5)
    if like: base += max(-1, min(2.5, (like[len(like) // 2] - base) * 0.25))
    if b["p"].intersects(big) and a > 180: base = max(base, 5.5)
    b["h"] = max(1, round(base + r.uniform(-1.2, 1.2))) * FLOOR + 1.2

# ---- 차선과 횡단보도
ends = {}; [ends.setdefault(i, []).append(r) for r in roads for i in r["nodes"]]
marks, cross = [], []
def out(gm): return [list(x.coords) for x in (gm.geoms if hasattr(gm, "geoms") else [gm]) if x.geom_type == "LineString" and x.length > 1.5]
zebra = {x["id"] for x in E if x["type"] == "node" and tag(x).get("highway") == "crossing" and tag(x).get("crossing") != "unmarked"}
for r in roads:
    if r["kind"] in ("service", "pedestrian"): continue
    c = [i for i in r["nodes"] if i in node]; cut = []
    for k, i in enumerate(c):
        other = [x for x in ends[i] if x is not r and x["kind"] != "service"]
        if len(other) > (1 if k in (0, len(c) - 1) else 0): cut.append(Point(node[i]).buffer(max(x["w"] for x in other) / 2 + 3))
        if i in zebra and area.contains(Point(node[i])):
            a, b = node[c[max(0, k - 1)]], node[c[min(len(c) - 1, k + 1)]]; cross.append([*moved.get(i, node[i]), round(math.atan2(b[1] - a[1], b[0] - a[0]), 3), r["w"] - 0.6]); cut.append(Point(node[i]).buffer(max(4.5, r["w"] / 2)))
    if r["w"] < 6: continue
    cut = unary_union(cut) if cut else Polygon(); w = r["w"]; per = max(1, r["lanes"] if r["one"] and r["lanes"] else round(w / (1 if r["one"] else 2) / 3.2)); step = w / (1 if r["one"] else 2) / per
    offs = [(-w / 2 + step * i, "w") for i in range(1, per)] + ([(r["join"] * (w / 2 - 0.1), "y")] if r["join"] else []) if r["one"] else [(d, "w") for i in range(1, per) for d in (-step * i, step * i)] + (([] if w < 8.5 and r["kind"] not in ("primary", "secondary") else [(0, "y")]) if w < 11 else [(-0.16, "y"), (0.16, "y")])
    for d, k in offs:
        for p in out((r["l"].offset_curve(d) if d else r["l"]).intersection(area).difference(cut)): marks.append({"k": k, "p": p})

# ---- 길에 닿은 건물 앞면과 가게 이름
street = prep(road.union(walk)); fronts = []; reach = route.buffer(110)
for bi, b in enumerate(shapes):
    if not b["p"].intersects(reach): continue
    c = list(b["p"].exterior.coords); c = c if b["p"].exterior.is_ccw else c[::-1]
    for (x0, z0), (x1, z1) in zip(c, c[1:]):
        l = math.dist((x0, z0), (x1, z1))
        if l < 2.6: continue
        nx, nz = (z1 - z0) / l, -(x1 - x0) / l; mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        if PW.contains(Point(mx + nx * 0.8, mz + nz * 0.8)): continue
        gap = next((d for d in (0.5, 1.5, 3, 5, 7) if street.contains(Point(mx + nx * d, mz + nz * d))), None)
        if gap: fronts.append({"b": bi, "l": LineString([(x0, z0), (x1, z1)]), "signs": []})
for x in E:
    t = tag(x)
    if x["type"] != "node" or not t.get("name") or not ("shop" in t or t.get("amenity") in SHOPS) or (num(t.get("level")) or 0) not in (0, 1) or not fronts: continue
    p = Point(node[x["id"]]); f = min(fronts, key=lambda f: f["l"].distance(p))
    if f["l"].distance(p) < 12 and all((t.get("name:ko") or t["name"]) != g[1] for h in fronts if h["b"] == f["b"] for g in h["signs"]): f["signs"].append([round(f["l"].project(p, normalized=True), 2), t.get("name:ko") or t["name"], t.get("shop") or t["amenity"]])

# ---- 점으로 찍힌 것들
points = {"lamp": [], "stop": [], "signal": [], "exit": [], "tree": []}
for x in E:
    if x["type"] != "node" or not area.contains(Point(node[x["id"]])): continue
    t = tag(x); p = node[x["id"]]; k = {"street_lamp": "lamp", "bus_stop": "stop", "traffic_signals": "signal"}.get(t.get("highway")) or {"subway_entrance": "exit"}.get(t.get("railway")) or {"tree": "tree"}.get(t.get("natural"))
    if k == "tree" and road.contains(Point(p)): continue
    if k: points[k].append([*p, t.get("ref") or t.get("name") or ""])
real_trees = len(points["tree"]); busy = unary_union([Point(p[:2]).buffer(5) for k in ("stop", "exit") for p in points[k]] + [Point(c[:2]).buffer(5) for c in cross] or [Polygon()]); PB, PR = prep(busy), prep(road)
if real_trees < 120:  # 지도에 가로수가 드물면 큰길 인도에 줄지어 세운다 (연출)
    for r in roads:
        if r["s"] < 2: continue
        for sgn in (-1, 1):
            l = r["l"].offset_curve(sgn * (r["w"] / 2 + 1.1))
            for m in l.geoms if hasattr(l, "geoms") else [l]:
                for i in range(int(m.length // 8)):
                    p = m.interpolate(4 + i * 8)
                    if area.contains(p) and not PR.contains(p) and not PB.contains(p) and walls.distance(p) > 2 and all(math.dist(p.coords[0], q[:2]) > 5 for q in points["tree"]): points["tree"].append([p.x, p.y, ""])
if len(points["lamp"]) < 8:
    for r in roads:
        if r["s"] < 2: continue
        l = r["l"].offset_curve(r["w"] / 2 + 0.7)
        for m in l.geoms if hasattr(l, "geoms") else [l]:
            for i in range(int(m.length // 32)):
                p = m.interpolate(12 + i * 32)
                if area.contains(p) and not PR.contains(p) and not PW.contains(p): points["lamp"].append([p.x, p.y, ""])
poles = []  # 골목의 전봇대와 전깃줄 (연출)
for r in roads:
    if r["s"] or r["kind"] not in ("residential", "unclassified", "living_street") or not r["l"].intersects(reach): continue
    sgn = 1 if zlib.crc32(str(r["id"]).encode()) % 2 else -1; l = r["l"].offset_curve(sgn * (r["w"] / 2 - 0.2)); row = []
    for m in l.geoms if hasattr(l, "geoms") else [l]:
        for i in range(int(m.length // 27) + 1):
            p = m.interpolate(5 + i * 27)
            if near.contains(p) and not PW.contains(p) and all(x is r or x["l"].distance(p) > x["w"] / 2 + 1 for x in roads): row.append([round(p.x, 2), round(p.y, 2)])
    if len(row) > 1: poles.append(row)

# ---- 저장
R2 = lambda ps: [[round(a, 2), round(b, 2)] for a, b in ps]
def polys(gm): return [[R2(p.exterior.coords)] + [R2(h.coords) for h in p.interiors if Polygon(h).area > 1] for p in (gm.geoms if hasattr(gm, "geoms") else [gm]) if p.geom_type == "Polygon" and p.area > 0.5]
data = {"name": o.name, "title": o.title or o.name, "source": "© OpenStreetMap contributors, Overture Maps Foundation", "origin": {"lat": la0, "lon": lo0, "ue": round(ue, 6), "un": round(un, 6)}, "radius": o.radius,
        "route": R2(route.coords), "road": polys(road.simplify(0.04)), "walk": polys(walk.simplify(0.04)), "block": polys(block.simplify(0.04)),
        "roads": [{"p": R2(p), "w": round(r["w"], 2), "kind": r["kind"], "one": r["one"], "on": r["on"], "name": r["name"]} for r in roads for p in out(r["l"].intersection(area))],
        "marks": [{"k": m["k"], "p": R2(m["p"])} for m in marks], "cross": [[round(v, 2) for v in c] for c in cross],
        "buildings": [{"id": b["id"], "p": R2(b["p"].exterior.coords[:-1]), "h": round(b["h"], 1), "known": b["known"], **({"name": b["name"]} if b["name"] else {})} for b in shapes],
        "fronts": [{"b": f["b"], "p": R2(f["l"].coords), **({"signs": f["signs"]} if f["signs"] else {})} for f in fronts],
        "rails": [R2(p) for r in rails for p in out(r)], "poles": poles, **{k: [[round(p[0], 2), round(p[1], 2), p[2]] for p in v] for k, v in points.items()}}
look = f"{HERE}/src/place/data/{o.name}.look.json"
if not os.path.exists(look): open(look, "w", encoding="utf8").write('{\n  "note": "로드뷰를 보고 건물 생김새를 적는 곳. 쓸 수 있는 값은 src/place/build.ts 의 LookFile",\n  "buildings": {}\n}\n')
if o.list:  # 길가 건물 목록: 로드뷰와 견주며 look.json 에 적을 때 쓴다
    for i, b in sorted(enumerate(shapes), key=lambda x: route.project(x[1]["p"].centroid)):
        if b["p"].distance(route) > 24: continue
        c = b["p"].centroid; at = route.project(c); q = route.interpolate(at); q2 = route.interpolate(min(route.length, at + 1)); q0 = route.interpolate(max(0, at - 1)); side = (q2.x - q0.x) * (c.y - q.y) - (q2.y - q0.y) * (c.x - q.x); ss = sorted(route.project(Point(v)) for v in b["p"].exterior.coords)
        print(f"{b['id']:14s} {'오른쪽' if side > 0 else '왼쪽  '} {ss[0]:4.0f}~{ss[-1]:4.0f}m  길에서 {b['p'].distance(route):4.1f}m  높이 {b['h']:4.1f}{'' if b['known'] else '(어림)'}  {b['name']} {[n for f in fronts if f['b'] == i for _, n, _ in f['signs']] or ''}")
dst = f"{HERE}/src/place/data/{o.name}.json"; json.dump(data, open(dst, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))

# ---- 지도 그림
from PIL import Image, ImageDraw, ImageFont
x0, z0, x1, z1 = area.bounds; S = 1800 / (x1 - x0); im = Image.new("RGB", (1800, int((z1 - z0) * S)), "#f2efe9"); dr = ImageDraw.Draw(im); T = lambda ps: [((a - x0) * S, (b - z0) * S) for a, b in ps]
for key, c in (("walk", "#dcd6ca"), ("road", "#8c8f95")):
    for p in data[key]:
        dr.polygon(T(p[0]), fill=c)
        for h in p[1:]: dr.polygon(T(h), fill="#f2efe9")
for p in data["walk"]: dr.polygon(T(p[0]), outline="#b9b2a4")
for b in data["buildings"]: dr.polygon(T(b["p"]), fill="#7f9bc4" if b["known"] else "#c9b9a6", outline="#5a5f6b")
for f in data["fronts"]: dr.line(T(f["p"]), fill="#e06a3a" if f.get("signs") else "#f0b48f", width=3)
for m in data["marks"]: dr.line(T(m["p"]), fill="#ffffff" if m["k"] == "w" else "#ffd23f", width=1)
for c in data["cross"]: (a, b), = T([c[:2]]); dr.rectangle([a - 4, b - 4, a + 4, b + 4], fill="#ffffff", outline="#333333")
for p in data["tree"]: (a, b), = T([p[:2]]); dr.ellipse([a - 4, b - 4, a + 4, b + 4], fill="#4d9a4b")
for p in data["exit"]: (a, b), = T([p[:2]]); dr.rectangle([a - 9, b - 9, a + 9, b + 9], fill="#2f6fd6"); dr.text((a - 3, b - 6), str(p[2])[:2], fill="#ffffff")
for r in data["rails"]: dr.line(T(r), fill="#c33c8a", width=6)
dr.line(T(data["route"]), fill="#19b24b", width=7, joint="curve"); (a, b), = T([data["route"][0]]); dr.ellipse([a - 10, b - 10, a + 10, b + 10], fill="#19b24b"); (a, b), = T([data["route"][-1]]); dr.ellipse([a - 10, b - 10, a + 10, b + 10], fill="#d6313a")
nx, nz = -0 * ue + un, -ue; dr.line([60, 60, 60 + nx * 40, 60 + nz * 40], fill="#d6313a", width=5); dr.text((60 + nx * 52 - 4, 60 + nz * 52 - 6), "N", fill="#d6313a")
im.save(f"{HERE}/output/place/{o.name}.png")
kn = sum(b["known"] for b in shapes); print(f"{data['title']}: 건물 {len(shapes)}채(높이를 아는 것 {kn}, 나머지는 어림), 길 {len(roads)}개, 횡단보도 {len(cross)}, 가게 이름 {sum(len(f['signs']) for f in fronts)}, 가로수 {len(points['tree'])}(지도에 있는 것 {real_trees}), 걸어가는 길 {route.length:.0f}m\n{dst} ({os.path.getsize(dst) // 1024}KB)\n{HERE}/output/place/{o.name}.png")
