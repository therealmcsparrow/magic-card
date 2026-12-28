/** The entries of a list that is also written by hand, each with an id of its own: a missing or repeated one becomes `anim-<n>`, the same on every read. */
export function withEntryIds<T extends { id: string }>(list: T[]): T[] {
  const taken = new Set(list.map((x) => x.id));
  const seen = new Set<string>();
  return list.map((x, i) => {
    let { id } = x;
    if (id && typeof id === 'string' && !seen.has(id)) {
      seen.add(id);
      return x;
    }
    for (let n = i; taken.has((id = `anim-${n}`)); n++);
    taken.add(id);
    return { ...x, id };
  });
}
