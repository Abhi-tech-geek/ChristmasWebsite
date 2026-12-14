import { describe, expect, it } from "vitest";
import { checkNamesForContactInfo, contactInfoIn, deletionDate, isPastRetention, retentionCutoff } from "../src/lib/privacy";

describe("retention", () => {
  it("deletes 30 days after the exchange, across month and year ends", () => {
    expect(deletionDate("2026-12-24")).toBe("2027-01-23");
    expect(deletionDate("2027-02-10")).toBe("2027-03-12");
  });
  it("is past retention from the deletion date onward", () => {
    expect(isPastRetention("2026-12-24", "2027-01-22")).toBe(false);
    expect(isPastRetention("2026-12-24", "2027-01-23")).toBe(true);
    expect(isPastRetention("2026-12-24", "2027-03-01")).toBe(true);
  });
  it("cutoff agrees with isPastRetention", () => {
    const today = "2027-01-23";
    expect(retentionCutoff(today)).toBe("2026-12-24");
    for (const date of ["2026-12-23", "2026-12-24", "2026-12-25"]) {
      expect(date <= retentionCutoff(today)).toBe(isPastRetention(date, today));
    }
  });
});

describe("contact details in names", () => {
  it("allows ordinary names", () => {
    for (const n of ["Priya S", "Rahul Sharma", "Dr. Mehta", "Anil 2", "Team 2026", "O'Brien", "Zoë-Ann"]) {
      expect(contactInfoIn(n)).toBeNull();
    }
  });
  it("spots emails", () => {
    expect(contactInfoIn("priya@company.com")).toBe("email");
    expect(contactInfoIn("Priya (priya.s@corp.co.in)")).toBe("email");
  });
  it("spots phone numbers in common formats", () => {
    expect(contactInfoIn("Rahul 9876543210")).toBe("phone");
    expect(contactInfoIn("+91 98765 43210")).toBe("phone");
    expect(contactInfoIn("Rahul (987) 654-3210")).toBe("phone");
  });
  it("names the offending entry", () => {
    expect(checkNamesForContactInfo(["Aarav", "x@y.com"])).toContain('"x@y.com"');
    expect(checkNamesForContactInfo(["Aarav", "Priya"])).toBeNull();
  });
});
