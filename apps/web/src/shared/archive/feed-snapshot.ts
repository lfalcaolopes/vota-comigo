export type FeedSnapshot<Item> = {
  items: Item[];
  order: Record<string, number[]>;
  membership: Record<string, Record<string, number[]> | number[]>;
};

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}

export function readPagination(params: URLSearchParams) {
  const limit = Number(params.get("limit") ?? 20);
  const offset = Number(params.get("offset") ?? 0);
  return {
    limit: Number.isFinite(limit) ? Math.max(1, Math.trunc(limit)) : 20,
    offset: Number.isFinite(offset) ? Math.max(0, Math.trunc(offset)) : 0,
  };
}

// Each filter dimension was captured by asking the real API for one value at a
// time; values of the same dimension are OR-ed and dimensions are AND-ed, which
// is exactly how the API combined them.
export function idsMatchingAny(
  index: Record<string, number[]>,
  values: readonly string[],
  normalize: (value: string) => string = (value) => value,
): Set<number> {
  const wanted = new Set(values.map(normalize));
  const ids = new Set<number>();
  for (const [key, members] of Object.entries(index)) {
    if (wanted.has(normalize(key))) members.forEach((id) => ids.add(id));
  }
  return ids;
}

export function paginate<Item>(
  ordered: Item[],
  { limit, offset }: { limit: number; offset: number },
) {
  return {
    items: ordered.slice(offset, offset + limit),
    total: ordered.length,
    limit,
    offset,
  };
}
