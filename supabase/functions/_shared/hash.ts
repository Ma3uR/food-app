// =====================================================================
// hash.ts
// SHA-256 hashing for ingredient sets. The hash is order-independent
// (sorts before hashing) so two callers with the same ingredients but
// different orderings hit the same recipes_cache row.
// =====================================================================

export async function ingredientHash(
  ingredients: string[],
  dietary: string[] = [],
): Promise<string> {
  const canonical = [
    ingredients
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join('|'),
    dietary
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .sort()
      .join('|'),
  ].join('::');
  const buffer = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
