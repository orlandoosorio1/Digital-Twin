import { createContext, useContext, type CSSProperties } from "react";
import { groups, type Page } from "./content";
import { DEPARTMENT_COLORS } from "@explorer/data/departmentColors";
export const designs = {
  dispatch: {
    name: "Dispatch",
    family: "Barlow Condensed & Source Sans 3",
    scale: [14, 16, 20, 28, 40, 56, 76],
    tokens: {
      paper: "#f5f8fa",
      ink: "#182233",
      secondary: "#405366",
      accent: "#00615c",
      rule: "#a6b6c2",
      wash: "#dee9ee",
    },
    palette: [
      "465369",
      "192665",
      "ae4220",
      "006e80",
      "ab8416",
      "681141",
      "4b96ba",
      "738ea0",
      "5d737c",
      "909aa2",
      "5c6c81",
      "7a847f",
      "445165",
    ],
  },
  counsel: {
    name: "Counsel",
    family: "Alegreya & Alegreya SC",
    scale: [16, 19, 24, 34, 48, 72, 90],
    tokens: {
      paper: "#f9fbfc",
      ink: "#0c3231",
      secondary: "#425b5b",
      accent: "#884628",
      rule: "#abbfbe",
      wash: "#e6eeee",
    },
    palette: [
      "bdc9cd",
      "6199f0",
      "ce714a",
      "69d49b",
      "fce987",
      "b699ae",
      "cec6f6",
      "cfd1b9",
      "9faeb4",
      "e9dedd",
      "a2aeb3",
      "a7cfc7",
      "8aabbd",
    ],
  },
  register: {
    name: "Register",
    family: "Archivo",
    scale: [14, 16, 22, 36, 60, 96, 256],
    tokens: {
      paper: "#ffffff",
      ink: "#101010",
      secondary: "#505050",
      accent: "#c1270b",
      rule: "#bcbcbc",
      wash: "#eeeeee",
    },
    palette: [
      "545454",
      "122c63",
      "b72c0b",
      "006d71",
      "a78704",
      "783093",
      "568ccd",
      "817f77",
      "a4a4a4",
      "647074",
      "969087",
      "4a5661",
      "6a6366",
    ],
  },
};
export type Direction = keyof typeof designs;
export type View = Page | "specimen";
export const labels = {
  home: "Firm",
  people: "People",
  person: "Profile",
  engagement: "Engagement",
  statement: "Agreement",
  organization: "Organization",
  specimen: "Specimen",
};
export const views = Object.keys(labels) as View[];
export const num = (i: number) => String(i).padStart(2, "0");
export const folio = (page: View) => num(views.indexOf(page) + 1);
export const Context = createContext<Direction>("register");
export const useDesign = () => useContext(Context);
export const href = (k: Direction, page: View) => k + "-" + page + ".html";
export function tokens(k: Direction) {
  const { tokens, scale } = designs[k];
  return Object.fromEntries([
    ...Object.entries(tokens).map(([n, v]) => ["--" + n, v]),
    ...scale.map((s, i) => ["--s" + i, s + "px"]),
  ]) as CSSProperties;
}
export function paint(k: Direction, id: string) {
  const index = groups.findIndex((d) => d.departmentId === id);
  return index < 0 ? DEPARTMENT_COLORS[id]!.strong : "#" + designs[k].palette[index];
}
function luminance(hex: string) {
  return hex
    .slice(1)
    .match(/../g)!
    .reduce((sum, s, i) => {
      const x = parseInt(s, 16) / 255;
      return sum + [0.2126, 0.7152, 0.0722][i]! * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    }, 0);
}
export function pairs(k: Direction) {
  const t = designs[k].tokens;
  return (["ink", "secondary", "accent"] as const).flatMap((fg) =>
    (["paper", "wash"] as const).map((bg) => ({
      fg,
      bg,
      ratio: (luminance(t[bg]) + 0.05) / (luminance(t[fg]) + 0.05),
    })),
  );
}
