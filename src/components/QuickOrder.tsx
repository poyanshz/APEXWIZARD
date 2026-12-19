"use client";

import { useState } from "react";
import { CONTACT } from "@/lib/rooms";

const SERVICES = [
  "کارت ویزیت NFC",
  "وب‌سایت و فروشگاه آنلاین",
  "کمپین و جشنواره تخفیف",
  "ویزاکارت ارزی",
  "اپلیکیشن / ایجنت هوشمند",
  "موضوع دیگر",
];

/** Quick order: composes a WhatsApp message — no network, just a link. */
export function QuickOrder() {
  const [service, setService] = useState(SERVICES[0]);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");

  const text = `سلام 👋 از راهروی نور APEX INT. می‌آیم.
خدمت: ${service}${name ? `\nنام: ${name}` : ""}${note ? `\nتوضیح: ${note}` : ""}`;
  const href = `${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;

  return (
    <div className="nl-quickorder">
      <label className="nl-field">
        <span className="mono">چه چیزی لازم داری؟</span>
        <select value={service} onChange={(e) => setService(e.target.value)}>
          {SERVICES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label className="nl-field">
        <span className="mono">اسمت (اختیاری)</span>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً امیر" />
      </label>
      <label className="nl-field">
        <span className="mono">توضیح کوتاه (اختیاری)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="مثلاً ۵۰ کارت با لوگوی رستوران"
        />
      </label>
      <a className="nl-btn nl-btn-solid" href={href} target="_blank" rel="noopener">
        ادامه در واتساپ
      </a>
      <p className="nl-facts mono">پیام آماده می‌شود و در واتساپ باز می‌شود — همین.</p>
    </div>
  );
}
