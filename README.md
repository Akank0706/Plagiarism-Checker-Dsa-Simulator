# SECURESCAN: Premium Plagiarism Detector & DSA Simulator

An enterprise-grade, highly optimized academic integrity verification suite and full-stack string-matching visualizer. Designed with a clean **Professional Polish** theme, SECURESCAN demonstrates production-ready implementations of classic string-matching algorithms, rolling hash indices, spatial document winnowing, and sub-linear candidate generation using Locality-Sensitive Hashing.

## 🚀 Key Architectural Features

1. **Multi-Stage Cascade Pipeline**:
   * **Exact Substring Matching**: Implements linear-time **Knuth-Morris-Pratt (KMP)** search to detect exact text alignment with $O(N+M)$ complexity.
   * **Rolling Sequence Verification**: Implements **Rabin-Karp** with rolling polynomial hashing to verify match sequences rapidly in sliding boundaries.
   * **Near-Duplicate Fingerprinting**: Implements the **Winnowing algorithm** to select spatial fingerprint minimums, reducing storage while offering guaranteed threshold matches.
   * **Semantic Balance Model**: Computes word-level **TF-IDF Vector representations** and **Cosine Similarity** to recognize paraphrasing and sentence rearranging.
2. **Sub-linear Corpus Queries**:
   * Avoids $O(N^2)$ pairwise database checks by generating **100-dimension MinHash signatures** processed inside **Locality-Sensitive Hashing (LSH)** band buckets.
3. **Interactive Cognitive Simulator**:
   * Step-by-step state visualization for KMP Longest Prefix Suffix (LPS) array compilation, Rabin-Karp modular hash collisions, and Winnowing sliding window minimum selection.
4. **Academic Reference Registry**:
   * Fully managed local indexing database allowing practitioners to search, register, and purge reference manuscripts in runtime.
5. **Interview Study Guide**:
   * Interactive assessment quiz with technical and HR response guide templates detailing 10 core string-matching and compiler-level integrity interview questions.

---

## 🛠️ Data Structures & Algorithms (DSA) Map

### Preprocessing & Character Offset Mapping
Before comparison, incoming documents are normalized: stripping punctuation, collapsing extra spacing, and converting text to lower case. Crucially, a **Coordinate Offset Map** binds each normalized index back to its raw coordinate in the original string. This ensures matching segments discovered in the normalized stream are highlighted with character-level precision on original user layouts.

### 1. Knuth-Morris-Pratt (KMP)
Matches patterns by avoiding backtrack pointer resets. It precalculates an `LPS` array:
$$\text{LPS}[i] = \text{length of the longest proper prefix of } P[0..i] \text{ that is also a suffix of } P[0..i]$$
* **Complexity**: $O(N + M)$ time, $O(M)$ space.

### 2. Rabin-Karp
Employs polynomial rolling hashes to verify exact substrings of length $W$ over a large prime $P$ (e.g., $10^9+7$ or $101$ for low-collision demonstrations):
$$H = \left( \sum_{i=0}^{W-1} c_i \cdot B^{W-1-i} \right) \bmod \text{mod}$$
When sliding the window from index $j$ to $j+1$, the hash rolls in $O(1)$ time:
$$H_{new} = \left( (H_{old} - c_j \cdot B^{W-1}) \cdot B + c_{j+W} \right) \bmod \text{mod}$$

### 3. Winnowing Fingerprinting
Selects robust hashes representing document segments from consecutive $k$-word shingles.
* Computes $H(s_i)$ for all $k$-shingles.
* Slides a window of size $w = t - k + 1$ (where $t$ is the match-guarantee threshold).
* Selects the minimum hash in each window, recording its unique position.
* Overlapping identical minimums are discarded, minimizing index size while preserving $100\%$ detection of duplication lengths $\ge t$.

### 4. MinHash & LSH
* **MinHash**: Converts a document's vocabulary set into a compact signature of $k$ independent hash minimums, estimating the classic Jaccard status:
  $$\text{Pr}(\text{MinHash}(A) = \text{MinHash}(B)) = J(A,B) = \frac{|A \cap B|}{|A \cup B|}$$
* **LSH**: Divides the signature into $b$ bands of $r$ rows. Matching band hashes collide in identical buckets. If documents match in $\ge 1$ band, they become immediate candidates, reducing scale search from $O(N)$ comparisons to $O(1)$ bucket checks.

---

## 💻 Tech Stack & Deployment Setup

* **Backend Engine**: Node.js & TypeScript wrapper utilizing robust **Express** routing.
* **Frontend Dashboard**: React 19 styled with utility CSS classes from **Tailwind CSS**.
* **Visual Icons**: Named imports from **Lucide React**.
* **Interactive Animations**: Staggered UI entry transitions and state transformations.

### Installation Instructions
1. Clone the project and verify `package.json` configurations are set.
2. Run automated dependency installation:
   ```bash
   npm install
   ```
3. Boot the high-performance local dev server:
   ```bash
   npm run dev
   ```
4. Build production bundle assets and bundle TS server using esbuild:
   ```bash
   npm run build
   ```
5. Spin up the enterprise runtime instance:
   ```bash
   npm start
   ```

---

## 📊 Evaluation Weights (Blended Scoring Model)

To balance false positives and reward clean citation guidelines, candidates are evaluated against a combined index mapping:
$$\text{Authenticity Score} = 35\% \cdot \text{KMP Coverage} + 30\% \cdot \text{Winnowing Overlap} + 25\% \cdot \text{TF-IDF Cosine} + 10\% \cdot \text{Jaccard Metric}$$

---

## 🛡️ License & Compliance
This software is built for academic integrity verification and DSA learning milestones. Data processing is kept entirely on server instances with no remote data leak possibilities, ensuring state-of-the-art information privacy compliance.
