/**
 * Room content data. The rooms' light colours are content: four stops per
 * room, kept here, mirrored to the shader as uniforms and to the CSS poster.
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
    name: "Foyer",
    side: "left",
    light: { stops: ["#14111C", "#231D31", "#3B3150", "#5C517A"] },
  },
  {
    id: "nl-blue-hour",
    numeral: "I",
    name: "Blue Hour",
    side: "right",
    light: { stops: ["#0A0F2E", "#1B2C6B", "#5468AE", "#C08A6E"] },
  },
  {
    id: "nl-aurora",
    numeral: "II",
    name: "Aurora",
    side: "left",
    light: { stops: ["#04120D", "#0C3A2A", "#2E9B6F", "#7BD8B0"] },
  },
  {
    id: "nl-noctiluca",
    numeral: "III",
    name: "Noctiluca",
    side: "right",
    light: { stops: ["#050A18", "#0A1E3F", "#114B7E", "#35C4D8"] },
  },
  {
    id: "nl-alpenglow",
    numeral: "IV",
    name: "Alpenglow",
    side: "left",
    light: { stops: ["#1A1226", "#4A2A4E", "#B0576B", "#FFC9A3"] },
  },
  {
    id: "nl-score",
    numeral: "V",
    name: "The Score Room",
    side: "left",
    wide: true,
    light: { stops: ["#170F24", "#43265C", "#9A5FBE", "#E9C8F4"] },
  },
  {
    id: "nl-visit",
    numeral: "VI",
    name: "Visit",
    side: "left",
    wide: true,
    light: { stops: ["#0E0C12", "#262033", "#4A4056", "#8C7FA6"] },
  },
  {
    id: "nl-exit",
    numeral: "E",
    name: "Exit",
    side: "left",
    light: { stops: ["#07060B", "#141020", "#262138", "#3E3554"] },
  },
];

/** Station index helpers. */
export const FOYER = 0;
export const SCORE_ROOM = 5;
export const VISIT_ROOM = 6;
export const EXIT_ROOM = 7;

export function stationId(i: number): string {
  return STATIONS[i].id;
}

/** Documentary field-note photos, 3:2, rendered as placeholders until they exist. */
export type FieldNote = { id: string; label: string; station: string };

export const FIELD_NOTES: FieldNote[] = [
  { id: "blue-hour-tagus", label: "Blue hour, the Tagus", station: "nl-blue-hour" },
  { id: "aurora-tromso", label: "Aurora trace, Tromsø", station: "nl-aurora" },
  { id: "noctiluca-shore", label: "Noctiluca, the shore", station: "nl-noctiluca" },
  { id: "alpenglow-peaks", label: "Alpenglow, the peaks", station: "nl-alpenglow" },
  { id: "building-exterior", label: "Estação Elevatória nº 4", station: "nl-visit" },
];
