/** Cuántas hay: las luciérnagas de un nivel se guardan como un bit cada una. */
export function countBits(n: number) {
  return (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
}
