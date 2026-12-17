/** "Nov 14" from an ISO date. */
export const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

/** Rounded to the nearest thousand, for totals worked out from percentages. */
export const about = (n: number) => `about ${(Math.round(n / 1000) * 1000).toLocaleString("en-US")}`
