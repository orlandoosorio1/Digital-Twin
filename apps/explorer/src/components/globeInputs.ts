import { departmentColor } from "../data/departmentColors";
import { company } from "../data/snapshot";
import { placeOnGlobe } from "../geometry/globe";

// All three views keep the same membership and colours in snapshot order.
// Shelving or filtering a copy never changes a person's band.
export const globeGroups = Object.freeze(
  company.departments.map((department) => ({
    ...department,
    color: departmentColor(department.departmentId),
    members: Object.freeze(
      (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
    ),
  } as const)),
);

// Only the overview and simulations need individual positions. Mutable cameras,
// projected points and depth ordering belong to each view.
function placePeople() {
  const points = placeOnGlobe(globeGroups.map((group) => group.members));
  const byId = new Map(points.map((point) => [point.employeeId, point]));
  return { points, pointFor: (id: string) => byId.get(id) } as const;
}

let placement: ReturnType<typeof placePeople> | undefined;
export function globePlacement() {
  return (placement ??= placePeople());
}
