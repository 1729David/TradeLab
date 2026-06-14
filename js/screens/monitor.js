/* ============================================================
   TradeLab — Monitor (live bot detail)
   ============================================================ */
(function () {
  "use strict";

  const { el, Icon, Btn, Pill, Card, Eyebrow, fmt } = window.TLUI;
  const { AreaChart } = window.TLCharts;

  const backBtn2 = { display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--ink-faint)", fontSize: "13.5px", fontWeight: "600", padding: "0", marginBottom: "14px" };

  function KV({ k, v, tone }) {
    return el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" } }, [
      el("span", { style: { fontSize: "13px", color: "var(--ink-soft)", whiteSpace: "nowrap" } }, k),
      el("span", { class: "tnum", style: { fontSize: "13.5px", fontWeight: "650", whiteSpace: "nowrap", color: tone === "up" ? "var(--up)" : tone === "down" ? "var(--down)" : "var(--ink)" } }, v),
    ]);
  }

  // Isolated ticking price — owns its own interval so the rest of the
  // Monitor subtree stays stable.
  function LivePrice({ base, live, d = 2, style }) {
    const span = el("span", { class: "tnum", style: style }, fmt.usd(base, d));
    let v = base;
    let id = null;
    if (live) {
      id = setInterval(() => {
        v = +(v * (1 + (Math.random() - 0.5) * 0.0015)).toFixed(d);
        span.textContent = fmt.usd(v, d);
      }, 2000);
    }
    span.__cleanup = () => { if (id) clearInterval(id); };
    return span;
  }

  function Monitor({ bot, go, onToggle }) {
    const asset = TLData.ASSETS.find((a) => a.sym === bot.asset) || TLData.ASSETS[0];
    const up = bot.pnl >= 0;
    const tape = TLData.trades(bot.seed || 5, bot.asset, 8);
    const live = bot.status === "live";

    const ddUsed = bot.risk === "high" ? 11 : bot.risk === "moderate" ? 6 : 3;
    const ddCap = TLData.RISK_PROFILE[bot.risk].maxDraw;

    const livePrice = LivePrice({ base: asset.price, live, style: { fontSize: "19px", fontWeight: "700", marginTop: "4px" } });

    const root = el("div", { style: { animation: "fadeIn .35s ease" } });
    root.__cleanup = () => { if (livePrice.__cleanup) livePrice.__cleanup(); };

    root.appendChild(el("button", { style: backBtn2, onClick: () => go("dashboard") },
      [Icon({ name: "arrowR", size: 15, style: { transform: "rotate(180deg)" } }), " Dashboard"]));

    root.appendChild(el("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "20px", flexWrap: "wrap" } }, [
      el("div", { style: { display: "flex", gap: "16px", minWidth: "0" } }, [
        el("div", { style: { width: "52px", height: "52px", borderRadius: "14px", background: "var(--accent-soft)", color: "var(--accent-ink)", display: "grid", placeItems: "center", flexShrink: "0" } },
          Icon({ name: "bot", size: 28 })),
        el("div", { style: { minWidth: "0" } }, [
          el("div", { style: { display: "flex", alignItems: "center", gap: "10px" } }, [
            el("h1", { style: { margin: "0", fontSize: "28px", fontWeight: "750", letterSpacing: "-0.025em", whiteSpace: "nowrap" } }, bot.name),
            Pill({ tone: live ? "up" : "neutral", dot: live, children: live ? "Live" : "Paused" }),
          ]),
          el("p", { style: { margin: "6px 0 0", fontSize: "14px", color: "var(--ink-soft)", maxWidth: "460px" } }, bot.summary),
        ]),
      ]),
      el("div", { style: { display: "flex", gap: "10px", flexShrink: "0" } }, [
        Btn({ variant: live ? "ghost" : "primary", icon: live ? "pause" : "play", onClick: () => onToggle(bot), children: live ? "Pause" : "Resume" }),
        Btn({ variant: "ghost", icon: "sliders", onClick: () => go("create"), children: "Tune" }),
      ]),
    ]));

    const grid = el("div", { style: { display: "grid", gridTemplateColumns: "1fr 340px", gap: "var(--gap)", alignItems: "start", marginTop: "var(--gap)" } });
    root.appendChild(grid);

    const leftCol = el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)" } }, [
      // equity
      Card({
        children: [
          el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" } }, [
            el("div", {}, [
              Eyebrow({ children: "Current equity" }),
              el("div", { class: "tnum", style: { fontSize: "30px", fontWeight: "750", marginTop: "8px" } }, fmt.usd(bot.equity)),
              el("div", { class: "tnum", style: { fontSize: "14px", fontWeight: "600", marginTop: "2px", color: up ? "var(--up)" : "var(--down)" } },
                `${fmt.pct(bot.pnl)} all-time · ${fmt.pct(bot.pnl7d)} this week`),
            ]),
            el("div", { style: { textAlign: "right" } }, [
              el("div", { style: { fontSize: "12px", color: "var(--ink-faint)", fontWeight: "600" } }, `${asset.sym} mark`),
              livePrice,
              live ? el("span", { style: { fontSize: "11px", color: "var(--up)", display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "2px" } }, [
                el("span", { style: { width: "5px", height: "5px", borderRadius: "99px", background: "var(--up)", animation: "pulse 2s infinite" } }),
                "streaming",
              ]) : null,
            ]),
          ]),
          el("div", { style: { marginTop: "16px" } }, AreaChart({ data: bot.curve, up, baseline: bot.capital, h: 230, animate: false })),
        ],
      }),

      // trades
      Card({
        pad: false,
        children: [
          el("div", { style: { padding: "16px 22px", borderBottom: "1px solid var(--line)" } }, Eyebrow({ icon: "pulse", children: "Recent trades" })),
          el("div", {}, tape.map((t, i) => el("div", {
            style: { display: "grid", gridTemplateColumns: "70px 1fr 110px 110px", alignItems: "center", gap: "14px", padding: "13px 22px", borderBottom: i < tape.length - 1 ? "1px solid var(--line-soft)" : "none" },
          }, [
            Pill({ tone: t.side === "buy" ? "up" : "down", style: { justifySelf: "start", textTransform: "uppercase", fontSize: "11px" }, children: t.side }),
            el("span", { class: "tnum", style: { fontSize: "13.5px" } }, `${t.qty} ${t.asset}`),
            el("span", { class: "tnum", style: { fontSize: "13.5px", color: "var(--ink-soft)", textAlign: "right" } }, fmt.usd(t.price, 2)),
            el("span", { class: "tnum", style: { fontSize: "13.5px", fontWeight: "600", textAlign: "right", color: t.pnl == null ? "var(--ink-faint)" : t.pnl >= 0 ? "var(--up)" : "var(--down)" } },
              t.pnl == null ? "—" : (t.pnl >= 0 ? "+" : "") + fmt.usd(t.pnl, 2)),
          ]))),
        ],
      }),
    ]);

    // right: position + risk
    const rightCol = el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)", position: "sticky", top: "24px" } }, [
      Card({
        children: [
          Eyebrow({ icon: "dollar", children: "Open position" }),
          el("div", { style: { display: "flex", alignItems: "baseline", gap: "8px", marginTop: "12px" } }, [
            el("span", { class: "tnum", style: { fontSize: "24px", fontWeight: "750" } }, (bot.capital / asset.price).toFixed(3)),
            el("span", { style: { fontSize: "15px", color: "var(--ink-soft)", fontWeight: "600" } }, asset.sym),
          ]),
          el("div", { style: { display: "flex", flexDirection: "column", gap: "9px", marginTop: "16px" } }, [
            KV({ k: "Entry avg", v: fmt.usd(asset.price * 0.96, 2) }),
            KV({ k: "Mark", v: fmt.usd(asset.price, 2) }),
            KV({ k: "Unrealized", v: fmt.pct(bot.pnl7d), tone: bot.pnl7d >= 0 ? "up" : "down" }),
            KV({ k: "Allocated", v: fmt.usd(bot.capital) }),
          ]),
        ],
      }),

      Card({
        children: [
          Eyebrow({ icon: "shield", children: "Risk controls" }),
          el("div", { style: { marginTop: "14px", marginBottom: "4px" } }, [
            el("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "7px", gap: "12px" } }, [
              el("span", { style: { color: "var(--ink-soft)", whiteSpace: "nowrap" } }, "Drawdown used"),
              el("span", { class: "tnum", style: { fontWeight: "600", whiteSpace: "nowrap" } }, `${ddUsed}% / ${ddCap}%`),
            ]),
            el("div", { style: { height: "8px", borderRadius: "99px", background: "var(--surface-3)", overflow: "hidden" } },
              el("div", { style: { width: `${(ddUsed / ddCap) * 100}%`, height: "100%", borderRadius: "99px", background: ddUsed / ddCap > 0.7 ? "var(--down)" : "var(--up)" } })),
          ]),
          el("div", { style: { display: "flex", flexDirection: "column", gap: "9px", marginTop: "16px" } }, [
            KV({ k: "Stop loss", v: `-${TLData.RISK_PROFILE[bot.risk].stop}%` }),
            KV({ k: "Position cap", v: `${TLData.RISK_PROFILE[bot.risk].posSize}%` }),
            KV({ k: "Risk profile", v: TLData.RISK_PROFILE[bot.risk].label }),
          ]),
        ],
      }),
    ]);

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);

    return root;
  }

  window.TLScreens = window.TLScreens || {};
  window.TLScreens.Monitor = Monitor;
})();
