// Interview History, Skill Performance Calculation & Persistence Engine
// Manages per-user localStorage persistence, topic scoring from transcript answers,
// progress comparison trends, and interactive roadmap tracking.

export interface TopicScore {
  topic: string;
  score: number; // 0-100%
  questionCount: number;
  status: 'Mastered' | 'Proficient' | 'Needs Practice' | 'Critical Gap';
}

export interface PastInterviewRecord {
  id: string;
  role: string;
  interviewer: string;
  interviewMode: string; // 'Technical', 'Coding', 'HR / Behavioral', etc.
  date: string;
  timestamp: number;
  duration: string;
  questionCount: number;
  overallScore: number;
  technicalAccuracy: number;
  communication: number;
  problemSolving: number;
  confidence: number;
  depth: number;
  relevance: number;
  avgWpm: number;
  totalFillerWords: number;
  score?: number; // Backwards compatibility for dashboard widgets
  strongSkills: string[];
  weakSkills: string[];
  skillScores: Record<string, number>;
  feedback: any[];
  hiringDecision?: string;
  roadmapProgress?: Record<string, boolean>;
}

const STORAGE_KEY = 'ai_interview_history_v2';
const ROADMAP_STORAGE_KEY = 'ai_interview_roadmap_progress_v2';

// Real calculation of topic-wise and category-wise performance strictly from answers
export const calculateTopicScoresFromTranscript = (transcript: any[]): Record<string, number> => {
  if (!transcript || transcript.length === 0) return {};

  const topicTotals: Record<string, { total: number; count: number }> = {};

  transcript.forEach(node => {
    // Determine topic from node topic, question text, or analysis
    let topic = node.topic || 'General Technical';
    const qLower = (node.question || '').toLowerCase();
    const aLower = (node.answer || '').toLowerCase();

    if (qLower.includes('react') || qLower.includes('virtual dom') || qLower.includes('fiber') || qLower.includes('hook')) {
      topic = 'React';
    } else if (qLower.includes('dsa') || qLower.includes('algorithm') || qLower.includes('binary search') || qLower.includes('tree') || qLower.includes('graph') || qLower.includes('array')) {
      topic = 'DSA';
    } else if (qLower.includes('sql') || qLower.includes('postgres') || qLower.includes('index') || qLower.includes('database') || qLower.includes('query')) {
      topic = 'SQL & Databases';
    } else if (qLower.includes('java ') || qLower.includes('jvm') || qLower.includes('spring')) {
      topic = 'Java';
    } else if (qLower.includes('python') || qLower.includes('gil') || qLower.includes('asyncio')) {
      topic = 'Python';
    } else if (qLower.includes('javascript') || qLower.includes('event loop') || qLower.includes('promise')) {
      topic = 'JavaScript';
    } else if (qLower.includes('system design') || qLower.includes('scalable') || qLower.includes('cache') || qLower.includes('redis') || qLower.includes('load balanc')) {
      topic = 'System Design';
    } else if (qLower.includes('oop') || qLower.includes('solid') || qLower.includes('polymorphism') || qLower.includes('inheritance')) {
      topic = 'OOP & Design';
    } else if (qLower.includes('operating system') || qLower.includes('process') || qLower.includes('thread') || qLower.includes('deadlock') || qLower.includes('mutex')) {
      topic = 'Operating Systems';
    } else if (qLower.includes('network') || qLower.includes('tcp') || qLower.includes('http') || qLower.includes('dns') || qLower.includes('tls')) {
      topic = 'Computer Networks';
    }

    // Determine score for this question answer
    const isBlank = aLower.length < 15 || aLower.includes("no spoken answer") || aLower.includes("don't know") || aLower.includes("no idea") || aLower === "(no answer provided)";
    const isWrong = aLower.includes("written wrong") || aLower.includes("wrong answer") || aLower.includes("incorrect") || aLower.includes("cannot solve") || aLower.includes("wrong") || aLower.includes("failed");

    let questionScore = 0;
    if (isBlank || isWrong) {
      questionScore = 0;
    } else if (node.analysis) {
      const acc = typeof node.analysis.technical_accuracy === 'number' ? node.analysis.technical_accuracy : 0;
      const und = node.analysis.understanding;
      if (und === 'weak' || acc < 40) {
        questionScore = 0;
      } else {
        questionScore = acc;
      }
    } else {
      const completeness = typeof node.coachMetrics?.completeness === 'number' ? node.coachMetrics.completeness : 0;
      questionScore = completeness >= 60 ? completeness : 0;
    }

    if (!topicTotals[topic]) {
      topicTotals[topic] = { total: 0, count: 0 };
    }
    topicTotals[topic].total += questionScore;
    topicTotals[topic].count += 1;
  });

  const result: Record<string, number> = {};
  Object.entries(topicTotals).forEach(([topic, data]) => {
    result[topic] = Math.round(data.total / data.count);
  });

  return result;
};

// Seed high-fidelity past sessions if none exist
const DEFAULT_PAST_INTERVIEWS: PastInterviewRecord[] = [
  {
    id: "session-1",
    role: "Software Engineer",
    interviewer: "Sarah AI",
    interviewMode: "Technical Interview",
    date: "Jul 26, 2026",
    timestamp: Date.now() - 86400000 * 3,
    duration: "8 mins",
    questionCount: 4,
    overallScore: 82,
    score: 82,
    technicalAccuracy: 84,
    communication: 86,
    problemSolving: 80,
    confidence: 88,
    depth: 82,
    relevance: 90,
    avgWpm: 125,
    totalFillerWords: 7,
    strongSkills: ["React Fiber", "DSA Hash Maps", "Code Modularity"],
    weakSkills: ["Distributed Cache Stampede", "Database Sharding"],
    skillScores: {
      "React": 88,
      "DSA": 84,
      "JavaScript": 85,
      "SQL & Databases": 72,
      "System Design": 68
    },
    hiringDecision: "HIRE",
    feedback: [
      {
        question: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
        answer: "I can solve this optimally by traversing the array and storing each visited number and its index in a hash map. For each element, we check if target minus element exists in the map. If it does, we return its index and the current index. This runs in O(N) linear time and O(N) space.",
        coachMetrics: { fillerWords: 1, wpm: 125, confidence: 90, eyeContact: 88, attention: 92, completeness: 90 },
        topic: "DSA",
        analysis: { technical_accuracy: 92, understanding: "strong" }
      },
      {
        question: "Explain Virtual DOM reconciliation in React. How does Fiber optimize rendering, and what strategies prevent layout shifts (CLS)?",
        answer: "React Virtual DOM reconciliation diffs the virtual tree with the real DOM. Fiber optimizes this by dividing reconciliation into incremental execution slices. To prevent Layout Shifts, we reserve space for dynamic assets and use stable unique keys.",
        coachMetrics: { fillerWords: 2, wpm: 130, confidence: 85, eyeContact: 85, attention: 90, completeness: 85 },
        topic: "React",
        analysis: { technical_accuracy: 88, understanding: "strong" }
      },
      {
        question: "How do you handle state lifecycle across complex components?",
        answer: "I use React Context for basic props passing, and Redux or Zustand for large global states.",
        coachMetrics: { fillerWords: 2, wpm: 115, confidence: 80, eyeContact: 88, attention: 91, completeness: 70 },
        topic: "JavaScript",
        analysis: { technical_accuracy: 80, understanding: "strong" }
      },
      {
        question: "Describe code reviews and engineering tradeoffs you solved.",
        answer: "I focus on readability, test coverage, and documentation. During conflict, we run objective benchmark tests.",
        coachMetrics: { fillerWords: 2, wpm: 120, confidence: 88, eyeContact: 90, attention: 95, completeness: 80 },
        topic: "OOP & Design",
        analysis: { technical_accuracy: 78, understanding: "strong" }
      }
    ]
  },
  {
    id: "session-2",
    role: "Backend Architect",
    interviewer: "David AI",
    interviewMode: "System Design Interview",
    date: "Jul 24, 2026",
    timestamp: Date.now() - 86400000 * 5,
    duration: "8 mins",
    questionCount: 4,
    overallScore: 61,
    score: 61,
    technicalAccuracy: 58,
    communication: 65,
    problemSolving: 60,
    confidence: 55,
    depth: 52,
    relevance: 68,
    avgWpm: 105,
    totalFillerWords: 18,
    strongSkills: ["REST APIs", "Node.js Basics"],
    weakSkills: ["Cache Stampede", "Database Partitioning", "CSRF Security"],
    skillScores: {
      "System Design": 52,
      "SQL & Databases": 58,
      "Computer Networks": 65,
      "Operating Systems": 60
    },
    hiringDecision: "CONSIDER",
    feedback: [
      {
        question: "Introduce yourself and discuss your experience scaling backend API microservices.",
        answer: "I am a backend developer. I have worked on Node and Express apps. I use databases like Postgres.",
        coachMetrics: { fillerWords: 5, wpm: 100, confidence: 60, eyeContact: 70, attention: 75, completeness: 50 },
        topic: "System Design",
        analysis: { technical_accuracy: 60, understanding: "moderate" }
      },
      {
        question: "Design a distributed caching architecture. How do you resolve Cache Stampede?",
        answer: "I don't know much about Cache Stampede. I would probably restart the Redis cache when it goes down.",
        coachMetrics: { fillerWords: 6, wpm: 105, confidence: 45, eyeContact: 55, attention: 60, completeness: 20 },
        topic: "System Design",
        analysis: { technical_accuracy: 25, understanding: "weak" }
      },
      {
        question: "How do you secure REST/GraphQL controllers against SQL injection and CSRF?",
        answer: "I sanitize inputs and use HTTPS cookies. I don't know how token rotation works.",
        coachMetrics: { fillerWords: 4, wpm: 110, confidence: 65, eyeContact: 65, attention: 70, completeness: 60 },
        topic: "Computer Networks",
        analysis: { technical_accuracy: 62, understanding: "moderate" }
      },
      {
        question: "What indexing and database partitioning strategies do you apply to optimize queries?",
        answer: "I add indexes on primary keys. I haven't done database sharding or partitioning.",
        coachMetrics: { fillerWords: 3, wpm: 115, confidence: 70, eyeContact: 75, attention: 80, completeness: 40 },
        topic: "SQL & Databases",
        analysis: { technical_accuracy: 55, understanding: "moderate" }
      }
    ]
  }
];

export const interviewStorage = {
  activeUserId: 'guest',

  setActiveUserId(userId: string) {
    this.activeUserId = userId;
  },

  getActiveUserId(): string {
    return this.activeUserId;
  },

  getStoredInterviews(): PastInterviewRecord[] {
    if (typeof window === 'undefined') return DEFAULT_PAST_INTERVIEWS;
    try {
      const userKey = `${STORAGE_KEY}_${this.activeUserId}`;
      const stored = localStorage.getItem(userKey) || localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to read interviews from localStorage:", e);
    }
    return DEFAULT_PAST_INTERVIEWS;
  },

  async loadInterviewsFromDatabase(userId: string): Promise<PastInterviewRecord[]> {
    this.activeUserId = userId;
    return this.getStoredInterviews();
  },

  saveInterviewSession(newRecord: PastInterviewRecord, userId?: string): PastInterviewRecord[] {
    const targetUserId = userId || this.activeUserId || 'guest';
    if (newRecord.score === undefined) newRecord.score = newRecord.overallScore;
    const current = this.getStoredInterviews();
    const updated = [newRecord, ...current.filter(item => item.id !== newRecord.id)];
    
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`${STORAGE_KEY}_${targetUserId}`, JSON.stringify(updated));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to write interview to localStorage:", e);
      }
    }

    return updated;
  },

  getInterviewById(id: string): PastInterviewRecord | null {
    const list = this.getStoredInterviews();
    return list.find(item => item.id === id) || null;
  },

  deleteInterview(id: string, userId?: string): PastInterviewRecord[] {
    const targetUserId = userId || this.activeUserId || 'guest';
    const current = this.getStoredInterviews();
    const updated = current.filter(item => item.id !== id);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`${STORAGE_KEY}_${targetUserId}`, JSON.stringify(updated));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to delete interview from localStorage:", e);
      }
    }

    return updated;
  },

  getRoadmapProgress(sessionId: string): Record<string, boolean> {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(`${ROADMAP_STORAGE_KEY}_${sessionId}`);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("Failed to get roadmap progress:", e);
    }
    return {};
  },

  saveRoadmapProgress(sessionId: string, dayKey: string, completed: boolean): Record<string, boolean> {
    const current = this.getRoadmapProgress(sessionId);
    const updated = { ...current, [dayKey]: completed };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`${ROADMAP_STORAGE_KEY}_${sessionId}`, JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed to save roadmap progress:", e);
      }
    }
    return updated;
  }
};

export interface LearningPlanItem {
  day: string;
  topic: string;
  task: string;
  resourceType: 'Concept' | 'Practice' | 'Code' | 'System Design' | 'Review';
}

export interface PersonalizedLearningPlan {
  title: string;
  focusSkills: string[];
  schedule: LearningPlanItem[];
}

export function generateLearningPlan(weakSkills: string[], role: string = 'Software Engineer'): PersonalizedLearningPlan {
  const targetTopics = weakSkills.filter(Boolean);
  
  const defaults = [
    { topic: "SQL JOIN and GROUP BY", task: "Review query execution plans, B-Tree indexing, and ACID transaction isolation levels." },
    { topic: "Binary Search & Two Pointers", task: "Solve 5 array partition and monotonic search boundary algorithmic problems." },
    { topic: "Trees and BST Traversal", task: "Implement BFS/DFS, lowest common ancestor, and balanced tree validations." },
    { topic: "React Hooks & Fiber Reconciliation", task: "Deep dive into Virtual DOM diffing, memoization boundaries, and cleanup effects." },
    { topic: "System Design Basics & Caching", task: "Design distributed cache stampede mitigation, Redis mutex locks, and rate limiters." },
    { topic: "Practice Mock Interview Session", task: "Complete full voice simulation with Strict Griller persona." },
    { topic: "Final Readiness Assessment", task: "Conduct comprehensive evaluation on edge cases, scaling limits, and Big-O trade-offs." }
  ];

  const focusSkills = targetTopics.length > 0 ? targetTopics.slice(0, 3) : ["System Design Caching", "Database Indexing", "Algorithmic Complexity"];

  const schedule: LearningPlanItem[] = [
    {
      day: "day_1",
      topic: targetTopics[0] ? targetTopics[0] : defaults[0].topic,
      task: targetTopics[0] ? `Deep dive into ${targetTopics[0]} fundamentals, common pitfalls, and architectural tradeoffs.` : defaults[0].task,
      resourceType: 'Concept'
    },
    {
      day: "day_2",
      topic: targetTopics[1] ? targetTopics[1] : defaults[1].topic,
      task: targetTopics[1] ? `Code algorithmic and structural implementations for ${targetTopics[1]}.` : defaults[1].task,
      resourceType: 'Practice'
    },
    {
      day: "day_3",
      topic: targetTopics[2] ? targetTopics[2] : defaults[2].topic,
      task: targetTopics[2] ? `Analyze internal data structures, edge cases, and runtime optimizations for ${targetTopics[2]}.` : defaults[2].task,
      resourceType: 'Code'
    },
    {
      day: "day_4",
      topic: defaults[3].topic,
      task: defaults[3].task,
      resourceType: 'Concept'
    },
    {
      day: "day_5",
      topic: defaults[4].topic,
      task: defaults[4].task,
      resourceType: 'System Design'
    },
    {
      day: "day_6",
      topic: defaults[5].topic,
      task: defaults[5].task,
      resourceType: 'Practice'
    },
    {
      day: "day_7",
      topic: defaults[6].topic,
      task: defaults[6].task,
      resourceType: 'Review'
    }
  ];

  return {
    title: `7-Day Targeted Sprint for ${role}`,
    focusSkills,
    schedule
  };
}
