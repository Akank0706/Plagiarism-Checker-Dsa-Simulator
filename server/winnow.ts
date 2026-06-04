/**
 * Winnowing fingerprinting algorithm.
 * Tokenizes text into k-shingles, hashes them, and selects fingerprints using a sliding window.
 */

import crypto from 'crypto';

export interface Fingerprint {
  position: number; // Token-based position of the start of the shingle
  hash: number;     // Hashed value of the shingle
}

/**
 * Generates k-word shingles from a string.
 * Returns array of shingles and their word-index positions.
 */
export function getKShingles(text: string, k = 5): { position: number; shingle: string }[] {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const shingles: { position: number; shingle: string }[] = [];

  for (let i = 0; i <= words.length - k; i++) {
    const shingleWords = words.slice(i, i + k);
    shingles.push({
      position: i,
      shingle: shingleWords.join(" ")
    });
  }

  return shingles;
}

/**
 * Hashes a shingle to a 32-bit unsigned integer using SHA-256.
 */
export function hashShingle(s: string): number {
  const hash = crypto.createHash('sha256').update(s).digest();
  return hash.readUInt32BE(0);
}

/**
 * Performs Winnowing over a set of shingle hashes.
 * k: Shingle size (default 5 words)
 * t: Guarantee threshold (default 9 words)
 * window size w = t - k + 1
 */
export function winnowFingerprints(text: string, k = 5, t = 9): Fingerprint[] {
  const shingles = getKShingles(text, k);
  if (shingles.length === 0) {
    return [];
  }

  const hashes: { position: number; hash: number }[] = shingles.map(s => ({
    position: s.position,
    hash: hashShingle(s.shingle)
  }));

  const w = Math.max(1, t - k + 1);
  const fingerprints: Fingerprint[] = [];
  let lastMin: Fingerprint | null = null;

  // Slide window over hashes list
  for (let i = 0; i <= hashes.length - w; i++) {
    const window = hashes.slice(i, i + w);
    
    // Select minimum hash. If tie, select rightmost minimum (index max)
    let minIdx = 0;
    let minVal = window[0].hash;
    
    for (let j = 1; j < window.length; j++) {
      if (window[j].hash <= minVal) {
        minVal = window[j].hash;
        minIdx = j;
      }
    }
    
    const currentMin = {
      position: window[minIdx].position,
      hash: window[minIdx].hash
    };

    if (lastMin === null || lastMin.position !== currentMin.position) {
      fingerprints.push(currentMin);
      lastMin = currentMin;
    }
  }

  return fingerprints;
}

/**
 * Intersection helper to find matching fingerprints.
 * Returns array of matches outlining overlapping hashes and positions.
 */
export function findMatchingFingerprints(
  subFingerprints: Fingerprint[],
  refFingerprints: Fingerprint[]
): { subPosition: number; refPosition: number; hash: number }[] {
  const matches: { subPosition: number; refPosition: number; hash: number }[] = [];
  
  // Create mapping of ref hashes to their positions
  const refMap = new Map<number, number[]>();
  for (const fp of refFingerprints) {
    if (!refMap.has(fp.hash)) {
      refMap.set(fp.hash, []);
    }
    refMap.get(fp.hash)!.push(fp.position);
  }

  // Cross-reference with submission fingerprints
  for (const subFp of subFingerprints) {
    if (refMap.has(subFp.hash)) {
      const refPositions = refMap.get(subFp.hash)!;
      for (const refPos of refPositions) {
        matches.push({
          subPosition: subFp.position,
          refPosition: refPos,
          hash: subFp.hash
        });
      }
    }
  }

  return matches;
}
