/* ============================================================
   TradeLab — chart primitives (SVG, dependency-free)
   ============================================================ */
(function () {
  "use strict";

  const { svgEl, el } = window.TLUI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---- Sparkline: tiny inline trend line ----
  function Sparkline({ data, w = 96, h = 30, up }) {
    if (!data || data.length < 2) return el("span");
    const min = Math.min(...data), max = Math.max(...data);
    const rng = max - min || 1;
    const stepX = w / (data.length - 1);
    const pts = data.map((v, i) => [i * stepX, h - ((v - min) / rng) * (h - 4) - 2]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const color = up ? "var(--up)" : "var(--down)";
    const svg = svgEl("svg", { width: w, height: h, style: { display: "block", overflow: "visible" } });
    svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    return svg;
  }

  // ---- AreaChart: filled equity curve with optional baseline + hover ----
  function AreaChart({ data, w = 720, h = 260, up = true, baseline, animate = true, pad = 8 }) {
    if (!data || data.length < 2) return el("span");

    const min = Math.min(...data), max = Math.max(...data);
    const rng = max - min || 1;
    const innerH = h - pad * 2;
    const stepX = w / (data.length - 1);
    const X = (i) => i * stepX;
    const Y = (v) => pad + innerH - ((v - min) / rng) * innerH;

    const linePts = data.map((v, i) => [X(i), Y(v)]);
    const line = linePts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = `${line} L ${w} ${h - pad} L 0 ${h - pad} Z`;
    const color = up ? "var(--up)" : "var(--down)";
    const gid = "g" + Math.random().toString(36).slice(2, 8);

    const baseY = baseline != null ? Y(baseline) : null;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "none",
      style: { display: "block", width: "100%", height: h + "px" },
    });

    const defs = svgEl("defs");
    const grad = svgEl("linearGradient", { id: gid, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": color, "stop-opacity": "0.22" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": color, "stop-opacity": "0" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    if (baseY != null) {
      svg.appendChild(svgEl("line", {
        x1: "0", y1: baseY, x2: w, y2: baseY,
        stroke: "var(--line)", "stroke-width": "1", "stroke-dasharray": "4 4",
      }));
    }

    svg.appendChild(svgEl("path", { d: area, fill: `url(#${gid})` }));
    svg.appendChild(svgEl("path", {
      d: line, fill: "none", stroke: color, "stroke-width": "2.2",
      "stroke-linecap": "round", "stroke-linejoin": "round",
      style: animate ? { strokeDasharray: "4000", strokeDashoffset: "4000", animation: "drawLine 1.4s ease forwards" } : null,
    }));

    // hover crosshair
    const hoverG = svgEl("g", { style: { display: "none" } });
    const hoverLine = svgEl("line", { x1: "0", y1: pad, x2: "0", y2: h - pad, stroke: "var(--ink-faint)", "stroke-width": "1", "stroke-opacity": "0.5" });
    const hoverDot = svgEl("circle", { r: "4.5", fill: "var(--surface)", stroke: color, "stroke-width": "2.5" });
    hoverG.appendChild(hoverLine);
    hoverG.appendChild(hoverDot);
    svg.appendChild(hoverG);

    svg.addEventListener("mousemove", (e) => {
      const rect = svg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * w;
      const i = Math.round(clamp(x / stepX, 0, data.length - 1));
      const px = X(i), py = Y(data[i]);
      hoverLine.setAttribute("x1", px);
      hoverLine.setAttribute("x2", px);
      hoverDot.setAttribute("cx", px);
      hoverDot.setAttribute("cy", py);
      hoverG.style.display = "block";
    });
    svg.addEventListener("mouseleave", () => { hoverG.style.display = "none"; });

    return svg;
  }

  // ---- Gauge: semicircle risk meter ----
  function Gauge({ value, max = 100, label, sub, color = "var(--accent)" }) {
    const r = 52, cx = 64, cy = 64;
    const frac = clamp(value / max, 0, 1);
    const start = Math.PI, end = Math.PI * (1 - frac);
    const sx = cx + r * Math.cos(start), sy = cy - r * Math.sin(start);
    const ex = cx + r * Math.cos(end), ey = cy - r * Math.sin(end);
    const large = frac > 0.5 ? 1 : 0;
    const track = `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy}`;
    const arc = `M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;

    const svg = svgEl("svg", { width: "128", height: "76", viewBox: "0 0 128 76" });
    svg.appendChild(svgEl("path", { d: track, fill: "none", stroke: "var(--line)", "stroke-width": "10", "stroke-linecap": "round" }));
    svg.appendChild(svgEl("path", { d: arc, fill: "none", stroke: color, "stroke-width": "10", "stroke-linecap": "round" }));

    const wrap = el("div", { style: { textAlign: "center" } }, [
      svg,
      el("div", { style: { marginTop: "-14px" } }, [
        el("div", { class: "tnum", style: { fontSize: "22px", fontWeight: "700", color } }, label),
        sub ? el("div", { style: { fontSize: "12px", color: "var(--ink-faint)", marginTop: "2px" } }, sub) : null,
      ]),
    ]);
    return wrap;
  }

  // ---- Bars: simple monthly returns ----
  function Bars({ data, h = 70 }) {
    const max = Math.max(...data.map((d) => Math.abs(d.v)), 1);
    return el("div", { style: { display: "flex", alignItems: "flex-end", gap: "6px", height: h + "px" } },
      data.map((d) => {
        const pos = d.v >= 0;
        const ht = (Math.abs(d.v) / max) * (h - 18);
        return el("div", { style: { flex: "1", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: "4px" } }, [
          el("div", {
            title: d.v + "%",
            style: {
              width: "100%", maxWidth: "22px", height: Math.max(ht, 3) + "px",
              background: pos ? "var(--up)" : "var(--down)", borderRadius: "4px", opacity: "0.85",
            },
          }),
          el("span", { style: { fontSize: "10px", color: "var(--ink-faint)" } }, d.label),
        ]);
      })
    );
  }

  window.TLCharts = { Sparkline, AreaChart, Gauge, Bars };
})();
