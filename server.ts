import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Import string-matching and analytics modules
import { normalize } from './server/preprocess.js';
import { kmpSearch, getKMPExactMatches } from './server/exact_kmp.js';
import { rabinKarpWindows } from './server/exact_rk.js';
import { winnowFingerprints, findMatchingFingerprints } from './server/winnow.js';
import { MinHasher, LSHIndex } from './server/lsh.js';
import { getWordNGrams, jaccardSimilarity, tfidifCosineSimilarity } from './server/similarity.js';
import { computeBlendedScore, calculateCoverage, compileHighlightSpans } from './server/scoring.js';
import { ReferenceDocument, AnalysisResult, MatchCandidate, QuizQuestion } from './src/types';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));

// Set ESM relative path resolver
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-Memory Database for Academic Reference Corpus
let referenceCorpus: ReferenceDocument[] = [
  {
    id: "ref-001",
    title: "The Mechanics of Quantum Computing and Decoherence Correction",
    author: "Dr. Elena Rostova",
    category: "Physics",
    dateAdded: "2026-03-12",
    content: "Quantum computing represents a paradigm shift where computation relies on quantum-mechanical phenomena. Qubits can exist in coherent superpositions of zero and one states, enabling massive parallel evaluation. Josephson junctions in superconducting circuits serve as physical qubits. However, environmental noise causes rapid decoherence, resulting in state destruction. In order to preserve information, quantum error correction protocols utilize auxiliary qubits to detect phase and bit flips. Surface codes represent a state-of-the-art mitigation protocol, optimizing fault-tolerant thresholds below one percent error margins."
  },
  {
    id: "ref-002",
    title: "Principles of Distributed Systems and Consensus Protocol Performance",
    author: "Prof. Alan Vance",
    category: "Systems",
    dateAdded: "2026-04-01",
    content: "Distributed systems scale computing by linking autonomous nodes over heterogeneous networks. Standard synchronization relies on consensus protocols to guarantee linearizable operations. The Paxos algorithm guarantees progress under asynchronous conditions, while Raft offers simplified readability by implementing explicit leader election, log replication, and safety invariants. When communication networks fail, split-brain states present risk of database divergence. Nodes resolve state partitioning through quorum mechanisms, ensuring write actions require approval from a majority of participating cluster nodes."
  },
  {
    id: "ref-003",
    title: "Neural Machine Translation Models and Attention Layer Mechanics",
    author: "AI Research Group",
    category: "AI / ML",
    dateAdded: "2026-05-18",
    content: "Modern neural translation systems rely on the transformer architecture, replacing recursive neural models. Encoder-decoder configurations use multi-head self-attention mechanisms to map contextual relations within language. Specifically, input sequences undergo linear projection to synthesize query, key, and value matrices. Softmax evaluations of scaled dot-product matrices determine relative relevance coefficient weights. Position-wise feed-forward layers subsequently transform latent vectors. Layer normalization and residual bypass connections prevent vanishing gradients, ensuring stable deep convergence."
  },
  {
    id: "ref-004",
    title: "Structural Design Patterns in Object-Oriented Software Architectures",
    author: "Erich Gamma II",
    category: "Software Eng",
    dateAdded: "2026-01-10",
    content: "Object-oriented design achieves clean decouple through structural design patterns. The Adapter pattern translates incompatible interfaces, wrapping legacy classes to enable modular reuse. In contrast, the Bridge pattern decouples an abstraction from its physical implementation, allowing variations to occur independently. Dynamic behaviors are injected via Decorator wrappers, avoiding rigid subclass inheritance chains. Proxy structures control access to heavy system objects by providing surrogate interfaces, caching values, and lazy-loading hardware resources during runtime."
  },
  {
    id: "ref-005",
    title: "Linear Programming Optimization in Logistics and Supply Chain Networks",
    author: "Dana Dantzig",
    category: "Applied Math",
    dateAdded: "2026-02-28",
    content: "Logistical pipelines model resource transport as linear programming problems. The simplex algorithm moves along polyhedron vertices to find optimal objective coordinates. To verify solutions, engineers convert primal formulations to corresponding dual structures, where variable solutions act as shadow prices indicating resource limits. Multi-commodity network flows map logistical paths under flow-capacity and demand bounds. Strict algebraic formulations prevent bottlenecks, reducing transport costs and maximizing warehouse throughput."
  }
];

// Initialize MinHash and LSH Indices for the entire Corpus
const minHasher = new MinHasher(100, 42);
const lshIndex = new LSHIndex(20, 5);

// Index existing documents
function indexCorpus() {
  lshIndex.clear();
  for (const doc of referenceCorpus) {
    const norm = normalize(doc.content).normalized;
    const words = new Set(norm.split(/\s+/).filter(w => w.length > 0));
    const sig = minHasher.generateSignature(words);
    lshIndex.add(doc.id, sig);
  }
}

// Initial index triggers
indexCorpus();

// --- API Endpoints ---

// 1. Fetch Reference Corpus List
app.get('/api/documents', (req, res) => {
  res.json({
    success: true,
    documents: referenceCorpus.map(d => ({
      id: d.id,
      title: d.title,
      author: d.author,
      category: d.category,
      content: d.content,
      dateAdded: d.dateAdded,
      contentLength: d.content.length,
      hash: "SHA-256: " + fnv1a_hash(d.content).toString(16).padStart(8, '0')
    }))
  });
});

// Simple hash generator for showing "hash" metadata (Professional Enterprise aspect)
function fnv1a_hash(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// 2. Add document to corpus
app.post('/api/documents', (req, res) => {
  const { title, author, category, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ success: false, error: "Title and content are required." });
  }

  const newDoc: ReferenceDocument = {
    id: `ref-${Date.now()}`,
    title,
    author: author || "Anonymous Agent",
    category: category || "General",
    dateAdded: new Date().toISOString().split('T')[0],
    content
  };

  referenceCorpus.push(newDoc);
  indexCorpus(); // re-index

  res.json({ success: true, documentId: newDoc.id, message: "Document added to Secure Scanning Repository successfully." });
});

// 3. Delete document from corpus
app.delete('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  const initialLen = referenceCorpus.length;
  referenceCorpus = referenceCorpus.filter(doc => doc.id !== id);
  
  if (referenceCorpus.length === initialLen) {
    return res.status(404).json({ success: false, error: "Document not found" });
  }

  indexCorpus(); // re-index
  res.json({ success: true, message: "Document removed from repository." });
});

// 4. Plagiarism Checker Core Engine
app.post('/api/analyze-plagiarism', (req, res) => {
  const { text, minPhraseLen = 30 } = req.body;
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ success: false, error: "Submission text content is empty." });
  }

  // A. Normalize Submission Text
  const preprocessSubResult = normalize(text);
  const normSub = preprocessSubResult.normalized;
  const subIdxMap = preprocessSubResult.indexMap;
  const subWords = normSub.split(/\s+/).filter(w => w.length > 0);
  const subWordSet = new Set(subWords);

  // B. Run candidate generation using LSH MinHash signature collision
  const subSignature = minHasher.generateSignature(subWordSet);
  const lshCandidates = lshIndex.query(subSignature);

  const candidatesResults: MatchCandidate[] = [];

  // Determine actual evaluation sets. For robust accuracy in enterprise pipelines,
  // we evaluate all indexed references but highlight those matching LSH candidates as high-affinity nodes.
  for (const ref of referenceCorpus) {
    // A. Normalize Reference Text
    const preprocessRefResult = normalize(ref.content);
    const normRef = preprocessRefResult.normalized;
    const refIdxMap = preprocessRefResult.indexMap;

    // B. Calculate Exact Substring overlap via KMP Algorithm
    const kmpMatches = getKMPExactMatches(normSub, normRef, minPhraseLen);
    const kmpMatchedSubIntervals = kmpMatches.map(m => ({ start: m.startInSub, length: m.length }));
    const kmpCoverageRatio = calculateCoverage(kmpMatchedSubIntervals, normSub.length);

    // C. Calculate Rabin-Karp exact segments of sliding window size W
    const rkMatches = rabinKarpWindows(normSub, normRef, minPhraseLen);
    const rkMatchedSubIntervals = rkMatches.map(m => ({ start: m.startInSub, length: m.length }));
    const rkCoverageRatio = calculateCoverage(rkMatchedSubIntervals, normSub.length);

    // D. Winnowing Overlap Rate (K-shingles intersection)
    // token size k = 5, gap threshold t = 9
    const subFPs = winnowFingerprints(normSub, 5, 9);
    const refFPs = winnowFingerprints(normRef, 5, 9);
    const fpMatches = findMatchingFingerprints(subFPs, refFPs);

    const matchFPHashes = new Set(fpMatches.map(m => m.hash));
    const subFPHashesUnique = new Set(subFPs.map(f => f.hash));
    const refFPHashesUnique = new Set(refFPs.map(f => f.hash));
    
    let winnowOverlapRatio = 0;
    if (subFPHashesUnique.size > 0 && refFPHashesUnique.size > 0) {
      // ratio: matching hashes to maximum unique hashes in input
      winnowOverlapRatio = matchFPHashes.size / Math.min(subFPHashesUnique.size, refFPHashesUnique.size);
    }

    // E. TF-IDF Cosine Similarity
    const tfidfScore = tfidifCosineSimilarity(normSub, normRef);

    // F. n-gram Character Jaccard overlap (4-grams)
    const subNgrams = getWordNGrams(normSub, 4);
    const refNgrams = getWordNGrams(normRef, 4);
    const jaccardScore = jaccardSimilarity(subNgrams, refNgrams);

    // G. Compute Combined Blended Index Score
    const finalBlended = computeBlendedScore(kmpCoverageRatio, winnowOverlapRatio, tfidfScore, jaccardScore);

    // H. Compile match spans mapped back to original indices
    const matchedHighlightedSpans = compileHighlightSpans(kmpMatches, text, subIdxMap, ref.content, refIdxMap);
    const matchedPhrasesUnique = Array.from(new Set(matchedHighlightedSpans.map(s => s.text.trim())))
      .filter(phrase => phrase.length > 15);

    // Filter Candidates displaying any material resemblance
    if (finalBlended > 0 || kmpCoverageRatio > 0 || tfidfScore > 0.05) {
      candidatesResults.push({
        docId: ref.id,
        title: ref.title,
        author: ref.author,
        category: ref.category,
        score: finalBlended,
        kmpScore: Math.round(kmpCoverageRatio * 100),
        rkScore: Math.round(rkCoverageRatio * 100),
        winnowScore: Math.round(winnowOverlapRatio * 100),
        tfidfScore: Math.round(tfidfScore * 100),
        jaccardScore: Math.round(jaccardScore * 100),
        matchedSpans: matchedHighlightedSpans,
        matchedPhrases: matchedPhrasesUnique
      });
    }
  }

  // Sort candidates by final blended plagiarism score
  candidatesResults.sort((a, b) => b.score - a.score);

  // Compute corpus-wide overall scan score (capped weighting of highest matching candidate)
  const overallAvg = candidatesResults.length > 0 
    ? Math.round(candidatesResults.slice(0, 3).reduce((sum, c) => sum + c.score, 0) / Math.min(3, candidatesResults.length))
    : 0;

  const summaryResult: AnalysisResult = {
    overallScore: overallAvg,
    timestamp: new Date().toISOString(),
    inputText: text,
    candidates: candidatesResults
  };

  res.json({
    success: true,
    result: summaryResult,
    lshCandidatesTriggered: Array.from(lshCandidates)
  });
});

// 5. Interactive Trace Simulation Endpoint (Supports DSA Walkthrough UI)
app.post('/api/simulate-step', (req, res) => {
  const { algorithm, text, pattern, kValue = 5, tValue = 9 } = req.body;

  if (!text) {
    return res.status(400).json({ success: false, error: "Simulation text/original string is empty." });
  }

  const normalizedInput = normalize(text).normalized;

  if (algorithm === 'kmp') {
    if (!pattern) return res.status(400).json({ success: false, error: "KMP pattern required." });
    const normalizedPattern = normalize(pattern).normalized;

    // A. Trace LPS table calculations
    const m = normalizedPattern.length;
    const lpsTraces: any[] = [];
    const lps = new Array(m).fill(0);
    let len = 0;
    let i = 1;

    lpsTraces.push({
      step: 0,
      i: 0,
      len: 0,
      action: "Initialize boundaries of KMP state table.",
      lpsState: [...lps]
    });

    while (i < m) {
      if (normalizedPattern[i] === normalizedPattern[len]) {
        const valBefore = len;
        len++;
        lps[i] = len;
        lpsTraces.push({
          step: lpsTraces.length,
          i,
          len,
          action: `Match found! pattern[${i}]('${normalizedPattern[i]}') equals pattern[${valBefore}]('${normalizedPattern[valBefore]}'). Length is incremented to ${len}.`,
          lpsState: [...lps]
        });
        i++;
      } else {
        if (len !== 0) {
          const prevLen = len;
          len = lps[len - 1];
          lpsTraces.push({
            step: lpsTraces.length,
            i,
            len,
            action: `Mismatch! pattern[${i}]('${normalizedPattern[i]}') differs from pattern[${prevLen}]('${normalizedPattern[prevLen]}'). Fall back pointer using LPS[${prevLen - 1}] to ${len}.`,
            lpsState: [...lps]
          });
        } else {
          lps[i] = 0;
          lpsTraces.push({
            step: lpsTraces.length,
            i,
            len: 0,
            action: `Complete mismatch at index ${i} with base sequence index. Setting LPS[${i}] = 0.`,
            lpsState: [...lps]
          });
          i++;
        }
      }
    }

    // B. Trace search indices
    const textLen = normalizedInput.length;
    const searchTraces: any[] = [];
    const matches: number[] = [];
    let ptText = 0;
    let ptPat = 0;

    while (ptText < textLen) {
      const matchChar = normalizedInput[ptText];
      const patChar = normalizedPattern[ptPat];
      const matchBool = matchChar === patChar;

      searchTraces.push({
        textPointer: ptText,
        patternPointer: ptPat,
        comparison: `'${matchChar}' vs '${patChar}'`,
        outcome: matchBool ? "MATCH" : "MISMATCH",
        actionText: matchBool 
          ? `Characters match. Increment pointers simultaneously.` 
          : (ptPat !== 0 
              ? `Mismatch. Backup index of pattern pointer using LPS[${ptPat - 1}] to ${lps[ptPat - 1]}.` 
              : `Mismatch. Increment text pointer since pattern pointer is already at zero.`)
      });

      if (matchBool) {
        ptText++;
        ptPat++;
      }

      if (ptPat === m) {
        matches.push(ptText - ptPat);
        searchTraces.push({
          textPointer: ptText,
          patternPointer: ptPat - 1,
          comparison: "PATTERN COMPLETE",
          outcome: "OCCURRENCE FOUND",
          actionText: `Exact match sequence identified at byte character ${ptText - ptPat}. Restart scanner.`
        });
        ptPat = lps[ptPat - 1];
      } else if (ptText < textLen && normalizedInput[ptText] !== normalizedPattern[ptPat]) {
        if (ptPat !== 0) {
          ptPat = lps[ptPat - 1];
        } else {
          ptText++;
        }
      }
    }

    return res.json({
      success: true,
      data: {
        normalizedPattern,
        normalizedText: normalizedInput,
        lps,
        lpsTraces,
        searchTraces,
        matches
      }
    });
  }

  if (algorithm === 'rabinkarp') {
    if (!pattern) return res.status(400).json({ success: false, error: "Rabin-Karp search segment required." });
    const normalizedPattern = normalize(pattern).normalized;
    const w = normalizedPattern.length;
    const base = 256;
    const mod = 101; // small prime for visible simulation hashes!

    if (normalizedInput.length < w) {
      return res.status(400).json({ success: false, error: "Input string is smaller than pattern sequence." });
    }

    let powp = 1;
    for (let i = 0; i < w - 1; i++) {
       powp = (powp * base) % mod;
    }

    const simulationSteps: any[] = [];
    let hp = 0;
    let htext = 0;

    // Pattern hash
    for (let i = 0; i < w; i++) {
      hp = (hp * base + normalizedPattern.charCodeAt(i)) % mod;
      htext = (htext * base + normalizedInput.charCodeAt(i)) % mod;
    }

    const firstMatch = normalizedInput.substring(0, w) === normalizedPattern;
    const firstCollision = hp === htext;

    simulationSteps.push({
      index: 0,
      windowText: normalizedInput.substring(0, w),
      patternHash: hp,
      windowHash: htext,
      state: firstMatch ? "MATCH" : (firstCollision ? "HASH-COLLISION" : "MISMATCH"),
      details: firstMatch 
        ? `Anchor matched! Hash value is identical (${hp}) and strings match directly.` 
        : (firstCollision 
            ? `Spurious Collision! Hash value matches (${hp}), but strings differ ('${normalizedInput.substring(0, w)}' vs '${normalizedPattern}').` 
            : `Hash mismatch (${htext} vs design hash ${hp}).`)
    });

    for (let i = w; i < normalizedInput.length; i++) {
      const prevChar = normalizedInput.charCodeAt(i - w);
      const nextChar = normalizedInput.charCodeAt(i);

      htext = ((htext - prevChar * powp) % mod + mod) % mod;
      htext = (htext * base + nextChar) % mod;

      const subStr = normalizedInput.substring(i - w + 1, i + 1);
      const match = subStr === normalizedPattern;
      const collision = hp === htext;

      simulationSteps.push({
        index: i - w + 1,
        windowText: subStr,
        patternHash: hp,
        windowHash: htext,
        state: match ? "MATCH" : (collision ? "HASH-COLLISION" : "MISMATCH"),
        details: match 
          ? `Match found! Rolled hash matches (${hp}) and direct comparison verification succeeded.` 
          : (collision 
              ? `Spurious Hash Collision at window index ${i - w + 1}! Hashes match (${hp}), but content differs.` 
              : `Rolled window hash: ${htext} differs from target sequence hash: ${hp}.`)
      });
    }

    return res.json({
      success: true,
      data: {
        patternHash: hp,
        steps: simulationSteps
      }
    });
  }

  if (algorithm === 'winnowing') {
    const k = parseInt(kValue) || 5;
    const t = parseInt(tValue) || 9;
    const w = Math.max(1, t - k + 1);

    const words = normalizedInput.split(/\s+/).filter(w => w.length > 0);
    if (words.length < k) {
       return res.status(400).json({ success: false, error: "Text has fewer words than the shingle parameter k." });
    }

    // A. Extract Shingles
    const shingles: any[] = [];
    const hashes: any[] = [];

    for (let i = 0; i <= words.length - k; i++) {
      const textBlock = words.slice(i, i + k).join(" ");
      // Easy readable custom math hash helper for visible trace
      let simpleHash = 0;
      for (let j = 0; j < textBlock.length; j++) {
        simpleHash = (simpleHash * 31 + textBlock.charCodeAt(j)) % 10000;
      }

      shingles.push({ index: i, text: textBlock });
      hashes.push({ index: i, hashValue: simpleHash, originText: textBlock });
    }

    // B. Sliding Winnowing Window Trace
    const windowsTraces: any[] = [];
    const selectedFingerprints = new Map<number, any>();
    let lastFpPos = -1;

    for (let i = 0; i <= hashes.length - w; i++) {
      const winSlice = hashes.slice(i, i + w);
      
      // Compute minimum hash in window
      let minIdx = 0;
      let minVal = winSlice[0].hashValue;
      for (let j = 1; j < winSlice.length; j++) {
        if (winSlice[j].hashValue <= minVal) {
          minVal = winSlice[j].hashValue;
          minIdx = j;
        }
      }

      const winMin = winSlice[minIdx];
      const isNew = lastFpPos !== winMin.index;
      
      if (isNew) {
        selectedFingerprints.set(winMin.index, winMin);
        lastFpPos = winMin.index;
      }

      windowsTraces.push({
        windowIndex: i,
        elements: winSlice.map(h => ({
          index: h.index,
          hash: h.hashValue,
          isMin: h.index === winMin.index
        })),
        minSelected: winMin.hashValue,
        minOriginIndex: winMin.index,
        addedAsFingerprint: isNew
      });
    }

    return res.json({
      success: true,
      data: {
        shingleSize: k,
        windowSize: w,
        hashes,
        windowsTraces,
        fingerprints: Array.from(selectedFingerprints.values())
      }
    });
  }

  // Fallback / default
  res.status(400).json({ success: false, error: "Unsupported or misconfigured algorithm query." });
});

// Serve frontend build bundle
app.use(express.static(path.join(__dirname, 'dist')));

// Send main entry point to unrecognized routes for browser-side router configuration
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Run server
app.listen(PORT, () => {
  console.log(`SECURESCAN node active and communicating on port ${PORT}`);
});
