/**
 * Timed-entry slots and validation for the Visit room. Pure functions, no
 * network.
 */

export const PRICE_EUR = 18;
export const PRICE_LATE_FRIDAY_EUR = 22;

/** Opening hours, minutes from midnight. */
export const OPEN_MIN = 10 * 60;
export const WEEKDAY_LAST_ENTRY_MIN = 19 * 60 + 20; // 19:20
export const FRIDAY_LAST_ENTRY_MIN = 22 * 60 + 20; // 22:20
export const SLOT_MIN = 20;

/** Friday late slots start at 19:40 and render dashed (bookable, pricier). */
export const FRIDAY_LATE_FROM_MIN = 19 * 60 + 40;

export type Slot = { startMin: number; late: boolean };

/** 20-minute entry slots for a date (0 = Sunday … 5 = Friday, 6 = Saturday). */
export function slotsForDay(date: Date): Slot[] {
  const dow = date.getDay();
  if (dow === 1) return []; // closed Monday
  const last = dow === 5 ? FRIDAY_LAST_ENTRY_MIN : WEEKDAY_LAST_ENTRY_MIN;
  const slots: Slot[] = [];
  for (let m = OPEN_MIN; m <= last; m += SLOT_MIN) {
    slots.push({ startMin: m, late: dow === 5 && m >= FRIDAY_LATE_FROM_MIN });
  }
  return slots;
}

export function formatSlot(startMin: number): string {
  const h = Math.floor(startMin / 60);
  const m = startMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function priceFor(slot: Slot | null): number {
  return slot?.late ? PRICE_LATE_FRIDAY_EUR : PRICE_EUR;
}

export function totalFor(guests: number, slot: Slot | null): number {
  return guests * priceFor(slot);
}

export function totalReadout(guests: number, slot: Slot | null): string {
  return `${guests} × €${priceFor(slot)} = €${totalFor(guests, slot)}, paid at the door`;
}

export type BookingInput = {
  day: Date | null;
  slot: Slot | null;
  guests: number;
  email: string;
  today: Date;
};

export type BookingError =
  | "Pick a day to visit."
  | "That day has already gone."
  | "The house is closed on Mondays."
  | "Choose an entry time."
  | "Book for 1–8 guests."
  | "Enter an email for your tickets.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Same-day is allowed (the house opens at 10:00); yesterday is not. */
export function validateBooking(input: BookingInput): BookingError[] {
  const errors: BookingError[] = [];
  const today = new Date(input.today.getFullYear(), input.today.getMonth(), input.today.getDate());
  if (!input.day) {
    errors.push("Pick a day to visit.");
  } else {
    const day = new Date(input.day.getFullYear(), input.day.getMonth(), input.day.getDate());
    if (day < today) errors.push("That day has already gone.");
    if (day.getDay() === 1) errors.push("The house is closed on Mondays.");
  }
  if (!input.slot) errors.push("Choose an entry time.");
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > 8) {
    errors.push("Book for 1–8 guests.");
  }
  if (!EMAIL_RE.test(input.email)) errors.push("Enter an email for your tickets.");
  return errors;
}

const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Success line, e.g. "Held: 3 guests on Tue 27 Oct at 12:00, €54 at the door. Tickets go to …". */
export function successLine(
  guests: number,
  day: Date,
  slot: Slot,
  email: string,
): string {
  const dow = DOW_NAMES[day.getDay()];
  const total = totalFor(guests, slot);
  return `Held: ${guests} guest${guests === 1 ? "" : "s"} on ${dow} ${day.getDate()} ${MONTH_NAMES[day.getMonth()]} at ${formatSlot(slot.startMin)}, €${total} at the door. Tickets go to ${email}.`;
}
