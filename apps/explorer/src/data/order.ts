import type { Employee } from "./model";

// The snapshot's display language is independent of the browser's locale. IDs break collation ties.
const english = new Intl.Collator("en-US");

export function byId(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function byName(left: string, right: string, leftId: string, rightId: string) {
  return english.compare(left, right) || byId(leftId, rightId);
}

export function byEmployee(a: Employee, b: Employee) {
  return byName(a.displayName, b.displayName, a.employeeId, b.employeeId);
}
