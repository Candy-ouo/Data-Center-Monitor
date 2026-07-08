W,H = 1100, 760
svg = []
svg.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="Consolas, Menlo, monospace" font-size="14">')
svg.append(f'<rect width="{W}" height="{H}" fill="#ffffff"/>')
svg.append('<text x="40" y="40" font-size="22" font-weight="bold">四表 ER 关系图 (TSAR 监控数据)</text>')

def table(x, y, title, cols, pk=None, color="#eaf2ff", bar="#3b82f6"):
    rowh=26; headh=30; w=300
    h=headh+rowh*len(cols)
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{color}" stroke="#333" rx="6"/>')
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{headh}" fill="{bar}" rx="6"/>')
    svg.append(f'<rect x="{x}" y="{y+headh-8}" width="{w}" height="8" fill="{bar}"/>')
    svg.append(f'<text x="{x+12}" y="{y+20}" fill="#fff" font-weight="bold">{title}</text>')
    for i,c in enumerate(cols):
        cy=y+headh+rowh*i+18
        mark = "PK " if c==pk else ("FK " if c.endswith("(FK)") else "")
        svg.append(f'<text x="{x+12}" y="{cy}">{mark}{c}</text>')
        if i<len(cols)-1:
            ly=y+headh+rowh*(i+1)
            svg.append(f'<line x1="{x}" y1="{ly}" x2="{x+w}" y2="{ly}" stroke="#cbd5e1"/>')
    return (x, y, w, h)

host = table(40, 90, "HOST_DETAIL (维表)", ["hostid (PK)","hostname","owner","model","location1","location2"], pk="hostid", color="#eaf2ff", bar="#3b82f6")
mod  = table(760, 90, "MOD_DETAIL (维表)", ["mod (PK)","type: disk/pref","desc","unit","tag"], pk="mod", color="#eaf2ff", bar="#3b82f6")
disk = table(40, 430, "DISK_TSAR (事实表)", ["ts","hostid (FK)","type: disk","mod (FK)","value","tag"], color="#fff1e6", bar="#f97316")
pref = table(760, 430, "PREF_TSAR (事实表)", ["ts","hostid (FK)","type: pref","mod (FK)","value","tag"], color="#fff1e6", bar="#f97316")

def line(x1,y1,x2,y2,label,lx,ly):
    svg.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#16a34a" stroke-width="2"/>')
    svg.append(f'<text x="{lx}" y="{ly}" fill="#16a34a" font-size="13">{label}</text>')

line(host[0]+host[2], host[1]+56, disk[0], disk[1]+56, "1 : N  (hostid)", 200, 370)
line(host[0]+host[2], host[1]+56, pref[0], pref[1]+56, "1 : N  (hostid)", 560, 370)
line(mod[0], mod[1]+56, disk[0]+disk[2], disk[1]+56, "1 : N  (mod, type=disk)", 470, 370)
line(mod[0], mod[1]+56, pref[0]+pref[2], pref[1]+56, "1 : N  (mod, type=pref)", 830, 370)

svg.append('</svg>')
open("ER_diagram.svg","w",encoding="utf-8").write("\n".join(svg))
print("written ER_diagram.svg")
