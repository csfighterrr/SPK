/**
 * Export utilities for GDSS results.
 * Supports CSV and JSON formats.
 */

import type { GDSSResult } from './types';
import { fmt4 } from './debug';

/**
 * Export GDSS results as a JSON string.
 *
 * @param result - Complete GDSS result.
 * @returns Formatted JSON string (2-space indent).
 */
export function exportAsJSON(result: GDSSResult): string {
  return JSON.stringify(result, null, 2);
}

/**
 * Export GDSS results as a CSV string with multiple sections.
 *
 * @param result - Complete GDSS result.
 * @param alternativeNames - Names of alternatives for labeling.
 * @param dmNames - Names of decision-makers for labeling.
 * @returns CSV string.
 */
export function exportAsCSV(
  result: GDSSResult,
  alternativeNames: string[],
  dmNames: string[]
): string {
  const lines: string[] = [];

  // --- Section 1: Per-DM TOPSIS Results ---
  lines.push('=== TOPSIS RESULTS PER DECISION-MAKER ===');
  lines.push('');

  for (const topsis of result.topsisResults) {
    lines.push(`--- ${topsis.dmName} (${topsis.dmId}) ---`);
    lines.push('');

    // Closeness coefficients and rankings
    lines.push('Alternative,Closeness Coefficient,Rank');
    for (let i = 0; i < topsis.closenessCoefficients.length; i++) {
      lines.push(
        `${alternativeNames[i]},${fmt4(topsis.closenessCoefficients[i])},${topsis.rankings[i]}`
      );
    }
    lines.push('');
  }

  // --- Section 2: Borda Count Aggregation ---
  lines.push('=== BORDA COUNT GROUP AGGREGATION ===');
  lines.push('');

  // Header
  const dmHeaders = dmNames.map((name, k) => `${name} (points)`).join(',');
  const header = `Alternative,${dmHeaders},Total Borda,Final Rank,Tie Indicator`;
  lines.push(header);

  const { bordaScores, totalBorda, finalRankings, ties } =
    result.bordaResult;

  for (let i = 0; i < alternativeNames.length; i++) {
    const dmPoints = bordaScores.map((dmRow) => dmRow[i].toString()).join(',');
    const tieStr = ties[i] ? 'Yes' : 'No';
    // Escape alternative names with quotes if they contain commas
    const safeName = alternativeNames[i].includes(',')
      ? `"${alternativeNames[i]}"`
      : alternativeNames[i];
    lines.push(
      `${safeName},${dmPoints},${totalBorda[i]},${finalRankings[i]},${tieStr}`
    );
  }

  return lines.join('\n');
}

/**
 * Trigger a file download in the browser.
 *
 * @param content - File content string.
 * @param filename - Suggested filename.
 * @param mimeType - MIME type (e.g. 'application/json', 'text/csv').
 */
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
