import * as avataaars from "@dicebear/avataaars";
import { createAvatar } from "@dicebear/core";
import { describe, expect, it } from "vitest";
import {
  assignLooks,
  avatarOptions,
  BEARDS,
  buildAvatars,
  CLOTHING,
  EYEBROWS,
  EYES,
  GLASSES,
  HAIR_FOR_SKIN,
  HAIRSTYLES,
  MOUTHS,
} from "../../plugins/avatars";
import { FEMININE_NAMES, firstName, MASCULINE_NAMES, presentationOf, UNISEX_NAMES } from "../../plugins/firstNames";
import { DEPARTMENT_COLORS } from "../data/departmentColors";
import { company } from "../data/snapshot";

const people = company.employees.map(({ employeeId, displayName }) => ({ employeeId, displayName }));

describe("employee avatars", () => {
  it("gives every person, current or departed, a look and a picture no one else has", () => {
    const looks = assignLooks(people);
    const keys = [...looks.values()].map((l) => `${l.hairstyle}|${l.hairColor}|${l.skinTone}|${l.clothing}`);
    expect(looks.size).toBe(people.length);
    expect(new Set(keys).size).toBe(people.length);

    const { files } = buildAvatars(people);
    expect(files.size).toBe(people.length);
    expect(new Set(files.values()).size).toBe(people.length);
  });

  it("draws the same faces on every build", () => {
    const first = buildAvatars(people);
    const second = buildAvatars([...people].reverse());
    expect(second.version).toBe(first.version);
    expect(second.files.get("EMP-000006")).toBe(first.files.get("EMP-000006"));
  });

  it("keeps an existing person's look when someone joins later in ID order", () => {
    const before = assignLooks(people);
    const after = assignLooks([...people, { employeeId: "EMP-999999", displayName: "Grace Newcomer" }]);
    for (const { employeeId } of people) expect(after.get(employeeId)).toEqual(before.get(employeeId));
  });

  it("knows how every first name in the firm reads, and lists each name once", () => {
    const unlisted = [...new Set(people.map((p) => firstName(p.displayName)))].filter((n) => !presentationOf(n));
    expect(unlisted, "add these to plugins/firstNames.ts").toEqual([]);
    const listed = [...FEMININE_NAMES, ...MASCULINE_NAMES, ...UNISEX_NAMES];
    expect(new Set(listed).size).toBe(listed.length);
    expect(buildAvatars(people).unlistedNames).toEqual([]);
  });

  it("draws what was dealt and agreed: matching hairstyles, beards only on masculine faces, business dress", () => {
    for (const [id, look] of assignLooks(people)) {
      const person = people.find((p) => p.employeeId === id)!;
      expect(look.presentation, id).toBe(presentationOf(person.displayName));

      const drawn = createAvatar(avataaars, avatarOptions(id, look)).toJson().extra;
      expect([drawn.top, drawn.hairColor, drawn.skinColor, drawn.clothing], id).toEqual([
        look.hairstyle,
        `#${look.hairColor}`,
        `#${look.skinTone}`,
        look.clothing,
      ]);
      expect(HAIRSTYLES[look.presentation] as readonly string[], id).toContain(drawn.top);
      expect(HAIR_FOR_SKIN[look.skinTone] as readonly string[], id).toContain(look.hairColor);
      expect(CLOTHING as readonly string[]).toContain(drawn.clothing);
      expect(EYES as readonly string[]).toContain(drawn.eyes);
      expect(EYEBROWS as readonly string[]).toContain(drawn.eyebrows);
      expect(MOUTHS as readonly string[]).toContain(drawn.mouth);
      if (drawn.accessories !== undefined) expect(GLASSES as readonly string[], id).toContain(drawn.accessories);
      if (look.presentation === "masculine") {
        if (drawn.facialHair !== undefined) expect(BEARDS as readonly string[], id).toContain(drawn.facialHair);
      } else {
        expect(drawn.facialHair, id).toBeUndefined();
      }
    }
  });

  it("matches the names that were drawn wrongly before", () => {
    const looks = assignLooks(people);
    const presentationOfId = (id: string) => looks.get(id)?.presentation;
    expect(presentationOfId("EMP-000842")).toBe("feminine"); // Bethany Stephens
    expect(presentationOfId("EMP-000433")).toBe("feminine"); // Allison Walters
    expect(presentationOfId("EMP-001014")).toBe("masculine"); // Yusuf Demir
    expect(presentationOfId("EMP-000189")).toBe("neutral"); // Jordan Baker
  });

  it("has a colour for every department", () => {
    for (const d of company.departments) expect(DEPARTMENT_COLORS[d.departmentId], d.departmentId).toBeDefined();
  });
});
