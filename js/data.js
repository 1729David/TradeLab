/* ============================================================
   TradeLab — mock data + the "intent → strategy" interpreter
   ============================================================ */
(function () {
  "use strict";

  // ---- deterministic pseudo-random so charts are stable across renders ----
  function seeded(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // ---- generate an equity / price series ----
  function series(seed, n, drift, vol, start) {
    const rnd = seeded(seed);
    const out = [];
    let v = start;
    for (let i = 0; i < n; i++) {
      const shock = (rnd() - 0.5) * vol;
      v = v * (1 + drift + shock);
      out.push(v);
    }
    return out;
  }

  // ---- assets the user can pick from ----
  const ASSETS = [
    { sym: "BTC",  name: "Bitcoin",    klass: "Crypto", price: 71240.5, chg: 2.41 },
    { sym: "ETH",  name: "Ethereum",   klass: "Crypto", price: 3884.2,  chg: 1.18 },
    { sym: "SOL",  name: "Solana",     klass: "Crypto", price: 168.9,   chg: -3.22 },
    { sym: "NVDA", name: "NVIDIA",     klass: "Equity", price: 1284.6,  chg: 0.84 },
    { sym: "AAPL", name: "Apple",      klass: "Equity", price: 214.3,   chg: -0.46 },
    { sym: "SPY",  name: "S&P 500 ETF",klass: "Equity", price: 598.7,   chg: 0.31 },
  ];

  // ---- the running fleet of bots ----
  const BOTS = [
    {
      id: "b1", name: "Steady Climber", asset: "BTC", status: "live",
      summary: "Buys dips in a confirmed uptrend, trims into strength. Moderate risk.",
      pnl: 14.8, pnl7d: 3.2, capital: 12000, equity: 13776, winRate: 64, trades: 47,
      risk: "moderate", seed: 41, drift: 0.0016, vol: 0.022,
    },
    {
      id: "b2", name: "Range Rebound", asset: "ETH", status: "live",
      summary: "Fades extremes inside a sideways range. Low risk, frequent small wins.",
      pnl: 6.1, pnl7d: 1.1, capital: 8000, equity: 8488, winRate: 71, trades: 92,
      risk: "low", seed: 12, drift: 0.0008, vol: 0.014,
    },
    {
      id: "b3", name: "Momentum Rider", asset: "SOL", status: "paused",
      summary: "Rides strong breakouts with a trailing stop. Higher risk, fewer trades.",
      pnl: -2.4, pnl7d: -2.4, capital: 6000, equity: 5856, winRate: 48, trades: 21,
      risk: "high", seed: 88, drift: -0.0004, vol: 0.036,
    },
  ];

  // attach an equity curve to each bot
  BOTS.forEach((b) => { b.curve = series(b.seed, 120, b.drift, b.vol, b.capital); });

  // recent trade tape for a bot
  function trades(seed, asset, n) {
    const rnd = seeded(seed + 7);
    const out = [];
    let t = Date.now();
    for (let i = 0; i < n; i++) {
      t -= (1 + Math.floor(rnd() * 9)) * 3600 * 1000;
      const side = rnd() > 0.5 ? "buy" : "sell";
      const win = rnd() > 0.38;
      out.push({
        time: t,
        side,
        asset,
        qty: +(rnd() * 0.4 + 0.02).toFixed(3),
        price: +(100 + rnd() * 900).toFixed(2),
        pnl: side === "sell" ? +((win ? 1 : -1) * rnd() * 320).toFixed(2) : null,
      });
    }
    return out;
  }

  // ================================================================
  //  INTENT → STRATEGY interpreter
  //  Turns a plain-English description + control nudges into a
  //  concrete, explainable strategy. This is the heart of TradeLab.
  // ================================================================

  // keyword → signal weighting
  const LEX = [
    { re: /(safe|low risk|cautious|careful|conserv|protect|steady|stable)/i, risk: -2 },
    { re: /(aggressive|risky|high risk|bold|big|maximi[sz]e|moonshot|yolo)/i, risk: +2 },
    { re: /(moderate|balanced|reasonable|sensible)/i, risk: 0 },
    { re: /(quick|short term|day|scalp|fast|intraday)/i, horizon: -2 },
    { re: /(long term|hold|patient|months|swing|position)/i, horizon: +2 },
    { re: /(dip|pullback|oversold|bottom|cheap)/i, style: "mean-reversion" },
    { re: /(breakout|momentum|trend|run|strength|surge)/i, style: "momentum" },
    { re: /(range|sideways|choppy|bounce|rebound)/i, style: "range" },
    { re: /(current market|right now|today|present|this market)/i, adaptive: true },
    { re: /(bitcoin|btc)/i, asset: "BTC" },
    { re: /(ethereum|eth)/i, asset: "ETH" },
    { re: /(solana|sol)/i, asset: "SOL" },
    { re: /(nvidia|nvda)/i, asset: "NVDA" },
    { re: /(apple|aapl)/i, asset: "AAPL" },
    { re: /(s&p|spy|index|market etf)/i, asset: "SPY" },
  ];

  const RISK_PROFILE = {
    low:      { label: "Low",      maxDraw: 8,  posSize: 25, stop: 4,  target: 8,  lev: 1,   color: "up" },
    moderate: { label: "Moderate", maxDraw: 16, posSize: 50, stop: 7,  target: 16, lev: 1,   color: "warn" },
    high:     { label: "High",     maxDraw: 28, posSize: 80, stop: 12, target: 32, lev: 2,   color: "down" },
  };

  // The "current market regime" the AI claims to detect — drives the
  // adaptive recommendation when a user says "perform well right now".
  const REGIME = {
    label: "Choppy uptrend",
    note: "Higher-highs on the daily, but elevated intraday volatility (BTC 30d vol 52%).",
    favors: "mean-reversion",
    confidence: 0.72,
  };

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function interpret(text, nudges) {
    text = text || "";
    let riskScore = 0, horizonScore = 0;
    let style = null, asset = null, adaptive = false;
    const hits = [];

    LEX.forEach((l) => {
      if (l.re.test(text)) {
        if (l.risk !== undefined) riskScore += l.risk;
        if (l.horizon !== undefined) horizonScore += l.horizon;
        if (l.style) style = l.style;
        if (l.asset) asset = l.asset;
        if (l.adaptive) adaptive = true;
        hits.push(l.re.source.split("|")[0].replace(/[()\\]/g, ""));
      }
    });

    // control nudges override / seed the read
    if (nudges) {
      if (nudges.risk === "low") riskScore -= 2;
      if (nudges.risk === "high") riskScore += 2;
      if (nudges.horizon != null) horizonScore += (nudges.horizon - 2);
      if (nudges.asset) asset = nudges.asset;
    }

    const risk = riskScore <= -1 ? "low" : riskScore >= 1 ? "high" : "moderate";
    const horizon = horizonScore <= -1 ? "Intraday — hours"
                  : horizonScore >= 1 ? "Swing — weeks"
                  : "Short — days";

    // adaptive: let the detected regime choose the style
    if (adaptive && !style) style = REGIME.favors;
    if (!style) style = risk === "high" ? "momentum" : "mean-reversion";
    if (!asset) asset = "BTC";

    const prof = RISK_PROFILE[risk];

    const STYLE_DEF = {
      "mean-reversion": {
        name: "Mean Reversion",
        plain: "Buy when price drops below its recent average and looks oversold, then sell as it snaps back toward fair value.",
        entries: [
          { ind: "RSI (14)", cond: `below ${risk === "high" ? 35 : 30}`, why: "flags an oversold dip" },
          { ind: "Bollinger Band", cond: "price below lower band", why: "stretched away from the mean" },
          { ind: "Trend filter (EMA 200)", cond: "price above EMA 200", why: "only buy dips in an uptrend" },
        ],
        exits: [
          { ind: "Mean target", cond: "price returns to 20-EMA", why: "take the snap-back" },
          { ind: "Stop loss", cond: `-${prof.stop}% from entry`, why: "cap a failed bounce" },
        ],
      },
      momentum: {
        name: "Momentum Breakout",
        plain: "Wait for price to break above a recent high on strong volume, ride the run, and trail a stop behind it.",
        entries: [
          { ind: "Breakout", cond: "close above 20-day high", why: "confirms a new leg up" },
          { ind: "Volume", cond: "> 1.5× 20-day average", why: "real conviction behind the move" },
          { ind: "MACD", cond: "histogram rising", why: "momentum accelerating" },
        ],
        exits: [
          { ind: "Trailing stop", cond: `${prof.stop}% below high`, why: "lock in the trend's gains" },
          { ind: "Target", cond: `+${prof.target}%`, why: "bank an outsized winner" },
        ],
      },
      range: {
        name: "Range Rebound",
        plain: "Inside a sideways range, buy near the floor and sell near the ceiling — small, repeatable wins.",
        entries: [
          { ind: "Support", cond: "price near range low", why: "buy the floor" },
          { ind: "Stochastic", cond: "%K below 20", why: "oversold within the range" },
        ],
        exits: [
          { ind: "Resistance", cond: "price near range high", why: "sell the ceiling" },
          { ind: "Stop loss", cond: `-${prof.stop}% (range breaks)`, why: "exit if the range fails" },
        ],
      },
    };

    const def = STYLE_DEF[style];

    // a believable expected-performance read, scaled by risk
    const exp = {
      low:      { ret: "6–12%",  draw: "4–8%",   sharpe: "1.6", freq: "High",     win: "68–74%" },
      moderate: { ret: "14–24%", draw: "10–16%", sharpe: "1.3", freq: "Medium",   win: "58–66%" },
      high:     { ret: "30–55%", draw: "20–30%", sharpe: "0.9", freq: "Low",      win: "44–52%" },
    }[risk];

    return {
      asset, risk, horizon, style,
      profile: prof,
      def,
      adaptive,
      regime: REGIME,
      hits,
      expected: exp,
      name: suggestName(style, risk),
      capital: (nudges && nudges.capital) || 10000,
    };
  }

  function suggestName(style, risk) {
    const a = { low: "Steady", moderate: "Balanced", high: "Bold" }[risk];
    const b = { "mean-reversion": "Dip Catcher", momentum: "Trend Rider", range: "Range Bouncer" }[style];
    return `${a} ${b}`;
  }

  const EXAMPLES = [
    "Create a bot that performs well in the current market with moderate risk.",
    "I want something safe that trades Bitcoin and protects my capital.",
    "Be aggressive — chase breakouts on Solana for the biggest gains.",
    "Slow and steady. Buy the dips on the S&P and hold for weeks.",
  ];

  window.TLData = {
    ASSETS, BOTS, REGIME, RISK_PROFILE, EXAMPLES,
    series, trades, interpret, seeded, clamp,
  };
})();
