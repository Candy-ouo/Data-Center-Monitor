def dat_to_csv(src, dst):
    with open(src, "r", encoding="utf-8") as f:
        rows = [line.rstrip("\n").split("\t") for line in f if line.strip() != ""]
    with open(dst, "w", encoding="utf-8", newline="") as f:
        for r in rows:
            f.write(",".join(r) + "\n")
    print(f"{src} -> {dst}: {len(rows)} 行")

if __name__ == "__main__":
    dat_to_csv("disk_tsar_with_time.dat", "disk_tsar_with_time.csv")
    dat_to_csv("pref_tsar_with_time.dat", "pref_tsar_with_time.csv")
    dat_to_csv("disk_daily.dat", "disk_daily.csv")
    dat_to_csv("pref_daily.dat", "pref_daily.csv")
    dat_to_csv("disk_hourly.dat", "disk_hourly.csv")
    dat_to_csv("pref_hourly.dat", "pref_hourly.csv")
