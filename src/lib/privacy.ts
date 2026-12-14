/** Data-minimising rules shared by the server and the UI. Pure, so it is unit-tested. */

/** Everything about an event is deleted this many days after its exchange date. */
export const RETENTION_DAYS = 30;

const toUtc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The day an event's data is deleted (YYYY-MM-DD). */
export function deletionDate(exchangeDate: string): string {
  return fromUtc(toUtc(exchangeDate) + RETENTION_DAYS * 86_400_000);
}

/** True once the deletion date has arrived. */
export function isPastRetention(exchangeDate: string, today: string): boolean {
  return toUtc(today) >= toUtc(deletionDate(exchangeDate));
}

/** Exchange dates on or before this one are past retention on `today`. */
export function retentionCutoff(today: string): string {
  return fromUtc(toUtc(today) - RETENTION_DAYS * 86_400_000);
}

/** Today's date in UTC as YYYY-MM-DD (the server's clock). */
export const utcToday = () => new Date().toISOString().slice(0, 10);

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/** Seven or more digits, allowing the spaces, dashes, dots, brackets and "+" phone numbers are written with. */
const PHONE = /(?:\+?\d[\s().-]*){7,}/;

/** Spots contact details typed where only a name belongs. */
export function contactInfoIn(name: string): "email" | "phone" | null {
  if (EMAIL.test(name)) return "email";
  if (PHONE.test(name)) return "phone";
  return null;
}

/** An error message for the first name that contains contact details, or null if all are fine. */
export function checkNamesForContactInfo(names: string[]): string | null {
  for (const name of names) {
    const kind = contactInfoIn(name);
    if (kind) {
      return `"${name}" looks like it has ${kind === "email" ? "an email address" : "a phone number"} in it. `
        + "Please use just a name or nickname (like \"Priya S\"): the app never needs contact details.";
    }
  }
  return null;
}
