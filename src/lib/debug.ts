/**
 * Debug utilities for TOPSIS/Borda computation tracing.
 * Activated via ?debug=1 query parameter in the URL.
 */

/** Check if debug mode is enabled via URL parameter */
export function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('debug') === '1';
}

/** Round a number to 4 decimal places */
export function r4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** Format a number to 4 decimal places as string */
export function fmt4(value: number): string {
  if (Math.abs(value) < 0.0001 && value !== 0) {
    return value.toExponential(4);
  }
  return value.toFixed(4);
}

/** Log a labelled matrix to console */
export function logMatrix(label: string, matrix: number[][]): void {
  console.log(
    `${label}:\n${matrix.map((row) => row.map((v) => fmt4(v)).join('\t')).join('\n')}`
  );
}

/** Log a labelled vector to console */
export function logVector(label: string, vector: number[]): void {
  console.log(`${label}: [${vector.map((v) => fmt4(v)).join(', ')}]`);
}
