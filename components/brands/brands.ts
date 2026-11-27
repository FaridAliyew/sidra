/** API-backed brand display data; seller IDs and sample names are never substituted. */
export type Brand = { id: number; name: string; featured?: boolean; description?: string; image?: string; region?: string; type?: string; price?: number; sustainable?: boolean; badge?: "New" | "Trending" };
export const DESIGN_COLUMNS = [["A", "B", "C"], ["D", "E"], ["G", "H"], ["I", "K"], ["J", "M"]];
export function normalise(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
