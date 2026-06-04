/**
 * Locality-Sensitive Hashing (LSH) and MinHash logic.
 * Scales search across a document corpus to find near-duplicates in constant time.
 */

/**
 * 32-bit FNV-1a hash function with variable seeds.
 * Extremely fast and behaves deterministically as independent hash functions.
 */
export function fnv1a(str: string, seed = 0): number {
  let hash = seed ^ 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    // 32-bit integer multiplication helper
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0; // Convert to 32-bit unsigned integer
}

export class MinHasher {
  private seeds: number[];

  constructor(public numHashes = 100, seed = 42) {
    // Generate deterministic seeds
    this.seeds = [];
    let curSeed = seed;
    for (let i = 0; i < numHashes; i++) {
      curSeed = fnv1a(curSeed.toString(), 1234567);
      this.seeds.push(curSeed);
    }
  }

  /**
   * Generates a 100-dimension MinHash signature for a set of token shingles.
   */
  public generateSignature(shingles: Set<string>): Uint32Array {
    const signature = new Uint32Array(this.numHashes);
    // Initialize signature to maximum possible 32-bit value
    signature.fill(0xffffffff);

    if (shingles.size === 0) {
      return signature;
    }

    const shingleArray = Array.from(shingles);

    for (let i = 0; i < this.numHashes; i++) {
      const seed = this.seeds[i];
      let minVal = 0xffffffff;

      for (const shingle of shingleArray) {
        const hash = fnv1a(shingle, seed);
        if (hash < minVal) {
          minVal = hash;
        }
      }

      signature[i] = minVal;
    }

    return signature;
  }
}

export class LSHIndex {
  // Map of (band_index -> (band_hash_string -> array of doc_ids))
  private buckets: Map<string, string[]>[];

  constructor(public bands = 20, public rows = 5) {
    this.buckets = Array.from({ length: bands }, () => new Map<string, string[]>());
  }

  /**
   * Hashes a slice of a signature to a string key.
   */
  private getBandKey(sigSlice: Uint32Array): string {
    return Array.from(sigSlice).join(",");
  }

  /**
   * Adds a document signature to the LSH Buckets.
   */
  public add(docId: string, signature: Uint32Array): void {
    for (let b = 0; b < this.bands; b++) {
      const start = b * this.rows;
      const end = start + this.rows;
      const slice = signature.slice(start, end);
      const key = this.getBandKey(slice);

      const bandBucket = this.buckets[b];
      if (!bandBucket.has(key)) {
        bandBucket.set(key, []);
      }
      bandBucket.get(key)!.push(docId);
    }
  }

  /**
   * Queries LSH Buckets for candidate matching documents sharing at least one band collision.
   */
  public query(signature: Uint32Array): Set<string> {
    const candidates = new Set<string>();

    for (let b = 0; b < this.bands; b++) {
      const start = b * this.rows;
      const end = start + this.rows;
      const slice = signature.slice(start, end);
      const key = this.getBandKey(slice);

      const bandBucket = this.buckets[b];
      const matches = bandBucket.get(key);
      if (matches) {
        for (const docId of matches) {
          candidates.add(docId);
        }
      }
    }

    return candidates;
  }

  /**
   * Clears the index
   */
  public clear(): void {
    for (let b = 0; b < this.bands; b++) {
      this.buckets[b].clear();
    }
  }
}
