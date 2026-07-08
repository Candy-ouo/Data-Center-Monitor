/* ── Data Center Monitor ── App.js ── */

async function loadData() {
  const base = "data";
  const [hosts, mods, overview, ts, heat, hostStatus, diskDates, timeLabels] = await Promise.all([
    fetch(base+"/hosts.json").then(r=>r.json()),
    fetch(base+"/mods.json").then(r=>r.json()),
    fetch(base+"/overview.json").then(r=>r.json()),
    fetch(base+"/timeseries.json").then(r=>r.json()),
    fetch(base+"/disk_heatmap.json").then(r=>r.json()),
    fetch(base+"/host_status.json").then(r=>r.json()),
    fetch(base+"/disk_dates.json").then(r=>r.json()),
    fetch(base+"/time_labels.json").then(r=>r.json()),
  ]);
  return { hosts, mods, overview, ts, heat, hostStatus, diskDates, timeLabels };
}

function fmtTime() {
  const d = new Date();
  const pad = n => String(n).padStart(2,"0");
  return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+" "+pad(d.getHours())+":"+pad(d.getMinutes())+":"+pad(d.getSeconds());
}

function startClock() {
  document.getElementById("liveTime").textContent = fmtTime();
  setInterval(() => document.getElementById("liveTime").textContent = fmtTime(), 1000);
}

function avgCPU(overview) {
  return overview.length ? overview.reduce((s,h)=>s+h.cpu,0)/overview.length : 0;
}
function avgMem(overview) {
  return overview.length ? overview.reduce((s,h)=>s+h.mem_pct,0)/overview.length : 0;
}

// ── Chart 1: CPU Gauge ──
function renderCpuGauge(dom, cpu, mem) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  chart.setOption({
    series: [{
      type: "gauge",
      center: ["50%","55%"], radius: "85%",
      startAngle: 220, endAngle: -40,
      min: 0, max: 100,
      axisLine: {
        lineStyle: {
          width: 18,
          color: [[0.5,"#22c55e"],[0.8,"#facc15"],[1,"#ef4444"]]
        }
      },
      pointer: { length: "60%", width: 4, itemStyle: { color: "#60a5fa" } },
      axisTick: { show: false },
      splitLine: { length: 8, lineStyle: { color: "#1e2742", width: 2 } },
      axisLabel: { color: "#556688", fontSize: 10, distance: 15 },
      detail: {
        valueAnimation: true,
        formatter: "{value}%",
        color: "#e2e8f0", fontSize: 28, fontWeight: 600,
        offsetCenter: [0, "40%"],
      },
      title: { offsetCenter: [0, "15%"], fontSize: 12, color: "#7e8aa8" },
      data: [{ value: Math.round(cpu*10)/10, name: "CPU" }]
    }]
  });
  // Add memory as text overlay
  const memDiv = document.createElement("div");
  memDiv.style.cssText = "position:absolute;bottom:6px;left:0;right:0;text-align:center;color:#7e8aa8;font-size:12px;";
  memDiv.innerHTML = 'Memory <span style="color:#a78bfa;font-weight:600;font-size:16px;">'+mem+'%</span>';
  dom.appendChild(memDiv);
  window.addEventListener("resize", () => chart.resize());
  return chart;
}

// ── Chart 2: CPU & Memory Trend ──
function renderCpuMem(dom, ts) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  const times = ts.map(d => d.time.slice(5));
  chart.setOption({
    tooltip: { trigger: "axis",
      backgroundColor: "rgba(11,15,28,0.9)", borderColor: "#3b82f6",
      textStyle: { color: "#d0d8e8", fontSize: 12 } },
    legend: { data: ["CPU %", "Memory GB"],
      textStyle: { color: "#7e8aa8", fontSize: 10 },
      bottom: 2, icon: "roundRect", itemWidth: 12, itemHeight: 3 },
    grid: { left: 45, right: 10, top: 10, bottom: 28 },
    xAxis: { type: "category", data: times,
      axisLabel: { color: "#556688", fontSize: 9, interval: 11 },
      axisLine: { lineStyle: { color: "#1e2742" } } },
    yAxis: [
      { type: "value", name: "CPU %",
        nameTextStyle: { color: "#7e8aa8", fontSize: 10 },
        axisLabel: { color: "#556688", fontSize: 9 },
        splitLine: { lineStyle: { color: "#1a1f30", type: "dashed" } } },
      { type: "value", name: "GB",
        nameTextStyle: { color: "#7e8aa8", fontSize: 10 },
        axisLabel: { color: "#556688", fontSize: 9 },
        splitLine: { show: false } },
    ],
    series: [
      { name: "CPU %", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#3b82f6" },
        areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,
          [{offset:0,color:"rgba(59,130,246,0.3)"},{offset:1,color:"rgba(59,130,246,0.02)"}])},
        data: ts.map(d => d.cpu) },
      { name: "Memory GB", type: "line", smooth: true, symbol: "none", yAxisIndex: 1,
        lineStyle: { width: 2, color: "#a78bfa" },
        areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,
          [{offset:0,color:"rgba(167,139,250,0.25)"},{offset:1,color:"rgba(167,139,250,0.02)"}])},
        data: ts.map(d => +(d.mem/1024).toFixed(1)) },
    ]
  });
  window.addEventListener("resize", () => chart.resize());
  return chart;
}

// ── Chart 3: Disk Heatmap ──
function renderDiskHeatmap(dom, heat, diskDates, hostStatus) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  const hostIds = hostStatus.map(h => h.id);
  const data = [];
  let maxVal = 0;
  for (const item of heat) {
    const hi = hostIds.indexOf(item.hostid);
    const di = diskDates.indexOf(item.date);
    if (hi >= 0 && di >= 0) {
      data.push([di, hi, item.util]);
      if (item.util > maxVal) maxVal = item.util;
    }
  }
  chart.setOption({
    tooltip: { position: "top",
      backgroundColor: "rgba(11,15,28,0.9)", borderColor: "#3b82f6",
      textStyle: { color: "#d0d8e8", fontSize: 12 },
      formatter: p => {
        const h = hostStatus[p.value[1]];
        return (h?h.id:"-")+" · "+diskDates[p.value[0]]+"<br/>Util: <strong>"+p.value[2]+"%</strong>";
      }},
    grid: { left: 60, right: 50, top: 10, bottom: 28 },
    xAxis: { type: "category", data: diskDates,
      axisLabel: { color: "#556688", fontSize: 9, interval: 2 },
      axisLine: { lineStyle: { color: "#1e2742" } },
      splitArea: { show: true,
        areaStyle: { color: ["rgba(0,0,0,0)","rgba(30,39,66,0.2)"] } } },
    yAxis: { type: "category", data: hostIds,
      axisLabel: { color: "#7e8aa8", fontSize: 10 },
      axisLine: { lineStyle: { color: "#1e2742" } } },
    visualMap: { min: 0, max: Math.max(maxVal, 50),
      calculable: true, orient: "vertical", right: 2, top: 12, bottom: 30,
      inRange: { color: ["#0b1a2a","#1a4a5a","#3b8a5a","#eab308","#ef4444","#7c1d1d"] },
      textStyle: { color: "#556688" } },
    series: [{ type: "heatmap", data: data,
      label: { show: data.length < 200, color: "#d0d8e8", fontSize: 9 },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: "rgba(59,130,246,0.5)" } } }]
  });
  window.addEventListener("resize", () => chart.resize());
  return chart;
}

// ── Chart 4: Network Traffic ──
function renderNetwork(dom, ts) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  const times = ts.map(d => d.time.slice(5));
  chart.setOption({
    tooltip: { trigger: "axis",
      backgroundColor: "rgba(11,15,28,0.9)", borderColor: "#3b82f6",
      textStyle: { color: "#d0d8e8", fontSize: 12 } },
    legend: { data: ["Inbound","Outbound"],
      textStyle: { color: "#7e8aa8", fontSize: 10 },
      bottom: 2, icon: "roundRect", itemWidth: 12, itemHeight: 3 },
    grid: { left: 50, right: 10, top: 10, bottom: 28 },
    xAxis: { type: "category", data: times,
      axisLabel: { color: "#556688", fontSize: 9, interval: 11 },
      axisLine: { lineStyle: { color: "#1e2742" } } },
    yAxis: { type: "value", name: "MB/s",
      nameTextStyle: { color: "#7e8aa8", fontSize: 10 },
      axisLabel: { color: "#556688", fontSize: 9 },
      splitLine: { lineStyle: { color: "#1a1f30", type: "dashed" } } },
    series: [
      { name: "Inbound", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#06b6d4" },
        areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,
          [{offset:0,color:"rgba(6,182,212,0.3)"},{offset:1,color:"rgba(6,182,212,0.02)"}])},
        data: ts.map(d => d.net_in) },
      { name: "Outbound", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#f97316" },
        areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,
          [{offset:0,color:"rgba(249,115,22,0.25)"},{offset:1,color:"rgba(249,115,22,0.02)"}])},
        data: ts.map(d => d.net_out) },
    ]
  });
  window.addEventListener("resize", () => chart.resize());
  return chart;
}

// ── Chart 5: System Load ──
function renderLoad(dom, ts) {
  const chart = echarts.init(dom, null, { renderer: "canvas" });
  const times = ts.map(d => d.time.slice(5));
  chart.setOption({
    tooltip: { trigger: "axis",
      backgroundColor: "rgba(11,15,28,0.9)", borderColor: "#3b82f6",
      textStyle: { color: "#d0d8e8", fontSize: 12 } },
    legend: { data: ["Load 1m","Load 5m","Load 15m"],
      textStyle: { color: "#7e8aa8", fontSize: 10 },
      bottom: 2, icon: "roundRect", itemWidth: 12, itemHeight: 3 },
    grid: { left: 50, right: 10, top: 10, bottom: 28 },
    xAxis: { type: "category", data: times,
      axisLabel: { color: "#556688", fontSize: 9, interval: 11 },
      axisLine: { lineStyle: { color: "#1e2742" } } },
    yAxis: { type: "value", name: "Load",
      nameTextStyle: { color: "#7e8aa8", fontSize: 10 },
      axisLabel: { color: "#556688", fontSize: 9 },
      splitLine: { lineStyle: { color: "#1a1f30", type: "dashed" } } },
    series: [
      { name: "Load 1m", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#facc15" }, data: ts.map(d => d.load1) },
      { name: "Load 5m", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#3b82f6" }, data: ts.map(d => d.load5) },
      { name: "Load 15m", type: "line", smooth: true, symbol: "none",
        lineStyle: { width: 2, color: "#a78bfa" }, data: ts.map(d => d.load15) },
    ]
  });
  window.addEventListener("resize", () => chart.resize());
  return chart;
}

// ── D3 Host Status Grid ──
function renderHostGrid(domId, hostStatus) {
  const container = document.getElementById(domId);
  const W = container.clientWidth;
  const H = container.clientHeight;
  const cols = 5, rows = 4, gap = 8;
  const cw = (W - gap*(cols+1))/cols;
  const rh = (H - gap*(rows+1))/rows;
  const r = Math.min(cw, rh)*0.32;

  const svg = d3.select("#"+domId).append("svg")
    .attr("width",W).attr("height",H).style("display","block");

  const tooltip = d3.select("body").append("div")
    .attr("class","host-tooltip").style("display","none");

  var colorMap = { normal:"#22c55e", warning:"#facc15", critical:"#ef4444" };

  const hosts = svg.selectAll("g").data(hostStatus).enter().append("g")
    .attr("transform", function(d,i) {
      var col = i % cols, row = Math.floor(i/cols);
      var cx = gap + col*(cw+gap) + cw/2;
      var cy = gap + row*(rh+gap) + rh/2;
      return "translate("+cx+","+cy+")";
    });

  // BG glow
  hosts.append("circle").attr("r",r*1.25)
    .attr("fill",function(d){return colorMap[d.status]}).attr("opacity",0.08);

  // Main
  hosts.append("circle").attr("r",r)
    .attr("fill",function(d){return colorMap[d.status]}).attr("opacity",0.2)
    .attr("stroke",function(d){return colorMap[d.status]}).attr("stroke-width",2);

  // Pulse
  hosts.append("circle").attr("r",r*1.1).attr("fill","none")
    .attr("stroke",function(d){return colorMap[d.status]}).attr("stroke-width",1)
    .attr("opacity",0.3);

  // ID
  hosts.append("text").text(function(d){return d.id.toUpperCase()})
    .attr("text-anchor","middle").attr("dy","-0.3em")
    .attr("fill",function(d){return colorMap[d.status]})
    .attr("font-size",Math.max(11,r*0.4)).attr("font-weight",600);

  // CPU %
  hosts.append("text").text(function(d){return d.cpu+"%"})
    .attr("text-anchor","middle").attr("dy","1.2em")
    .attr("fill","#7e8aa8").attr("font-size",Math.max(9,r*0.3));

  // Hover
  hosts.on("mouseenter", function(e,d) {
    d3.select(this).select("circle:first-of-type")
      .transition().duration(200).attr("r",r*1.4).attr("opacity",0.15);
    tooltip.style("display","block").html(
      '<div style="color:#60a5fa;font-weight:600">'+d.id+" · "+d.name+'</div>'+
      '<span style="color:#7e8aa8">型号:</span> <span style="color:#d0d8e8">'+d.model+'</span><br>'+
      '<span style="color:#7e8aa8">位置:</span> <span style="color:#d0d8e8">'+d.loc1+" "+d.loc2+'</span><br>'+
      '<span style="color:#7e8aa8">CPU:</span> <span style="color:#d0d8e8">'+d.cpu+'%</span><br>'+
      '<span style="color:#7e8aa8">内存:</span> <span style="color:#d0d8e8">'+d.mem+'%</span><br>'+
      '<span style="color:#7e8aa8">状态:</span> <span style="color:'+colorMap[d.status]+'">'+
        (d.status==="normal"?"正常":d.status==="warning"?"警告":"严重")+'</span>'
    );
  }).on("mousemove", function(e) {
    tooltip.style("left",(e.clientX+14)+"px").style("top",(e.clientY-10)+"px");
  }).on("mouseleave", function() {
    d3.select(this).select("circle:first-of-type")
      .transition().duration(200).attr("r",r*1.25).attr("opacity",0.08);
    tooltip.style("display","none");
  });
}

// ── Alerts ──
function renderAlerts(hostStatus) {
  const list = document.getElementById("alertList");
  var alerts = [];
  for (var i = 0; i < hostStatus.length; i++) {
    var h = hostStatus[i];
    if (h.cpu >= 80) alerts.push({host:h.id,mod:"CPU",val:h.cpu+"%",level:"critical",time:"latest"});
    else if (h.cpu >= 50) alerts.push({host:h.id,mod:"CPU",val:h.cpu+"%",level:"warning",time:"latest"});
  }
  for (var i = 0; i < hostStatus.length; i++) {
    var h = hostStatus[i];
    if (h.mem >= 85 && h.cpu < 50) alerts.push({host:h.id,mod:"MEM",val:h.mem+"%",level:"warning",time:"latest"});
  }
  if (alerts.length === 0) {
    var sorted = hostStatus.slice().sort(function(a,b){return b.cpu-a.cpu});
    for (var i = 0; i < 3; i++) {
      alerts.push({host:sorted[i].id,mod:"CPU",val:sorted[i].cpu+"%",level:"normal",time:"latest"});
    }
  }
  list.innerHTML = alerts.map(function(a) {
    return '<div class="alert-item '+a.level+'">'+
      '<span class="a-host">'+a.host+'</span>'+
      '<span class="a-mod">'+a.mod+'</span>'+
      '<span>'+(a.level==="critical"?"CRITICAL":"WARNING")+'</span>'+
      '<span class="a-val">'+a.val+'</span>'+
      '<span class="a-time">'+a.time+'</span></div>';
  }).join("");
}

// ── Badges ──
function updateBadges(hostStatus) {
  var n=0,w=0,c=0;
  for (var i=0;i<hostStatus.length;i++) {
    if (hostStatus[i].status==="normal") n++;
    else if (hostStatus[i].status==="warning") w++;
    else c++;
  }
  document.querySelector(".badge.ok").textContent = "\u25CF Normal "+n;
  document.querySelector(".badge.warn").textContent = "\u25CF Warning "+w;
  document.querySelector(".badge.err").textContent = "\u25CF Critical "+c;
}

// ── Init ──
async function init() {
  startClock();
  var data = await loadData();
  var overview = data.overview, ts = data.ts, heat = data.heat;
  var hostStatus = data.hostStatus, diskDates = data.diskDates;

  updateBadges(hostStatus);
  renderCpuGauge(document.getElementById("chartCpuGauge"), avgCPU(overview), Math.round(avgMem(overview)));
  renderCpuMem(document.getElementById("chartCpuMem"), ts);
  renderDiskHeatmap(document.getElementById("chartDiskHeat"), heat, diskDates, hostStatus);
  renderNetwork(document.getElementById("chartNetwork"), ts);
  renderLoad(document.getElementById("chartLoad"), ts);
  renderHostGrid("hostGrid", hostStatus);
  renderAlerts(hostStatus);
  console.log("Data Center Monitor initialized");
}

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", init);
else init();