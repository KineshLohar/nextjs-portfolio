const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

const yearOf = (date: string) => new Date(date).getUTCFullYear();

/** For example "2020 to 2023". */
export function yearSpan(start: string | null, end: string | null) {
  return [start, end].filter((date) => date !== null).map(yearOf).join(" to ");
}

/** For example "November 2023 to January 2026". */
export function monthSpan(start: string, end: string | null) {
  return `${month.format(new Date(start))} to ${end ? month.format(new Date(end)) : "today"}`;
}

/** Education is saved as one line, for example "School, Khar(west) | Perc : 78.92 %." */
export const descriptionLines = (saved: string) =>
  saved.split("|").map((line) =>
    line
      .trim()
      .replace(/^Perc\w* ?: ?/, "")
      .replace(" : ", ": ")
      .replace(" %", "%")
      .replace(/\.$/, "")
      .replace(/(\w)\(/g, "$1 (")
  );
