"use client";

import { useRef, useState } from "react";
import {
  type BookingError,
  type Slot,
  formatSlot,
  slotsForDay,
  successLine,
  totalReadout,
  validateBooking,
} from "@/lib/slots";

function todayISO(): string {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

export function VisitForm() {
  const [dayISO, setDayISO] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [guests, setGuests] = useState(2);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<BookingError[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const statusRef = useRef<HTMLParagraphElement | null>(null);

  const day = dayISO ? new Date(`${dayISO}T12:00:00`) : null;
  const slots = day ? slotsForDay(day) : [];
  const total = totalReadout(guests, slot);

  const pickDay = (v: string) => {
    setDayISO(v);
    setSlot(null);
    setHeld(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateBooking({
      day,
      slot,
      guests,
      email,
      today: new Date(),
    });
    setErrors(found);
    if (found.length === 0 && day && slot) {
      setHeld(successLine(guests, day, slot, email));
      requestAnimationFrame(() => statusRef.current?.focus());
    } else {
      setHeld(null);
    }
  };

  return (
    <form className="nl-form" onSubmit={submit} noValidate>
      <label className="nl-field">
        <span className="mono">Day</span>
        <input
          type="date"
          value={dayISO}
          min={todayISO()}
          onChange={(e) => pickDay(e.target.value)}
        />
      </label>

      {day && slots.length === 0 && (
        <p className="nl-error mono" role="alert">
          The house is closed on Mondays.
        </p>
      )}

      {slots.length > 0 && (
        <fieldset className="nl-slots">
          <legend className="mono">Entry time — 20-minute slots</legend>
          <div className="nl-slotgrid">
            {slots.map((s) => (
              <label key={s.startMin} className={`nl-slot${s.late ? " nl-slot-late" : ""}`}>
                <input
                  type="radio"
                  name="nl-slot"
                  value={s.startMin}
                  checked={slot?.startMin === s.startMin}
                  onChange={() => {
                    setSlot(s);
                    setHeld(null);
                  }}
                />
                {formatSlot(s.startMin)}
                {s.late && <em>€22</em>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="nl-field-row">
        <div className="nl-field">
          <span className="mono" id="nl-guests-label">
            Guests
          </span>
          <div className="nl-stepper" role="group" aria-labelledby="nl-guests-label">
            <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="One guest fewer">
              −
            </button>
            <output aria-live="polite">{guests}</output>
            <button type="button" onClick={() => setGuests((g) => Math.min(8, g + 1))} aria-label="One guest more">
              +
            </button>
          </div>
        </div>
        <label className="nl-field">
          <span className="mono">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@house.pt"
            autoComplete="email"
          />
        </label>
      </div>

      <p className="nl-total mono" aria-live="polite">
        {total}
      </p>

      {errors.length > 0 && (
        <ul className="nl-errors" role="alert">
          {errors.map((err) => (
            <li key={err} className="nl-error mono">
              {err}
            </li>
          ))}
        </ul>
      )}

      <button type="submit" className="nl-btn nl-btn-solid">
        Hold this entry
      </button>

      {held && (
        <p className="nl-held" role="status" tabIndex={-1} ref={statusRef}>
          {held}
        </p>
      )}
    </form>
  );
}
