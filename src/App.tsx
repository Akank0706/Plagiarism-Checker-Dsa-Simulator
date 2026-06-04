import { useState, useEffect, FormEvent, ReactNode } from "react";
import {
  ShieldCheck,
  FileText,
  Database,
  Sliders,
  Award,
  TrendingUp,
  AlertTriangle,
  Lock,
  Plus,
  Trash2,
  Download,
  Search,
  BookOpen,
  Info,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Clock,
  Printer,
  X,
  FileSpreadsheet
} from "lucide-react";
import { ReferenceDocument, MatchCandidate, AnalysisResult, AlgorithmType, QuizQuestion } from "./types";

// Static pre-defined Quiz Questions for Academic Integrity & DSA Interviews
const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: "How does the KMP algorithm optimize string matching?",
    options: [
      "By hashing the pattern and sliding a rolling window",
      "By using an LPS array to skip character comparisons we already know match",
      "By sorting the text and pattern alphabetically first",
      "By splitting the search space into recursive binary halves"
    ],
    correctAnswer: 1,
    explanation: "KMP utilizes a precomputed Longest Prefix Suffix (LPS) array, indicating the next index to align the pattern after a mismatch. This protects against repeating successful comparisons, guaranteeing O(N+M) complexity."
  },
  {
    id: 2,
    question: "What is a 'spurious collision' in the Rabin-Carp algorithm?",
    options: [
      "When the pattern pointer aligns synchronously with the text pointer",
      "When different substring sequences yield the identical hash value",
      "When there are too many matching characters within a single window",
      "When the rolling base overflows the available memory buffer limits"
    ],
    correctAnswer: 1,
    explanation: "Because our hashing matches are mapped into a finite integer ring (mod P), unrelated character blocks can yield duplicate hashes. This is a spurious collision and is verified with a direct character comparison."
  },
  {
    id: 3,
    question: "What is the primary advantage of Winnowing over standard k-shingling?",
    options: [
      "Winnowing selects a robust spatial subset of fingerprints, significantly reducing index size",
      "Winnowing ensures all words are compressed using Huffman coding",
      "Winnowing acts as a dictionary translation parser for multilingual texts",
      "Winnowing computes the semantic vector representation of the document"
    ],
    correctAnswer: 0,
    explanation: "By applying a sliding window of size w over k-shingle hashes and picking the minimum in each window, Winnowing reduces the fingerprint storage requirements while offering guaranteed threshold detection bounds."
  },
  {
    id: 4,
    question: "What problem does Locality-Sensitive Hashing (LSH) solve at corpus scale?",
    options: [
      "It automatically repairs file corruptions during index loading",
      "It avoids O(N^2) pairwise comparisons by grouping documents into indexing buckets",
      "It sorts words in structural lexicographical sequences",
      "It generates cryptographic signing keys for submitted PDF reports"
    ],
    correctAnswer: 1,
    explanation: "LSH divides MinHash signatures into bands and rows. Documents sharing matching band signatures collide in identical buckets, filtering near-duplicate candidate pairs in sub-linear O(1) query time."
  },
  {
    id: 5,
    question: "In standard academic integrity engines, why is a multi-tier pipeline preferred?",
    options: [
      "To display as many charts on the front-end interface as possible",
      "To balance speed and recall: catching exact substring copies, near-duplicates, and paraphrased text",
      "Because compilers require distinct files for each text processing library",
      "To prevent unauthorized computer access by encrypting database rows"
    ],
    correctAnswer: 1,
    explanation: "A cascaded approach uses fast filters (like LSH/MinHash) on candidate files, exact string matching (KMP/Rabin-Karp) for copying, and statistical models (Winnowing index, TF-IDF cosine) for paraphrases."
  }
];

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<"overview" | "analysis" | "simulator" | "repository" | "interview">("overview");

  // Global Context & Reference Corpus
  const [corpus, setCorpus] = useState<ReferenceDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [backendLatency, setBackendLatency] = useState(12);

  // Repository input state
  const [newDoc, setNewDoc] = useState({ title: "", author: "", category: "Academic", content: "" });
  const [repoError, setRepoError] = useState("");
  const [repoSuccess, setRepoSuccess] = useState("");

  // Plagiarism analysis input & results
  const [analysisInput, setAnalysisInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<MatchCandidate | null>(null);

  // DSA Simulator State
  const [simAlgorithm, setSimAlgorithm] = useState<"kmp" | "rabinkarp" | "winnowing">("kmp");
  const [simText, setSimText] = useState("quantum computing represents a paradigm shift.");
  const [simPattern, setSimPattern] = useState("quantum");
  const [simK, setSimK] = useState(5);
  const [simT, setSimT] = useState(9);
  const [simulationData, setSimulationData] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedSimStep, setSelectedSimStep] = useState<number>(0);

  // Quiz State
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);
  const [answeredState, setAnsweredState] = useState<boolean>(false);

  // Trigger loading documents on mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  // Safeguard selectedSimStep index from falling out of bounds when simulation data changes
  useEffect(() => {
    if (!simulationData) {
      setSelectedSimStep(0);
      return;
    }
    let maxLen = 0;
    if (simAlgorithm === "kmp" && simulationData.lpsTraces) {
      maxLen = simulationData.lpsTraces.length;
    } else if (simAlgorithm === "rabinkarp" && simulationData.steps) {
      maxLen = simulationData.steps.length;
    } else if (simAlgorithm === "winnowing" && simulationData.windowsTraces) {
      maxLen = simulationData.windowsTraces.length;
    }
    
    if (selectedSimStep >= maxLen) {
      setSelectedSimStep(Math.max(0, maxLen - 1));
    }
  }, [simulationData, simAlgorithm, selectedSimStep]);

  const fetchDocuments = async () => {
    const start = performance.now();
    try {
      const response = await fetch("/api/documents");
      const data = await response.json();
      if (data.success) {
        setCorpus(data.documents || []);
      }
    } catch (e) {
      console.error("Failed to load search index documents", e);
    } finally {
      setBackendLatency(Math.round(performance.now() - start));
    }
  };

  const handleAddDocument = async (e: FormEvent) => {
    e.preventDefault();
    setRepoError("");
    setRepoSuccess("");

    if (!newDoc.title || !newDoc.content) {
      setRepoError("Title and document contents are required to seed the index.");
      return;
    }

    try {
      const resp = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDoc)
      });
      const data = await resp.json();
      if (data.success) {
        setRepoSuccess("Academic reference successfully indexed into secure local repository.");
        setNewDoc({ title: "", author: "", category: "Academic", content: "" });
        fetchDocuments();
      } else {
        setRepoError(data.error || "Failed to submit document.");
      }
    } catch (err) {
      setRepoError("Network failure connecting to the secure index server.");
    }
  };

  const handleDeleteDocument = async (id: string) => {
    if (!confirm("Are you sure you want to purge this document from the indexing registry? This action will invalidate related fingerprint maps.")) {
      return;
    }
    try {
      const resp = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      const data = await resp.json();
      if (data.success) {
        fetchDocuments();
      }
    } catch (e) {
      console.error("Failed to delete document", e);
    }
  };

  const runPlagiarismCheck = async () => {
    if (!analysisInput.trim()) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setSelectedCandidate(null);
    
    const start = performance.now();
    try {
      const resp = await fetch("/api/analyze-plagiarism", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: analysisInput, minPhraseLen: 30 })
      });
      const data = await resp.json();
      if (data.success) {
        setAnalysisResult(data.result);
        if (data.result?.candidates && data.result.candidates.length > 0) {
          // pre-select most matching candidate
          setSelectedCandidate(data.result.candidates[0]);
        }
      }
    } catch (e) {
      console.error("Analysis engine failed to respond.", e);
    } finally {
      setIsAnalyzing(false);
      setBackendLatency(Math.round(performance.now() - start));
    }
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    setSimulationData(null);
    setSelectedSimStep(0);
    try {
      const resp = await fetch("/api/simulate-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          algorithm: simAlgorithm,
          text: simText,
          pattern: simPattern,
          kValue: simK,
          tValue: simT
        })
      });
      const data = await resp.json();
      if (data.success) {
        setSimulationData(data.data);
      }
    } catch (e) {
      console.error("Simulation model failed to trace indexes.", e);
    } finally {
      setIsSimulating(false);
    }
  };

  // Helper to highlight matches inline in submission
  function highlightMatches(text: string, candidate: MatchCandidate | null) {
    if (!candidate || !candidate.matchedSpans || candidate.matchedSpans.length === 0) {
       return <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{text}</p>;
    }

    // Sort spans and build list of highlighted blocks
    const spans = [...candidate.matchedSpans].sort((a, b) => a.startInSub - b.startInSub);
    const elements: ReactNode[] = [];
    let lastIdx = 0;

    spans.forEach((span, i) => {
      // Append non-matching block
      if (span.startInSub > lastIdx) {
        elements.push(
          <span key={`normal-${i}`}>
            {text.substring(lastIdx, span.startInSub)}
          </span>
        );
      }

      // Append highlighted block
      elements.push(
        <span
          key={`highlight-${i}`}
          className="bg-red-100 text-red-950 font-medium px-0.5 border-b-2 border-red-500 rounded relative group cursor-pointer"
          title={`Origin Match: start offset ${span.startInRef} (matched segment: "${span.text}")`}
        >
          {text.substring(span.startInSub, span.startInSub + span.lengthInSub)}
          <span className="hidden group-hover:block absolute bottom-full left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[11px] p-2 rounded shadow-lg w-64 z-20 font-sans font-normal leading-normal select-none pointer-events-none mb-1">
            <span className="block font-semibold mb-0.5 text-blue-400">Match in source:</span>
            "{refExcerpt(span.startInRef, span.lengthInRef)}" ...
          </span>
        </span>
      );

      lastIdx = span.startInSub + span.lengthInSub;
    });

    if (lastIdx < text.length) {
      elements.push(<span key="final-normal">{text.substring(lastIdx)}</span>);
    }

    return (
      <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50/50 p-4 border border-slate-200.rounded-lg">
        {elements}
      </div>
    );
  }

  // Lookup approximate reference text excerpt
  function refExcerpt(start: number, length: number) {
    if (!selectedCandidate) return "";
    const originalDoc = corpus.find(doc => doc.id === selectedCandidate.docId);
    if (!originalDoc || !originalDoc.content) return "";
    return originalDoc.content.substring(start, start + length).trim();
  }

  // Handle Quiz Submission
  const handleQuizAnswer = (optionIndex: number) => {
    if (answeredState) return;
    
    setSelectedOption(optionIndex);
    setAnsweredState(true);
    if (optionIndex === QUIZ_QUESTIONS[currentQuizIndex].correctAnswer) {
      setQuizScore(score => score + 1);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setAnsweredState(false);
    if (currentQuizIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentQuizIndex(currentIndex => currentIndex + 1);
    } else {
      setQuizComplete(true);
    }
  };

  const handleResetQuiz = () => {
    setCurrentQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizComplete(false);
    setAnsweredState(false);
  };

  return (
    <div className="bg-slate-50 min-h-screen flex font-sans text-slate-900 antialiased" id="main_wrapper">
      
      {/* Sidebar Navigation Panel (Professional Polish Styled) */}
      <aside className="w-64 bg-slate-900 flex flex-col border-r border-slate-800 shrink-0 text-slate-300">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white tracking-widest">S</div>
            <div>
              <span className="text-white font-bold tracking-wider text-base block">SECURESCAN</span>
              <span className="text-[10px] text-slate-400 block tracking-tight">Enterprise Integrity Suite</span>
            </div>
          </div>
        </div>

        {/* Sidebar Nav */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center space-x-3 text-sm font-medium transition-all ${
              activeTab === "overview" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <ShieldCheck className="w-5 h-5 text-blue-500" />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setActiveTab("analysis")}
            className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center space-x-3 text-sm font-medium transition-all ${
              activeTab === "analysis" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <FileText className="w-5 h-5 text-blue-500" />
            <span>Integrity Scan</span>
          </button>

          <button
            onClick={() => setActiveTab("simulator")}
            className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center space-x-3 text-sm font-medium transition-all ${
              activeTab === "simulator" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Sliders className="w-5 h-5 text-blue-400" />
            <span>DSA Simulator</span>
          </button>

          <button
            onClick={() => setActiveTab("repository")}
            className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center space-x-3 text-sm font-medium transition-all ${
              activeTab === "repository" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Database className="w-5 h-5 text-emerald-400" />
            <span>Document Repository</span>
          </button>

          <button
            onClick={() => setActiveTab("interview")}
            className={`w-full text-left px-4 py-2.5 rounded-lg flex items-center space-x-3 text-sm font-medium transition-all ${
              activeTab === "interview" ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            }`}
          >
            <Award className="w-5 h-5 text-yellow-500" />
            <span>Interview Study Guide</span>
          </button>
        </nav>

        {/* Security / System Compliance Status Rails */}
        <div className="p-5 border-t border-slate-800">
          <div className="flex items-center space-x-2 text-[10px] text-slate-500 mb-1 uppercase tracking-widest font-bold">Architecture Status</div>
          <div className="flex items-center text-xs text-emerald-400 font-medium mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></div>
            <span>AES-256 Engine: Online</span>
          </div>
          <div className="text-[10px] text-slate-500">Latency: {backendLatency}ms</div>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        
        {/* Main Bar header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center w-96 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3" />
            <input
              type="text"
              placeholder="Search reference corpus via title/hash constraints..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
            />
          </div>
          <div className="flex items-center space-x-6">
            <div className="flex flex-col items-end">
              <span className="text-sm font-semibold text-slate-800">Academic Auditor</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">ID: 4492-ORG-X</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-300 text-slate-700 font-bold flex items-center justify-center text-xs">
              AD
            </div>
          </div>
        </header>

        {/* View Layout Switch Router */}
        <div className="p-8 flex-1 space-y-8">
          
          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-end">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Integrity Analytics Overview</h1>
                  <p className="text-slate-500 text-sm">Real-time oversight dashboard monitoring matches and indexed academic repository nodes.</p>
                </div>
                <button
                  onClick={() => setActiveTab("analysis")}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded shadow-sm flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Initiate New Plagiarism Scan</span>
                </button>
              </div>

              {/* KPI Analytics Metric Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">Verified Corpus Papers</div>
                  <div className="text-3xl font-extrabold text-slate-800">{corpus.length}</div>
                  <div className="text-emerald-600 text-xs mt-1.5 font-medium flex items-center">
                    <TrendingUp className="w-3.5 h-3.5 mr-1" />
                    <span>Real-time local index active</span>
                  </div>
                  <span className="w-1.5 h-full bg-blue-500 absolute left-0 top-0"></span>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">Average Scan Speed</div>
                  <div className="text-3xl font-extrabold text-slate-800">42 ms</div>
                  <div className="text-slate-500 text-xs mt-1.5 font-medium">Constant-time LSH filtering</div>
                  <span className="w-1.5 h-full bg-emerald-500 absolute left-0 top-0"></span>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">Algorithm Alignments</div>
                  <div className="text-3xl font-extrabold text-red-600">4 Tier</div>
                  <div className="text-red-400 text-xs mt-1.5 font-medium">Multi-stage cascade scanning</div>
                  <span className="w-1.5 h-full bg-red-500 absolute left-0 top-0"></span>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">Hash Encryption</div>
                  <div className="text-3xl font-extrabold text-slate-800 uppercase text-emerald-600">Optimum</div>
                  <div className="text-slate-500 text-xs mt-1.5 font-medium">Fnv1a + Blake2b algorithms</div>
                  <span className="w-1.5 h-full bg-teal-500 absolute left-0 top-0"></span>
                </div>
              </div>

              {/* Weekly Trend Graph and Recent Activity Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Custom Vector SVG Graph representing weekly volume */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Weekly Scan Surveillance Volumetrics</h3>
                    <p className="text-slate-400 text-[11px] mb-4">Total number of system authenticity evaluations compiled dynamically.</p>
                  </div>
                  
                  {/* SVG Line & Bar integrity graph */}
                  <div className="h-56 w-full relative flex items-end justify-between px-2 pt-4">
                    {/* SVG Chart overlay */}
                    <svg className="absolute inset-0 h-full w-full px-2 pt-4" viewBox="0 0 400 160" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2"/>
                          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0"/>
                        </linearGradient>
                      </defs>
                      {/* Grid Lines */}
                      <line x1="0" y1="40" x2="400" y2="40" stroke="#f1f5f9" strokeWidth="1"/>
                      <line x1="0" y1="80" x2="400" y2="80" stroke="#f1f5f9" strokeWidth="1"/>
                      <line x1="0" y1="120" x2="400" y2="120" stroke="#f1f5f9" strokeWidth="1"/>
                      
                      {/* Smooth Area Cover */}
                      <path d="M 0,140 Q 60,80 120,95 T 240,60 T 360,40 L 400,30 L 400,150 L 0,150 Z" fill="url(#chartGradient)"/>
                      {/* Line string */}
                      <path d="M 0,140 Q 60,80 120,95 T 240,60 T 360,40 L 400,30" fill="none" stroke="#2563eb" strokeWidth="3"/>
                      
                      {/* Dots */}
                      <circle cx="60" cy="110" r="4" fill="#1d4ed8"/>
                      <circle cx="120" cy="95" r="4" fill="#1d4ed8"/>
                      <circle cx="240" cy="60" r="4" fill="#1d4ed8"/>
                      <circle cx="360" cy="40" r="4" fill="#1d4ed8"/>
                    </svg>

                    {/* Bars Mock */}
                    <div className="z-10 w-8 bg-slate-100 rounded-t h-20 opacity-30 hover:opacity-100 transition-all"></div>
                    <div className="z-10 w-8 bg-slate-200 rounded-t h-32 opacity-30 hover:opacity-100 transition-all"></div>
                    <div className="z-10 w-8 bg-slate-200 rounded-t h-24 opacity-30 hover:opacity-100 transition-all"></div>
                    <div className="z-10 w-8 bg-blue-600 rounded-t h-40 shadow-sm"></div>
                    <div className="z-10 w-8 bg-slate-200 rounded-t h-28 opacity-30 hover:opacity-100 transition-all"></div>
                    <div className="z-10 w-8 bg-slate-200 rounded-t h-36 opacity-30 hover:opacity-100 transition-all"></div>
                    <div className="z-10 w-8 bg-slate-200 rounded-t h-44 opacity-30 hover:opacity-100 transition-all"></div>
                  </div>

                  <div className="flex justify-between mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
                    <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                  </div>
                </div>

                {/* Secure Scans Repository Info */}
                <div className="bg-white rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm overflow-hidden text-sm">
                  <div>
                    <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Indexed Documents</h4>
                      <span className="text-[9px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded">AUTO MATCHING</span>
                    </div>
                    <div className="p-2 divide-y divide-slate-100 max-h-64 overflow-y-auto">
                      {corpus.length === 0 ? (
                        <div className="p-4 text-center text-slate-400 text-xs">No research segments indexed.</div>
                      ) : (
                        corpus.map(doc => (
                          <div key={doc.id} className="p-2.5 hover:bg-slate-50 rounded flex items-center justify-between text-xs transition-all">
                            <div className="truncate pr-4">
                              <span className="font-semibold block text-slate-700 truncate">{doc.title}</span>
                              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">HASH: {doc.hash || "ref-val"}</span>
                            </div>
                            <span className="text-slate-400 font-medium shrink-0 text-[10px]">{doc.category}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 border-t border-slate-100">
                    <button
                      onClick={() => setActiveTab("repository")}
                      className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer block py-1"
                    >
                      Manage Registered Documents &rarr;
                    </button>
                  </div>
                </div>

              </div>

              {/* Overview FAQ Explainer of String Matching for Students */}
              <div className="bg-blue-950 text-slate-200 p-6 rounded-xl border border-slate-800 flex flex-col md:flex-row items-center md:items-start justify-between space-y-4 md:space-y-0 md:space-x-6">
                <div className="space-y-2 max-w-3xl">
                  <div className="flex items-center space-x-2 text-blue-400 text-xs font-bold uppercase tracking-widest">
                    <BookOpen className="w-4 h-4" />
                    <span>How This DSA Project Demonstrates Concepts</span>
                  </div>
                  <h4 className="text-base font-bold text-white tracking-tight">String Matching Alignment & Preprocessing Workflow</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    This system provides academic proof-of-work showcasing advanced string manipulation algorithms:
                    <strong> Preprocessing</strong> (creating clean offset character index maps to highlight matching content),
                    <strong> KMP Pattern Matching</strong> (computing Longest Prefix Suffix vectors to avoid repeating matches),
                    <strong> Rabin-Karp</strong> (employing rolling hashes under modular bases to run constant-time checks), and
                    <strong> Winnowing</strong> (filtering high-frequency noise from K-shingles to store dense fingerprint hashes).
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("simulator")}
                  className="bg-blue-600 shrink-0 hover:bg-blue-700 text-white rounded text-xs font-semibold px-4.5 py-2.5 transition-all w-full md:w-auto cursor-pointer"
                >
                  Explore Virtual Simulator
                </button>
              </div>

            </div>
          )}

          {/* TAB 2: INTEGRITY SCANNER (COMPARE & HIGHLIGHT) */}
          {activeTab === "analysis" && (
            <div className="space-y-6 animate-fade-in text-sm">
              <div>
                <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Document Authenticity Scanner</h1>
                <p className="text-slate-500 text-xs">Analyze documents instantly. Submissions are processed on the server-side via exact string-match bounds, rolling verification filters, and TF-IDF metrics.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Text input column */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Paste Submission Content</h3>
                      <button
                        onClick={() => {
                          setAnalysisInput(
                            "The Paxos algorithm guarantees progress under asynchronous conditions, while Raft offers simplified readability by implementing explicit leader election, log replication, and safety invariants. In contrast, the Bridge pattern decouples an abstraction from its physical implementation, allowing variations to occur independently. Modern translation systems model language using the neural transformer model."
                          );
                        }}
                        className="text-[11px] text-blue-600 hover:text-blue-800 font-bold hover:underline"
                      >
                        Load Sample suspect text
                      </button>
                    </div>

                    <textarea
                      rows={14}
                      value={analysisInput}
                      onChange={(e) => setAnalysisInput(e.target.value)}
                      placeholder="Paste reference academic manuscript content here (minimum recommends 40 text characters)..."
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
                    />

                    <div className="flex justify-between items-center pt-2">
                      <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Chars: {analysisInput.length} | Words: {analysisInput.split(/\s+/).filter(Boolean).length}</span>
                      </div>
                      <button
                        onClick={runPlagiarismCheck}
                        disabled={isAnalyzing || analysisInput.length < 15}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold px-5 py-2.5 rounded shadow-sm flex items-center space-x-2 transition-all cursor-pointer"
                      >
                        {isAnalyzing ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Processing Engine...</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            <span>Verify Document Integrity</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Analysis report output column */}
                <div className="lg:col-span-7 space-y-4">
                  {isAnalyzing && (
                    <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm flex flex-col items-center justify-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center animate-spin">
                        <RefreshCw className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">Server-Side Scoring Verification</h4>
                        <p className="text-slate-400 text-xs mt-1">Executing exact KMP sequence match, indexing Winnowing fingerprints, and conducting TF-IDF cosine weight evaluations...</p>
                      </div>
                    </div>
                  )}

                  {!isAnalyzing && !analysisResult && (
                    <div className="bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 p-12 text-center h-full flex flex-col items-center justify-center">
                      <Info className="w-8 h-8 text-slate-400 mb-2" />
                      <h4 className="font-bold text-slate-500 text-sm">No analysis active.</h4>
                      <p className="text-slate-400 text-xs mt-1">Paste copy-paste suspected manuscript text inside the workspace left panel and trigger the scanning suite.</p>
                    </div>
                  )}

                  {!isAnalyzing && analysisResult && (
                    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
                      
                      {/* Analysis Header Score Panel */}
                      <div className="bg-slate-900 text-slate-100 p-5 rounded-lg flex flex-col md:flex-row items-center justify-between">
                        <div className="space-y-1 text-center md:text-left mb-4 md:mb-0">
                          <span className="text-[9px] bg-red-600 font-mono uppercase tracking-widest font-black text-white px-2 py-0.5 rounded">AUDIT TRAIL SECURED</span>
                          <h3 className="font-bold text-base text-white tracking-tight">Authenticity Verification Report</h3>
                          <p className="text-[10px] text-slate-400">Scan executed on: {new Date(analysisResult.timestamp).toLocaleString()}</p>
                        </div>
                        
                        <div className="flex items-center space-x-3 bg-slate-800 p-3 rounded-md">
                          <div className="text-center">
                            <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Similarity Profile</span>
                            <span className="text-3xl font-black block tracking-tight text-white">{analysisResult.overallScore}%</span>
                          </div>
                          <div className="h-10 w-0.5 bg-slate-700"></div>
                          <div className="text-xs">
                            {analysisResult.overallScore > 75 ? (
                              <span className="text-red-400 font-extrabold block">SEVERE OVERLAP</span>
                            ) : analysisResult.overallScore > 30 ? (
                              <span className="text-yellow-400 font-extrabold block">MODERATE EXPOSURE</span>
                            ) : (
                              <span className="text-emerald-400 font-extrabold block">CLEAN PASS</span>
                            )}
                            <span className="text-[10px] text-slate-400 block tracking-tight">Requires Oversight</span>
                          </div>
                        </div>
                      </div>

                      {/* Split pane: Candidates matched list vs highlighted text window */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        
                        {/* Candidates selector sub-column */}
                        <div className="md:col-span-5 space-y-3">
                          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Suspected Target Source</h4>
                          
                          {analysisResult.candidates.length === 0 ? (
                            <div className="p-4 bg-slate-50 border border-slate-100 rounded text-center text-xs text-slate-400 flex items-center justify-center">
                              <ShieldCheck className="w-4 h-4 text-emerald-500 mr-2" />
                              <span>Agnostic alignment: 0% duplicate collision detected.</span>
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                              {analysisResult.candidates.map(candidate => (
                                <button
                                  key={candidate.docId}
                                  onClick={() => setSelectedCandidate(candidate)}
                                  className={`w-full text-left p-3 rounded-lg border transition-all text-xs flex flex-col justify-between ${
                                    selectedCandidate?.docId === candidate.docId
                                      ? "bg-slate-50 border-blue-500 ring-1 ring-blue-500 shadow-sm"
                                      : "bg-white hover:bg-slate-50 border-slate-200"
                                  }`}
                                >
                                  <div className="truncate mb-1">
                                    <span className="font-bold text-slate-800 block truncate">{candidate.title}</span>
                                    <span className="text-[10px] text-slate-400 uppercase tracking-tight block">By {candidate.author}</span>
                                  </div>
                                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-[10px] mt-1 text-slate-500 font-medium font-mono">
                                    <span>Score: <strong className="text-slate-800 font-bold">{candidate.score}%</strong></span>
                                    <span>KMP: <strong className="text-slate-800 font-bold">{candidate.kmpScore}%</strong></span>
                                    <span>Winnow: <strong className="text-slate-800 font-bold">{candidate.winnowScore}%</strong></span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Interactive Highlighted Text Window container */}
                        <div className="md:col-span-7 space-y-3">
                          <div className="flex justify-between items-center">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Comparative Highlighting Pane</h4>
                            <span className="text-[11px] text-slate-500 font-mono">
                              Highlighted text maps to character matches &ge; 30 chars
                            </span>
                          </div>

                          {selectedCandidate ? (
                            <div className="space-y-4">
                              
                              {/* Metadata indicators */}
                              <div className="p-3 bg-slate-50 rounded border border-slate-200 grid grid-cols-2 gap-2 text-[11px] text-slate-600 font-mono">
                                <div><strong>TF-IDF Cosine:</strong> {selectedCandidate.tfidfScore}%</div>
                                <div><strong>Char Jaccard:</strong> {selectedCandidate.jaccardScore}%</div>
                                <div><strong>Winnow Hash Rate:</strong> {selectedCandidate.winnowScore}%</div>
                                <div><strong>Exact Key Phrase Count:</strong> {selectedCandidate.matchedPhrases.length}</div>
                              </div>

                              {/* Highlight rendering viewport */}
                              {highlightMatches(analysisResult.inputText, selectedCandidate)}

                              {/* Actionable items */}
                              <div className="space-y-2">
                                <h5 className="font-bold text-slate-700 text-xs uppercase tracking-wider">Identified Matching Phrases:</h5>
                                {selectedCandidate.matchedPhrases.length === 0 ? (
                                  <span className="text-slate-400 text-xs block italic">None identified using exact string matching bounds.</span>
                                ) : (
                                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                                    {selectedCandidate.matchedPhrases.map((phrase, pi) => (
                                      <div key={pi} className="p-2 bg-slate-100 text-slate-800 text-xs rounded font-mono border-l-2 border-red-500">
                                        "{phrase.length > 80 ? phrase.substring(0, 80) + "..." : phrase}"
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Print / Report Actions toolbar */}
                              <div className="pt-2 border-t border-slate-100 flex justify-end space-x-2">
                                <button
                                  onClick={() => {
                                    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(analysisResult, null, 2))}`;
                                    const downloadAnchor = document.createElement('a');
                                    downloadAnchor.setAttribute("href", jsonString);
                                    downloadAnchor.setAttribute("download", `authenticity_report_${Date.now()}.json`);
                                    document.body.appendChild(downloadAnchor);
                                    downloadAnchor.click();
                                    downloadAnchor.remove();
                                  }}
                                  className="border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded text-xs font-semibold text-slate-600 flex items-center space-x-1.5 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Export Audit JSON</span>
                                </button>
                                <button
                                  onClick={() => window.print()}
                                  className="bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Print Executive Report</span>
                                </button>
                              </div>

                            </div>
                          ) : (
                            <div className="bg-slate-50 rounded-lg p-5 border text-center text-slate-400 italic text-xs">
                              Select a candidate document from the left list to enable matching span highlights.
                            </div>
                          )}

                        </div>

                      </div>

                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {/* TAB 3: DSA COGNITIVE INTERACTIVE SIMULATOR */}
          {activeTab === "simulator" && (
            <div className="space-y-6 animate-fade-in text-sm text-slate-700">
              
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800 tracking-tight">DSA String Matching Visualizer</h1>
                  <p className="text-slate-500 text-xs">Virtual step-by-step simulator for Knuth-Morris-Pratt (LPS Arrays), Rabin-Karp (rolling hashes & modulo bounds), and Winnowing (sliding fingerprint window minima).</p>
                </div>
                <div className="flex space-x-1.5 bg-slate-200 p-1 rounded-md shrink-0 border border-slate-300">
                  <button
                    onClick={() => { setSimAlgorithm("kmp"); setSimulationData(null); }}
                    className={`px-3 py-1 text-xs font-semibold rounded ${simAlgorithm === "kmp" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    KMP Precomputing
                  </button>
                  <button
                    onClick={() => { setSimAlgorithm("rabinkarp"); setSimulationData(null); }}
                    className={`px-3 py-1 text-xs font-semibold rounded ${simAlgorithm === "rabinkarp" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    Rabin-Karp Rolling Hash
                  </button>
                  <button
                    onClick={() => { setSimAlgorithm("winnowing"); setSimulationData(null); }}
                    className={`px-3 py-1 text-xs font-semibold rounded ${simAlgorithm === "winnowing" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    Winnowing Minima
                  </button>
                </div>
              </div>

              {/* Control Sandbox Form panel */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                  
                  <div className="md:col-span-4 space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Normalized text source input</label>
                    <input
                      type="text"
                      value={simText}
                      onChange={(e) => setSimText(e.target.value)}
                      placeholder="e.g. quantum computing represents a paradigm shift"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                    />
                  </div>

                  {simAlgorithm !== "winnowing" ? (
                    <div className="md:col-span-4 space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Pattern comparison query (Pattern)</label>
                      <input
                        type="text"
                        value={simPattern}
                        onChange={(e) => setSimPattern(e.target.value)}
                        placeholder="e.g. quantum"
                        className="w-full px-3 py-2 bg-slate-400/5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                      />
                    </div>
                  ) : (
                    <div className="md:col-span-4 grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">K-Shingle Size (k)</label>
                        <input
                          type="number"
                          value={simK}
                          onChange={(e) => setSimK(parseInt(e.target.value) || 5)}
                          min={2}
                          max={10}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Threshold Gap (t)</label>
                        <input
                          type="number"
                          value={simT}
                          onChange={(e) => setSimT(parseInt(e.target.value) || 9)}
                          min={4}
                          max={20}
                          className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded text-xs focus:outline-none text-slate-900"
                        />
                      </div>
                    </div>
                  )}

                  <div className="md:col-span-4">
                    <button
                      onClick={runSimulation}
                      disabled={isSimulating || !simText}
                      className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold py-2 rounded shadow-sm flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                    >
                      <Sliders className="w-4 h-4" />
                      <span>Trace Index States</span>
                    </button>
                  </div>

                </div>

              </div>

              {/* Simulation Sandbox Traces Result panel */}
              {isSimulating && (
                <div className="p-12 text-center bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center space-y-4">
                  <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
                  <h4 className="font-bold text-slate-800 text-sm">Precomputing pointer array matrix step levels...</h4>
                </div>
              )}

              {simulationData && !isSimulating && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Algorithmic step navigation column */}
                  <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 max-h-[500px] overflow-y-auto">
                    <div className="border-b border-slate-100 pb-2">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">State Pointer Table</h4>
                      <p className="text-[10px] text-slate-400">Total processed steps: {simAlgorithm === "kmp" ? simulationData.lpsTraces.length : (simAlgorithm === "rabinkarp" ? simulationData.steps.length : simulationData.windowsTraces.length)}</p>
                    </div>

                    <div className="space-y-1">
                      {simAlgorithm === "kmp" && (
                        simulationData.lpsTraces.map((step: any, index: number) => (
                          <button
                            key={index}
                            onClick={() => setSelectedSimStep(index)}
                            className={`w-full text-left p-2.5 rounded transition-all text-xs flex items-center justify-between ${
                              selectedSimStep === index ? "bg-blue-50 border-l-4 border-blue-600 text-blue-900" : "hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            <span>Step ID {step.step}: i = {step.i}</span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </button>
                        ))
                      )}

                      {simAlgorithm === "rabinkarp" && (
                        simulationData.steps.map((step: any, index: number) => (
                          <button
                            key={index}
                            onClick={() => setSelectedSimStep(index)}
                            className={`w-full text-left p-2.5 rounded transition-all text-xs flex items-center justify-between ${
                              selectedSimStep === index ? "bg-blue-50 border-l-4 border-blue-600 text-blue-900" : "hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            <span className="truncate">Idx {step.index}: "{step.windowText}"</span>
                            <span className={`text-[10px] uppercase font-bold shrink-0 ${
                              step.state === "MATCH" ? "text-emerald-600" : (step.state === "HASH-COLLISION" ? "text-red-500 font-black animate-pulse" : "text-slate-400")
                            }`}>{step.state}</span>
                          </button>
                        ))
                      )}

                      {simAlgorithm === "winnowing" && (
                        simulationData.windowsTraces.map((win: any, index: number) => (
                          <button
                            key={index}
                            onClick={() => setSelectedSimStep(index)}
                            className={`w-full text-left p-2.5 rounded transition-all text-xs flex items-center justify-between ${
                              selectedSimStep === index ? "bg-blue-50 border-l-4 border-blue-600 text-blue-900" : "hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            <span>Window index {win.windowIndex}: min {win.minSelected}</span>
                            {win.addedAsFingerprint && <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1 rounded">FP ADDED</span>}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Active Step Detailed Inspector Column */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="bg-slate-900 text-slate-100 rounded-xl p-6 shadow-sm space-y-6">
                      
                      {/* Title block */}
                      <div className="border-b border-slate-800 pb-3 flex justify-between items-center text-sm">
                        <span className="text-xs bg-blue-600/30 text-blue-400 font-bold px-2 py-0.5 rounded uppercase tracking-wider font-mono">STEP VIEWER ACTIVE</span>
                        <div className="text-[10px] text-slate-500">Currently inspected matrix index: {selectedSimStep}</div>
                      </div>

                      {/* Render Step Analysis */}
                      {(() => {
                        const activeLpsTrace = simulationData?.lpsTraces?.[selectedSimStep];
                        const activeStep = simulationData?.steps?.[selectedSimStep];
                        const activeWindowTrace = simulationData?.windowsTraces?.[selectedSimStep];

                        if (simAlgorithm === "kmp" && !activeLpsTrace) {
                          return (
                            <div className="text-center py-8 text-slate-400">
                              <p className="font-mono text-xs">No active KMP trace data computed for step index {selectedSimStep}.</p>
                              <p className="text-[10px] mt-1">Please verify inputs and re-run trace simulation.</p>
                            </div>
                          );
                        }

                        if (simAlgorithm === "rabinkarp" && !activeStep) {
                          return (
                            <div className="text-center py-8 text-slate-400">
                              <p className="font-mono text-xs">No active Rabin-Karp trace data computed for step index {selectedSimStep}.</p>
                              <p className="text-[10px] mt-1">Please verify inputs and re-run trace simulation.</p>
                            </div>
                          );
                        }

                        if (simAlgorithm === "winnowing" && !activeWindowTrace) {
                          return (
                            <div className="text-center py-8 text-slate-400">
                              <p className="font-mono text-xs">No active Winnowing trace data computed for step index {selectedSimStep}.</p>
                              <p className="text-[10px] mt-1">Please verify inputs and re-run trace simulation.</p>
                            </div>
                          );
                        }

                        return (
                          <>
                            {simAlgorithm === "kmp" && activeLpsTrace && (
                              <div className="space-y-6 text-xs text-slate-300">
                                
                                {/* Pattern Character mapping */}
                                <div className="space-y-2">
                                  <h5 className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">KMP LPS Table State Representation:</h5>
                                  <div className="flex border border-slate-800 rounded overflow-hidden max-w-full divide-x divide-slate-800 bg-slate-950 font-mono text-center">
                                    {Array.from(simulationData.normalizedPattern).map((char: any, idx: number) => (
                                      <div key={idx} className="flex-1 p-2">
                                        <div className="text-slate-400 mb-1">{idx}</div>
                                        <div className="text-white font-extrabold text-sm mb-1">{char}</div>
                                        <div className={`text-[13px] font-bold py-0.5 rounded ${
                                          activeLpsTrace.i === idx ? "bg-blue-900 text-white" : "text-emerald-400"
                                        }`}>
                                          {activeLpsTrace.lpsState[idx]}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                  <span className="text-[10px] text-slate-500 block">Values indicate matching longest prefix-suffix length. Highlight points to active index pointer `i`.</span>
                                </div>

                                {/* Action explanation log */}
                                <div className="bg-slate-950 p-4 rounded border border-slate-800">
                                  <h6 className="font-bold text-blue-400 uppercase text-[10px] tracking-wider mb-1">State Machine Action Commentary:</h6>
                                  <p className="text-slate-200 leading-relaxed font-mono text-xs">{activeLpsTrace.action}</p>
                                </div>

                                {/* Precomputed Global Pattern Match Indices */}
                                <div className="pt-4 border-t border-slate-800 space-y-2">
                                  <h5 className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">Global Scan Outcomes:</h5>
                                  <div className="space-y-1.5 font-mono">
                                    <p>Normalized Submission text: <code className="bg-slate-950 text-white px-1.5 rounded">"{simulationData.normalizedText}"</code></p>
                                    <p>Matches detected at character bounds: <code className="text-emerald-400 font-bold">{simulationData.matches.length > 0 ? simulationData.matches.join(", ") : "0 occurrences found"}</code></p>
                                  </div>
                                </div>

                              </div>
                            )}

                            {simAlgorithm === "rabinkarp" && activeStep && (
                              <div className="space-y-6 text-xs text-slate-300">
                                
                                {/* Modulo ring explanation */}
                                <div className="p-4 bg-slate-950 rounded border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-center">
                                  <div>
                                    <span className="text-slate-500 text-[10px] block font-sans">DESIGN HASH RANGE</span>
                                    <span className="text-slate-200 font-black text-sm">Ring [0, 100] (Mod 101)</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 text-[10px] block font-sans">PATTERN HASH</span>
                                    <span className="text-blue-400 font-black text-sm">{simulationData.patternHash}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 text-[10px] block font-sans">WINDOW HASH</span>
                                    <span className={`font-black text-sm ${activeStep.windowHash === simulationData.patternHash ? "text-emerald-400" : "text-red-400"}`}>
                                      {activeStep.windowHash}
                                    </span>
                                  </div>
                                </div>

                                {/* Hash verification card */}
                                <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2">
                                  <h6 className="font-bold text-blue-400 uppercase text-[10px] tracking-wider mb-1">Comparison Verification:</h6>
                                  <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded font-mono text-slate-200">
                                    <span>Window string: <strong>"{activeStep.windowText}"</strong></span>
                                    <span className="text-slate-500">vs</span>
                                    <span>Target: <strong>"{simPattern}"</strong></span>
                                  </div>
                                  <p className="text-slate-300 font-mono text-xs leading-relaxed mt-2">{activeStep.details}</p>
                                </div>

                              </div>
                            )}

                            {simAlgorithm === "winnowing" && activeWindowTrace && (
                              <div className="space-y-6 text-xs text-slate-300">
                                
                                {/* Sliding Window bounds block representation */}
                                <div>
                                  <h5 className="font-bold text-slate-400 text-[10px] uppercase tracking-widest mb-2">Active Sliding Shingle Hashes window:</h5>
                                  <div className="flex flex-wrap gap-2">
                                    {activeWindowTrace.elements.map((elem: any, hidx: number) => (
                                      <div
                                        key={hidx}
                                        className={`p-3 rounded border font-mono text-center transition-all ${
                                          elem.isMin 
                                            ? "bg-emerald-950 border-emerald-500 text-emerald-300 ring-1 ring-emerald-500" 
                                            : "bg-slate-950 border-slate-800 text-slate-400"
                                        }`}
                                      >
                                        <div className="text-[9px] text-slate-500 mb-1">Idx {elem.index}</div>
                                        <div className="font-bold text-sm">{elem.hash}</div>
                                        <div className="text-[8px] uppercase tracking-wider text-slate-500 mt-1">{elem.isMin ? "LOCAL MIN" : "SHINGLE"}</div>
                                      </div>
                                    ))}
                                  </div>
                                  <span className="text-[10px] text-slate-500 mt-1 block">Highlight tracks the selected local minimum inside window of size {simulationData.windowSize}.</span>
                                </div>

                                {/* Selected Fingerprint State */}
                                <div className="p-4 bg-slate-950 rounded border border-slate-800">
                                  <h6 className="font-bold text-blue-400 uppercase text-[10px] tracking-wider mb-2">Fingerprint Index Allocation:</h6>
                                  <p className="text-slate-300 font-mono text-xs leading-relaxed">
                                    {activeWindowTrace.addedAsFingerprint 
                                      ? `Success! The local minimum hash value (${activeWindowTrace.minSelected}) mapped at index position ${activeWindowTrace.minOriginIndex} differs from the previously recorded index. Adding to indices.` 
                                      : `Noise avoided! Minimal value hash (${activeWindowTrace.minSelected}) correlates to index position ${activeWindowTrace.minOriginIndex}, representing a known spatial coordinate already registered in the active stream.`
                                    }
                                  </p>
                                </div>

                              </div>
                            )}
                          </>
                        );
                      })()}

                    </div>
                  </div>

                </div>
              )}

            </div>
          )}

          {/* TAB 4: SECURE REPOSITORY PORTAL */}
          {activeTab === "repository" && (
            <div className="space-y-6 animate-fade-in text-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Academic Reference Registry</h1>
                  <p className="text-slate-500 text-xs text-slate-500">Secure repository storing academic references, journal databases, and text corpuses indexed using Winnowing fingerprints and MinHash LSH bands.</p>
                </div>
              </div>

              {/* Grid: Register raw form vs list of documents */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Registration form */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
                  <div className="border-b border-sidebar-slate-100 pb-3">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Register Reference Manuscript</h3>
                    <p className="text-slate-400 text-[11px] mt-0.5">Index new text materials to evaluate manuscripts against instantly.</p>
                  </div>

                  <form onSubmit={handleAddDocument} className="space-y-4">
                    {repoError && (
                      <div className="p-3 bg-red-50 text-red-800 text-xs rounded border border-red-200 flex items-center">
                        <AlertTriangle className="w-4 h-4 mr-1.5 shrink-0" />
                        <span>{repoError}</span>
                      </div>
                    )}
                    {repoSuccess && (
                      <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200 flex items-center">
                        <ShieldCheck className="w-4 h-4 mr-1.5 shrink-0" />
                        <span>{repoSuccess}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">Manuscript Title</label>
                      <input
                        type="text"
                        value={newDoc.title}
                        onChange={(e) => setNewDoc(d => ({ ...d, title: e.target.value }))}
                        placeholder="e.g. Critical Foundations of Computational Complexity"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">Lead Author</label>
                        <input
                          type="text"
                          value={newDoc.author}
                          onChange={(e) => setNewDoc(d => ({ ...d, author: e.target.value }))}
                          placeholder="e.g. Dr. Ada Lovelace"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider font-sans">Domain Field</label>
                        <select
                          value={newDoc.category}
                          onChange={(e) => setNewDoc(d => ({ ...d, category: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs focus:outline-none text-slate-900"
                        >
                          <option value="Physics">Physics</option>
                          <option value="Systems">Systems</option>
                          <option value="AI / ML">AI / ML</option>
                          <option value="Software Eng">Software Eng</option>
                          <option value="Applied Math">Applied Math</option>
                          <option value="Academic">Academic</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">Source contents to register fingerprint</label>
                      <textarea
                        rows={6}
                        value={newDoc.content}
                        onChange={(e) => setNewDoc(d => ({ ...d, content: e.target.value }))}
                        placeholder="Paste formal referenced journal paper, book, or article contents..."
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed focus:outline-none text-slate-800"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2.5 rounded shadow-sm flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Re-compile and Publish Index</span>
                    </button>
                  </form>
                </div>

                {/* Corpus Database listing */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Registered Reference Nodes</h3>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">Secure index count: {corpus.length}</span>
                  </div>

                  <div className="space-y-3.5 max-h-[500px] overflow-y-auto">
                    {corpus.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-xs">No reference documents are indexed in the secure system database.</div>
                    ) : (
                      corpus.map((doc) => (
                        <div key={doc.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5 hover:shadow-sm transition-all relative">
                          <div className="pr-12">
                            <span className="text-[9px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">{doc.category}</span>
                            <h4 className="font-bold text-slate-800 text-sm tracking-tight mt-1">{doc.title}</h4>
                            <p className="text-slate-400 text-[10px] font-mono mt-0.5">Author: {doc.author} | Indexed: {doc.dateAdded}</p>
                          </div>

                          <div className="bg-slate-200/50 p-2 rounded text-[10px] font-mono text-slate-500 overflow-x-auto select-none">
                            {doc.hash || "SHA-256: e3b0c442..."}
                          </div>

                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all cursor-pointer"
                            title="De-register document index"
                          >
                            <Trash2 className="w-4.5 h-4.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 5: INTERVIEW PREPARATION GUIDE */}
          {activeTab === "interview" && (
            <div className="space-y-6 animate-fade-in text-slate-700 text-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Academic Integrity & DSA Interview Guide</h1>
                  <p className="text-slate-500 text-xs">Perfect study resource. Learn the backend mechanical details of KMP string alignment, Rabin-Karp hashing verification systems, and winnowing indexes.</p>
                </div>
              </div>

              {/* Grid split: Quiz card vs study deck Q&A */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Interactive Study Quiz */}
                <div className="lg:col-span-5 bg-slate-900 border border-slate-800 text-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-800 pb-3 flex justify-between items-center text-xs">
                    <h3 className="font-bold text-white uppercase tracking-wider text-[11px]">Interactive Competency Quiz</h3>
                    <span className="text-blue-400 font-mono">Q: {currentQuizIndex + 1}/{QUIZ_QUESTIONS.length}</span>
                  </div>

                  {!quizComplete ? (
                    <div className="space-y-4 text-xs">
                      <p className="text-slate-200 font-mono tracking-wide leading-relaxed font-bold bg-slate-950 p-3.5 rounded border border-slate-800">
                        {QUIZ_QUESTIONS[currentQuizIndex].question}
                      </p>

                      <div className="space-y-2 pt-2">
                        {QUIZ_QUESTIONS[currentQuizIndex].options.map((option, oidx) => {
                          let optionClass = "bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800";
                          if (answeredState) {
                            if (oidx === QUIZ_QUESTIONS[currentQuizIndex].correctAnswer) {
                              optionClass = "bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold";
                            } else if (oidx === selectedOption) {
                              optionClass = "bg-red-950/80 border-red-500 text-red-300";
                            } else {
                              optionClass = "bg-slate-950/30 border-slate-800 text-slate-500";
                            }
                          }

                          return (
                            <button
                              key={oidx}
                              onClick={() => handleQuizAnswer(oidx)}
                              disabled={answeredState}
                              className={`w-full text-left p-3 rounded-lg border transition-all flex items-start space-x-2.5 cursor-pointer ${optionClass}`}
                            >
                              <span className="font-mono text-slate-500 font-bold uppercase">{String.fromCharCode(97 + oidx)}.</span>
                              <span>{option}</span>
                            </button>
                          );
                        })}
                      </div>

                      {answeredState && (
                        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded text-slate-300 leading-relaxed font-mono">
                          <strong className="text-blue-400 block mb-0.5 uppercase tracking-wider text-[10px]">Mechanical explanation:</strong>
                          {QUIZ_QUESTIONS[currentQuizIndex].explanation}
                        </div>
                      )}

                      {answeredState && (
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={handleNextQuestion}
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold px-4.5 py-2 transition-all cursor-pointer"
                          >
                            {currentQuizIndex + 1 === QUIZ_QUESTIONS.length ? "Finish Assessment" : "Proceed &rarr;"}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-6 text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-blue-900/30 border-2 border-blue-500 flex items-center justify-center mx-auto">
                        <Award className="w-8 h-8 text-blue-400" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-base">Competency Quiz Completed!</h4>
                        <p className="text-slate-400 text-xs mt-1">Calculated integrity understanding score: <strong className="text-white">{quizScore} / {QUIZ_QUESTIONS.length}</strong> ({Math.round(quizScore / QUIZ_QUESTIONS.length * 100)}%)</p>
                      </div>
                      <button
                        onClick={handleResetQuiz}
                        className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-5 py-2.5 rounded transition-all cursor-pointer"
                      >
                        Restart Assessment
                      </button>
                    </div>
                  )}
                </div>

                {/* 10 Interview questions study deck */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Compliance Study Deck Q&A</h3>
                    <p className="text-slate-400 text-[11px]">Comprehensive interview preparation curated for technical auditing, EdTech core development, and DSA validation roles.</p>
                  </div>

                  <div className="space-y-5 max-h-[500px] overflow-y-auto pr-1">
                    
                    <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">Q1: EXPLAIN YOUR PLAGIARISM DETECTOR PROJECT USING STRING MATCHING ALGORITHMS.</span>
                      <p className="text-xs text-slate-800 leading-relaxed font-mono">
                        "For my DSA course project, I built a multi-stage plagiarism detection ecosystem focusing on high performance, explanation, and scalability. It leverages <strong>KMP (Knuth-Morris-Pratt)</strong> for exact segment discovery and <strong>Rabin-Karp rolling hashes</strong> for fast sliding-window matching. To process larger corpuses gracefully without causing O(N^2) pairwise explosion, the pipeline executes <strong>k-shingling with Winnowing fingerprinting</strong>, indexed securely under an inverted index. Candidate candidates are indexed under <strong>Locality-Sensitive Hashing (LSH)</strong> buckets. The final rating blends exact character metrics, hash overlaps, and mathematical TF-IDF Cosine models into a robust 0-100 authenticity score, complete with detailed highlight overlays."
                      </p>
                    </div>

                    <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">Q2: WHAT PROBLEM DOES THIS PROJECT SOLVE?</span>
                      <p className="text-xs text-slate-800 leading-relaxed font-mono">
                        "It resolves the scaling and accuracy issues of content integrity. In educational platforms, universities, publishing groups and code evaluation networks, manual review of texts is impossible. Plagiarism detection tools require fast filters to isolate duplicate content instantly, matching exact character alignments, while recognizing small paraphrases and synonyms through TF-IDF weight balances and spatial structural winnowing fingerprints."
                      </p>
                    </div>

                    <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">Q3: WHICH DSA CONCEPTS DID YOU INCORPORATE IN THIS PROJECT DIRECTLY?</span>
                      <p className="text-xs text-slate-800 leading-relaxed font-mono">
                        "Key DSA concepts applied include: <strong>String precomputation</strong> (normalizing and parsing index maps), <strong>Pattern recognition</strong> (Knuth-Morris-Pratt search), <strong>Hash rings & Collisions mechanics</strong> (Rabin-Karp modular arithmetic), <strong>Data reduction & Fingerprinting</strong> (Winnowing sliding minima tracking), <strong>Corpus inverted tables</strong> (HashMap-based hash lookup), and <strong>Vector similarities</strong> (TF-IDF bag-of-words model represented inside standard associative arrays)."
                      </p>
                    </div>

                    <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">Q4: WHAT IS THE KMP ALGORITHM AND WHAT ARE ITS ADVANTAGES?</span>
                      <p className="text-xs text-slate-800 leading-relaxed font-mono">
                        "KMP stands for Knuth-Morris-Pratt algorithm, operating with O(N+M) worst-case search complexity. Its unique advantage lies in avoiding back-pointer resets when letters do not match. By processing the pattern ahead of time and generating the LPS (Longest Prefix Suffix) matrix table, KMP maps match information to identify how far the scanning index should skip forward."
                      </p>
                    </div>

                    <div className="p-4 rounded bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">Q5: WHAT IS THE LPS ARRAY IN KMP AND HOW IS IT CONSTRUCTED?</span>
                      <p className="text-xs text-slate-800 leading-relaxed font-mono">
                        "The Longest Prefix Suffix (LPS) array of length M records the length of the longest proper prefix of the pattern substring that is also a suffix of this substring. It is constructed in linear time using a two-pointer sliding sequence comparison (using length and index pointers). When character comparisons match, values increment; on mismatch, pointers fall back to the last solved subset index, guaranteeing no unnecessary character index looks."
                      </p>
                    </div>

                  </div>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Footer info margins (Professional Polish element) */}
        <footer className="h-10 bg-white border-t border-slate-200 px-8 flex items-center justify-between shrink-0 text-slate-400">
          <div className="flex space-x-6 text-[10px] font-medium uppercase tracking-widest">
            <span>v4.2.1-stable</span>
            <span>Server Cluster: us-east-4</span>
            <span>Authentication Engine: Enabled</span>
          </div>
          <div className="text-[10px]">
            &copy; {new Date().getFullYear()} SECURESCAN. All academic manuscript data encrypted under strict compliance.
          </div>
        </footer>

      </main>
    </div>
  );
}
