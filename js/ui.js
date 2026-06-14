/* ============================================================
   TradeLab — shared UI: DOM helpers, icons, buttons, badges,
   cards, formatting
   ============================================================ */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  // ---- generic element builder ----
  // el(tag, attrs, children) — attrs.style may be an object; attrs.on* are
  // event handlers; everything else is set via setAttribute (or as a
  // property for a few special cases).
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    applyAttrs(node, attrs);
    appendChildren(node, children);
    return node;
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    applyAttrs(node, attrs);
    appendChildren(node, children);
    return node;
  }

  function applyAttrs(node, attrs) {
    if (!attrs) return;
    Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v == null) return;
      if (k === "style" && typeof v === "object") {
        Object.assign(node.style, v);
      } else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === "class" || k === "className") {
        node.setAttribute("class", v);
      } else if (k === "value" && "value" in node) {
        node.value = v;
      } else if (k === "html") {
        node.innerHTML = v;
      } else {
        node.setAttribute(k, v);
      }
    });
  }

  function appendChildren(node, children) {
    if (children == null) return;
    const arr = Array.isArray(children) ? children : [children];
    arr.forEach((c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) { appendChildren(node, c); return; }
      node.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    });
  }

  // ---- Icon set: simple stroked geometry ----
  const ICONS = {
    grid:   "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    spark:  "M3 17l5-6 4 3 5-8 4 5",
    plus:   "M12 5v14M5 12h14",
    pulse:  "M3 12h4l2 6 4-14 2 8h6",
    bot:    "M12 3v3M7 9h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM9 14h.01M15 14h.01",
    flask:  "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
    arrowR: "M5 12h14M13 6l6 6-6 6",
    arrowUR:"M7 17L17 7M9 7h8v8",
    check:  "M5 12l5 5L20 6",
    chevD:  "M6 9l6 6 6-6",
    chevR:  "M9 6l6 6-6 6",
    edit:   "M4 20h4L19 9a2 2 0 0 0-3-3L5 17v3z",
    play:   "M7 5v14l11-7z",
    pause:  "M8 5v14M16 5v14",
    bell:   "M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 21h4",
    cog:    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
    sliders:"M4 8h10M18 8h2M4 16h2M10 16h10M14 5v6M8 13v6",
    search: "M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-4.5-4.5",
    dollar: "M12 3v18M16 7c0-2-2-3-4-3s-4 1-4 3 2 3 4 3 4 1 4 3-2 3-4 3-4-1-4-3",
    bolt:   "M13 3L4 14h6l-1 7 9-11h-6z",
    target: "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 12h.01",
    clock:  "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2",
    wave:   "M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0",
    layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
    sparkle:"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z",
  };

  function Icon(opts) {
    opts = opts || {};
    const name = opts.name, size = opts.size || 18, stroke = opts.stroke || 1.7;
    const filled = opts.fill || name === "play";
    const svg = svgEl("svg", {
      width: size, height: size, viewBox: "0 0 24 24",
      fill: filled ? "currentColor" : "none",
      stroke: filled ? "none" : "currentColor",
      "stroke-width": stroke, "stroke-linecap": "round", "stroke-linejoin": "round",
      style: Object.assign({ flexShrink: "0" }, opts.style || {}),
    });
    svg.appendChild(svgEl("path", { d: ICONS[name] || ICONS.grid }));
    return svg;
  }

  // ---- Button ----
  function Btn(opts) {
    opts = opts || {};
    const variant = opts.variant || "primary";
    const size = opts.size || "md";
    const sizes = {
      sm: { padding: "7px 12px", fontSize: "13px", gap: "6px" },
      md: { padding: "10px 16px", fontSize: "14px", gap: "8px" },
      lg: { padding: "13px 22px", fontSize: "15px", gap: "9px" },
    };
    const variants = {
      primary: { background: "var(--accent)", color: "var(--on-accent)", border: "1px solid transparent", boxShadow: "var(--sh-1)" },
      soft:    { background: "var(--accent-soft)", color: "var(--accent-ink)", border: "1px solid var(--accent-line)" },
      ghost:   { background: "transparent", color: "var(--ink-soft)", border: "1px solid var(--line)" },
      quiet:   { background: "transparent", color: "var(--ink-soft)", border: "1px solid transparent" },
      dark:    { background: "var(--ink)", color: "var(--bg)", border: "1px solid transparent" },
    };
    const disabled = !!opts.disabled;
    const btn = el("button", {
      disabled: disabled ? "disabled" : null,
      onClick: opts.onClick,
      style: Object.assign({
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontWeight: "600", borderRadius: "var(--r-sm)", whiteSpace: "nowrap",
        width: opts.full ? "100%" : "auto",
        opacity: disabled ? "0.45" : "1",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "transform .12s, filter .15s, box-shadow .15s, background .15s",
      }, sizes[size], variants[variant], opts.style || {}),
    });
    if (!disabled) {
      btn.addEventListener("mouseenter", () => {
        btn.style.transform = "translateY(-1px)";
        btn.style.filter = "brightness(1.04)";
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "none";
        btn.style.filter = "none";
      });
    }
    const iconSize = size === "lg" ? 18 : 16;
    if (opts.icon) btn.appendChild(Icon({ name: opts.icon, size: iconSize }));
    appendChildren(btn, opts.children);
    if (opts.iconR) btn.appendChild(Icon({ name: opts.iconR, size: iconSize }));
    return btn;
  }

  // ---- Status pill ----
  function Pill(opts) {
    opts = opts || {};
    const tone = opts.tone || "neutral";
    const tones = {
      neutral: { bg: "var(--surface-3)", fg: "var(--ink-soft)" },
      accent:  { bg: "var(--accent-soft)", fg: "var(--accent-ink)" },
      up:      { bg: "var(--up-soft)", fg: "var(--up)" },
      down:    { bg: "var(--down-soft)", fg: "var(--down)" },
      warn:    { bg: "var(--warn-soft)", fg: "var(--warn)" },
    };
    const t = tones[tone];
    const span = el("span", {
      style: Object.assign({
        display: "inline-flex", alignItems: "center", gap: "6px", padding: "3px 10px",
        borderRadius: "99px", background: t.bg, color: t.fg, fontSize: "12px", fontWeight: "600",
        lineHeight: "1.6",
      }, opts.style || {}),
    });
    if (opts.dot) {
      span.appendChild(el("span", {
        style: {
          width: "6px", height: "6px", borderRadius: "99px", background: t.fg,
          animation: tone === "up" ? "pulse 2s infinite" : "none",
        },
      }));
    }
    appendChildren(span, opts.children);
    return span;
  }

  // ---- Card ----
  function Card(opts) {
    opts = opts || {};
    const pad = opts.pad !== false;
    const hover = !!opts.hover;
    const div = el(opts.tag || "div", {
      class: opts.className,
      onClick: opts.onClick,
      style: Object.assign({
        background: "var(--surface)", border: "1px solid var(--line)",
        borderRadius: "var(--r-lg)", padding: pad ? "var(--pad)" : "0",
        boxShadow: "var(--sh-1)",
        transition: "box-shadow .18s, transform .18s, border-color .18s",
        cursor: opts.onClick ? "pointer" : "default",
      }, opts.style || {}),
    });
    if (hover) {
      div.addEventListener("mouseenter", () => {
        div.style.boxShadow = "var(--sh-2)";
        div.style.transform = "translateY(-2px)";
        div.style.borderColor = "var(--accent-line)";
      });
      div.addEventListener("mouseleave", () => {
        div.style.boxShadow = "var(--sh-1)";
        div.style.transform = "none";
        div.style.borderColor = "var(--line)";
      });
    }
    appendChildren(div, opts.children);
    return div;
  }

  // ---- value formatting ----
  const fmt = {
    usd: (n, d = 0) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }),
    pct: (n, d = 1) => (n >= 0 ? "+" : "") + n.toFixed(d) + "%",
    num: (n, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }),
    time: (t) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
  };

  // ---- section label ----
  function Eyebrow(opts) {
    opts = opts || {};
    const div = el("div", {
      style: Object.assign({
        display: "flex", alignItems: "center", gap: "7px", color: "var(--ink-faint)",
        fontSize: "11.5px", fontWeight: "700", letterSpacing: "0.08em", textTransform: "uppercase",
        whiteSpace: "nowrap",
      }, opts.style || {}),
    });
    if (opts.icon) div.appendChild(Icon({ name: opts.icon, size: 14 }));
    appendChildren(div, opts.children);
    return div;
  }

  window.TLUI = { el, svgEl, Icon, ICONS, Btn, Pill, Card, fmt, Eyebrow };
})();
