/**
 * Room content data — APEX INT. (Shiraz). The rooms' light colours are
 * content: four stops per room, mirrored to the shader as uniforms and to
 * the CSS poster.
 */

export type RoomLight = {
  /** Four gradient stops (hex sRGB). */
  stops: [string, string, string, string];
};

export type Station = {
  id: string;
  numeral: string;
  name: string;
  side: "left" | "right";
  wide?: boolean;
  light: RoomLight;
};

export const STATIONS: Station[] = [
  {
    id: "nl-foyer",
    numeral: "F",
    name: "ورودی",
    side: "left",
    light: { stops: ["#14111C", "#231D31", "#3B3150", "#5C517A"] },
  },
  {
    id: "nl-nfc",
    numeral: "I",
    name: "کارت ویزیت NFC",
    side: "right",
    light: { stops: ["#081226", "#16305E", "#3E6FAE", "#9CC3E8"] },
  },
  {
    id: "nl-web",
    numeral: "II",
    name: "وب‌سایت و فروشگاه",
    side: "left",
    light: { stops: ["#04120D", "#0C3A2A", "#2E9B6F", "#7BD8B0"] },
  },
  {
    id: "nl-campaign",
    numeral: "III",
    name: "کمپین تخفیف",
    side: "right",
    light: { stops: ["#050A18", "#0A1E3F", "#114B7E", "#35C4D8"] },
  },
  {
    id: "nl-visa",
    numeral: "IV",
    name: "ویزاکارت ارزی",
    side: "left",
    light: { stops: ["#1A1226", "#4A2A4E", "#B0576B", "#FFC9A3"] },
  },
  {
    id: "nl-works",
    numeral: "V",
    name: "نمونه‌کارها",
    side: "left",
    wide: true,
    light: { stops: ["#170F24", "#43265C", "#9A5FBE", "#E9C8F4"] },
  },
  {
    id: "nl-visit",
    numeral: "VI",
    name: "سفارش و تماس",
    side: "left",
    wide: true,
    light: { stops: ["#0E0C12", "#262033", "#4A4056", "#8C7FA6"] },
  },
  {
    id: "nl-exit",
    numeral: "E",
    name: "خروج",
    side: "left",
    light: { stops: ["#07060B", "#141020", "#262138", "#3E3554"] },
  },
];

/** Station index helpers. */
export const FOYER = 0;
export const WORKS_ROOM = 5;
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const asset = (p: string) => `${BASE}${p}`;

export const VISIT_ROOM = 6;
export const EXIT_ROOM = 7;

/** Documentary photos from the field — copied from the APEX-INT-NEW project. */
export type FieldNote = { id: string; label: string; src: string };

export const FIELD_NOTES: Record<string, FieldNote> = {
  "nl-nfc": { id: "card-nfc", label: "کارت ویزیت NFC اختصاصی", src: asset("/apex/work-nfc.webp") },
  "nl-web": { id: "web-shop", label: "وب‌سایت و فروشگاه آنلاین", src: asset("/apex/work-web.webp") },
  "nl-campaign": { id: "deal", label: "جشنواره تخفیف و کمپین", src: asset("/apex/work-deal.webp") },
  "nl-visa": { id: "visa", label: "ویزاکارت ارزی", src: asset("/apex/work-visa.webp") },
  "nl-visit": { id: "building", label: "APEX INT. — مجتمع خلیج فارس، شیراز", src: asset("/apex/logo.webp") },
};

export const WORKS: Array<{ title: string; desc: string; src: string; href: string }> = [
  {
    title: "برین‌واش — چنل موزیک",
    desc: "لندینگ پیج اختصاصی موسیقی، هر روز تازه.",
    src: asset("/apex/work-brainwash.webp"),
    href: "https://poyanshz.github.io/brainwash1011/",
  },
  {
    title: "سِوین — آتلیه عکس و فیلم",
    desc: "لحظه می‌گذرد، احساس می‌ماند.",
    src: asset("/apex/work-sevin.webp"),
    href: "https://poyanshz.github.io/photo.sevin-shiraz/",
  },
  {
    title: "پاریس — فروشگاه پوشاک",
    desc: "فروشگاه آنلاین با سبد خرید و دسته‌بندی محصولات.",
    src: asset("/apex/work-paris.webp"),
    href: "https://poyanshz.github.io/paris-clothing/",
  },
];

export const CONTACT = {
  whatsapp: "https://wa.me/989363141024",
  phone: "tel:+989363141024",
  telegram: "https://t.me/apexintshz",
  bot: "https://t.me/sadravpbot",
  instagram: "https://instagram.com/apexint.shz",
  dukaan: "https://mydukaan.io/apexint",
  maps: "https://www.google.com/maps/search/?api=1&query=Persian+Gulf+Complex+Shiraz",
  address: "مجتمع خلیج فارس، برج تجاری ۲ — شیراز",
};
