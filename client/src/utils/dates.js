/** The employee list sends dates as short local strings, or a dash when there is none. */
export const toTime = s => { const t = Date.parse(s); return Number.isNaN(t) ? null : t; };

/** Date-only values arrive as midnight UTC, so they are shown in UTC to keep the day right. */
export const shortDay = d =>
  d ? new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }) : "";
export const shortDate = d =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

export const daysSince = s => { const t = toTime(s); return t === null ? null : Math.floor((Date.now() - t) / 86400000); };
