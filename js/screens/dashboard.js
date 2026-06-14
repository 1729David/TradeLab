/* ============================================================
   TradeLab — Dashboard
   ============================================================ */
(function () {
  "use strict";

  const { el, Icon, Btn, Pill, Card, Eyebrow, fmt } = window.TLUI;
  const { Sparkline } = window.TLCharts;

  function StatTile({ label, value, sub, tone, spark, sparkUp }) {
    const valueColor = tone === "up" ? "var(--up)" : tone === "down" ? "var(--down)" : "var(--ink)";
    return Card({
      style: { flex: "1", minWidth: "0" },
      children: [
        Eyebrow({ children: label }),
        el("div", { class: "tnum", style: { fontSize: "30px", fontWeight: "700", marginTop: "10px", letterSpacing: "-0.02em", color: valueColor } }, value),
        el("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "6px" } }, [
          el("span", { style: { fontSize: "13px", color: "var(--ink-faint)" } }, sub),
          spark ? Sparkline({ data: spark, up: sparkUp, w: 72, h: 26 }) : null,
        ]),
      ],
    });
  }

  function BotRow({ bot, onOpen }) {
    const up = bot.pnl >= 0;
    const asset = TLData.ASSETS.find((a) => a.sym === bot.asset);
    return Card({
      hover: true, pad: false, onClick: () => onOpen(bot),
      children: el("div", {
        style: { display: "grid", gridTemplateColumns: "1fr 120px 130px 96px", alignItems: "center", gap: "20px", padding: "18px 22px" },
      }, [
        el("div", { style: { display: "flex", alignItems: "center", gap: "14px", minWidth: "0" } }, [
          el("div", { style: { width: "42px", height: "42px", borderRadius: "11px", background: "var(--accent-soft)", color: "var(--accent-ink)", display: "grid", placeItems: "center", flexShrink: "0" } }, Icon({ name: "bot", size: 22 })),
          el("div", { style: { minWidth: "0" } }, [
            el("div", { style: { display: "flex", alignItems: "center", gap: "9px" } }, [
              el("span", { style: { fontWeight: "650", fontSize: "15.5px" } }, bot.name),
              Pill({ tone: bot.status === "live" ? "up" : "neutral", dot: bot.status === "live", style: { fontSize: "11px" }, children: bot.status === "live" ? "Live" : "Paused" }),
            ]),
            el("div", { style: { fontSize: "13px", color: "var(--ink-faint)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: "2px" } },
              `${bot.asset} · ${asset ? asset.name : ""} · ${bot.risk} risk`),
          ]),
        ]),
        el("div", { style: { justifySelf: "center" } }, Sparkline({ data: bot.curve.slice(-40), up, w: 108, h: 34 })),
        el("div", { style: { textAlign: "right" } }, [
          el("div", { class: "tnum", style: { fontWeight: "700", fontSize: "17px", color: up ? "var(--up)" : "var(--down)" } }, fmt.pct(bot.pnl)),
          el("div", { class: "tnum", style: { fontSize: "12.5px", color: "var(--ink-faint)" } }, fmt.usd(bot.equity)),
        ]),
        el("div", { style: { justifySelf: "end", color: "var(--ink-faint)" } }, Icon({ name: "chevR", size: 20 })),
      ]),
    });
  }

  function Dashboard({ go, bots, openBot }) {
    const totalEquity = bots.reduce((s, b) => s + b.equity, 0);
    const totalCapital = bots.reduce((s, b) => s + b.capital, 0);
    const pnlUsd = totalEquity - totalCapital;
    const pnlPct = (pnlUsd / totalCapital) * 100;
    const live = bots.filter((b) => b.status === "live").length;
    const avgWin = Math.round(bots.reduce((s, b) => s + b.winRate, 0) / bots.length);
    const portCurve = TLData.series(7, 90, 0.0014, 0.012, totalCapital);

    return el("div", { style: { animation: "fadeIn .35s ease" } }, [
      // hero
      el("div", { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "24px", marginBottom: "var(--gap)", flexWrap: "wrap" } }, [
        el("div", {}, [
          el("div", { style: { fontSize: "13.5px", color: "var(--ink-faint)", fontWeight: "600" } }, "Good afternoon, Jordan"),
          el("h1", { style: { margin: "4px 0 0", fontSize: "32px", fontWeight: "750", letterSpacing: "-0.025em", whiteSpace: "nowrap" } }, "Your portfolio"),
        ]),
        Btn({ variant: "primary", size: "lg", icon: "sparkle", onClick: () => go("create"), children: "Create a bot" }),
      ]),

      // stat row
      el("div", { style: { display: "flex", gap: "var(--gap)", marginBottom: "var(--gap)", flexWrap: "wrap" } }, [
        StatTile({ label: "Total equity", value: fmt.usd(totalEquity), sub: `across ${bots.length} bots`, spark: portCurve.slice(-30), sparkUp: true }),
        StatTile({ label: "All-time P&L", value: fmt.pct(pnlPct), tone: pnlPct >= 0 ? "up" : "down", sub: fmt.usd(pnlUsd) }),
        StatTile({ label: "Active bots", value: `${live}`, sub: `${bots.length - live} paused` }),
        StatTile({ label: "Avg win rate", value: `${avgWin}%`, sub: "last 30 days" }),
      ]),

      el("div", { style: { display: "grid", gridTemplateColumns: "1fr 320px", gap: "var(--gap)", alignItems: "start" } }, [
        // fleet
        el("div", {}, [
          el("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" } }, [
            el("h2", { style: { margin: "0", fontSize: "18px", fontWeight: "700", whiteSpace: "nowrap" } }, "Your bots"),
            el("span", { style: { fontSize: "13px", color: "var(--ink-faint)" } }, `${bots.length} total`),
          ]),
          el("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            bots.map((b) => BotRow({ bot: b, onOpen: openBot }))),
        ]),

        // side: regime + create nudge
        el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)" } }, [
          Card({
            style: { background: "linear-gradient(165deg, var(--accent-soft), var(--surface) 70%)", borderColor: "var(--accent-line)" },
            children: [
              Eyebrow({ icon: "wave", children: "Market read" }),
              el("div", { style: { fontSize: "19px", fontWeight: "700", marginTop: "12px" } }, TLData.REGIME.label),
              el("p", { style: { fontSize: "13.5px", color: "var(--ink-soft)", lineHeight: "1.55", margin: "8px 0 14px" } }, TLData.REGIME.note),
              el("div", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                Pill({ tone: "accent", children: "Favors mean-reversion" }),
                el("span", { class: "tnum", style: { fontSize: "12.5px", color: "var(--ink-faint)" } }, `${Math.round(TLData.REGIME.confidence * 100)}% confidence`),
              ]),
            ],
          }),

          Card({
            children: [
              Eyebrow({ icon: "sparkle", children: "No jargon needed" }),
              el("p", { style: { fontSize: "14.5px", lineHeight: "1.55", margin: "12px 0 16px", color: "var(--ink)" } }, [
                'Just describe what you want in plain English — ',
                el("em", { style: { color: "var(--ink-soft)" } }, '"a bot that does well right now with moderate risk"'),
                ' — and TradeLab builds the strategy.',
              ]),
              Btn({ variant: "soft", full: true, iconR: "arrowR", onClick: () => go("create"), children: "Describe a bot" }),
            ],
          }),
        ]),
      ]),
    ]);
  }

  window.TLScreens = window.TLScreens || {};
  window.TLScreens.Dashboard = Dashboard;
})();
