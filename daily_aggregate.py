from collections import defaultdict
from datetime import datetime, timezone, timedelta

TZ = timezone(timedelta(hours=8))  # 东八区

def daily_aggregate(src, dst):
    # (hostid, mod, day_bucket) -> [sum_avg, max_overall, sum_cnt, n_hours]
    groups = defaultdict(lambda: [0.0, float("-inf"), 0, 0])
    with open(src, "r", encoding="utf-8") as f:
        header = f.readline().rstrip("\n").split("\t")
        host_i = header.index("hostid")
        mod_i = header.index("mod")
        hb_i = header.index("hour_bucket")
        avg_i = header.index("avg")
        max_i = header.index("max")
        cnt_i = header.index("cnt")
        for line in f:
            line = line.rstrip("\n")
            if not line:
                continue
            cols = line.split("\t")
            hb = int(cols[hb_i])
            day_bucket = hb // 24
            key = (cols[host_i], cols[mod_i], day_bucket)
            avg = float(cols[avg_i])
            mx = float(cols[max_i])
            cnt = int(cols[cnt_i])
            g = groups[key]
            g[0] += avg
            if mx > g[1]:
                g[1] = mx
            g[2] += cnt
            g[3] += 1

    rows = []
    for (hostid, mod, db), (sum_avg, mx, total_cnt, n_hours) in groups.items():
        avg = sum_avg / n_hours
        day_str = datetime.fromtimestamp(db * 24 * 3600, TZ).strftime("%Y-%m-%d")
        rows.append((hostid, mod, db, day_str, avg, mx, total_cnt))
    rows.sort(key=lambda r: (r[0], r[1], r[2]))

    with open(dst, "w", encoding="utf-8") as f:
        f.write("\t".join(["hostid", "mod", "day_bucket", "day", "avg", "max", "cnt"]) + "\n")
        for hostid, mod, db, day_str, avg, mx, total_cnt in rows:
            f.write(f"{hostid}\t{mod}\t{db}\t{day_str}\t{avg:.4f}\t{mx:.4f}\t{total_cnt}\n")
    print(f"{dst}: {len(rows)} 组")

if __name__ == "__main__":
    daily_aggregate("disk_hourly.dat", "disk_daily.dat")
    daily_aggregate("pref_hourly.dat", "pref_daily.dat")
