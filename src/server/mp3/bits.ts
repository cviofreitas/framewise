/**
 * Helpers for reading individual bits out of a byte.
 *
 * A byte is just a number written with 8 binary digits ("bits"). Pulling some
 * of those digits out is the same arithmetic you use on decimal digits, only
 * in base 2 (divide by powers of 2 instead of powers of 10):
 *
 *   - keep the last N digits  ->  remainder after dividing by 2^N
 *     (like `12345 % 100 = 45` keeps the last two decimal digits)
 *   - drop the last N digits  ->  divide by 2^N and round down
 *     (like `Math.floor(12345 / 100) = 123` drops the last two decimal digits)
 */

/** Keep only the lowest `count` bits of a number. */
export function keepLowestBits(value: number, count: number): number {
  const numberOfPatterns = Math.pow(2, count); // 2^count
  return value % numberOfPatterns;
}

/** Drop the lowest `count` bits of a number, keeping the higher bits. */
export function dropLowestBits(value: number, count: number): number {
  const numberOfPatterns = Math.pow(2, count); // 2^count
  return Math.floor(value / numberOfPatterns);
}
