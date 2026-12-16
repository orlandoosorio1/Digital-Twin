import { describe, expect, it } from "vitest";
import { layOutOrbit, peopleFinder } from "../components/orbit";
import { byEmployee, byId, byName } from "../data/order";
import { sortByName } from "../data/queries";
import { company } from "../data/snapshot";
import { render } from "../prerender";

describe("publication order", () => {
  it("uses English ordering for names and resolves equivalent strings by stable ID", () => {
    expect(byName("Aaron Byrne", "Ada Asher", "2", "1")).toBeLessThan(0);
    expect(byName("Alejandro Christian", "Alejandro Díaz", "2", "1")).toBeLessThan(0);
    expect(byName("María", "Mari\u0301a", "2", "1")).toBeGreaterThan(0);
    expect(byName("María", "María", "1", "1")).toBe(0);
    expect(["WS-002", "", "WS-001"].sort(byId)).toEqual(["", "WS-001", "WS-002"]);
  });

  it("keeps equal names in the same order in the directory, finder and orbit", () => {
    const leader = company.employed.find((employee) => employee.managerId === null)!;
    const reports = ["B", "A"].map((employeeId) => ({
      ...leader, employeeId, displayName: "García", managerId: leader.employeeId,
    }));
    expect(byEmployee(reports[0]!, reports[1]!)).toBeGreaterThan(0);
    const ordered = [...reports].reverse();
    expect(sortByName(reports)).toEqual(ordered);
    expect(peopleFinder(reports)("garcia")).toEqual(ordered);
    const orbit = layOutOrbit([leader, ...reports], [leader.departmentId]);
    expect(orbit.root.children.map((node) => node.person)).toEqual(ordered);
  });

  it("places the named workstream lead above the alphabetical roster", () => {
    const { html } = render("/workstreams/WS-003-BAL");
    const firstRow = html.split("<tbody>")[1]!.split("</tr>")[0]!;
    expect(firstRow).toContain('href="/people/EMP-000781"');
  });
});
