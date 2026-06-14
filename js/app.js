/* ============================================================
   TradeLab — app shell, navigation, state
   ============================================================ */
(function () {
  "use strict";

  const { el, Icon, Pill } = window.TLUI;
  const { Dashboard, Create, Simulate, Monitor } = window.TLScreens;

  const iconBtnStyle = { width: "38px", height: "38px", borderRadius: "99px", border: "1px solid var(--line)", background: "var(--surface)", color: "var(--ink-soft)", display: "grid", placeItems: "center", cursor: "pointer" };

  function NavItem({ icon, label, active, onClick, badge }) {
    const btn = el("button", {
      onClick,
      style: {
        display: "flex", alignItems: "center", gap: "12px", width: "100%", textAlign: "left",
        padding: "10px 12px", borderRadius: "var(--r-sm)", border: "none", fontSize: "14.5px", fontWeight: "600",
        background: active ? "var(--accent-soft)" : "transparent",
        color: active ? "var(--accent-ink)" : "var(--ink-soft)", transition: "all .15s",
      },
    }, [
      Icon({ name: icon, size: 19 }),
      el("span", { style: { flex: "1" } }, label),
      badge != null ? el("span", { class: "tnum", style: { fontSize: "11.5px", fontWeight: "700", background: active ? "var(--accent)" : "var(--surface-3)", color: active ? "var(--on-accent)" : "var(--ink-faint)", padding: "1px 7px", borderRadius: "99px" } }, String(badge)) : null,
    ]);
    if (!active) {
      btn.addEventListener("mouseenter", () => { btn.style.background = "var(--surface-2)"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; });
    }
    return btn;
  }

  function App(root) {
    const state = {
      screen: "dashboard",
      bots: TLData.BOTS.map((b) => ({ ...b })),
      activeBot: null,
      draft: null,
    };

    let currentContent = null;

    const main = el("div", { style: { flex: "1", minWidth: "0", display: "flex", flexDirection: "column" } });
    const content = el("div", { style: { padding: "30px 36px 64px", maxWidth: "1180px", width: "100%", margin: "0 auto" } });
    const livePill = el("span");

    function go(screen) {
      state.screen = screen;
      window.scrollTo({ top: 0 });
      renderAll();
    }
    function openBot(b) { state.activeBot = b; go("monitor"); }
    function onSimulate(strat) { state.draft = strat; go("simulate"); }
    function onDeploy(strat, mode) {
      const nb = {
        id: "b" + (state.bots.length + 1), name: strat.name, asset: strat.asset,
        status: mode === "paper" ? "paused" : "live",
        summary: strat.def.plain, pnl: 0, pnl7d: 0, capital: strat.capital, equity: strat.capital,
        winRate: { low: 70, moderate: 62, high: 49 }[strat.risk], trades: 0, risk: strat.risk,
        seed: strat.asset.charCodeAt(0) + 30, drift: 0.0012, vol: 0.02,
      };
      nb.curve = TLData.series(nb.seed, 120, nb.drift, nb.vol, nb.capital);
      state.bots = [nb, ...state.bots];
      state.activeBot = nb;
      go("monitor");
    }
    function onToggle(b) {
      state.bots = state.bots.map((x) => x.id === b.id ? { ...x, status: x.status === "live" ? "paused" : "live" } : x);
      if (state.activeBot && state.activeBot.id === b.id) {
        state.activeBot = { ...state.activeBot, status: state.activeBot.status === "live" ? "paused" : "live" };
      }
      renderAll();
    }

    // ---- rail ----
    const navMainItems = el("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } });
    const aside = el("aside", {
      style: {
        width: "var(--rail)", flexShrink: "0", borderRight: "1px solid var(--line)",
        background: "var(--surface)", padding: "22px 16px", display: "flex", flexDirection: "column",
        gap: "6px", position: "sticky", top: "0", height: "100vh",
      },
    }, [
      el("div", { style: { display: "flex", alignItems: "center", gap: "10px", padding: "4px 10px 18px" } }, [
        el("div", { style: { width: "32px", height: "32px", borderRadius: "9px", background: "var(--accent)", color: "var(--on-accent)", display: "grid", placeItems: "center" } },
          Icon({ name: "spark", size: 19, stroke: 2.2 })),
        el("span", { style: { fontWeight: "750", fontSize: "18px", letterSpacing: "-0.02em" } }, "TradeLab"),
      ]),
      navMainItems,
      el("div", { style: { flex: "1" } }),
      el("div", { style: { display: "flex", alignItems: "center", gap: "11px", padding: "10px 10px", borderTop: "1px solid var(--line)", marginTop: "8px" } }, [
        el("div", { style: { width: "34px", height: "34px", borderRadius: "99px", background: "var(--ink)", color: "var(--bg)", display: "grid", placeItems: "center", fontWeight: "700", fontSize: "14px" } }, "J"),
        el("div", { style: { flex: "1", minWidth: "0" } }, [
          el("div", { style: { fontSize: "13.5px", fontWeight: "650", lineHeight: "1.2" } }, "Jordan Reyes"),
          el("div", { style: { fontSize: "12px", color: "var(--ink-faint)" } }, "Paper + Live"),
        ]),
      ]),
    ]);

    // ---- topbar ----
    const header = el("header", {
      style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 36px", borderBottom: "1px solid var(--line)", position: "sticky", top: "0", background: "var(--bg)", zIndex: "5" },
    }, [
      el("div", { style: { display: "flex", alignItems: "center", gap: "10px", color: "var(--ink-faint)", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "99px", padding: "8px 14px", width: "320px", maxWidth: "40vw" } }, [
        Icon({ name: "search", size: 16 }),
        el("span", { style: { fontSize: "13.5px", whiteSpace: "nowrap" } }, "Search bots, assets…"),
      ]),
      el("div", { style: { display: "flex", alignItems: "center", gap: "14px" } }, [
        livePill,
        el("button", { style: iconBtnStyle }, Icon({ name: "bell", size: 18 })),
      ]),
    ]);

    main.appendChild(header);
    main.appendChild(content);

    function renderNav() {
      navMainItems.innerHTML = "";
      const navMain = state.screen === "monitor" ? "dashboard" : state.screen;
      navMainItems.appendChild(NavItem({ icon: "grid", label: "Dashboard", active: navMain === "dashboard", onClick: () => go("dashboard") }));
      navMainItems.appendChild(NavItem({ icon: "sparkle", label: "Create a bot", active: navMain === "create", onClick: () => go("create") }));
      navMainItems.appendChild(NavItem({ icon: "bot", label: "My bots", active: false, onClick: () => go("dashboard"), badge: state.bots.length }));
      navMainItems.appendChild(el("div", { style: { height: "1px", background: "var(--line)", margin: "12px 8px" } }));
      navMainItems.appendChild(NavItem({ icon: "pulse", label: "Activity", onClick: () => go("dashboard") }));
      navMainItems.appendChild(NavItem({ icon: "cog", label: "Settings", onClick: () => go("dashboard") }));
    }

    function renderTopbar() {
      livePill.innerHTML = "";
      const liveCount = state.bots.filter((b) => b.status === "live").length;
      livePill.appendChild(Pill({ tone: "up", dot: true, children: `${liveCount} live` }));
    }

    function renderContent() {
      if (currentContent && currentContent.__cleanup) currentContent.__cleanup();
      content.innerHTML = "";
      let node = null;
      if (state.screen === "dashboard") node = Dashboard({ go, bots: state.bots, openBot });
      else if (state.screen === "create") node = Create({ go, onSimulate });
      else if (state.screen === "simulate" && state.draft) node = Simulate({ strat: state.draft, go, onDeploy });
      else if (state.screen === "monitor" && state.activeBot) node = Monitor({ bot: state.activeBot, go, onToggle });
      currentContent = node;
      if (node) content.appendChild(node);
    }

    function renderAll() {
      renderNav();
      renderTopbar();
      renderContent();
    }

    renderAll();

    root.appendChild(el("div", { style: { display: "flex", minHeight: "100%" } }, [aside, main]));
  }

  window.TLApp = { App };
})();
