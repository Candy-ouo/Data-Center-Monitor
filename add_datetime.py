from datetime import datetime, timezone, timedelta

TZ = timezone(timedelta(hours=8))  # 东八区

def parse_ts(ts_str):
    ts = int(ts_str)
    dt = datetime.fromtimestamp(ts / 1000, TZ)
    return dt.strftime("%Y-%m-%d %H:%M")

def add_datetime(src, dst):
    with open(src, "r", encoding="utf-8") as f:
        header = f.readline().rstrip("\n").split("\t")
        out_header = header + ["datetime"]
        lines = []
        n = 0
        for line in f:
            line = line.rstrip("\n")
            if not line:
                continue
            cols = line.split("\t")
            ts_idx = header.index("ts")
            cols.append(parse_ts(cols[ts_idx]))
            lines.append("\t".join(cols))
            n += 1
    with open(dst, "w", encoding="utf-8") as f:
        f.write("\t".join(out_header) + "\n")
        f.write("\n".join(lines) + "\n")
    print(f"{dst}: 处理 {n} 行")

if __name__ == "__main__":
    add_datetime("disk_tsar.dat", "disk_tsar_with_time.dat")
    add_datetime("pref_tsar.dat", "pref_tsar_with_time.dat")
