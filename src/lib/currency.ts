/**
 * Currency formatting utility.
 * All Rp values use Indonesian locale formatting.
 */

const rpFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0
});

/**
 * Format a number as Indonesian Rupiah (Rp X.XXX).
 */
export function formatRp(value: number): string {
  return rpFormatter.format(value);
}

/**
 * Format a number for display (no currency symbol, just Rp-prefixed).
 * Handles very large numbers gracefully.
 */
export function formatRpShort(value: number): string {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `Rp ${(value / 1_000).toFixed(0)}K`;
  }
  return `Rp ${value.toFixed(0)}`;
}
