/** A pinch may turn into a drag. Never let a cancelled gesture become a tap,
 * or treat the implicit capture loss after pointerup as a second release. */
export function releaseContact<T>(contacts: Map<number, T>, event: Pick<PointerEvent, "pointerId" | "type">) {
  if (!contacts.delete(event.pointerId)) return null;
  if (event.type !== "pointerup") contacts.clear();
  return {
    remaining: contacts.size,
    resume: contacts.size === 1 ? contacts.values().next().value : undefined,
  };
}
