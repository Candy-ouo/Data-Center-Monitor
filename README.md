# Data Center Monitor 🖥️

A real-time data center monitoring dashboard built with **ECharts** and **D3.js**, visualizing TSAR-based server metrics including CPU, memory, disk I/O, network traffic, and system load across 20 hosts.

## 📊 Dashboard Preview

```
┌────────────────────────────────────────────────────────────────────┐
│  Data Center Monitor          ● LIVE    20 hosts · Normal          │
├──────────┬───────────────────────────────────┬────────────────────┤
│ CPU Gauge │  CPU & Memory Trend (7d)         │  Alerts Panel      │
│  ⬡ 45%  │  ╱╲    ╱╲    ╱╲                    │  🔴 host007 CPU 92%│
│ Mem 72%  │ ╱  ╲  ╱  ╲  ╱  ╲                   │  🟡 host003 CPU 67%│
├──────────┼───────────────────────────────────┼────────────────────┤
│ Disk Util │  Network Traffic (MB/s)           │  System Load       │
│ Heatmap   │  ┃┃    ┃┃    ┃┃                   │  Load 1m/5m/15m    │
│ Host×Date │ ┃┃  ┃┃  ┃┃                       │                    │
├──────────┴───────────────────────────────────┴────────────────────┤
│  Host Status Grid (D3.js) · 5×4 · Color-coded by CPU Load         │
└────────────────────────────────────────────────────────────────────┘
```

## 🏗️ Data Model

The monitoring data follows a star-schema design:

| Entity | Type | Description |
|--------|------|-------------|
| `HOST_DETAIL` | Dimension | 20 physical servers with hostname, model, location, owner |
| `MOD_DETAIL` | Dimension | 51 metric definitions (30 disk + 21 performance) |
| `DISK_TSAR` | Fact | Disk I/O metrics (rqm, read/write sectors, await, util, svctm) |
| `PREF_TSAR` | Fact | Performance metrics (CPU, memory, network, load, process) |

**Relationships:**
- `HOST_DETAIL` 1:N → `DISK_TSAR` / `PREF_TSAR` (via hostid)
- `MOD_DETAIL` 1:N → `DISK_TSAR` / `PREF_TSAR` (via mod)

Run `python gen_er.py` to generate the ER diagram SVG.

## ✨ Features

### Dashboard Panels

| Panel | Chart Type | Technology | Data |
|-------|-----------|------------|------|
| CPU Usage | Gauge | ECharts | Cluster-wide average CPU % |
| CPU & Memory Trend | Area Chart (dual Y-axis) | ECharts | 7-day hourly time series |
| Real-time Alerts | List | HTML/CSS | Auto-generated from CPU/MEM thresholds |
| Disk Util% Heatmap | Heatmap (20 hosts × 37 days) | ECharts | Average disk utilization |
| Network Traffic | Area Chart (inbound/outbound) | ECharts | 7-day MB/s time series |
| System Load | Multi-line Chart | ECharts | Load 1m / 5m / 15m |
| Host Status Grid | Custom SVG Grid | **D3.js** | 5×4 grid, color-coded by CPU load |

### D3.js Interactive Features
- Pulse animation on host nodes
- Hover tooltip with detailed host info
- Color-coded status (green < 50% / yellow 50-80% / red > 80%)

### ECharts Highlights
- Smooth area charts with gradient fills
- Heatmap with custom color mapping
- Gauge with animated pointer and color bands
- Responsive layout (1920×1080 optimized)

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Charts | [ECharts 5.5](https://echarts.apache.org/) |
| Custom Visualization | [D3.js v7](https://d3js.org/) |
| Data Processing | Python 3 |
| Frontend | Vanilla HTML/CSS/JS |
| CDN | jsDelivr |

## 📁 Project Structure

```
Part1/
├── index.html              # Main dashboard page
├── css/
│   └── style.css           # Dark theme dashboard styles
├── js/
│   └── app.js              # Chart logic (ECharts + D3.js)
├── data/                   # Preprocessed JSON for frontend
│   ├── hosts.json          # 20 host records
│   ├── mods.json           # 51 metric definitions
│   ├── overview.json       # Latest per-host snapshot
│   ├── timeseries.json     # 168-hour aggregated time series
│   ├── disk_heatmap.json   # Disk utilization × host × date
│   ├── host_status.json    # Host health status
│   └── ...
├── data_prep.py            # CSV → JSON conversion script
├── gen_er.py               # ER diagram SVG generator
├── dat_to_csv.py           # .dat → .csv converter
├── add_datetime.py         # Adds datetime columns to TSAR data
├── hourly_aggregate.py     # Hourly aggregation
├── daily_aggregate.py      # Daily aggregation
├── ER_diagram.html         # Interactive ER diagram
├── ER_diagram.svg          # Generated ER diagram (run gen_er.py)
├── host_detail.dat         # Host dimension data
├── mod_detail.dat          # Metric dimension data
├── disk_*.{dat,csv}        # Disk metrics (raw, hourly, daily)
├── pref_*.{dat,csv}        # Performance metrics (raw, hourly, daily)
├── start_server.bat        # One-click HTTP server launcher
└── .gitignore
```

## 🚀 Getting Started

### Prerequisites
- Python 3.7+ (for data processing)
- A modern browser (Chrome/Firefox/Edge)

### 1. Start the Dashboard

```powershell
cd "Part1"
python -m http.server 8080
```

Or double-click `start_server.bat`.

### 2. Open in Browser

Navigate to [http://localhost:8080](http://localhost:8080)

### Data Pipeline (Optional)

```powershell
# Step 1: Convert raw .dat to .csv
python dat_to_csv.py

# Step 2: Aggregate by hour / day
python hourly_aggregate.py
python daily_aggregate.py

# Step 3: Generate dashboard JSON
python data_prep.py

# Step 4: Generate ER diagram
python gen_er.py
```

## 📊 Metrics Reference

### Disk Metrics (sda ~ sde)
| Metric | Unit | Description |
|--------|------|-------------|
| sda_rqm | req/s | Merged read requests per second |
| sda_read/write | sectors/s | Sectors read/written per second |
| sda_avgrq | sectors | Average request size |
| sda_await | ms | Average I/O wait time |
| sda_util | % | Disk utilization |
| sda_svctm | ms | Average service time |

### Performance Metrics
| Metric | Unit | Description |
|--------|------|-------------|
| cpu_user/sys/wait/idle/usage | % | CPU breakdown |
| mem_used/free/buff/cache/swap | MB | Memory usage |
| net_in/out | MB/s | Network bandwidth |
| net_pktin/pktout | pkt/s | Network packets |
| load1/5/15 | - | System load average |
| proc_run/block/total | count | Process statistics |

## 📝 License

This project is created for educational purposes as part of the D3 course.