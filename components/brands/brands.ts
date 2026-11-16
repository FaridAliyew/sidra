/** The only seller fields permitted in the public brand directory. */
export type Brand = { id: number; name: string };

export function normalise(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
