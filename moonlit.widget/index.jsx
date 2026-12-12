// moonlit – a little gothic "today" card for the Übersicht desktop.
// Black and white, crayon-doodle friends, lace edges, stars and moons.
// Data (calendar + weather) comes from run.sh next to this file. Settings: config.env.
// Click the date or a plan to open Calendar on that day, the weather to open Weather.
// "choose calendars" under the plans picks which calendars show (saved in the widget, survives restarts).

import { run } from "uebersicht";

export const refreshFrequency = 5 * 60 * 1000; // every 5 minutes (weather is cached 15 min)

export const command = `sh "$HOME/Library/Application Support/Übersicht/widgets/moonlit.widget/run.sh"`;

// Where the card starts. Drag it anywhere; it remembers the spot.
export const className = `
  top: 60px;
  left: 60px;
  width: 360px;
  user-select: none;
  --paper: #fbfaf7;
  --ink: #161616;
  --soft: rgba(22, 22, 22, 0.70);
  --mute: rgba(22, 22, 22, 0.46);
  --line: rgba(22, 22, 22, 0.16);
  --tint: rgba(22, 22, 22, 0.05);
  --deco: rgba(22, 22, 22, 0.16);
  --sticker: none;
  color: var(--ink);
  font-family: "Moonlit Hand", "Chalkboard SE", "Comic Sans MS", sans-serif;
  @media (prefers-color-scheme: dark) {
    --paper: #0e0e0f;
    --ink: #eeebe5;
    --soft: rgba(238, 235, 229, 0.74);
    --mute: rgba(238, 235, 229, 0.48);
    --line: rgba(238, 235, 229, 0.16);
    --tint: rgba(238, 235, 229, 0.06);
    --deco: rgba(238, 235, 229, 0.20);
    --sticker: drop-shadow(0 0 0.7px #eeebe5) drop-shadow(0 0 0.7px #eeebe5);
  }
`;

const BASE = "moonlit.widget";
const STYLE = `
@font-face { font-family: "Moonlit Hand"; src: url("${BASE}/fonts/Gaegu-Regular.ttf"); font-weight: 400; }
@font-face { font-family: "Moonlit Hand"; src: url("${BASE}/fonts/Gaegu-Bold.ttf"); font-weight: 700; }
@font-face { font-family: "Moonlit Gothic"; src: url("${BASE}/fonts/UnifrakturMaguntia-Book.ttf"); }
@keyframes mw-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
@keyframes mw-float { 0%,100% { transform: translateY(0) rotate(-2deg) } 50% { transform: translateY(-5px) rotate(2deg) } }
@keyframes mw-twinkle { 0%,100% { opacity: .25 } 50% { opacity: 1 } }
.mw-twinkle { animation: mw-twinkle 3.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.mw-friend { animation: mw-bob 3.6s ease-in-out infinite; }
.mw-friend.float { animation: mw-float 4.4s ease-in-out infinite; }
.mw-click { cursor: pointer; border-radius: 8px; transition: background .15s; }
.mw-click:hover { background: var(--tint); }
.mw-link { cursor: pointer; }
.mw-link:hover { color: var(--ink) !important; text-decoration: underline; text-underline-offset: 3px; }
`;

/* ---------- drag to move ----------
   Press and drag anywhere on the widget to move it; it stays where you drop it (saved in localStorage, survives restarts).
   A plain click still works: dragging only starts after the mouse has moved a few pixels. */
const POS_KEY = "widget-pos:moonlit";
const wrapperOf = (el) => el && el.parentElement; // Übersicht's wrapper div carries the className position
const placeAt = (w, x, y) => {
  const r = w.getBoundingClientRect();
  x = Math.round(Math.max(0, Math.min(x, window.innerWidth - Math.min(r.width, window.innerWidth))));
  y = Math.round(Math.max(0, Math.min(y, window.innerHeight - 40))); // keep the top of the widget on screen
  Object.assign(w.style, { left: x + "px", top: y + "px", right: "auto", bottom: "auto" });
  return [x, y];
};
const pinPos = (el) => {
  const w = wrapperOf(el);
  if (!w || w.dataset.pinned) return;
  w.dataset.pinned = "1";
  try { const p = JSON.parse(localStorage.getItem(POS_KEY)); if (p) placeAt(w, p[0], p[1]); } catch (e) {}
};
const startDrag = (e) => {
  if (e.button !== 0) return;
  const w = wrapperOf(e.currentTarget);
  if (!w) return;
  const r = w.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
  let moved = false, pos = null;
  const move = (ev) => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    ev.preventDefault();
    pos = placeAt(w, r.left + dx, r.top + dy);
  };
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    if (!moved) return;
    try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch (err) {}
    const swallow = (c) => { c.preventDefault(); c.stopPropagation(); };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
};

/* ---------- little words ---------- */
const LINES = [
  "stay soft, stay spooky",
  "the moon is keeping an eye on you",
  "drink some water, little bat",
  "you're doing better than you think",
  "tiny steps still count",
  "be gentle with yourself tonight",
  "wear black, be kind",
  "even the stars take naps",
  "you are someone's favourite person",
  "main character, slightly haunted",
  "rest counts as doing something",
  "collect small joys today",
  "cosy is a valid plan",
  "a little dark, a lot of heart",
];
const greeting = (h, name) => {
  const n = name ? ", " + name : "";
  if (h < 4) return `still awake${n}? little night owl`;
  if (h >= 22) return `sweet dreams soon${n}`;
  return (h < 11 ? "good morning" : h < 17 ? "good afternoon" : "good evening") + n;
};

/* ---------- moon phase ---------- */
const moonPhase = (d) => {
  const days = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (((days / 29.530588853) % 1) + 1) % 1; // 0 new, .5 full
};
const PHASES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
const phaseName = (p) => PHASES[Math.round(p * 8) % 8];
const Moon = ({ p, r = 11 }) => {
  const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, waxing = p < 0.5, crescent = k > 0;
  const lit = `M${r} 0 A${r} ${r} 0 0 ${waxing ? 1 : 0} ${r} ${2 * r} A${rx} ${r} 0 0 ${waxing === crescent ? 0 : 1} ${r} 0Z`;
  return (
    <svg width={2 * r + 2} height={2 * r + 2} viewBox={`-1 -1 ${2 * r + 2} ${2 * r + 2}`} style={{ verticalAlign: "middle" }}>
      <circle cx={r} cy={r} r={r} fill="var(--tint)" />
      <path d={lit} fill="var(--ink)" />
      <circle cx={r} cy={r} r={r} fill="none" stroke="var(--ink)" strokeWidth="1.4" filter="url(#mw-crayon)" />
    </svg>
  );
};

/* ---------- weather ---------- */
const WX = (c, day = 1) => {
  if (c === 0) return ["clear", day ? "☼" : "☾"];
  if (c <= 2) return [c === 1 ? "mostly clear" : "a few clouds", day ? "☼" : "☾"];
  if (c === 3) return ["grey skies", "☁"];
  if (c <= 48) return ["foggy", "≋"];
  if (c <= 57) return ["drizzle", "☂"];
  if (c <= 67) return ["rain", "☂"];
  if (c <= 77) return ["snow", "❄"];
  if (c <= 82) return ["showers", "☂"];
  if (c <= 86) return ["snow showers", "❄"];
  return ["thunder", "ϟ"];
};
const deg = (t) => (t === undefined || t === null ? "–" : Math.round(t) + "°");
const hm = (iso) => new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
const clip = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + "…" : s || "");

/* ---------- shared svg defs: crayon texture, lace ---------- */
const Defs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      <filter id="mw-crayon" x="-15%" y="-15%" width="130%" height="130%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="wob" />
        <feDisplacementMap in="SourceGraphic" in2="wob" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.8 1.3" result="mask" />
        <feComposite in="d" in2="mask" operator="in" />
      </filter>
      <pattern id="mw-lace" width="16" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 0 A8 8 0 0 0 16 0" fill="none" stroke="var(--ink)" strokeWidth="1.1" />
        <path d="M3 0 A5 5 0 0 0 13 0" fill="none" stroke="var(--ink)" strokeWidth="0.7" opacity="0.6" />
        <circle cx="8" cy="9.5" r="1" fill="var(--ink)" />
      </pattern>
    </defs>
  </svg>
);

const Lace = ({ flip }) => (
  <svg width="100%" height="12" style={{ display: "block", transform: flip ? "scaleY(-1)" : "none", opacity: 0.85 }}>
    <rect width="100%" height="12" fill="url(#mw-lace)" />
  </svg>
);

/* ---------- the night sky behind everything ---------- */
const star5 = (x, y, r) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
};
const sparkle = (x, y, r) =>
  `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`;
const SKY = [
  ["star", 22, 120, 6], ["spark", 318, 96, 5], ["dot", 300, 150, 1.4], ["moon", 300, 250, 9], ["spark", 30, 300, 4],
  ["star", 312, 360, 5], ["swirl", 24, 210, 7], ["dot", 46, 420, 1.3], ["spark", 290, 470, 6], ["star", 34, 520, 5],
  ["dot", 318, 560, 1.5], ["swirl", 312, 620, 6], ["spark", 20, 640, 5], ["moon", 40, 380, 7], ["dot", 170, 18, 1.2],
];
const Sky = () => (
  <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} preserveAspectRatio="none">
    <g stroke="var(--deco)" fill="none" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      {SKY.map(([t, x, y, r], i) => {
        const tw = { className: "mw-twinkle", style: { animationDelay: `${(i * 0.7) % 3.2}s` } };
        if (t === "star") return <polygon key={i} points={star5(x, y, r)} {...tw} />;
        if (t === "spark") return <path key={i} d={sparkle(x, y, r)} fill="var(--deco)" stroke="none" {...tw} />;
        if (t === "dot") return <circle key={i} cx={x} cy={y} r={r} fill="var(--deco)" stroke="none" {...tw} />;
        if (t === "moon") return <path key={i} d={`M${x} ${y - r} A${r} ${r} 0 1 0 ${x} ${y + r} A${r * 0.72} ${r * 0.8} 0 1 1 ${x} ${y - r}Z`} />;
        return <path key={i} d={`M${x} ${y} a2 2 0 1 1 3 1 a4 4 0 1 1 -6 -3 a6 6 0 1 1 ${r} 6`} />;
      })}
    </g>
  </svg>
);

/* ---------- the friends (original doodles) ----------
   White bodies, black crayon clothes, dot eyes, a hint of blush. */
const INK = "#161616", BODY = "#fbfaf7", BLUSH = "rgba(22,22,22,0.16)";
const line = { stroke: INK, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
const Face = ({ x, y, gap = 7, cheeks = 11 }) => (
  <g>
    <ellipse cx={x - gap} cy={y} rx="1.6" ry="2" fill={INK} />
    <ellipse cx={x + gap} cy={y} rx="1.6" ry="2" fill={INK} />
    <ellipse cx={x - cheeks} cy={y + 4.5} rx="3" ry="1.7" fill={BLUSH} />
    <ellipse cx={x + cheeks} cy={y + 4.5} rx="3" ry="1.7" fill={BLUSH} />
    <path d={`M${x - 2.6} ${y + 4} q1.3 1.8 2.6 0 q1.3 1.8 2.6 0`} fill="none" {...line} strokeWidth="1.3" />
  </g>
);

// bat-winged bun
const BatBun = () => (
  <svg viewBox="0 0 80 92" height="78">
    <g filter="url(#mw-crayon)">
      <path d="M24 56 C14 44 4 44 1 51 C6 51 8 55 6 60 C10 58 13 60 12 65 C16 61 20 62 24 64Z" fill={INK} {...line} />
      <path d="M56 56 C66 44 76 44 79 51 C74 51 72 55 74 60 C70 58 67 60 68 65 C64 61 60 62 56 64Z" fill={INK} {...line} />
      <ellipse cx="32" cy="20" rx="6" ry="13" fill={BODY} {...line} transform="rotate(-10 32 20)" />
      <ellipse cx="48" cy="20" rx="6" ry="13" fill={BODY} {...line} transform="rotate(10 48 20)" />
      <path d="M27 62 Q40 56 53 62 L56 80 Q40 85 24 80Z" fill={INK} {...line} />
      <ellipse cx="33" cy="84" rx="5" ry="3.4" fill={BODY} {...line} />
      <ellipse cx="47" cy="84" rx="5" ry="3.4" fill={BODY} {...line} />
      <circle cx="40" cy="44" r="19" fill={BODY} {...line} />
    </g>
    <Face x={40} y={44} />
  </svg>
);

// ghost with a bow and a star wand
const Ghostie = () => (
  <svg viewBox="0 0 84 90" height="78">
    <g filter="url(#mw-crayon)">
      <path d="M62 50 L73 36" {...line} />
      <polygon points={star5(75, 32, 6)} fill={BODY} {...line} strokeWidth="1.6" />
      <path d="M18 72 C17 42 24 18 40 18 C56 18 63 42 62 72 q-4.4 7 -8.8 0 q-4.4 7 -8.8 0 q-4.4 7 -8.8 0 q-4.4 7 -8.8 0 q-4.4 7 -8.8 0Z" fill={BODY} {...line} />
      <path d="M19 50 q-8 2 -6 9" fill="none" {...line} />
      <path d="M61 50 q4 -1 3 -4" fill="none" {...line} />
      <path d="M40 17 L29 10 L30 24Z M40 17 L51 10 L50 24Z" fill={INK} {...line} />
      <circle cx="40" cy="17" r="3" fill={INK} />
    </g>
    <Face x={40} y={40} gap={6.5} cheeks={10.5} />
  </svg>
);

// black cat in a witch hat, napping on a sleepy moon
const WitchKitty = () => (
  <svg viewBox="0 0 92 92" height="80">
    <g filter="url(#mw-crayon)">
      <path d="M60 64 C76 62 74 44 66 45" fill="none" {...line} strokeWidth="4" />
      <ellipse cx="46" cy="60" rx="14" ry="12" fill={INK} {...line} />
      <circle cx="46" cy="42" r="14" fill={INK} {...line} />
      <path d="M33 34 L30 22 L40 29Z M59 34 L62 22 L52 29Z" fill={INK} {...line} />
      <path d="M27 31 Q46 24 65 31 Q46 37 27 31Z" fill={INK} stroke={BODY} strokeWidth="1.3" />
      <path d="M35 30 L46 6 Q50 2 54 6 Q50 6 49 10 L57 30Z" fill={INK} stroke={BODY} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M8 64 A38 24 0 0 0 84 64 A36 12 0 0 1 8 64Z" fill={BODY} {...line} />
    </g>
    <polygon points={star5(47, 21, 3.4)} fill={BODY} />
    <ellipse cx="40.5" cy="43" rx="1.8" ry="2.3" fill={BODY} />
    <ellipse cx="51.5" cy="43" rx="1.8" ry="2.3" fill={BODY} />
    <path d="M44.8 47.5 L47.2 47.5 L46 49Z" fill={BODY} />
    <path d="M37 48 L29 46.5 M37 50 L29 51.5 M55 48 L63 46.5 M55 50 L63 51.5" stroke={BODY} strokeWidth="0.9" strokeLinecap="round" />
    <path d="M36 74 q3 2.4 6 0 M50 74 q3 2.4 6 0" fill="none" {...line} strokeWidth="1.4" />
    <ellipse cx="46" cy="79" rx="2.6" ry="1.4" fill={BLUSH} />
  </svg>
);

// hooded bun with a black heart balloon
const HoodBun = () => (
  <svg viewBox="0 0 84 100" height="84">
    <g filter="url(#mw-crayon)">
      <path d="M59 70 C62 52 70 44 68 30" fill="none" {...line} strokeWidth="1.3" />
      <path d="M68 31 C53 21 56 5 68 12 C80 5 83 21 68 31Z" fill={INK} {...line} />
      <ellipse cx="32" cy="22" rx="6.5" ry="16" fill={INK} {...line} transform="rotate(-8 32 22)" />
      <ellipse cx="48" cy="22" rx="6.5" ry="16" fill={INK} {...line} transform="rotate(8 48 22)" />
      <path d="M25 64 L18 89 Q40 96 62 89 L55 64Z" fill={INK} {...line} />
      <circle cx="40" cy="48" r="22" fill={INK} {...line} />
      <circle cx="40" cy="50" r="15" fill={BODY} {...line} />
      <circle cx="20" cy="80" r="4" fill={BODY} {...line} />
      <circle cx="59" cy="72" r="4" fill={BODY} {...line} />
      <ellipse cx="33" cy="94" rx="5" ry="3.2" fill={BODY} {...line} />
      <ellipse cx="47" cy="94" rx="5" ry="3.2" fill={BODY} {...line} />
    </g>
    <path d="M40 67 q-6 -5 -7 1 q6 3 7 -1 q6 -5 7 1 q-6 3 -7 -1 M40 67 l-3 7 M40 67 l3 7" fill="none" stroke={BODY} strokeWidth="1.2" strokeLinecap="round" />
    <Face x={40} y={50} gap={5.5} cheeks={9} />
  </svg>
);

const FRIENDS = [BatBun, Ghostie, WitchKitty, HoodBun];
const Friends = () => (
  <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", padding: "6px 6px 0", position: "relative" }}>
    {FRIENDS.map((F, i) => (
      <div key={i} className={"mw-friend" + (i === 1 ? " float" : "")} style={{ animationDelay: `${i * 0.6}s`, filter: "var(--sticker)" }}>
        <F />
      </div>
    ))}
  </div>
);

/* ---------- sections ---------- */
const Divider = ({ children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "14px 0 8px", color: "var(--mute)", fontSize: 15 }}>
    <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
    <span>✦ {children} ✦</span>
    <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
  </div>
);

const Weather = ({ wx, place }) => {
  if (!wx || !wx.current) return <div style={{ color: "var(--mute)", fontSize: 16 }}>the weather is hiding (no city set or offline)</div>;
  const c = wx.current, d = wx.daily;
  const [label, glyph] = WX(c.weather_code, c.is_day);
  const [tLabel] = WX(d.weather_code[1]);
  return (
    <div className="mw-click" onClick={openWeather} title="open Weather" style={{ margin: "-4px -8px", padding: "4px 8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 42, fontWeight: 700, lineHeight: 0.9, whiteSpace: "nowrap" }}>{deg(c.temperature_2m)}</span>
        <div style={{ flex: 1, lineHeight: 1.15 }}>
          <div style={{ fontSize: 19, whiteSpace: "nowrap" }}>{glyph} {label}</div>
          <div style={{ fontSize: 15, color: "var(--mute)" }}>feels {deg(c.apparent_temperature)}{place ? " · " + place : ""}</div>
        </div>
        <div style={{ textAlign: "right", fontSize: 15, color: "var(--soft)", lineHeight: 1.2, whiteSpace: "nowrap" }}>
          <div>↑ {deg(d.temperature_2m_max[0])} ↓ {deg(d.temperature_2m_min[0])}</div>
          <div>☂ {d.precipitation_probability_max[0] ?? 0}%</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: "var(--mute)", marginTop: 6 }}>
        <span>☼ {hm(d.sunrise[0])} – ☾ {hm(d.sunset[0])}</span>
        <span>tomorrow: {tLabel} {deg(d.temperature_2m_min[1])}/{deg(d.temperature_2m_max[1])}</span>
      </div>
    </div>
  );
};

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const Plans = ({ cal, now, hidden, dispatch }) => {
  if (!cal || !cal.ok) return <div style={{ color: "var(--mute)", fontSize: 16 }}>let Übersicht see your calendar to show plans here</div>;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const ev = (cal.events || []).filter((e) => !hidden.includes(e.calendarId));
  const today = ev.filter((e) => sameDay(new Date(e.start), now) || (e.allDay && new Date(e.start) <= now && new Date(e.end) > now));
  const next = ev.filter((e) => sameDay(new Date(e.start), tomorrow));
  const Row = ({ e }) => {
    const past = !e.allDay && new Date(e.end) < now, live = !e.allDay && new Date(e.start) <= now && !past;
    return (
      <div className="mw-click" onClick={() => openDay(new Date(e.start))} title={`open in Calendar · ${e.calendar}`}
        style={{ display: "flex", gap: 10, fontSize: 17, lineHeight: 1.3, margin: "0 -8px", padding: "1px 8px", opacity: past ? 0.42 : 1, textDecoration: past ? "line-through" : "none" }}>
        <span style={{ width: 46, flexShrink: 0, color: "var(--mute)" }}>{e.allDay ? "all day" : hm(e.start)}</span>
        <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{live ? "☾ " : ""}{clip(e.title, 34)}</span>
      </div>
    );
  };
  return (
    <div>
      {today.length ? today.slice(0, 6).map((e, i) => <Row key={i} e={e} />)
        : <div style={{ fontSize: 17, color: "var(--soft)" }}>nothing planned. a perfect day to do nothing ☾</div>}
      {today.length > 6 && <div style={{ fontSize: 15, color: "var(--mute)" }}>+ {today.length - 6} more</div>}
      {next.length > 0 && (
        <div className="mw-link" onClick={() => openDay(tomorrow)} style={{ fontSize: 15, color: "var(--mute)", marginTop: 6 }}>
          tomorrow: {next[0].allDay ? "" : hm(next[0].start) + " "}{clip(next[0].title, 26)}{next.length > 1 ? ` +${next.length - 1}` : ""}
        </div>
      )}
      <div style={{ textAlign: "right", marginTop: 6 }}>
        <span className="mw-link" onClick={() => dispatch({ type: "PICK", on: true })} style={{ fontSize: 14, color: "var(--mute)" }}>
          ✎ choose calendars{hidden.length ? ` (${hidden.length} hidden)` : ""}
        </span>
      </div>
    </div>
  );
};

/* ---------- calendar picker ---------- */
const Check = ({ on }) => (
  <span style={{ width: 14, height: 14, flexShrink: 0, borderRadius: 4, border: "1.5px solid var(--ink)", background: on ? "var(--ink)" : "transparent",
    color: "var(--paper)", fontSize: 11, lineHeight: "12px", textAlign: "center", fontWeight: 700 }}>{on ? "✓" : ""}</span>
);
const Picker = ({ cal, hidden, dispatch }) => {
  const list = (cal && cal.calendarList) || [];
  const sources = [...new Set(list.map((c) => c.source))];
  return (
    <div>
      {!list.length && <div style={{ fontSize: 16, color: "var(--mute)" }}>no calendars found yet</div>}
      {sources.map((src) => (
        <div key={src} style={{ marginBottom: 6 }}>
          {sources.length > 1 && <div style={{ fontSize: 14, color: "var(--mute)", margin: "2px 0" }}>{src}</div>}
          {list.filter((c) => c.source === src).map((c) => {
            const on = !hidden.includes(c.id);
            return (
              <div key={c.id} className="mw-click" onClick={() => dispatch({ type: "TOGGLE_CAL", id: c.id })}
                style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 17, lineHeight: 1.35, margin: "0 -8px", padding: "1px 8px", opacity: on ? 1 : 0.5 }}>
                <Check on={on} />
                <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.title}</span>
              </div>
            );
          })}
        </div>
      ))}
      <div style={{ textAlign: "right", marginTop: 4 }}>
        <span className="mw-link" onClick={() => dispatch({ type: "PICK", on: false })} style={{ fontSize: 15, color: "var(--soft)" }}>done ✦</span>
      </div>
    </div>
  );
};

/* ---------- state: command output + picker + hidden calendars (kept in localStorage) ---------- */
const HIDDEN_KEY = "moonlit:hidden-calendars";
const loadHidden = () => { try { const h = JSON.parse(localStorage.getItem(HIDDEN_KEY)); return Array.isArray(h) ? h : []; } catch (e) { return []; } };
export const initialState = { output: "", picking: false, hidden: loadHidden() };
export const updateState = (event, prev) => {
  if (event.type === "UB/COMMAND_RAN") return { ...prev, output: event.output, error: event.error };
  if (event.type === "PICK") return { ...prev, picking: event.on };
  if (event.type === "TOGGLE_CAL") {
    const hidden = prev.hidden.includes(event.id) ? prev.hidden.filter((x) => x !== event.id) : [...prev.hidden, event.id];
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden)); } catch (e) {}
    return { ...prev, hidden };
  }
  return prev;
};

/* ---------- opening apps ---------- */
// Calendar in day view on the given date (asks once for permission to control Calendar); plain Calendar if that fails.
const openDay = (d) => {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  run(`osascript -e 'tell application "Calendar"' -e 'activate' -e 'set d to current date' -e 'set day of d to 1' ` +
      `-e 'set year of d to ${y}' -e 'set month of d to ${m}' -e 'set day of d to ${day}' ` +
      `-e 'switch view to day view' -e 'view calendar at d' -e 'end tell' >/dev/null 2>&1 || open -a Calendar`);
};
const openWeather = () => run(`open -b com.apple.weather 2>/dev/null || open -a Weather 2>/dev/null || open "https://www.yr.no"`);

/* ---------- card ---------- */
const card = {
  position: "relative",
  overflow: "hidden",
  background: "var(--paper)",
  border: "1.5px solid var(--ink)",
  borderRadius: 20,
  boxShadow: "inset 0 0 0 4px var(--paper), inset 0 0 0 5px var(--line), 0 10px 30px rgba(0,0,0,0.18)",
};

export const render = ({ output, error, picking, hidden = [] }, dispatch) => {
  let data = {};
  try { data = JSON.parse(output || "{}"); } catch (e) {}
  const now = new Date();
  const p = moonPhase(now);
  const doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  const hello = greeting(now.getHours(), data.name);

  return (
    <div ref={pinPos} onMouseDown={startDrag} style={card}>
      <style>{STYLE}</style>
      <Defs />
      <Sky />
      <Lace />
      <div style={{ position: "relative", padding: "6px 22px 0" }}>
        <div style={{ textAlign: "center", fontSize: 16, color: "var(--soft)" }}>☾ {hello} ☽</div>
        <div className="mw-click" onClick={() => openDay(now)} title="open Calendar" style={{ margin: "2px 30px 0", padding: "0 0 2px" }}>
          <div style={{ textAlign: "center", fontFamily: "'Moonlit Gothic', 'Old English Text MT', serif", fontSize: 44, lineHeight: 1.05 }}>
            {now.toLocaleDateString("en-GB", { weekday: "long" })}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, fontSize: 17, color: "var(--soft)" }}>
          <span className="mw-link" onClick={() => openDay(now)}>{now.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>
          <span style={{ color: "var(--mute)" }}>·</span>
          <Moon p={p} r={8} />
          <span>{phaseName(p)}</span>
        </div>
      </div>

      <Friends />
      <div style={{ position: "relative", margin: "0 18px", height: 1.5, background: "var(--ink)", opacity: 0.8, borderRadius: 2 }} />

      <div style={{ position: "relative", padding: "4px 22px 16px" }}>
        <Divider>sky</Divider>
        <Weather wx={data.wx} place={data.place} />
        <Divider>{picking ? "calendars" : "today"}</Divider>
        {picking ? <Picker cal={data.cal} hidden={hidden} dispatch={dispatch} />
          : <Plans cal={data.cal} now={now} hidden={hidden} dispatch={dispatch} />}
        <div style={{ textAlign: "center", marginTop: 16, fontSize: 17, color: "var(--soft)" }}>
          <span style={{ color: "var(--mute)" }}>✧ </span>{LINES[doy % LINES.length]}<span style={{ color: "var(--mute)" }}> ✧</span>
        </div>
      </div>
      <Lace flip />
    </div>
  );
};
