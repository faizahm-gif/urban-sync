/** Reads every page of a Serverpod list (the server caps a page at 200). */
export const PAGE_SIZE = 200;
/** Safety stop so a misbehaving server cannot make the twin loop forever. */
const MAX_PAGES = 50;

export async function fetchAllPages<T>(load: (page: { limit: number; offset: number }) => Promise<T[]>): Promise<T[]> {
  const all: T[] = [];
  for (let i = 0; i < MAX_PAGES; i++) {
    const page = await load({ limit: PAGE_SIZE, offset: i * PAGE_SIZE });
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return all;
}
