(function () {
"use strict";
var NS = "http://www.w3.org/2000/svg";
function E(tag, attrs, parent, text) {
  var e = document.createElementNS(NS, tag);
  if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
var tip = document.getElementById("tip");
function hover(node, html) {
  node.addEventListener("mousemove", function (ev) {
    tip.innerHTML = typeof html === "function" ? html() : html;
    tip.style.left = ev.clientX + "px"; tip.style.top = ev.clientY + "px"; tip.style.opacity = "1";
  });
  node.addEventListener("mouseleave", function () { tip.style.opacity = "0"; });
}
function lin(d0, d1, r0, r1) { return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); }; }
function lg(d0, d1, r0, r1) { var a = Math.log10(d0), b = Math.log10(d1); return function (v) { return r0 + (Math.log10(v) - a) / (b - a) * (r1 - r0); }; }
function X(v) { return v.toFixed(2) + "×"; }
function pct(v) { return (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1) + "%"; }
function htmlTable(head, rows) {
  var h = "<table><thead><tr>" + head.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>";
  rows.forEach(function (r) { h += "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; });
  return h + "</tbody></table>";
}

/* ============ DATA ============ */
/* Qwen3.8-27B on SPEED-Bench (H200, TP1, 4096-token output).
   [ctx, C, AR, UnoPlus, DF2Rel, DF2Tuned|null, UnoPlus config, user_AR, user_UnoPlus, user_DF2Rel] */
var QW = [
 ["1k",1,69.3,168.6,178.1,174.7,"Quant+T16-32-32",69.5,177.4,186.7],
 ["1k",8,489.3,910.4,944.4,934.5,"Quant+B8",62.0,123.0,145.3],
 ["1k",16,892.7,1394.6,1495.8,1520.2,"B8",56.6,92.4,107.3],
 ["1k",32,1547.4,2200.6,1765.5,null,"B4",49.1,71.0,97.9],
 ["1k",64,2419.2,2828.0,1774.4,null,"B4",38.9,45.9,97.8],
 ["2k",1,67.5,171.8,177.4,176.9,"Quant+T16-32-32",67.8,185.0,186.0],
 ["2k",8,468.4,900.7,931.6,939.6,"Quant+B8",59.6,121.2,142.0],
 ["2k",16,842.8,1380.3,1426.7,1448.5,"B8",53.5,91.6,102.2],
 ["2k",32,1438.6,2125.5,1669.4,2192.6,"B4",45.9,68.6,92.4],
 ["2k",64,2148.9,2573.8,1673.1,null,"B4",34.9,41.8,92.6],
 ["8k",1,57.4,168.1,167.5,171.0,"Quant+T16-32-32",59.1,188.2,181.5],
 ["8k",8,413.3,786.5,814.5,822.4,"Quant+B8",53.0,107.9,119.9],
 ["8k",16,691.4,1114.9,1174.2,1173.1,"B8",44.2,75.1,82.7],
 ["8k",32,1062.5,1509.4,1279.8,1606.8,"B4",34.7,48.9,71.5],
 ["8k",64,1412.2,1727.8,1286.6,null,"B4",23.6,28.2,72.0],
 ["16k",1,65.0,171.8,170.5,169.6,"Quant+T16-32-32",66.6,197.5,189.3],
 ["16k",8,373.4,658.7,684.9,691.0,"Quant+T8-16-16",49.1,89.7,101.4],
 ["16k",16,566.8,850.6,901.5,922.9,"B8",37.3,57.3,63.4],
 ["16k",32,794.2,1080.6,947.9,1070.8,"B4",26.7,35.0,55.0],
 ["16k",64,850.4,1027.5,946.2,null,"B4",19.5,27.6,54.7],
 ["32k",1,63.6,151.8,152.0,153.1,"Quant+T16-32-32",67.0,184.1,181.8],
 ["32k",8,305.0,484.6,511.0,518.3,"Quant+B8",40.8,67.5,76.9],
 ["32k",16,415.9,577.9,567.3,623.3,"B8",27.9,39.5,62.2],
 ["32k",32,492.1,598.8,568.1,589.4,"B4",20.6,27.2,60.6],
 ["32k",64,466.3,592.3,568.2,null,"B8",19.3,31.1,60.7],
 ["100k",1,51.4,109.1,113.0,113.5,"Quant+T16-32-32",61.1,179.2,182.6],
 ["100k",8,147.8,203.0,192.8,209.5,"B8",21.9,29.2,62.3],
 ["100k",16,141.3,204.2,181.7,198.0,"B8",17.6,29.8,77.3]
];
var CTX = ["1k","2k","8k","16k","32k","100k"], CS = [1,8,16,32,64];
function cell(ctx, c) { for (var i = 0; i < QW.length; i++) if (QW[i][0] === ctx && QW[i][1] === c) return QW[i]; return null; }


/* K2H-7B speedup over AR: rows = C */
/* K2H-7B arm b ÷ AR, from the BBQ-7B a-f SPEED-Bench grid */
var FANX = ["1k","2k","8k","16k","32k"];
var FAN = [[1,[1.72,1.79,1.79,1.83,1.74]],[8,[1.80,1.77,1.83,1.80,1.76]],[16,[1.65,1.67,1.71,1.70,1.66]],[32,[1.41,1.44,1.56,1.60,1.68]],[64,[1.09,1.15,1.39,1.57,1.68]]];


/* ============ Figure 3: 1k crossover ============ */
(function () {
  var svg = document.getElementById("cross");
  var L = 70, R = 660, T = 22, B = 330;
  var y = lin(0, 3000, B, T), xs = CS.map(function (c, i) { return L + i * (R - L) / 4; });
  [0, 1000, 2000, 3000].forEach(function (t) {
    E("line", {x1: L, y1: y(t), x2: R, y2: y(t), "class": t === 0 ? "base" : "grid"}, svg);
    E("text", {x: L - 10, y: y(t) + 4, "text-anchor": "end", "class": "ax"}, svg, t);
  });
  CS.forEach(function (c, i) { E("text", {x: xs[i], y: B + 24, "text-anchor": "middle", "class": "cat"}, svg, i === 0 ? "C = 1" : c); });
  var rows = CS.map(function (c) { return cell("1k", c); });
  var series = [
    {n: "AR", col: "var(--series-base)", k: 2, dash: "5 4", w: 2},
    {n: "DFlash2-Rel", col: "var(--series-2)", k: 4, w: 2},
    {n: "DFlash2-Tuned", col: "var(--series-3)", k: 5, w: 2},
    {n: "Uno-Plus", col: "var(--series-1)", k: 3, w: 2.6}
  ];
  series.forEach(function (s) {
    var pts = [];
    rows.forEach(function (r, i) { if (r[s.k] != null) pts.push([xs[i], y(r[s.k]), r, i]); });
    var line = E("polyline", {points: pts.map(function (p) { return p[0] + "," + p[1].toFixed(1); }).join(" "), fill: "none", "stroke-width": s.w, "stroke-linecap": "round", "stroke-linejoin": "round", style: "stroke:" + s.col}, svg);
    if (s.dash) line.setAttribute("stroke-dasharray", s.dash);
    pts.forEach(function (p) {
      E("circle", {cx: p[0], cy: p[1], r: 4.5, "class": "dotring", style: "fill:" + s.col}, svg);
      var hh = E("circle", {cx: p[0], cy: p[1], r: 14, "class": "hit"}, svg);
      hover(hh, "<b>" + s.n + "</b> · C = " + CS[p[3]] + "<br>" + p[2][s.k].toFixed(1) + " tok/s · " + X(p[2][s.k] / p[2][2]) + " AR");
    });
  });
  E("text", {x: R + 12, y: y(2828) + 4, "class": "key", style: "fill:var(--series-1)"}, svg, "Uno-Plus");
  E("text", {x: R + 12, y: y(2419.2) + 4, "class": "key", style: "fill:var(--ink-faint)"}, svg, "AR");
  E("text", {x: R + 12, y: y(1774.4) + 4, "class": "key", style: "fill:var(--series-2)"}, svg, "DFlash2-Rel");
  E("text", {x: xs[2] - 10, y: y(1520.2) - 26, "text-anchor": "end", "class": "key", style: "fill:var(--series-3)"}, svg, "DFlash2-Tuned");
  E("text", {x: xs[2] - 10, y: y(1520.2) - 10, "text-anchor": "end", "class": "note"}, svg, "cannot launch at C ≥ 32");
  E("text", {x: R + 12, y: y(1774.4) + 20, "class": "note"}, svg, "0.73× AR at C = 64");
})();

/* ============ Figure 4: Pareto small multiples ============ */
(function () {
  var host = document.getElementById("pareto");
  var W = 300, H = 250, L = 46, R = 288, T = 12, B = 214;
  var x = lg(15, 230, L, R), y = lg(40, 3600, B, T);
  CTX.forEach(function (ctx) {
    var div = document.createElement("div");
    div.innerHTML = '<p class="panel-title">' + ctx + " input</p>";
    var svg = E("svg", {viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Per-user speed against total throughput at " + ctx + " input."});
    div.appendChild(svg); host.appendChild(div);
    [50, 100, 200, 500, 1000, 2000].forEach(function (t) {
      E("line", {x1: L, y1: y(t), x2: R, y2: y(t), "class": "grid"}, svg);
      E("text", {x: L - 6, y: y(t) + 4, "text-anchor": "end", "class": "ax", style: "font-size:10.5px"}, svg, t >= 1000 ? (t / 1000) + "k" : t);
    });
    [20, 50, 100, 200].forEach(function (t) {
      E("line", {x1: x(t), y1: T, x2: x(t), y2: B, "class": "grid"}, svg);
      E("text", {x: x(t), y: B + 15, "text-anchor": "middle", "class": "ax", style: "font-size:10.5px"}, svg, t);
    });
    E("text", {x: (L + R) / 2, y: B + 32, "text-anchor": "middle", "class": "axt", style: "font-size:10.5px"}, svg, "per-user tok/s");
    var rows = QW.filter(function (r) { return r[0] === ctx; });
    [{n: "AR", col: "var(--series-base)", tk: 2, uk: 7, dash: "5 4", w: 1.8},
     {n: "DFlash2-Rel", col: "var(--series-2)", tk: 4, uk: 9, w: 1.8},
     {n: "Uno-Plus", col: "var(--series-1)", tk: 3, uk: 8, w: 2.4}].forEach(function (s) {
      var pts = rows.map(function (r) { return [x(r[s.uk]), y(r[s.tk]), r]; });
      var pl = E("polyline", {points: pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "), fill: "none", "stroke-width": s.w, "stroke-linejoin": "round", style: "stroke:" + s.col}, svg);
      if (s.dash) pl.setAttribute("stroke-dasharray", s.dash);
      pts.forEach(function (p) {
        E("circle", {cx: p[0], cy: p[1], r: 3.6, "class": "dotring", style: "fill:" + s.col + ";stroke-width:1.5"}, svg);
        var hh = E("circle", {cx: p[0], cy: p[1], r: 11, "class": "hit"}, svg);
        hover(hh, "<b>" + s.n + "</b> · " + ctx + ", C = " + p[2][1] + "<br>total " + p[2][s.tk].toFixed(1) + " tok/s<br>per user " + p[2][s.uk].toFixed(1) + " tok/s");
      });
      if (s.n === "AR") {
        var f = pts[0], l = pts[pts.length - 1];
        E("text", {x: f[0] + 6, y: f[1] + 13, "class": "note", style: "font-size:10px"}, svg, "C=1");
        E("text", {x: l[0] - 4, y: l[1] + 14, "text-anchor": "end", "class": "note", style: "font-size:10px"}, svg, "C=" + l[2][1]);
      }
    });
  });
  document.getElementById("pareto-table").innerHTML = htmlTable(
    ["Context","C","AR total","AR per user","Uno-Plus total","Uno-Plus per user","DFlash2-Rel total","DFlash2-Rel per user"],
    QW.map(function (r) { return [r[0], r[1], r[2].toFixed(1), r[7].toFixed(1), r[3].toFixed(1), r[8].toFixed(1), r[4].toFixed(1), r[9].toFixed(1)]; }));
})();

/* ============ Figure 5: K2H-7B speedup fan ============ */
(function () {
  var svg = document.getElementById("fan");
  var L = 70, R = 680, T = 20, B = 300;
  var y = lin(0.9, 2.0, B, T), xs = FANX.map(function (c, i) { return L + i * (R - L) / (FANX.length - 1); });
  [1.0, 1.2, 1.4, 1.6, 1.8, 2.0].forEach(function (t) {
    E("line", {x1: L, y1: y(t), x2: R, y2: y(t), "class": t === 1 ? "refline" : "grid"}, svg);
    E("text", {x: L - 10, y: y(t) + 4, "text-anchor": "end", "class": "ax"}, svg, t.toFixed(1) + "×");
  });
  FANX.forEach(function (c, i) { E("text", {x: xs[i], y: B + 24, "text-anchor": "middle", "class": "cat"}, svg, c + " context"); });
  var legend = [];
  FAN.forEach(function (f, k) {
    var col = "var(--o" + (k + 1) + ")", w = f[0] === 64 ? 3 : 2;
    E("polyline", {points: f[1].map(function (v, i) { return xs[i] + "," + y(v).toFixed(1); }).join(" "), fill: "none", "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round", style: "stroke:" + col}, svg);
    f[1].forEach(function (v, i) {
      E("circle", {cx: xs[i], cy: y(v), r: f[0] === 64 ? 5 : 4, "class": "dotring", style: "fill:" + col}, svg);
      var hh = E("circle", {cx: xs[i], cy: y(v), r: 12, "class": "hit"}, svg);
      hover(hh, "<b>C = " + f[0] + "</b> · " + FANX[i] + "<br>" + X(v) + " over AR");
    });
    legend.push('<span><i class="swatch" style="background:' + col + (f[0] === 64 ? ';height:4px' : '') + '"></i>C = ' + f[0] + "</span>");
  });
  var c64 = FAN[4][1];
  E("text", {x: xs[0] + 10, y: y(c64[0]) + 22, "class": "key", style: "fill:var(--ink)"}, svg, "C = 64: 1.09×");
  E("text", {x: R + 12, y: y(c64[c64.length - 1]) + 5, "class": "key", style: "fill:var(--ink)"}, svg, "1.68×");
  E("text", {x: R + 12, y: y(1.0) + 4, "class": "note"}, svg, "AR parity");
  document.getElementById("fan-legend").innerHTML = legend.join("");
  document.getElementById("fan-table").innerHTML = htmlTable(["Concurrency"].concat(FANX),
    FAN.map(function (f) { return ["C = " + f[0]].concat(f[1].map(X)); }));
})();

})();
