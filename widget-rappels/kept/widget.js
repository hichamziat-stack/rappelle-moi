const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// Les rappels : à remplacer par les tiens.
const REMINDERS = [
  { id: "maman", name: "Appeler maman", due: "2026-12-20" },
  { id: "cadeaux", name: "Acheter les cadeaux de Noël", due: "2026-12-23" },
  { id: "resto", name: "Réserver le restaurant du 31", due: "2026-12-27" },
  { id: "loyer", name: "Payer le loyer", due: "2027-01-01" },
  { id: "assurance", name: "Renouveler l'assurance auto", due: "2027-01-10" },
  { id: "dentiste", name: "Rendez-vous chez le dentiste", due: "2027-01-15" },
];
const S = system({ ground: { light: "#121214", dark: "#121214" }, well: { light: "#232326", dark: "#232326" }, ink: { light: "#FFFFFF", dark: "#FFFFFF" }, gray: { light: "#FFFFFFB3", dark: "#FFFFFFB3" }, accent: { light: "#F4CE23", dark: "#F4CE23" }, muted: { light: "#FFFFFF8C", dark: "#FFFFFF8C" } });
const { accent, muted, gray, t, second, hero, tile, round, main, box, root } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, FR = "fr-FR";
const word = n => isNaN(n) ? "—" : n < 0 ? -n + " j de retard" : n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : "J-" + n;
const big = n => n > 1 ? count(n, "jour") : word(n);

const items = ctx => { const today = dayOf(ctx.now, ctx.timeZone), done = ctx.state.done || {};
  return REMINDERS.map(r => ({ ...r, left: dayOf(r.due, ctx.timeZone) - today, day: dayOf(r.due, ctx.timeZone), done: !!done[r.id] }))
    .sort((a, b) => ((a.left < -14) - (b.left < -14)) || a.left - b.left); };

widget = {
  layout: 2,
  initialState: { done: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    async tick(ctx, a) { const s = ctx.state; s.done = s.done || {}; const on = typeof a?.value === "boolean" ? a.value : !s.done[a.id];
      if (on) s.done[a.id] = ctx.now; else delete s.done[a.id]; },
    async reset(ctx) { ctx.state.done = {}; },
  },
  render(ctx) {
    const f = ctx.family, list = items(ctx), open = list.filter(x => !x.done), next = open[0], today = dayOf(ctx.now, ctx.timeZone);
    const small = f === "small", medium = f === "medium", wide = f === "extraWide", xl = f === "extraLarge";
    const size = small || medium || f === "large" ? 13 : 15;
    if (!open.length && small) return VStack({ ...root, align: "leading", spacing: 8 },
      hero("Rappels", "Tout est fait", 17), Spacer(),
      main("Refaire", "reset", {}, { icon: "arrow-counter-clockwise", maxWidth: "infinity", height: 36 }));
    const ring = x => round(x.done ? "check-circle" : "circle", (x.done ? "Fait, " : "À faire, ") + x.name, "tick", { id: x.id }, { color: x.done ? accent : gray, style: x.done ? "fill" : undefined, font: 20 });
    const short = n => n < 0 ? -n + " j retard" : word(n);
    const meta = (x, o = {}) => HStack({ spacing: 4, ...LEFT, ...o }, second(sayDay(x.day, FR, { weekday: "short", day: "numeric", month: "short" }), size, { fixedSize: true, color: x.done ? muted : gray }),
      second("·", size, { color: muted }), t(x.done ? "Fait" : word(x.left), size, "semibold", { fixedSize: true, color: x.done ? muted : accent }));
    const name = (x, o = {}) => t(x.name, size, "semibold", { color: x.done ? muted : S.ink, textAlign: "leading", ...LEFT, ...o });
    const header = (label) => Header({ height: 32, padding: { trailing: small ? 0 : 36 } }, t(label, small || medium ? 15 : 17, "semibold", { minScale: 0.8, contentTransition: "numericText", ...LEFT }));
    const undo = round("arrow-counter-clockwise", "Tout décocher", "reset", {}, { hidden: open.length === list.length, frameAlign: "trailing" });
    const pages = (room, pitch, label) => { const n = Math.max(1, Math.floor(room / pitch)), h = Math.floor(room / n);
      const row = x => small
        ? VStack({ align: "leading", spacing: 4, height: h, ...LEFT }, HStack({ spacing: 8, align: "top", ...LEFT }, name(x, { lineLimit: 3 }), ring(x)), Spacer({ minLength: 0 }),
            t(x.done ? "Fait" : short(x.left), 17, "bold", { color: x.done ? muted : accent, minScale: 0.7, ...LEFT }))
        : HStack({ spacing: 12, height: h, ...LEFT }, VStack({ align: "leading", spacing: size > 13 ? 6 : 4, ...LEFT }, name(x), meta(x)), ring(x));
      return ZStack({ align: "topTrailing", ...FULL }, List({ id: "rappels", spacing: 0 }, header(label), list.map(row)), small ? null : undo); };
    const label = small ? "Rappels" : count(open.length, "rappel") + " à faire";
    if (small) return VStack({ ...root }, pages(ctx.height - 40 - 32, 90, label));
    if (medium) return VStack({ ...root }, pages(ctx.height - 40 - 32, 45, label));
    // Large et plus : le prochain rappel en grand, puis les 14 prochains jours.
    const marks = Array.from({ length: 14 }, (_, i) => { const on = list.filter(x => x.day === today + i); return !on.length ? 0 : on.some(x => !x.done) ? 1 : 0.35; });
    const colW = wide ? (ctx.width - 40 - 32) / 2 : ctx.width - 40;
    const dotH = Math.floor(colW / (14 + 13 * 0.3));
    const hf = f === "large" ? 28 : 34, gap = f === "large" ? 8 : 12;
    const top = VStack({ align: "leading", spacing: gap, ...LEFT },
      next ? hero("Prochain · " + next.name, big(next.left), hf, { color: accent }) : hero("Rappels", "Tout est fait", hf, { color: accent }),
      Dots({ data: marks, columns: 14, gap: 0.3, color: accent, empty: { color: "#FFFFFF", opacity: 0.15 }, today: 0, width: colW, height: dotH, label: "Les 14 prochains jours" }));
    const topH = 20 + Math.ceil(hf * 1.2) + gap + dotH;
    const within = d => open.filter(x => x.left >= 0 && x.left < d).length;
    const stats = HStack({ spacing: 8 }, [["7 jours", within(7)], ["30 jours", within(30)], ["Faits", list.length - open.length]].map(([w, k]) => box({ height: 80, cornerRadius: 10, ...LEFT }, hero(w, k, 28))));
    if (wide) return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 16, width: colW, maxHeight: "infinity" }, top, Spacer(), stats),
      VStack({ width: colW, maxHeight: "infinity" }, pages(ctx.height - 40 - 32, 56, label)));
    const sp = xl ? 16 : 12, room = ctx.height - 40 - topH - sp - 32 - (xl ? 96 : 0);
    return VStack({ ...root, spacing: sp }, top, pages(room, xl ? 56 : 48, label), xl ? stats : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const n = items(ctx).find(x => !x.done); return VStack({ spacing: 0 }, Icon("bell", { font: 14 }), Text(n ? (n.left > 1 ? "J-" + n.left : n.left === 1 ? "Dem." : n.left === 0 ? "Auj." : "Ret.") : "OK", { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const n = items(ctx).find(x => !x.done);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(n ? "Rappel · " + word(n.left) : "Rappels", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(n ? n.name : "Tout est fait", { font: 15, lineLimit: 2 })); },
    inline: ctx => { const n = items(ctx).find(x => !x.done); return Text(n ? "Rappel : " + word(n.left) : "Rappels : tout fait"); },
  },
};
