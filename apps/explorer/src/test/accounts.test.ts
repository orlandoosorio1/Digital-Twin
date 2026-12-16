import { expect, it } from "vitest";
import { accountIndex, prepareAccounts } from "../data/snapshot";
import { matchedPage, routes } from "../prerender";

const needsAccounts = (path: string, search = "") => matchedPage(path, search)?.accounts ?? false;

it("prepares both sides of every account for the initial record render", () => {
  const index = accountIndex();
  expect(prepareAccounts()).toBeUndefined();
  expect(accountIndex()).toBe(index);
  expect(index.accounts).toHaveLength(12_483);
  for (const lookup of [index.accountsByEmployee, index.accountsBySystem]) {
    const rows = [...lookup.values()].flat();
    expect(rows).toHaveLength(index.accounts.length);
    expect(new Set(rows).size).toBe(index.accounts.length);
  }
  expect(index.accounts.every((account) => index.accountsByEmployee.get(account.employeeId)?.includes(account))).toBe(true);
  expect(index.accounts.every((account) => index.accountsBySystem.get(account.systemId)?.includes(account))).toBe(true);
});

it("only the 1,065 fixed record views and active simulation runs need accounts", () => {
  const paths = routes();
  expect(paths.filter((path) => needsAccounts(path))).toEqual(
    paths.filter((path) => path.startsWith("/people/") || path.startsWith("/systems/")),
  );
  expect(paths.filter((path) => !needsAccounts(path))).toHaveLength(70);
  for (let i = 1; i <= 8; i++) expect(needsAccounts("/simulations", "?run=S" + i)).toBe(true);
  expect(needsAccounts("/simulations", "?run=unknown")).toBe(false);
  expect(needsAccounts("/people/%45MP-000006")).toBe(true);
  expect(needsAccounts("/systems/SYS-008/")).toBe(true);
  expect(needsAccounts("/people/unknown")).toBe(false);
  expect(needsAccounts("/systems/unknown")).toBe(false);
  expect(needsAccounts("/search", "?q=account")).toBe(false);
});
