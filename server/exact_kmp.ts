/**
 * Knuth-Morris-Pratt (KMP) exact string matching algorithm.
 * Computes Longest Prefix Suffix (LPS) array and finds exact occurrences of a pattern in a text.
 */

export function computeLPS(pattern: string): number[] {
  const m = pattern.length;
  const lps = new Array(m).fill(0);
  let len = 0; // Length of the previous longest prefix suffix
  let i = 1;

  while (i < m) {
    if (pattern[i] === pattern[len]) {
      len++;
      lps[i] = len;
      i++;
    } else {
      if (len !== 0) {
        len = lps[len - 1]; // Fallback in the LPS table
      } else {
        lps[i] = 0;
        i++;
      }
    }
  }
  return lps;
}

/**
 * Searches for all occurrences of pattern in text using KMP.
 * Returns an array of starting indices in the text.
 */
export function kmpSearch(text: string, pattern: string): number[] {
  const n = text.length;
  const m = pattern.length;
  const matches: number[] = [];

  if (m === 0 || n === 0 || m > n) {
    return matches;
  }

  const lps = computeLPS(pattern);
  let i = 0; // index for text
  let j = 0; // index for pattern

  while (i < n) {
    if (pattern[j] === text[i]) {
      i++;
      j++;
    }

    if (j === m) {
      matches.push(i - j);
      j = lps[j - 1];
    } else if (i < n && pattern[j] !== text[i]) {
      if (j !== 0) {
        j = lps[j - 1];
      } else {
        i++;
      }
    }
  }

  return matches;
}

/**
 * Extracts sections of a text that exactly match segments of a reference text.
 * Divides the input into chunks (e.g. sentences or token blocks) and searches
 * for them in the reference using KMP.
 */
export function getKMPExactMatches(
  normalizedSub: string,
  normalizedRef: string,
  minPhraseLen = 30
): { startInSub: number; length: number; startInRef: number }[] {
  const matches: { startInSub: number; length: number; startInRef: number }[] = [];
  
  // Slide a window of size minPhraseLen over normalizedSub. If it matches in normalizedRef, record it.
  // To avoid redundant/overlapping sub-matches, we can perform a greedy search,
  // or simple interval merging. Let's design a grease-fast exact match finder:
  let i = 0;
  const n = normalizedSub.length;
  
  while (i <= n - minPhraseLen) {
    const pattern = normalizedSub.substring(i, i + minPhraseLen);
    const refPositions = kmpSearch(normalizedRef, pattern);
    
    if (refPositions.length > 0) {
      // We found a match! Let's extend it as long as possible
      let matchLen = minPhraseLen;
      while (i + matchLen < n && refPositions[0] + matchLen < normalizedRef.length) {
        if (normalizedSub[i + matchLen] === normalizedRef[refPositions[0] + matchLen]) {
          matchLen++;
        } else {
          break;
        }
      }
      
      matches.push({
        startInSub: i,
        length: matchLen,
        startInRef: refPositions[0],
      });
      
      // Advance past this match
      i += matchLen;
    } else {
      i++;
    }
  }
  
  return matches;
}
