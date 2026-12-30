/** A round chart maximum that is at least `n` (1, 2, 2.5, 5 or 10 times a power of ten). */
export function niceMax(n: number) {
  if (n <= 4) return Math.max(n, 1)
  const pow = 10 ** Math.floor(Math.log10(n))
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((m) => m >= n) ?? n
}
