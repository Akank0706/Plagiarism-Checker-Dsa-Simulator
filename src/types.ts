export interface ReferenceDocument {
  id: string;
  title: string;
  category: string;
  content: string;
  author: string;
  dateAdded: string;
}

export interface MatchedSpan {
  startInSub: number;
  lengthInSub: number;
  startInRef: number;
  lengthInRef: number;
  text: string;
}

export interface MatchCandidate {
  docId: string;
  title: string;
  author: string;
  category: string;
  score: number; // Blended overall score (0 - 100)
  kmpScore: number;
  rkScore: number;
  winnowScore: number;
  tfidfScore: number;
  jaccardScore: number;
  matchedSpans: MatchedSpan[];
  matchedPhrases: string[];
}

export interface AnalysisResult {
  overallScore: number;
  timestamp: string;
  inputText: string;
  candidates: MatchCandidate[];
}

export type AlgorithmType = 'kmp' | 'rabinkarp' | 'winnowing' | 'lsh';

// Quiz Types for Interview Preparation Tab
export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}
