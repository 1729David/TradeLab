/* ============================================================
   TradeLab — Create flow
   Left: describe in plain English + optional nudges.
   Right: live interpretation that updates as you type/nudge.
   ============================================================ */
(function () {
  "use strict";

  const { el, Icon, Btn, Pill, Card, Eyebrow, fmt } = window.TLUI;

  const lbl = { display: "block", fontSize: "13px", fontWeight: "600", color: "var(--ink-soft)", marginBottom: "8px" };
  const miniK = { fontSize: "11.5px", color: "var(--ink-faint)", fontWeight: "600" };
  const miniV = { fontSize: "14px", fontWeight: "700", marginTop: "2px" };

  function Segmented({ value, options, onChange }) {
    const wrap = el("div", { style: { display: "flex", background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", padding: "3px", gap: "3px" } });
    options.forEach((o) => {
      const on = o.value === value;
      const btn = el("button", {
        style: {
          flex: "1", border: "none", borderRadius: "6px", padding: "8px 6px", fontSize: "13px", fontWeight: "600",
          background: on ? "var(--surface)" : "transparent", color: on ? "var(--ink)" : "var(--ink-faint)",
          boxShadow: on ? "var(--sh-1)" : "none", transition: "all .15s",
        },
        onClick: () => onChange(o.value),
      }, o.label);
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function RuleRow({ r, kind }) {
    const c = kind === "exit" ? "var(--down)" : "var(--up)";
    return el("div", { style: { display: "flex", gap: "12px", padding: "11px 0", borderBottom: "1px solid var(--line-soft)" } }, [
      el("div", { style: { width: "6px", height: "6px", borderRadius: "99px", background: c, marginTop: "7px", flexShrink: "0" } }),
      el("div", { style: { flex: "1" } }, [
        el("div", { style: { fontSize: "13.5px" } }, [
          el("span", { style: { fontWeight: "650" } }, r.ind),
          el("span", { style: { color: "var(--ink-soft)" } }, ` — ${r.cond}`),
        ]),
        el("div", { style: { fontSize: "12.5px", color: "var(--ink-faint)", marginTop: "2px" } }, r.why),
      ]),
    ]);
  }

  function ExpRead({ exp }) {
    const items = [
      { k: "Expected return", v: exp.ret, icon: "spark" },
      { k: "Max drawdown", v: exp.draw, icon: "shield" },
      { k: "Win rate", v: exp.win, icon: "target" },
      { k: "Trade frequency", v: exp.freq, icon: "pulse" },
    ];
    return el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
      items.map((it) => el("div", { style: { background: "var(--surface-2)", borderRadius: "var(--r-sm)", padding: "12px 14px", border: "1px solid var(--line-soft)" } }, [
        el("div", { style: { display: "flex", alignItems: "center", gap: "7px", color: "var(--ink-faint)", fontSize: "12px" } }, [Icon({ name: it.icon, size: 14 }), " " + it.k]),
        el("div", { class: "tnum", style: { fontWeight: "700", fontSize: "16px", marginTop: "5px" } }, it.v),
      ]))
    );
  }

  function Spinner() {
    return el("span", { style: { display: "inline-flex", alignItems: "center", gap: "9px" } }, [
      el("span", { style: { width: "16px", height: "16px", borderRadius: "99px", border: "2px solid var(--on-accent)", borderTopColor: "transparent", animation: "spin .7s linear infinite" } }),
      "Running backtest…",
    ]);
  }

  function Create({ go, onSimulate }) {
    const state = {
      text: "", risk: "auto", horizon: 2, asset: "auto", capital: 10000,
      showWork: false, thinking: false, name: "",
    };

    const root = el("div", { style: { animation: "fadeIn .35s ease" } });

    const backBtn = el("button", {
      style: { display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--ink-faint)", fontSize: "13.5px", fontWeight: "600", padding: "0", marginBottom: "14px" },
      onClick: () => go("dashboard"),
    }, [Icon({ name: "arrowR", size: 15, style: { transform: "rotate(180deg)" } }), " Dashboard"]);

    const title = el("h1", { style: { margin: "0 0 4px", fontSize: "30px", fontWeight: "750", letterSpacing: "-0.025em" } }, "Describe your bot");
    const subtitle = el("p", { style: { margin: "0 0 26px", fontSize: "15.5px", color: "var(--ink-soft)", maxWidth: "560px" } },
      "Tell TradeLab what you want in plain words. No indicators or thresholds required — it figures out the strategy and shows you exactly how.");

    // ---------- LEFT: input ----------
    const textarea = el("textarea", {
      placeholder: "e.g. Create a bot that performs well in the current market with moderate risk.",
      rows: "3",
      style: { width: "100%", marginTop: "12px", border: "none", outline: "none", resize: "none", background: "transparent", color: "var(--ink)", fontSize: "18px", lineHeight: "1.45", fontWeight: "500", fontFamily: "var(--font-sans)" },
    });
    textarea.value = state.text;
    textarea.addEventListener("input", (e) => { state.text = e.target.value; renderRight(); });

    const examplesRow = el("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "14px", paddingTop: "14px", borderTop: "1px solid var(--line-soft)" } },
      TLData.EXAMPLES.map((ex) => {
        const b = el("button", {
          style: { textAlign: "left", background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: "99px", padding: "6px 12px", fontSize: "12.5px", color: "var(--ink-soft)", cursor: "pointer", transition: "all .15s", maxWidth: "100%" },
          onClick: () => { state.text = ex; textarea.value = ex; renderRight(); },
        }, ex.length > 46 ? ex.slice(0, 44) + "…" : ex);
        b.addEventListener("mouseenter", () => { b.style.borderColor = "var(--accent-line)"; b.style.color = "var(--accent-ink)"; });
        b.addEventListener("mouseleave", () => { b.style.borderColor = "var(--line)"; b.style.color = "var(--ink-soft)"; });
        return b;
      })
    );

    const wordsCard = Card({ children: [Eyebrow({ icon: "sparkle", children: "In your words" }), textarea, examplesRow] });

    // nudges
    const riskRow = el("div");
    const horizonRow = el("div");
    const assetRow = el("div");
    const capitalLabel = el("label", { style: lbl });
    const capitalSlider = el("input", { type: "range", min: "1000", max: "50000", step: "500", style: { width: "100%", accentColor: "var(--accent)" } });
    capitalSlider.value = state.capital;
    capitalSlider.addEventListener("input", (e) => { state.capital = +e.target.value; renderCapitalLabel(); renderRight(); });

    function renderCapitalLabel() {
      capitalLabel.innerHTML = "";
      capitalLabel.appendChild(document.createTextNode("Capital to allocate — "));
      capitalLabel.appendChild(el("span", { class: "tnum", style: { color: "var(--ink)" } }, fmt.usd(state.capital)));
    }

    function renderRiskRow() {
      riskRow.innerHTML = "";
      riskRow.appendChild(el("label", { style: lbl }, "Risk appetite"));
      riskRow.appendChild(Segmented({
        value: state.risk,
        options: [
          { value: "auto", label: "Auto" }, { value: "low", label: "Low" },
          { value: "moderate", label: "Moderate" }, { value: "high", label: "High" },
        ],
        onChange: (v) => { state.risk = v; renderRiskRow(); renderRight(); },
      }));
    }

    function renderHorizonRow() {
      horizonRow.innerHTML = "";
      horizonRow.appendChild(el("label", { style: lbl }, "Time horizon"));
      horizonRow.appendChild(Segmented({
        value: state.horizon,
        options: [
          { value: 0, label: "Intraday" }, { value: 2, label: "Days" }, { value: 4, label: "Weeks" },
        ],
        onChange: (v) => { state.horizon = v; renderHorizonRow(); renderRight(); },
      }));
    }

    function renderAssetRow() {
      assetRow.innerHTML = "";
      assetRow.appendChild(el("label", { style: lbl }, "Asset"));
      const chips = el("div", { style: { display: "flex", flexWrap: "wrap", gap: "7px" } });
      [{ sym: "auto", name: "Auto" }, ...TLData.ASSETS].forEach((a) => {
        const on = state.asset === a.sym;
        chips.appendChild(el("button", {
          style: {
            padding: "7px 12px", borderRadius: "var(--r-sm)", fontSize: "13px", fontWeight: "600",
            border: "1px solid " + (on ? "var(--accent)" : "var(--line)"),
            background: on ? "var(--accent-soft)" : "var(--surface-2)",
            color: on ? "var(--accent-ink)" : "var(--ink-soft)", transition: "all .15s",
          },
          onClick: () => { state.asset = a.sym; renderAssetRow(); renderRight(); },
        }, a.sym === "auto" ? "Auto" : a.sym));
      });
      assetRow.appendChild(chips);
    }

    renderRiskRow(); renderHorizonRow(); renderAssetRow(); renderCapitalLabel();

    const nudgeCard = Card({
      children: [
        Eyebrow({ icon: "sliders", children: "Or nudge it (optional)" }),
        el("div", { style: { display: "flex", flexDirection: "column", gap: "18px", marginTop: "16px" } }, [
          riskRow, horizonRow, assetRow,
          el("div", {}, [capitalLabel, capitalSlider]),
        ]),
      ],
    });

    const leftCol = el("div", { style: { display: "flex", flexDirection: "column", gap: "var(--gap)" } }, [wordsCard, nudgeCard]);

    // ---------- RIGHT: live interpretation ----------
    const rightCol = el("div", { style: { position: "sticky", top: "24px" } });

    function runSim(strat) {
      state.thinking = true;
      renderRight();
      setTimeout(() => { onSimulate({ ...strat, name: state.name || strat.name }); }, 1100);
    }

    function renderRight() {
      const nudges = {
        risk: state.risk === "auto" ? null : state.risk,
        horizon: state.horizon,
        asset: state.asset === "auto" ? null : state.asset,
        capital: state.capital,
      };
      const strat = TLData.interpret(state.text, nudges);
      const hasInput = state.text.trim().length > 0 || state.risk !== "auto" || state.asset !== "auto";
      const displayName = state.name || strat.name;

      rightCol.innerHTML = "";

      const header = el("div", {
        style: { padding: "18px 24px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--surface-2)" },
      }, [
        Eyebrow({ icon: "bot", style: { color: "var(--accent-ink)" }, children: "TradeLab's reading" }),
        hasInput ? Pill({ tone: "up", dot: true, children: "Interpreting live" }) : null,
      ]);

      let body;
      if (!hasInput) {
        body = el("div", { style: { padding: "56px 24px", textAlign: "center", color: "var(--ink-faint)" } }, [
          el("div", { style: { width: "56px", height: "56px", borderRadius: "16px", background: "var(--surface-2)", display: "grid", placeItems: "center", margin: "0 auto 16px" } },
            Icon({ name: "sparkle", size: 28, style: { color: "var(--accent)" } })),
          el("div", { style: { fontSize: "14.5px", maxWidth: "240px", margin: "0 auto", lineHeight: "1.5" } },
            "Start typing or pick a nudge — your strategy appears here, instantly."),
        ]);
      } else {
        const nameInput = el("input", {
          style: { fontSize: "22px", fontWeight: "750", letterSpacing: "-0.02em", border: "none", outline: "none", background: "transparent", color: "var(--ink)", width: "100%", fontFamily: "var(--font-sans)" },
        });
        nameInput.value = displayName;
        nameInput.addEventListener("input", (e) => { state.name = e.target.value; });

        const children = [
          nameInput,
          el("p", { style: { fontSize: "14.5px", color: "var(--ink-soft)", lineHeight: "1.55", margin: "8px 0 16px" } }, strat.def.plain),
          el("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" } }, [
            Pill({ tone: "accent", children: strat.asset }),
            Pill({ tone: strat.profile.color, children: `${strat.profile.label} risk` }),
            Pill({ children: strat.def.name }),
            Pill({ children: strat.horizon }),
          ]),
        ];

        if (strat.adaptive) {
          children.push(el("div", { style: { display: "flex", gap: "10px", background: "var(--accent-soft)", border: "1px solid var(--accent-line)", borderRadius: "var(--r-sm)", padding: "11px 14px", marginBottom: "18px" } }, [
            Icon({ name: "wave", size: 17, style: { color: "var(--accent-ink)", marginTop: "1px" } }),
            el("div", { style: { fontSize: "12.8px", color: "var(--accent-ink)", lineHeight: "1.5" } }, [
              "Adapted to the current market — ",
              el("strong", {}, strat.regime.label),
              `, which favors a ${strat.regime.favors.replace("-", " ")} approach.`,
            ]),
          ]));
        }

        children.push(Eyebrow({ style: { marginBottom: "10px" }, children: "Expected behavior" }));
        children.push(ExpRead({ exp: strat.expected }));

        const showWorkBtn = el("button", {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: "18px", padding: "12px 0", background: "none", border: "none", borderTop: "1px solid var(--line-soft)", color: "var(--ink)", fontSize: "14px", fontWeight: "650" },
          onClick: () => { state.showWork = !state.showWork; renderRight(); },
        }, [
          el("span", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [Icon({ name: "layers", size: 16, style: { color: "var(--accent)" } }), " Show the work"]),
          Icon({ name: "chevD", size: 18, style: { color: "var(--ink-faint)", transform: state.showWork ? "rotate(180deg)" : "none", transition: "transform .2s" } }),
        ]);
        children.push(showWorkBtn);

        if (state.showWork) {
          const workDiv = el("div", { style: { animation: "fadeUp .25s ease" } }, [
            el("div", { style: { fontSize: "12px", color: "var(--ink-faint)", marginBottom: "4px", marginTop: "4px" } },
              "These are the indicators TradeLab chose. Edit any of them after simulating."),
            Eyebrow({ icon: "check", style: { marginTop: "16px", marginBottom: "2px", color: "var(--up)" }, children: "Entry rules" }),
            ...strat.def.entries.map((r) => RuleRow({ r, kind: "entry" })),
            Eyebrow({ icon: "arrowUR", style: { marginTop: "16px", marginBottom: "2px", color: "var(--down)" }, children: "Exit rules" }),
            ...strat.def.exits.map((r) => RuleRow({ r, kind: "exit" })),
            el("div", { style: { display: "flex", gap: "16px", marginTop: "16px", flexWrap: "wrap" } }, [
              el("div", {}, [el("span", { style: miniK }, "Position size"), el("div", { class: "tnum", style: miniV }, `${strat.profile.posSize}% / trade`)]),
              el("div", {}, [el("span", { style: miniK }, "Stop loss"), el("div", { class: "tnum", style: miniV }, `-${strat.profile.stop}%`)]),
              el("div", {}, [el("span", { style: miniK }, "Max drawdown cap"), el("div", { class: "tnum", style: miniV }, `${strat.profile.maxDraw}%`)]),
            ]),
          ]);
          children.push(workDiv);
        }

        children.push(el("div", { style: { display: "flex", gap: "10px", marginTop: "22px" } }, [
          Btn({
            variant: "primary", full: true, size: "lg",
            icon: state.thinking ? null : "flask",
            disabled: state.thinking,
            onClick: () => runSim(strat),
            children: state.thinking ? Spinner() : "Simulate this strategy",
          }),
        ]));

        body = el("div", { style: { padding: "24px" } }, el("div", {}, children));
      }

      rightCol.appendChild(Card({
        pad: false, style: { overflow: "hidden", opacity: hasInput ? "1" : "0.96" },
        children: [header, body],
      }));
    }

    renderRight();

    root.appendChild(backBtn);
    root.appendChild(title);
    root.appendChild(subtitle);
    root.appendChild(el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--gap)", alignItems: "start" } }, [leftCol, rightCol]));

    return root;
  }

  window.TLScreens = window.TLScreens || {};
  window.TLScreens.Create = Create;
})();
