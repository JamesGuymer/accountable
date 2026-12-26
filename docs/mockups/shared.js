// Sample data, figures and small helpers shared by the three mockups.
const TODAY = "2026-12-26";
const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
const OPEN = STAGES.slice(0, 4);
const FUNNEL = STAGES.slice(0, 5);
const PROBABILITY = { New: 10, Qualified: 25, Proposal: 50, Negotiation: 75, Won: 100, Lost: 0 };

const deal = (stage, name, organization, value, close, extra) =>
  ({ stage, name, organization, value, close, probability: PROBABILITY[stage], ...extra });

// The deals on the board. Won and Lost are those closed in the last 30 days.
const BOARD = [
  deal("New", "Rooftop solar, main campus", "Pinecrest School District", 86000, "2027-03-19"),
  deal("New", "EV charging, 6 bays", "The Alder Hotel", 31500, "2027-02-26"),
  deal("New", "Energy audit", "Meridian Public Library", 4800, "2027-01-22"),
  deal("New", "Heat pump install", "Mill Street Gym", 27000, "2027-03-05"),
  deal("New", "LED lighting refit", "Quarry Road Garage", 9400, "2027-02-12"),
  deal("New", "Battery storage", "Sutter Valley Winery", 44000, "2027-03-26"),
  deal("Qualified", "Cold room upgrade", "Kestrel Cold Storage", 63000, "2027-02-19"),
  deal("Qualified", "LED lighting refit", "Ashby Theatre", 17200, "2026-12-18"),
  deal("Qualified", "Rooftop solar", "Weaver Street Market", 48500, "2027-02-26"),
  deal("Qualified", "Annual service plan", "Juniper Dental Group", 6600, "2027-01-15"),
  deal("Qualified", "EV charging, 12 bays", "Larkspur Property Trust", 57000, "2027-03-12"),
  deal("Qualified", "Laundry heat recovery", "Cobalt Laundry Services", 38000, "2027-02-05"),
  deal("Proposal", "Battery storage", "Redfield Orchards", 36000, "2027-02-03"),
  deal("Proposal", "Rooftop solar, phase 2", "Calloway Logistics", 92000, "2027-01-29"),
  deal("Proposal", "Pool heat pump", "Brightwater Aquatics", 52500, "2026-12-22"),
  deal("Proposal", "Boiler replacement", "Greenhaven Care Homes", 41000, "2027-01-20"),
  deal("Proposal", "Workshop extraction", "Hollis Joinery", 18900, "2027-01-14", { probability: 60 }),
  deal("Negotiation", "Heat pump install", "St. Brendan's Clinic", 58000, "2027-01-12", { probability: 85 }),
  deal("Negotiation", "Solar canopy", "Tidewater Brewing", 74000, "2026-12-23"),
  deal("Negotiation", "Compressed air refit", "Ironbridge Fabrication", 47500, "2027-01-08"),
  deal("Negotiation", "Annual service plan", "Dunmore Packaging", 12400, "2026-12-31"),
  deal("Won", "Rooftop solar, phase 1", "Calloway Logistics", 64000, "2026-12-22"),
  deal("Won", "LED lighting refit", "Fenwick Print Works", 21500, "2026-12-17"),
  deal("Won", "Oven heat recovery", "Harbor Lane Bakery", 28000, "2026-12-09"),
  deal("Won", "Energy audit", "Copperleaf Nurseries", 5200, "2026-12-03"),
  deal("Won", "EV charging, 4 bays", "Osprey Marine Supply", 23500, "2026-11-28"),
  deal("Lost", "Battery storage", "Quarry Road Garage", 19000, "2026-12-15", { reached: "Proposal" }),
  deal("Lost", "Rooftop solar", "Fenwick Print Works", 71000, "2026-12-11", { reached: "Negotiation" }),
  deal("Lost", "LED lighting refit", "Dunmore Packaging", 14500, "2026-11-30", { reached: "Qualified" }),
];

// Older closed deals: the values won in each month, and lost at each stage.
const OLDER_WON = {
  Jan: [22000], Feb: [26500, 15000], Mar: [24000, 12000], Apr: [39000, 27500, 12000],
  May: [34000, 18000], Jun: [42000, 19000], Jul: [28000], Aug: [45500, 31000, 12000],
  Sep: [48000, 19000], Oct: [52000, 33500, 18500], Nov: [41000, 28000], Dec: [],
};
const OLDER_LOST = {
  New: [30000, 12000, 8000, 22000, 15000], Qualified: [41000, 18000, 26000, 9000, 33000],
  Proposal: [55000, 24000, 37000, 16000, 29000], Negotiation: [46000, 62000, 21000],
};

const followUp = (due, text, about, organization) => ({ due, text, about, organization });
const FOLLOW_UPS = [
  followUp("2026-12-21", "Send the revised canopy quote", "Solar canopy", "Tidewater Brewing"),
  followUp("2026-12-22", "Call back about pool closure dates", "Pool heat pump", "Brightwater Aquatics"),
  followUp("2026-12-24", "Check the lighting plan arrived", "Imogen Vance", "Ashby Theatre"),
  followUp("2026-12-26", "Confirm the survey time", "Dale Okafor", "Kestrel Cold Storage"),
  followUp("2026-12-28", "Ask for the signed service plan", "Annual service plan", "Dunmore Packaging"),
  followUp("2026-12-29", "Send the clinic case study", "Heat pump install", "St. Brendan's Clinic"),
  followUp("2027-01-04", "Book the roof survey", "Rooftop solar, phase 2", "Calloway Logistics"),
  followUp("2027-01-05", "Introduce the finance team", "Marisol Reyes", "Pinecrest School District"),
  followUp("2027-01-07", "Talk through charger options", "EV charging, 6 bays", "The Alder Hotel"),
];

const event = (day, time, type, text, about) => ({ day, time, type, text, about });
const ACTIVITY = [
  event("2026-12-26", "10:12 AM", "Email", "Sent the survey checklist", "Dale Okafor"),
  event("2026-12-26", "9:05 AM", "Stage", "Moved from Qualified to Proposal", "Battery storage"),
  event("2026-12-24", "4:20 PM", "Call", "Agreed the finance terms", "Compressed air refit"),
  event("2026-12-24", "11:40 AM", "Note", "Wants fittings that dim", "Imogen Vance"),
  event("2026-12-23", "3:15 PM", "Stage", "Moved from Proposal to Negotiation", "Heat pump install"),
  event("2026-12-22", "2:30 PM", "Stage", "Moved from Negotiation to Won", "Rooftop solar, phase 1"),
  event("2026-12-22", "10:00 AM", "Call", "Pool shuts for two weeks in May", "Pool heat pump"),
  event("2026-12-21", "1:45 PM", "Email", "Sent the draft service plan", "Annual service plan"),
  event("2026-12-18", "9:30 AM", "Note", "Budget is approved until June", "Marisol Reyes"),
  event("2026-12-17", "5:10 PM", "Stage", "Moved from Negotiation to Won", "LED lighting refit"),
];

// Figures, all worked out from the data above.
const sum = (values) => values.reduce((a, b) => a + b, 0);
const inStage = (stage) => BOARD.filter((d) => d.stage === stage);
const totals = (deals) => ({
  count: deals.length,
  total: sum(deals.map((d) => d.value)),
  expected: sum(deals.map((d) => (d.value * d.probability) / 100)),
});
const BY_STAGE = Object.fromEntries(STAGES.map((s) => [s, totals(inStage(s))]));
const PIPELINE = totals(BOARD.filter((d) => OPEN.includes(d.stage)));
const MONTHS = Object.entries(OLDER_WON).map(([month, older]) => {
  const recent = inStage("Won").filter((d) => shortDate(d.close).startsWith(month)).map((d) => d.value);
  const values = [...older, ...recent];
  return { month, revenue: sum(values), count: values.length };
});
const THIS_MONTH = MONTHS.at(-1);
const REACHED = FUNNEL.map((stage, i) => {
  const board = BOARD.filter((d) => FUNNEL.indexOf(d.reached ?? d.stage) >= i).map((d) => d.value);
  const lost = Object.entries(OLDER_LOST).filter(([s]) => FUNNEL.indexOf(s) >= i).flatMap(([, v]) => v);
  return { stage, value: sum([...board, ...lost, ...Object.values(OLDER_WON).flat()]) };
});

// Formatting
function shortDate(day) {
  return new Date(`${day}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
const compact = (n) => (n === 0 ? "$0" : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1000)}k`);
const isLate = (d) => OPEN.includes(d.stage) && d.close < TODAY;
const isOverdue = (f) => f.due < TODAY;
const daysLate = (f) => Math.round((new Date(TODAY) - new Date(f.due)) / 864e5);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const dueText = (f) =>
  f.due === TODAY ? "Today" : isOverdue(f) ? `${plural(daysLate(f), "day")} overdue` : shortDate(f.due);
const dealTip = (d) => `${d.name}, ${d.organization}: ${money(d.value)} at ${d.probability}%`;

// Icons from Lucide
const ICONS = {
  Dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  Organizations: '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  Contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  Deals: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  Pipeline: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
  Add: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  Call: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  Email: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  Note: '<path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',
  Stage: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  Done: '<path d="M20 6 9 17l-5-5"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const doneButton = `<button class="done" aria-label="Mark done">${icon("Done")}</button>`;
const lateBadge = (d) => (isLate(d) ? '<span class="late">Late</span>' : "");

// Charts of deals won, month by month. Both use the same month positions, so they line up when stacked.
const LEFT = 46;
const monthBand = (width) => (width - LEFT) / 12;
const monthX = (width, i) => LEFT + (i + 0.5) * monthBand(width);

function chartFrame(el, { height, ticks, format, ink, grid, months = true, label, body, tip }) {
  const width = el.clientWidth;
  const top = 26;
  const bottom = height - (months ? 26 : 8);
  const y = (v) => bottom - (v / ticks.at(-1)) * (bottom - top);
  const lines = ticks.map((t) => `<line x1="${LEFT}" x2="${width}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}"/>
    <text x="0" y="${y(t) + 4}" fill="${ink}">${format(t)}</text>`);
  const short = monthBand(width) < 28;
  const names = MONTHS.map((m, i) =>
    `<text x="${monthX(width, i)}" y="${height - 4}" text-anchor="middle" fill="${ink}">${short ? m.month[0] : m.month}</text>`);
  const hits = MONTHS.map((m, i) => `<g class="month" data-tip="${tip(m)}">
    <rect x="${LEFT + i * monthBand(width)}" y="0" width="${monthBand(width)}" height="${height}" fill="transparent"/>
    <line class="cross" x1="${monthX(width, i)}" x2="${monthX(width, i)}" y1="${top}" y2="${bottom}" stroke="${ink}"/></g>`);
  el.innerHTML = `<svg width="${width}" height="${height}" role="img" aria-label="${label}">
    ${lines.join("")}${months ? names.join("") : ""}${body(width, y)}${hits.join("")}</svg>`;
}

function revenueChart(el, { color, surface = "#fff", strong = "#073b4c", dot = color, ink = "#4f6b75", grid = "#e1e9eb", ...rest }) {
  const body = (width, y) => {
    const points = MONTHS.map((m, i) => `${monthX(width, i)},${y(m.revenue)}`);
    const [x, end] = [monthX(width, 11), y(THIS_MONTH.revenue)];
    return `<path d="M${points.join("L")}L${x},${y(0)}L${monthX(width, 0)},${y(0)}Z" fill="${color}" opacity="0.1"/>
      <path d="M${points.join("L")}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x}" cy="${end}" r="6" fill="${dot}" stroke="${surface}" stroke-width="2"/>
      <text x="${x - 14}" y="${end - 6}" text-anchor="end" style="font-size:14px;font-weight:600" fill="${strong}">${money(THIS_MONTH.revenue)}</text>`;
  };
  chartFrame(el, { ticks: [0, 40000, 80000, 120000], format: compact, ink, grid, body,
    label: "Line chart of revenue won in each of the last 12 months",
    tip: (m) => `${m.month}: ${money(m.revenue)} won`, ...rest });
}

function dealsWonChart(el, { color, strong = "#073b4c", ink = "#4f6b75", grid = "#e1e9eb", ...rest }) {
  const body = (width, y) => {
    const bar = Math.min(24, monthBand(width) * 0.6);
    const bars = MONTHS.map((m, i) => {
      const [x, top] = [monthX(width, i) - bar / 2, y(m.count)];
      return `<path d="M${x},${y(0)}V${top + 4}q0,-4 4,-4H${x + bar - 4}q4,0 4,4V${y(0)}Z" fill="${color}"/>`;
    });
    return `${bars.join("")}<text x="${monthX(width, 11)}" y="${y(THIS_MONTH.count) - 7}" text-anchor="middle"
      style="font-size:14px;font-weight:600" fill="${strong}">${THIS_MONTH.count}</text>`;
  };
  chartFrame(el, { ticks: [0, 2, 4], format: String, ink, grid, body,
    label: "Bar chart of deals won in each of the last 12 months",
    tip: (m) => `${m.month}: ${plural(m.count, "deal")} won`, ...rest });
}

// Page behavior: the navigation, redrawing to fit the window, and the tooltip.
const nav = (item) => ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"].map((name) => {
  const built = name === "Dashboard" || name === "Pipeline";
  return `<a ${built ? `href="#${name.toLowerCase()}"` : ""} data-page="${name.toLowerCase()}">${item(name)}</a>`;
}).join("");

function start(draw) {
  const show = () => {
    const page = location.hash === "#pipeline" ? "pipeline" : "dashboard";
    document.querySelectorAll("main").forEach((m) => { m.hidden = m.id !== page; });
    document.querySelectorAll("nav a").forEach((a) => {
      a.ariaCurrent = a.dataset.page === page ? "page" : null;
    });
    draw[page]();
  };
  addEventListener("hashchange", show);
  addEventListener("resize", show);
  document.addEventListener("pointermove", ({ target, clientX, clientY }) => {
    const text = target.closest?.("[data-tip]")?.dataset.tip;
    const tip = document.getElementById("tip") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "tip" }));
    tip.hidden = !text;
    tip.textContent = text ?? "";
    tip.style.left = `${Math.min(clientX + 14, innerWidth - 290)}px`;
    tip.style.top = `${clientY + 16}px`;
  });
  show();
}
