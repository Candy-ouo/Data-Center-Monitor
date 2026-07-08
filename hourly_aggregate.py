from collections import defaultdict
from datetime import datetime, timezone, timedelta

TZ = timezone(timedelta(hours=8))  # 东八区

def hourly_aggregate(src, dst):
    # (hostid, mod, hour_bucket) -> [sum, max, count]
    groups = defaultdict(lambda: [0.0, float("-inf"), 0])
    with open(src, "r", encoding="utf-8") as f:
        header = f.readline().rstrip("\n").split("\t")
        ts_i = header.index("ts")
        host_i = header.index("hostid")
        mod_i = header.index("mod")
        val_i = header.index("value")
        for line in f:
            line = line.rstrip("\n")
            if not line:
                continue
            cols = line.split("\t")
            ts = int(cols[ts_i])
            hour_bucket = ts // (3600 * 1000)
            key = (cols[host_i], cols[mod_i], hour_bucket)
            v = float(cols[val_i])
            g = groups[key]
            g[0] += v
            if v > g[1]:
                g[1] = v
            g[2] += 1

    rows = []
    for (hostid, mod, hb), (s, mx, c) in groups.items():
        avg = s / c
        hour_str = datetime.fromtimestamp(hb * 3600, TZ).strftime("%Y-%m-%d %H:%M")
        rows.append((hostid, mod, hb, hour_str, avg, mx, c))
    rows.sort(key=lambda r: (r[0], r[1], r[2]))

    with open(dst, "w", encoding="utf-8") as f:
        f.write("\t".join(["hostid", "mod", "hour_bucket", "hour", "avg", "max", "cnt"]) + "\n")
        for hostid, mod, hb, hour_str, avg, mx, c in rows:
            f.write(f"{hostid}\t{mod}\t{hb}\t{hour_str}\t{avg:.4f}\t{mx:.4f}\t{c}\n")
    print(f"{dst}: {len(rows)} 组")

if __name__ == "__main__":
    hourly_aggregate("disk_tsar_with_time.dat", "disk_hourly.dat")
    hourly_aggregate("pref_tsar_with_time.dat", "pref_hourly.dat")
