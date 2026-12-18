/** "Nov 14" from an ISO date, or from a full ISO time in Eastern time. */
export const day = (iso: string) =>
  iso.length > 10
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })
    : new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

/** Rounded to the nearest thousand, for totals worked out from percentages. */
export const about = (n: number) => `about ${(Math.round(n / 1000) * 1000).toLocaleString("en-US")}`
