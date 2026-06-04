/**
 * Rabin-Karp sliding window matcher with rolling hashes.
 * Rapidly computes exact overlaps of window size W between a submission and a reference text.
 */

interface RabinKarpMatch {
  startInSub: number;
  startInRef: number;
  length: number;
  text: string;
}

/**
 * Rabin-Karp Windowed Search
 * Finds all exact matching segments of length W between text (submission) and ref (reference).
 * base: size of alphabet (default 256)
 * mod: large prime (default 10^9 + 7)
 */
export function rabinKarpWindows(
  text: string,
  ref: string,
  w = 40,
  base = 256,
  mod = 1000000007
): RabinKarpMatch[] {
  const matches: RabinKarpMatch[] = [];
  const textLen = text.length;
  const refLen = ref.length;

  if (textLen < w || refLen < w) {
    return matches;
  }

  // Precompute powp = (base^(w-1)) % mod
  let powp = 1;
  for (let i = 0; i < w - 1; i++) {
    powp = (powp * base) % mod;
  }

  // Hash reference windows and store in a Map: hash -> array of start positions
  const refHashes = new Map<number, number[]>();
  let hr = 0;

  // Initialize hash of first window of reference
  for (let i = 0; i < w; i++) {
    hr = (hr * base + ref.charCodeAt(i)) % mod;
  }
  refHashes.set(hr, [0]);

  // Slide through remaining windows in reference
  for (let i = w; i < refLen; i++) {
    const prevChar = ref.charCodeAt(i - w);
    const nextChar = ref.charCodeAt(i);
    // Roll the hash
    hr = ((hr - prevChar * powp) % mod + mod) % mod;
    hr = (hr * base + nextChar) % mod;
    
    if (!refHashes.has(hr)) {
      refHashes.set(hr, []);
    }
    refHashes.get(hr)!.push(i - w + 1);
  }

  // Scan the submission (text) for matching hashes
  let h = 0;
  // Initialize hash of first window in sub
  for (let i = 0; i < w; i++) {
    h = (h * base + text.charCodeAt(i)) % mod;
  }

  const checkMatch = (subIdx: number) => {
    const positionsInRef = refHashes.get(h);
    if (positionsInRef) {
      for (const refIdx of positionsInRef) {
        // Double check for collision (character matching)
        const subStr = text.substring(subIdx, subIdx + w);
        const refStr = ref.substring(refIdx, refIdx + w);
        if (subStr === refStr) {
          matches.push({
            startInSub: subIdx,
            startInRef: refIdx,
            length: w,
            text: subStr,
          });
        }
      }
    }
  };

  // Check first window
  checkMatch(0);

  // Slide through remaining windows in sub
  for (let i = w; i < textLen; i++) {
    const prevChar = text.charCodeAt(i - w);
    const nextChar = text.charCodeAt(i);
    h = ((h - prevChar * powp) % mod + mod) % mod;
    h = (h * base + nextChar) % mod;
    checkMatch(i - w + 1);
  }

  return mergeRKMatches(matches);
}

/**
 * Greedily merges overlapping or adjacent Rabin-Karp matches of size W
 * into longer contiguous matching span segments.
 */
function mergeRKMatches(matches: RabinKarpMatch[]): RabinKarpMatch[] {
  if (matches.length === 0) return [];

  // Sort matches by submission start index
  matches.sort((a, b) => a.startInSub - b.startInSub);

  const merged: RabinKarpMatch[] = [];
  let current = { ...matches[0] };

  for (let i = 1; i < matches.length; i++) {
    const next = matches[i];
    
    // Check if the next segment overlaps in BOTH submission and reference
    const offsetSub = next.startInSub - current.startInSub;
    const offsetRef = next.startInRef - current.startInRef;
    
    // If they represent the same continuous match sequence
    if (offsetSub <= current.length && offsetSub === offsetRef) {
      // Extend current match length
      current.length = Math.max(current.length, offsetSub + next.length);
    } else {
      merged.push({ ...current });
      current = { ...next };
    }
  }
  merged.push({ ...current });

  return merged;
}
