import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as avataaars from "@dicebear/avataaars";
import { createAvatar } from "@dicebear/core";
import type { Plugin } from "vite";
import { parseCsv } from "../src/data/csv.ts";
import { firstName, presentationOf, type Presentation } from "./firstNames.ts";

/**
 * Illustrated avatars for every employee, drawn with Pablo Stanley's Avataaars (free for personal and commercial
 * use) through DiceBear, kept to business dress, natural colours and friendly expressions. They are made at build
 * time as one small SVG file per person, so the app itself does not grow and a page downloads only the faces it
 * shows. Nothing is stored in the repository: each build makes them again, and the same person always gets the
 * same face.
 *
 * Faces follow first names (firstNames.ts): feminine, masculine and unisex names each draw from their own
 * hairstyles, and only masculine faces may have a beard.
 *
 * Uniqueness: left to chance, some people would share a picture. So the four most visible features, hairstyle, hair
 * colour, skin tone and clothing, are dealt out: within each group, each person takes a combination no one else
 * has. Eyes, eyebrows, mouth, clothing colour, beards and glasses then vary with the employee ID.
 */

/**
 * Hairstyles by how a first name reads. No hats, hijab or turban: features are dealt out, not chosen by the person.
 * The style's "bun" is left out too: drawn as a small knot on top, it reads as a man's haircut at avatar size.
 */
export const HAIRSTYLES = {
  feminine: [
    "bigHair", "bob", "curly", "curvy", "froBand", "longButNotTooLong", "miaWallace", "straight01", "straight02",
    "straightAndStrand",
  ],
  masculine: [
    "dreads01", "frizzle", "shortCurly", "shortFlat", "shortRound", "shortWaved", "sides", "theCaesar",
    "theCaesarAndSidePart",
  ],
  // Only the two that read either way: the style's short curls and short locs look like men's haircuts.
  neutral: ["fro", "shaggy"],
} as const satisfies Record<Presentation, readonly string[]>;

/** Natural hair colours; the style's pastel pink and bright red are left out. Beards match the hair. */
const BLACK = "2c1b18";
const DARK_BROWN = "4a312c";
const BROWN = "724133";
const AUBURN = "a55728";
const LIGHT_BROWN = "b58143";
const BLONDE = "d6b370";
const GREY = "e8e1e1";

/**
 * The style's five natural skin tones, light to dark (its orange and yellow tones are left out), each with the hair
 * colours that stand out against it. The hair is a flat shape, so hair within 12 of the skin in OKLab (x100) reads
 * as a bald head; those pairs are left out, such as auburn hair on the matching mid-brown skin.
 */
export const HAIR_FOR_SKIN = {
  ffdbb4: [BLACK, DARK_BROWN, BROWN, AUBURN, LIGHT_BROWN, BLONDE], // not grey (6.1)
  edb98a: [BLACK, DARK_BROWN, BROWN, AUBURN, LIGHT_BROWN, GREY], // not blonde (5.0)
  d08b5b: [BLACK, DARK_BROWN, BROWN, AUBURN, GREY], // not light brown (6.0) or blonde (10.0)
  ae5d29: [BLACK, DARK_BROWN, BROWN, BLONDE, GREY], // not auburn (2.4) or light brown (8.9)
  "614335": [BLACK, AUBURN, LIGHT_BROWN, BLONDE, GREY], // not dark brown (7.3) or brown (3.2)
} as const;

type SkinTone = keyof typeof HAIR_FOR_SKIN;
type HairColor = (typeof HAIR_FOR_SKIN)[SkinTone][number];

/** Every allowed pairing of skin tone and hair colour. */
const SKIN_AND_HAIR = Object.entries(HAIR_FOR_SKIN).flatMap(([skinTone, hairColors]) =>
  hairColors.map((hairColor) => ({ skinTone: skinTone as SkinTone, hairColor: hairColor as HairColor })),
);

/** Business dress: blazers, collars and plain shirts; no hoodies, overalls or graphic tees. */
export const CLOTHING = ["blazerAndShirt", "blazerAndSweater", "collarAndSweater", "shirtCrewNeck", "shirtVNeck"] as const;

/** Muted clothing colours: charcoal, navy, slate, blue, grey and off-white. */
const CLOTHES_COLORS = ["262e33", "25557c", "3c4f5c", "5199e4", "929598", "e6e6e6"];

/** Friendly expressions only: no eye rolls, tears, tongues, screams or grimaces. */
export const EYES = ["default", "happy"] as const;
export const EYEBROWS = ["defaultNatural", "flatNatural", "raisedExcitedNatural"] as const;
export const MOUTHS = ["default", "smile", "twinkle"] as const;

/** Tidy beards only, for some masculine faces. */
export const BEARDS = ["beardLight", "beardMedium"] as const;
const BEARD_PROBABILITY = 35;

/** Clear glasses only: no sunglasses or eyepatch. Frames in black, slate or grey. */
export const GLASSES = ["prescription01", "prescription02", "round"] as const;
const GLASSES_PROBABILITY = 20;
const FRAME_COLORS = ["262e33", "3c4f5c", "929598"];

/** A prime that shares no factor with any group's number of looks, so probing visits every look before repeating. */
const PROBE_STEP = 7919;

type Hairstyle = (typeof HAIRSTYLES)[Presentation][number];

export interface Person {
  employeeId: string;
  displayName: string;
}

export interface Look {
  presentation: Presentation;
  hairstyle: Hairstyle;
  hairColor: HairColor;
  skinTone: SkinTone;
  clothing: (typeof CLOTHING)[number];
}

function hash32(text: string): number {
  return createHash("sha256").update(text).digest().readUInt32BE(0);
}

function looksIn(presentation: Presentation): number {
  return HAIRSTYLES[presentation].length * SKIN_AND_HAIR.length * CLOTHING.length;
}

function lookAt(presentation: Presentation, slot: number): Look {
  const hairstyles: readonly Hairstyle[] = HAIRSTYLES[presentation];
  let rest = slot;
  const take = <T>(options: readonly T[]): T => {
    const option = options[rest % options.length]!;
    rest = Math.floor(rest / options.length);
    return option;
  };
  return { presentation, hairstyle: take(hairstyles), ...take(SKIN_AND_HAIR), clothing: take(CLOTHING) };
}

/** People whose first name is not yet in firstNames.ts are drawn as unisex until it is added. */
function presentationFor(person: Person): Presentation {
  return presentationOf(person.displayName) ?? "neutral";
}

const lookKey = (look: Look) => `${look.hairstyle}|${look.hairColor}|${look.skinTone}|${look.clothing}`;

/**
 * Deals each employee a look no one else has. People are taken in ID order and each takes the first free look in
 * their group at or after a starting point hashed from their ID, so adding people later in ID order leaves earlier
 * faces alone. A look is taken for every group at once, since the unisex group shares some hairstyles.
 */
export function assignLooks(people: readonly Person[]): Map<string, Look> {
  const taken = new Set<string>();
  const looks = new Map<string, Look>();
  for (const person of [...people].sort((a, b) => a.employeeId.localeCompare(b.employeeId))) {
    const presentation = presentationFor(person);
    const size = looksIn(presentation);
    let slot = hash32(person.employeeId) % size;
    let look = lookAt(presentation, slot);
    for (let tries = 1; taken.has(lookKey(look)); tries++) {
      if (tries >= size) throw new Error(`No ${presentation} look left for ${person.employeeId}.`);
      slot = (slot + PROBE_STEP) % size;
      look = lookAt(presentation, slot);
    }
    taken.add(lookKey(look));
    looks.set(person.employeeId, look);
  }
  return looks;
}

/** The drawing options for one person. The employee ID picks the features that are not dealt out. */
export function avatarOptions(employeeId: string, look: Look) {
  return {
    seed: employeeId,
    top: [look.hairstyle],
    topProbability: 100,
    hairColor: [look.hairColor],
    facialHairColor: [look.hairColor],
    skinColor: [look.skinTone],
    clothing: [look.clothing],
    clothesColor: [...CLOTHES_COLORS],
    eyes: [...EYES],
    eyebrows: [...EYEBROWS],
    mouth: [...MOUTHS],
    facialHair: [...BEARDS],
    facialHairProbability: look.presentation === "masculine" ? BEARD_PROBABILITY : 0,
    accessories: [...GLASSES],
    accessoriesProbability: GLASSES_PROBABILITY,
    accessoriesColor: [...FRAME_COLORS],
  };
}

/** The picture for one person: a transparent background, so the page can fill the circle with a department colour. */
export function avatarSvg(employeeId: string, look: Look): string {
  // The smile artwork uses a fixed tongue fill outside the configurable skin, hair and clothing palettes.
  return createAvatar(avataaars, avatarOptions(employeeId, look)).toString().replaceAll("#FF4F6D", "#886380");
}

export interface AvatarSet {
  /** Changes whenever any picture changes, so the files can be cached for good under it. */
  version: string;
  files: Map<string, string>;
  /** First names not yet in firstNames.ts. */
  unlistedNames: string[];
}

export function buildAvatars(people: readonly Person[]): AvatarSet {
  const files = new Map<string, string>();
  for (const [id, look] of assignLooks(people)) files.set(id, avatarSvg(id, look));
  const digest = createHash("sha256");
  for (const id of [...files.keys()].sort()) digest.update(id).update(files.get(id)!);
  const unlistedNames = [...new Set(people.filter((p) => !presentationOf(p.displayName)).map((p) => firstName(p.displayName)))];
  return { version: digest.digest("hex").slice(0, 10), files, unlistedNames };
}

const VIRTUAL = "virtual:avatars";
const RESOLVED = `\0${VIRTUAL}`;

/**
 * Serves /avatars/<version>/<employee ID>.svg from the dev server and writes the same files into a production
 * build. The app learns the folder from `import { avatarBase } from "virtual:avatars"`.
 */
export function avatarsPlugin(employeesCsv: string): Plugin {
  let set: AvatarSet | undefined;
  const avatars = () => {
    set ??= buildAvatars(
      parseCsv(readFileSync(employeesCsv, "utf8")).map((row) => ({ employeeId: row.employeeId!, displayName: row.displayName! })),
    );
    return set;
  };
  const folder = () => `avatars/${avatars().version}/`;

  return {
    name: "employee-avatars",
    buildStart() {
      const unlisted = avatars().unlistedNames;
      if (unlisted.length) this.warn(`Drawn as unisex until added to plugins/firstNames.ts: ${unlisted.join(", ")}`);
    },
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : undefined),
    load: (id) => (id === RESOLVED ? `export const avatarBase = ${JSON.stringify(`/${folder()}`)};` : undefined),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = /^\/avatars\/([0-9a-f]+)\/([A-Z]+-\d+)\.svg$/.exec(req.url ?? "");
        const svg = match && match[1] === avatars().version ? avatars().files.get(match[2]!) : undefined;
        if (!svg) return next();
        res.setHeader("Content-Type", "image/svg+xml");
        res.end(svg);
      });
    },
    // Written beside the bundle rather than emitted into it, so the build log does not list 1,035 files.
    writeBundle(output) {
      if (!output.dir) return;
      const target = join(output.dir, folder());
      mkdirSync(target, { recursive: true });
      for (const [id, svg] of avatars().files) writeFileSync(join(target, `${id}.svg`), svg);
      this.info(`wrote ${avatars().files.size} avatars to ${folder()}`);
    },
  };
}
