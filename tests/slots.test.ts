import { describe, expect, it } from "vitest";
import {
  FRIDAY_LATE_FROM_MIN,
  PRICE_EUR,
  PRICE_LATE_FRIDAY_EUR,
  formatSlot,
  priceFor,
  slotsForDay,
  successLine,
  totalFor,
  totalReadout,
  validateBooking,
} from "@/lib/slots";

const d = (y: number, m: number, day: number) => new Date(y, m, day);

describe("slotsForDay", () => {
  it("is closed on Mondays", () => {
    expect(slotsForDay(d(2025, 9, 27))).toEqual([]); // a Monday
  });

  it("runs 20-minute slots from 10:00 to a 19:20 last entry on regular days", () => {
    const tue = slotsForDay(d(2025, 9, 28)); // a Tuesday
    expect(tue[0].startMin).toBe(600);
    expect(tue[tue.length - 1].startMin).toBe(19 * 60 + 20);
    expect(tue.every((s) => !s.late)).toBe(true);
    expect(tue.length).toBe(29);
  });

  it("extends Friday to 22:20 and marks slots from 19:40 as late (dashed)", () => {
    const fri = slotsForDay(d(2025, 9, 31)); // a Friday
    expect(fri[fri.length - 1].startMin).toBe(22 * 60 + 20);
    const firstLate = fri.find((s) => s.late);
    expect(firstLate?.startMin).toBe(FRIDAY_LATE_FROM_MIN);
    expect(fri.filter((s) => s.late).length).toBeGreaterThan(0);
  });
});

describe("pricing", () => {
  it("is €18 a guest, €22 late Fridays", () => {
    expect(PRICE_EUR).toBe(18);
    expect(PRICE_LATE_FRIDAY_EUR).toBe(22);
    expect(totalFor(3, { startMin: 600, late: false })).toBe(54);
    expect(totalFor(2, { startMin: 20 * 60, late: true })).toBe(44);
  });

  it("reads the live total like 3 × €18 = €54, paid at the door", () => {
    expect(totalReadout(3, { startMin: 600, late: false })).toBe("3 × €18 = €54, paid at the door");
    expect(totalReadout(1, null)).toBe("1 × €18 = €18, paid at the door");
  });

  it("prices by slot", () => {
    expect(priceFor(null)).toBe(PRICE_EUR);
    expect(priceFor({ startMin: 0, late: true })).toBe(22);
  });
});

describe("validateBooking", () => {
  const today = d(2025, 9, 28); // Tuesday
  const slot = { startMin: 600, late: false };

  it("collects every error in order", () => {
    expect(validateBooking({ day: null, slot: null, guests: 0, email: "", today })).toEqual([
      "Pick a day to visit.",
      "Choose an entry time.",
      "Book for 1–8 guests.",
      "Enter an email for your tickets.",
    ]);
  });

  it("rejects past days and Mondays", () => {
    expect(validateBooking({ day: d(2025, 9, 27), slot, guests: 2, email: "a@b.co", today })).toContain(
      "That day has already gone.",
    );
    expect(validateBooking({ day: d(2025, 10, 3), slot, guests: 2, email: "a@b.co", today })).toContain(
      "The house is closed on Mondays.",
    );
  });

  it("accepts same-day and a valid booking", () => {
    expect(
      validateBooking({ day: d(2025, 9, 28), slot, guests: 3, email: "a@b.co", today }),
    ).toEqual([]);
  });

  it("bounds guests at 1–8 and checks the email", () => {
    expect(validateBooking({ day: d(2025, 9, 29), slot, guests: 9, email: "a@b.co", today })).toContain(
      "Book for 1–8 guests.",
    );
    expect(validateBooking({ day: d(2025, 9, 29), slot, guests: 2, email: "nope", today })).toContain(
      "Enter an email for your tickets.",
    );
  });
});

describe("successLine", () => {
  it("reads like Held: 3 guests on Tue 28 Oct at 12:00, €54 at the door. Tickets go to …", () => {
    expect(
      successLine(3, d(2025, 9, 28), { startMin: 12 * 60, late: false }, "you@house.pt"),
    ).toBe("Held: 3 guests on Tue 28 Oct at 12:00, €54 at the door. Tickets go to you@house.pt.");
  });

  it("singularises one guest", () => {
    const line = successLine(1, d(2025, 9, 28), { startMin: 600, late: false }, "a@b.co");
    expect(line).toContain("Held: 1 guest on");
  });
});

describe("formatSlot", () => {
  it("pads", () => {
    expect(formatSlot(600)).toBe("10:00");
    expect(formatSlot(19 * 60 + 20)).toBe("19:20");
  });
});
