"""
Data preparation script for Data Center Monitor dashboard.
Converts aggregated CSV data into lightweight JSON for the frontend.
"""
import csv, json, os
from collections import defaultdict

DATA_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(DATA_DIR, "data")
os.makedirs(OUT_DIR, exist_ok=True)

# 1. Hosts
hosts = []
with open(os.path.join(DATA_DIR, "host_detail.dat"), encoding="utf-8") as f:
    reader = csv.DictReader(f, delimiter="\t")
    for row in reader:
        hosts.append({"id": row["hostid"], "name": row["hostname"], "owner": row["owner"],
                       "model": row["model"], "loc1": row["location1"], "loc2": row["location2"]})
with open(os.path.join(OUT_DIR, "hosts.json"), "w", encoding="utf-8") as f:
    json.dump(hosts, f, ensure_ascii=False)
print(f"hosts: {len(hosts)}")

# 2. Mods
mods = {"disk": [], "pref": []}
with open(os.path.join(DATA_DIR, "mod_detail.dat"), encoding="utf-8") as f:
    reader = csv.DictReader(f, delimiter="\t")
    for row in reader:
        mods.setdefault(row["type"], []).append({"mod": row["mod"], "desc": row["desc"],
                                                  "unit": row["unit"], "tag": row["tag"]})
with open(os.path.join(OUT_DIR, "mods.json"), "w", encoding="utf-8") as f:
    json.dump(mods, f, ensure_ascii=False)
print(f"mods: disk={len(mods['disk'])}, pref={len(mods['pref'])}")

# 3. Find latest hour bucket
hourly = os.path.join(DATA_DIR, "pref_hourly.csv")
max_hb = 0
with open(hourly, encoding="utf-8") as f:
    next(f)
    for line in f:
        if not line.strip(): continue
        hb = int(line.split(",")[2])
        if hb > max_hb: max_hb = hb

# 4. Overview
latest = defaultdict(dict)
with open(hourly, encoding="utf-8") as f:
    next(f)
    for line in f:
        if not line.strip(): continue
        p = line.strip().split(",")
        if int(p[2]) == max_hb:
            latest[p[0]][p[1]] = float(p[4])

overview = []
for h in hosts:
    hid = h["id"]
    lm = latest.get(hid, {})
    mu = lm.get("mem_used", 0)
    mf = lm.get("mem_free", 0)
    mt = mu + mf if mu + mf > 0 else 1
    overview.append({"hostid": hid, "cpu": round(lm.get("cpu_usage", 0), 1),
                     "mem_pct": round(mu / mt * 100, 1), "load1": lm.get("load1", 0),
                     "load5": lm.get("load5", 0), "load15": lm.get("load15", 0),
                     "net_in": round(lm.get("net_in", 0), 2),
                     "net_out": round(lm.get("net_out", 0), 2)})
with open(os.path.join(OUT_DIR, "overview.json"), "w", encoding="utf-8") as f:
    json.dump(overview, f, ensure_ascii=False)
print(f"overview: {len(overview)}")

# 5. Time series (aggregated across all hosts)
ts = defaultdict(lambda: {"cpu": 0, "mem": 0, "load1": 0, "load5": 0, "load15": 0,
                           "net_in": 0, "net_out": 0, "n_cpu": 0, "n_mem": 0,
                           "n_l1": 0, "n_l5": 0, "n_l15": 0, "n_ni": 0, "n_no": 0})
with open(hourly, encoding="utf-8") as f:
    next(f)
    for line in f:
        if not line.strip(): continue
        p = line.strip().split(",")
        t = p[3]; mod = p[1]; v = float(p[4])
        if mod == "cpu_usage": ts[t]["cpu"] += v; ts[t]["n_cpu"] += 1
        elif mod == "mem_used": ts[t]["mem"] += v; ts[t]["n_mem"] += 1
        elif mod == "load1": ts[t]["load1"] += v; ts[t]["n_l1"] += 1
        elif mod == "load5": ts[t]["load5"] += v; ts[t]["n_l5"] += 1
        elif mod == "load15": ts[t]["load15"] += v; ts[t]["n_l15"] += 1
        elif mod == "net_in": ts[t]["net_in"] += v; ts[t]["n_ni"] += 1
        elif mod == "net_out": ts[t]["net_out"] += v; ts[t]["n_no"] += 1

ts_list = []
for t in sorted(ts.keys()):
    d = ts[t]
    ts_list.append({"time": t, "cpu": round(d["cpu"] / d["n_cpu"], 2) if d["n_cpu"] else 0,
                    "mem": round(d["mem"] / d["n_mem"], 2) if d["n_mem"] else 0,
                    "load1": round(d["load1"] / d["n_l1"], 2) if d["n_l1"] else 0,
                    "load5": round(d["load5"] / d["n_l5"], 2) if d["n_l5"] else 0,
                    "load15": round(d["load15"] / d["n_l15"], 2) if d["n_l15"] else 0,
                    "net_in": round(d["net_in"] / d["n_ni"], 2) if d["n_ni"] else 0,
                    "net_out": round(d["net_out"] / d["n_no"], 2) if d["n_no"] else 0})
with open(os.path.join(OUT_DIR, "timeseries.json"), "w", encoding="utf-8") as f:
    json.dump(ts_list, f, ensure_ascii=False)
print(f"timeseries: {len(ts_list)} points")

# 6. Disk heatmap (daily util per host)
dd = os.path.join(DATA_DIR, "disk_daily.csv")
disk_map = defaultdict(lambda: defaultdict(list))
with open(dd, encoding="utf-8") as f:
    next(f)
    for line in f:
        if not line.strip(): continue
        p = line.strip().split(",")
        if "util" in p[1]:
            disk_map[p[0]][p[3]].append(float(p[4]))
heat = []
for hid, dates in disk_map.items():
    for d, vals in dates.items():
        heat.append({"hostid": hid, "date": d, "util": round(sum(vals) / len(vals), 1)})
with open(os.path.join(OUT_DIR, "disk_heatmap.json"), "w", encoding="utf-8") as f:
    json.dump(heat, f, ensure_ascii=False)
print(f"disk_heatmap: {len(heat)} records")

# 7. Host status with alert levels
host_status = []
for h in hosts:
    hid = h["id"]
    ov = next((o for o in overview if o["hostid"] == hid), {"cpu": 0, "mem_pct": 0})
    cpu = ov["cpu"]
    st = "normal"
    if cpu >= 80: st = "critical"
    elif cpu >= 50: st = "warning"
    host_status.append({"id": hid, "name": h["name"], "model": h["model"],
                         "loc1": h["loc1"], "loc2": h["loc2"],
                         "cpu": cpu, "mem": ov["mem_pct"], "status": st})
with open(os.path.join(OUT_DIR, "host_status.json"), "w", encoding="utf-8") as f:
    json.dump(host_status, f, ensure_ascii=False)
print(f"host_status: {len(host_status)}")

# 8. Label arrays
disk_dates = sorted(set(d["date"] for d in heat))
with open(os.path.join(OUT_DIR, "disk_dates.json"), "w", encoding="utf-8") as f:
    json.dump(disk_dates, f, ensure_ascii=False)
labels = [t["time"] for t in ts_list]
with open(os.path.join(OUT_DIR, "time_labels.json"), "w", encoding="utf-8") as f:
    json.dump(labels, f, ensure_ascii=False)
print(f"labels: {len(labels)}, disk_dates: {len(disk_dates)}")
print("Done!")