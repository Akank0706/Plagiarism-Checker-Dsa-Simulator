/**
 * Scoring module.
 * Combines exact matching lengths, Winnowing overlap rates, TF-IDF cosine score and Jaccard indices
 * to derive a final combined 0-100 plagiarism rating.
 * Maps normalized coordinates back to raw un-normalized positions for highlights.
 */

import { MatchedSpan } from '../src/types';

/**
 * Calculates the exact character coverage ratio of overlapping matching segments.
 * Prevents double-counting if matches overlap with one another.
 */
export function calculateCoverage(
  matches: { start: number; length: number }[],
  totalLen: number
): number {
  if (totalLen === 0) return 0;
  
  const covered = new Uint8Array(totalLen);
  for (const item of matches) {
    const end = Math.min(item.start + item.length, totalLen);
    for (let i = item.start; i < end; i++) {
      covered[i] = 1;
    }
  }

  let count = 0;
  for (let i = 0; i < totalLen; i++) {
    if (covered[i] === 1) count++;
  }

  return count / totalLen;
}

/**
 * Blends sub-metrics into a single robust plagiarism percentage (0-100).
 */
export function computeBlendedScore(
  kmpCoverage: number,      // weight: 0.35
  winnowOverlap: number,    // weight: 0.30
  tfidfSimilarity: number,  // weight: 0.25
  jaccardSimilarity: number // weight: 0.10
): number {
  const score =
    0.35 * kmpCoverage +
    0.30 * winnowOverlap +
    0.25 * tfidfSimilarity +
    0.10 * jaccardSimilarity;
  
  // Return clamped percentage integer
  return Math.max(0, Math.min(100, Math.round(score * 100)));
}

/**
 * Maps a list of matches in normalized space back to original document indexes.
 * Extracts original substrings and packs them into MatchedSpans structure.
 */
export function compileHighlightSpans(
  normalizedMatches: { startInSub: number; length: number; startInRef: number }[],
  originalSubText: string,
  indexMapSub: number[],
  originalRefText: string,
  indexMapRef: number[]
): MatchedSpan[] {
  const spans: MatchedSpan[] = [];

  for (const m of normalizedMatches) {
    // Avoid boundary crashes
    if (
      m.startInSub < 0 ||
      m.startInSub + m.length > indexMapSub.length ||
      m.startInRef < 0 ||
      m.startInRef + m.length > indexMapRef.length
    ) {
      continue;
    }

    const origSubStart = indexMapSub[m.startInSub];
    const origSubEnd = indexMapSub[m.startInSub + m.length - 1];
    const origSubLen = origSubEnd - origSubStart + 1;

    const origRefStart = indexMapRef[m.startInRef];
    const origRefEnd = indexMapRef[m.startInRef + m.length - 1];
    const origRefLen = origRefEnd - origRefStart + 1;

    if (origSubLen > 0 && origRefLen > 0) {
      spans.push({
        startInSub: origSubStart,
        lengthInSub: origSubLen,
        startInRef: origRefStart,
        lengthInRef: origRefLen,
        text: originalSubText.substring(origSubStart, origSubStart + origSubLen),
      });
    }
  }

  // Deduplicate and sort spans by start coordinate
  spans.sort((a, b) => a.startInSub - b.startInSub);
  
  const mergedSpans: MatchedSpan[] = [];
  if (spans.length === 0) return mergedSpans;

  let current = { ...spans[0] };

  for (let i = 1; i < spans.length; i++) {
    const next = spans[i];
    
    // Check overlapping ranges in the submission
    if (next.startInSub <= current.startInSub + current.lengthInSub) {
      // Merge ranges
      const currentEnd = current.startInSub + current.lengthInSub;
      const nextEnd = next.startInSub + next.lengthInSub;
      
      if (nextEnd > currentEnd) {
        current.lengthInSub = nextEnd - current.startInSub;
        // Optionally update text
        current.text = originalSubText.substring(current.startInSub, current.startInSub + current.lengthInSub);
      }
    } else {
      mergedSpans.push(current);
      current = { ...next };
    }
  }
  mergedSpans.push(current);

  return mergedSpans;
}
