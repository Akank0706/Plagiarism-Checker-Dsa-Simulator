/**
 * Similarity metrics module.
 * Implements Word-level TF-IDF Vectorization, Cosine Similarity, and n-gram Jaccard Overlap indices.
 */

/**
 * Builds word-level n-grams (default 4 words) from normalized text.
 */
export function getWordNGrams(text: string, n = 4): Set<string> {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const ngrams = new Set<string>();

  for (let i = 0; i <= words.length - n; i++) {
    const ngram = words.slice(i, i + n).join(" ");
    ngrams.add(ngram);
  }

  return ngrams;
}

/**
 * Calculates Jaccard Similarity between two sets.
 * J(A, B) = |A ∩ B| / |A ∪ B|
 */
export function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) {
    return 0;
  }

  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionCount++;
    }
  }

  const unionCount = setA.size + setB.size - intersectionCount;
  return intersectionCount / unionCount;
}

/**
 * Computes Term Frequency (TF) vector for a document.
 */
export function getTermFrequency(words: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const word of words) {
    tf.set(word, (tf.get(word) || 0) + 1);
  }
  return tf;
}

/**
 * Computes Cosine Similarity between two term-frequency maps.
 * Uses a self-contained joint vocabulary model.
 */
export function tfidifCosineSimilarity(textA: string, textB: string): number {
  const wordsA = textA.split(/\s+/).filter(w => w.length > 0);
  const wordsB = textB.split(/\s+/).filter(w => w.length > 0);

  if (wordsA.length === 0 || wordsB.length === 0) {
    return 0;
  }

  const tfA = getTermFrequency(wordsA);
  const tfB = getTermFrequency(wordsB);

  // Form the joint vocabulary
  const vocab = new Set<string>([...tfA.keys(), ...tfB.keys()]);

  // Compute IDF for each term based on our two-document corpus context.
  // This helps weigh down extremely common filler words present in both.
  const idf = new Map<string, number>();
  for (const term of vocab) {
    let docsWithTerm = 0;
    if (tfA.has(term)) docsWithTerm++;
    if (tfB.has(term)) docsWithTerm++;

    // IDF = ln(1 + N_docs / docsWithTerm)
    const val = Math.log(1 + 2 / docsWithTerm);
    idf.set(term, val);
  }

  // Vector representations: dot product and weights
  let dotProduct = 0;
  let magASq = 0;
  let magBSq = 0;

  for (const term of vocab) {
    const termIdf = idf.get(term) || 1;
    const valA = (tfA.get(term) || 0) * termIdf;
    const valB = (tfB.get(term) || 0) * termIdf;

    dotProduct += valA * valB;
    magASq += valA * valA;
    magBSq += valB * valB;
  }

  const magA = Math.sqrt(magASq);
  const magB = Math.sqrt(magBSq);

  if (magA === 0 || magB === 0) {
    return 0;
  }

  return dotProduct / (magA * magB);
}
