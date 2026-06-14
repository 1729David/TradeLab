/* ============================================================
   TradeLab — Simulate / Backtest results
   ============================================================ */
(function () {
  "use strict";

  const { el, svgEl, Icon, Btn, Pill, Card, Eyebrow, fmt } = window.TLUI;
  const { AreaChart, Bars } = window.TLCharts;

  const backBtn = { display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--ink-faint)", fontSize: "13.5px", fontWeight: "600", padding: "0", marginBottom: "14px" };

  function StatBox({ label, value, tone, hint }) {
    return el("div", { style: { padding: "16px 18px", borderRight: "1px solid var(--line-soft)" } }, [
      el("div", { style: { fontSize: "12px", color: "var(--ink-faint)", fontWeight: "600" } }, label),
      el("div", { class: "tnum", style: { fontSize: "23px", fontWeight: "700", marginTop: "6px", letterSpacing: "-0.02em", color: tone === "up" ? "var(--up)" : tone === "down" ? "var(--down)" : "var(--ink)" } }, value),
      hint ? el("div", { style: { fontSize: "11.5px", color: "var(--ink-faint)", marginTop: "3px" } }, hint) : null,
    ]);
  }

  function Legend({ color, label, dash }) {
    return el("div", { style: { display: "flex", alignItems: "center", gap: "6px" } }, [
      el("span", { style: { width: "16px", height: "0", borderTop: `2px ${dash ? "dashed" : "solid"} ${color}` } }),
      el("span", { style: { fontSize: "12.5px", color: "var(--ink-soft)", fontWeight: "600" } }, label),
    ]);
  }

  // benchmark drawn as a faint dashed line behind the area chart
  function BenchOverlay(data) {
    if (!data || data.length < 2) return el("span");
    const w = 720, h = 260, pad = 8;
    const min = Math.min(...data), max = Math.max(...data), rng = max - min || 1;
    const stepX = w / (data.length - 1);
    const pts = data.map((v, i) => [i * stepX, pad + (h - pad * 2) - ((v - min) / rng) * (h - pad * 2)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const svg = svgEl("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "none", style: { position: "absolute", inset: "0", width: "100%", height: "260px", pointerEvents: "none" } });
    svg.appendChild(svgEl("path", { d, fill: "none", stroke: "var(--ink-faint)", "stroke-width": "1.6", "stroke-dasharray": "5 5", "stroke-opacity": "0.55" }));
    return svg;
  }

  function Simulate({ strat, go, onDeploy }) {
    let period = "6M";
    const periods = { "3M": 60, "6M": 120, "1Y": 240 };

    const root = el("div", { style: { animation: "fadeIn .35s ease" } });
    const periodWrap = el("div", { style: { display: "flex", background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", padding: "3px", gap: "3px" } });

    root.appendChild(el("button", {
      style: backBtn, onClick: () => go("create"),
    }, [Icon({ name: "arrowR", size: 15, style: { transform: "rotate(180deg)" } }), " Edit strategy"]));

    root.appendChild(el("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "20px", flexWrap: "wrap", marginBottom: "4px" } }, [
      el("div", {}, [
        el("div", { style: { display: "flex", alignItems: "center", gap: "10px" } }, [
          el("h1", { style: { margin: "0", fontSize: "30px", fontWeight: "750", letterSpacing: "-0.025em" } }, strat.name),
          Pill({ tone: "warn", children: "Backtest" }),
        ]),
        el("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" } }, [
          Pill({ tone: "accent", children: strat.asset }),
          Pill({ tone: strat.profile.color, children: `${strat.profile.label} risk` }),
          Pill({ children: strat.def.name }),
          Pill({ children: strat.horizon }),
        ]),
      ]),
      periodWrap,
    ]));

    const grid = el("div", { style: { display: "grid", gridTemplateColumns: "1fr 340px", gap: "var(--gap)", alignItems: "start", marginTop: "var(--gap)" } });
    root.appendChild(grid);

    function renderPeriod() {
      periodWrap.innerHTML = "";
      ["3M", "6M", "1Y"].forEach((p) => {
        const on = p === period;
        periodWrap.appendChild(el("button", {
          style: { flex: "1", border: "none", borderRadius: "6px", padding: "8px 6px", fontSize: "13px", fontWeight: "600", background: on ? "var(--surface)" : "transparent", color: on ? "var(--ink)" : "var(--ink-faint)", boxShadow: on ? "var(--sh-1)" : "none", transition: "all .15s" },
          onClick: () => { period = p; renderPeriod(); render(); },
        }, p));
      });
    }

    function render() {
      // backtest params derived from the chosen risk profile
      const driftByRisk = { low: 0.0010, moderate: 0.0016, high: 0.0024 }[strat.risk];
      const volByRisk = { low: 0.018, moderate: 0.032, high: 0.055 }[strat.risk];
      const n = periods[period];
      const seed = (strat.asset.charCodeAt(0) + strat.style.length * 7 + strat.risk.length * 11);

      const equity = TLData.series(seed, n, driftByRisk, volByRisk, strat.capital);
      const bench = TLData.series(seed + 3, n, 0.0009, volByRisk * 0.85, strat.capital);

      const finalEq = equity[equity.length - 1];
      const totalRet = ((finalEq - strat.capital) / strat.capital) * 100;
      const benchRet = ((bench[bench.length - 1] - strat.capital) / strat.capital) * 100;

      // max drawdown
      let peak = -Infinity, maxDD = 0;
      equity.forEach((v) => { peak = Math.max(peak, v); maxDD = Math.max(maxDD, (peak - v) / peak); });
      maxDD *= 100;

      const sharpe = +strat.expected.sharpe + (totalRet > benchRet ? 0.2 : -0.1);
      const winRate = { low: 70, moderate: 62, high: 49 }[strat.risk];
      const nTrades = { low: 88, moderate: 46, high: 22 }[strat.risk] * (period === "1Y" ? 2 : period === "3M" ? 0.5 : 1);
      const profitFactor = (1 + totalRet / 100 / (maxDD / 100 + 0.5)).toFixed(2);

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      const rnd = TLData.seeded(seed + 50);
      const monthly = months.map((m) => ({ label: m, v: +(((rnd() - 0.32) * driftByRisk * 9000)).toFixed(1) }));

      const beatsBench = totalRet > benchRet;
      const verdict = beatsBench
        ? `Over the last ${period === "1Y" ? "year" : period === "6M" ? "6 months" : "3 months"}, this strategy returned ${fmt.pct(totalRet)} — ${(totalRet - benchRet).toFixed(1)} points ahead of simply holding ${strat.asset}, while keeping drawdown to ${maxDD.toFixed(1)}%.`
        : `This strategy returned ${fmt.pct(totalRet)}, trailing a simple buy-and-hold of ${strat.asset} this period — but with a smaller ${maxDD.toFixed(1)}% drawdown. Consider raising the risk appetite or trying a momentum style.`;

      grid.innerHTML = "";

      // chart + stats
      const chartArea = el("div", { style: { position: "relative" } });
      chartArea.appendChild(BenchOverlay(bench));
      chartArea.appendChild(AreaChart({ data: equity, up: totalRet >= 0, baseline: strat.capital, h: 260 }));

      const leftCol = el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)" } }, [
        Card({
          children: [
            el("div", { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "18px" } }, [
              el("div", {}, [
                Eyebrow({ children: "Strategy equity" }),
                el("div", { class: "tnum", style: { fontSize: "30px", fontWeight: "750", marginTop: "8px" } }, fmt.usd(finalEq)),
                el("div", { class: "tnum", style: { fontSize: "14px", fontWeight: "600", marginTop: "2px", color: totalRet >= 0 ? "var(--up)" : "var(--down)" } }, [
                  fmt.pct(totalRet) + " ",
                  el("span", { style: { color: "var(--ink-faint)", fontWeight: "500" } }, `vs ${fmt.pct(benchRet)} hold`),
                ]),
              ]),
              el("div", { style: { display: "flex", gap: "16px", alignItems: "center" } }, [
                Legend({ color: "var(--up)", label: "Strategy" }),
                Legend({ color: "var(--ink-faint)", label: `Hold ${strat.asset}`, dash: true }),
              ]),
            ]),
            chartArea,
          ],
        }),

        Card({
          pad: false,
          children: el("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)" } }, [
            StatBox({ label: "Total return", value: fmt.pct(totalRet), tone: totalRet >= 0 ? "up" : "down", hint: fmt.usd(finalEq - strat.capital) + " profit" }),
            StatBox({ label: "Max drawdown", value: "-" + maxDD.toFixed(1) + "%", tone: "down", hint: `cap ${strat.profile.maxDraw}%` }),
            StatBox({ label: "Sharpe ratio", value: sharpe.toFixed(2), hint: sharpe > 1 ? "healthy" : "modest" }),
            StatBox({ label: "Win rate", value: winRate + "%", hint: Math.round(nTrades) + " trades" }),
            StatBox({ label: "Profit factor", value: profitFactor, hint: "gross win / loss" }),
            el("div", { style: { padding: "16px 18px" } }, [
              el("div", { style: { fontSize: "12px", color: "var(--ink-faint)", fontWeight: "600" } }, "Monthly returns"),
              el("div", { style: { marginTop: "8px" } }, Bars({ data: monthly, h: 56 })),
            ]),
          ]),
        }),
      ]);

      // verdict + deploy
      const rightCol = el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)", position: "sticky", top: "24px" } }, [
        Card({
          style: {
            borderColor: beatsBench ? "var(--accent-line)" : "var(--line)",
            background: beatsBench ? "linear-gradient(165deg, var(--accent-soft), var(--surface) 75%)" : "var(--surface)",
          },
          children: [
            el("div", { style: { display: "flex", alignItems: "center", gap: "9px", marginBottom: "10px" } }, [
              el("div", { style: { width: "30px", height: "30px", borderRadius: "9px", background: beatsBench ? "var(--accent)" : "var(--warn)", color: "var(--on-accent)", display: "grid", placeItems: "center" } },
                Icon({ name: beatsBench ? "check" : "wave", size: 17 })),
              el("span", { style: { fontWeight: "700", fontSize: "15px" } }, beatsBench ? "Looks promising" : "Mixed result"),
            ]),
            el("p", { style: { fontSize: "13.8px", lineHeight: "1.6", color: "var(--ink)", margin: "0" } }, verdict),
          ],
        }),

        Card({
          children: [
            Eyebrow({ icon: "bolt", children: "Ready to go live?" }),
            el("p", { style: { fontSize: "13.5px", color: "var(--ink-soft)", lineHeight: "1.5", margin: "10px 0 16px" } },
              "Deploy with real capital, or paper-trade first to watch it run risk-free."),
            el("div", { style: { display: "flex", flexDirection: "column", gap: "10px" } }, [
              Btn({ variant: "primary", full: true, size: "lg", icon: "play", onClick: () => onDeploy(strat, "live"), children: `Deploy live · ${fmt.usd(strat.capital)}` }),
              Btn({ variant: "soft", full: true, icon: "shield", onClick: () => onDeploy(strat, "paper"), children: "Paper trade first" }),
              Btn({ variant: "ghost", full: true, icon: "sliders", onClick: () => go("create"), children: "Adjust strategy" }),
            ]),
          ],
        }),

        el("div", { style: { display: "flex", gap: "9px", padding: "0 4px", color: "var(--ink-faint)", fontSize: "11.5px", lineHeight: "1.5" } }, [
          Icon({ name: "shield", size: 15, style: { flexShrink: "0", marginTop: "1px" } }),
          "Past performance from a simulation. Markets carry real risk — never trade more than you can afford to lose.",
        ]),
      ]);

      grid.appendChild(leftCol);
      grid.appendChild(rightCol);
    }

    renderPeriod();
    render();
    return root;
  }

  window.TLScreens = window.TLScreens || {};
  window.TLScreens.Simulate = Simulate;
})();
