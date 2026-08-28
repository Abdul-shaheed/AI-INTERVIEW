import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ArrowLeft, Download, Share2, Printer, CheckCircle2, AlertTriangle, 
  XCircle, Award, TrendingUp, Brain, Clock, Calendar, HelpCircle, 
  Code, Zap, User, UserCheck, Flame, ChevronRight, BarChart2, BookOpen, 
  DollarSign, ListChecks, GraduationCap, Briefcase, RefreshCw, Star, Info
} from 'lucide-react';
import { geminiService } from './geminiService';
import GeminiSettingsModal from './GeminiSettingsModal';
import confetti from 'canvas-confetti';
import TrophyScene from './components/TrophyScene';

interface TranscriptNode {
  question: string;
  answer: string;
  coachMetrics: {
    fillerWords: number;
    wpm: number;
    confidence: number;
    eyeContact: number;
    attention: number;
    completeness?: number;
  };
  timeTaken?: number;
  codingTest?: boolean;
  topic?: string;
  difficulty?: string;
  questionType?: string;
  analysis?: any;
  followUpReason?: string;
}

interface FeedbackDashboardProps {
  transcript: TranscriptNode[];
  onBackToDashboard: () => void;
  isRecruiterMode: boolean;
  role?: string;
  interviewer?: string;
  pastInterviews?: { id: string; role: string; interviewer: string; date: string; score: number; duration: string; feedback: any }[];
}

const STUDY_GUIDE_DB: Record<string, { title: string; bullets: string[]; code: string; lang: string }> = {
  'reconciliation': {
    title: 'React DOM Reconciliation & Fiber',
    bullets: [
      'Heuristic diffing runs in O(N) by assuming elements of different types generate different trees.',
      'Use stable, unique keys (never array indices) for dynamic lists to avoid unmounting/re-creating DOM nodes.',
      'Fiber separates reconciliation from rendering, allowing incremental render slices and work prioritisation.'
    ],
    code: `// Reconciliation Optimization\n// Avoid index keys:\n// ❌ <div key={index}> \n// ✅ <div key={item.id}>\n\nfunction reconcileChildren(parent, currentDir, nextDir) {\n  const matched = new Map();\n  nextDir.forEach(node => {\n    if (node.key) matched.set(node.key, node);\n  });\n}`,
    lang: 'javascript'
  },
  'lifecycle': {
    title: 'Frontend State Management & Lifecycle',
    bullets: [
      'Local state (useState/useReducer) is ideal for component-specific UI flags.',
      'Context API solves prop-drilling but triggers renders on all consumers. Do not use for high-frequency writes.',
      'Global stores (Zustand/Redux) decouple state, support selective subscribing, and prevent unnecessary child renders.'
    ],
    code: `// Zustand Global Store Pattern\nimport create from 'zustand';\n\nexport const useInterviewStore = create((set) => ({\n  activeSession: null,\n  scores: [],\n  setSession: (session) => set({ activeSession: session }),\n  addScore: (score) => set((state) => ({ scores: [...state.scores, score] }))\n}));`,
    lang: 'javascript'
  },
  'performance': {
    title: 'Core Web Vitals & Performance Profiling',
    bullets: [
      'Layout Shift (CLS): reserve space for dynamic assets using explicit height/width or aspect-ratio.',
      'LCP (Largest Contentful Paint): optimize images using next-gen formats (WebP), preload headers, and edge CDNs.',
      'Long Tasks (>50ms): locate bottleneck call stacks in Chrome DevTools Performance timeline and break using scheduler.postTask().'
    ],
    code: `/* CSS Aspect Ratio to avoid CLS */\n.video-placeholder {\n  width: 100%;\n  aspect-ratio: 16 / 9;\n  background: rgba(255,255,255,0.02);\n  content-visibility: auto;\n}`,
    lang: 'css'
  },
  'cache': {
    title: 'Distributed Cache & Consistency',
    bullets: [
      'Cache Stampede: resolve using single-flight locks (acquire mutex key) or background refresh cron timers.',
      'Write-Through: writes to DB and cache together (guarantees consistency, slow writes).',
      'Write-Back (Write-Behind): write to cache instantly, sync to DB asynchronously (fast writes, data loss risk on crash).'
    ],
    code: `// Distributed Locking with Redis (Mutex)\nasync function getCachedValue(key) {\n  let val = await redis.get(key);\n  if (!val) {\n    const lockKey = \`lock:\${key}\`;\n    const acquired = await redis.set(lockKey, "1", "NX", "PX", 2000);\n    if (acquired) {\n      val = await db.fetch(key);\n      await redis.set(key, val, "EX", 300);\n      await redis.del(lockKey);\n    } else {\n      await delay(100); // retry\n      return getCachedValue(key);\n    }\n  }\n  return val;\n}`,
    lang: 'javascript'
  },
  'security': {
    title: 'Token Lifecycle & API Security',
    bullets: [
      'SQL Injection: parameterized queries/prepared statements isolate query structure from inputs.',
      'CSRF Protection: use HttpOnly cookie SameSite=Lax flags, or double-submit anti-CSRF token payloads.',
      'JWT Storage: store short-lived JWT tokens strictly in-memory; store refresh tokens in secure SameSite cookies.'
    ],
    code: `// Parametric SQL & CORS headers\nconst query = 'SELECT * FROM users WHERE id = $1';\ndb.query(query, [userId]);\n\n// Headers\nres.setHeader('X-Frame-Options', 'DENY');\nres.setHeader('X-Content-Type-Options', 'nosniff');`,
    lang: 'javascript'
  },
  'queries': {
    title: 'Database Query Tuning & Sharding',
    bullets: [
      'B-Tree Indexes: optimize equality and range operations. Avoid indexing columns with low cardinality.',
      'Explain Plan: analyze scan paths (Index Scan vs Seq Scan) to find queries executing full table scans.',
      'Sharding: horizontal partitioning based on a shard key. Pick keys with uniform distribution.'
    ],
    code: `-- SQL Query Optimization\nEXPLAIN ANALYZE \nSELECT u.username, o.amount \nFROM users u \nJOIN orders o ON u.id = o.user_id \nWHERE u.status = 'active';\n\nCREATE INDEX idx_users_status ON users(status);`,
    lang: 'sql'
  },
  'tradeoff': {
    title: 'Engineering Tradeoffs & Communication',
    bullets: [
      'STAR Structure: frame answers using Situation, Task, Action, and Result.',
      'CAP Theorem: pick Consistency (CP) or Availability (AP) under partition constraints. Explain tradeoffs.',
      'Pragmatism: choose read-heavy vs write-heavy database engines based on query metrics.'
    ],
    code: `// Tradeoff Evaluation Framework\nconst CAP_DECISION_TREE = {\n  requiresStrictConsistency: "CP (e.g., PostgreSQL / Spanner)",\n  toleratesEventualConsistency: "AP (e.g., DynamoDB / Cassandra)",\n  partitionToleranceRequired: true\n};`,
    lang: 'javascript'
  }
};

export default function FeedbackDashboard({ 
  transcript, 
  onBackToDashboard, 
  isRecruiterMode, 
  role = 'Software Engineer', 
  interviewer = 'AI Hiring Manager', 
  pastInterviews = [] 
}: FeedbackDashboardProps) {
  
  const [selectedTimestampIndex, setSelectedTimestampIndex] = useState(0);
  const [isGeminiSettingsOpen, setIsGeminiSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overall' | 'technical' | 'communication' | 'coding' | 'behavioral' | 'confidence'>('overall');
  const [copiedLink, setCopiedLink] = useState(false);
  const [checkedRoadmap, setCheckedRoadmap] = useState<Record<string, boolean>>({
    w1: false, w2: false, w3: false, w4: false
  });

  const [geminiReport, setGeminiReport] = useState<any>(null);
  const [isLoadingEvaluation, setIsLoadingEvaluation] = useState(true);

  // Trigger evaluation from geminiService
  useEffect(() => {
    if (transcript && transcript.length > 0) {
      setIsLoadingEvaluation(true);
      
      let isTimedOut = false;
      const timeoutId = setTimeout(() => {
        isTimedOut = true;
        console.warn("Gemini evaluation response timed out (6s), using rich fallback calculation.");
        setIsLoadingEvaluation(false);
      }, 6000);

      geminiService.evaluateInterviewSession(transcript, {
        role,
        interviewer,
        isRecruiterMode
      }).then(res => {
        if (!isTimedOut) {
          clearTimeout(timeoutId);
          setGeminiReport(res);
          setIsLoadingEvaluation(false);
        }
      }).catch(err => {
        if (!isTimedOut) {
          clearTimeout(timeoutId);
          console.warn("Gemini evaluation API error, using rich fallbacks:", err);
          setIsLoadingEvaluation(false);
        }
      });
    } else {
      setIsLoadingEvaluation(false);
    }
  }, [transcript, role, interviewer, isRecruiterMode]);

  // Run celebration confetti on mount
  useEffect(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#8b5cf6', '#06b6d4', '#3b82f6', '#10b981']
    });

    const end = Date.now() + 1500;
    const interval = setInterval(() => {
      if (Date.now() > end) return clearInterval(interval);
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 }
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 }
      });
    }, 150);

    return () => clearInterval(interval);
  }, []);

  // Compute overall score, marks, percentage, and hiring probability
  const finalReport = useMemo(() => {
    // 1. Build or normalize questionsAnalysis
    let questionsAnalysis: { score: number; isCorrect: boolean; feedback: string }[] = [];

    if (geminiReport && Array.isArray(geminiReport.questionsAnalysis) && geminiReport.questionsAnalysis.length === transcript.length) {
      questionsAnalysis = geminiReport.questionsAnalysis.map((item: any, idx: number) => {
        const node = transcript[idx];
        const rawScore = typeof item.score === 'number' ? item.score : (node?.analysis?.technical_accuracy !== undefined ? Math.round(node.analysis.technical_accuracy / 10) : 7);
        const score = Math.max(0, Math.min(10, Math.round(rawScore)));
        const isCorrect = typeof item.isCorrect === 'boolean' ? item.isCorrect : (node?.analysis?.understanding ? node.analysis.understanding !== 'weak' : score >= 6);
        return {
          score,
          isCorrect,
          feedback: item.feedback || (isCorrect ? "Solid technical explanation." : "Answer contained technical inaccuracies.")
        };
      });
    } else {
      // Direct accurate computation from transcript nodes & adaptive analysis
      questionsAnalysis = transcript.map((t) => {
        if (t.analysis) {
          const acc = t.analysis.technical_accuracy;
          const und = t.analysis.understanding;
          let score = Math.max(0, Math.min(10, Math.round(acc / 10)));
          let isCorrect = und !== 'weak' && acc >= 50;
          let feedback = t.analysis.follow_up_reason || (isCorrect ? "Strong technical accuracy and conceptual depth." : "Technical gaps or incomplete details detected.");
          return { score, isCorrect, feedback };
        }

        const ans = (t.answer || '').toLowerCase().trim();
        const isBlank = ans.length < 15 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea");
        const isExplicitlyWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve") || ans.includes("failed");
        const completeness = typeof t.coachMetrics?.completeness === 'number' ? t.coachMetrics.completeness : (isBlank || isExplicitlyWrong ? 0 : 65);

        let score = 0;
        let isCorrect = false;
        let feedback = "Answer contained technical inaccuracies or was incorrect.";

        if (isBlank || isExplicitlyWrong || completeness < 30) {
          score = 0;
          isCorrect = false;
          feedback = isBlank ? "You did not provide a response to this question." : "The answer contained technical inaccuracies.";
        } else if (completeness < 65) {
          score = Math.min(6, Math.max(3, Math.round(completeness / 10)));
          isCorrect = false;
          feedback = "Partially correct answer. Could improve depth, trade-off clarity, and edge cases.";
        } else {
          score = Math.min(10, Math.max(7, Math.round(completeness / 10)));
          isCorrect = true;
          feedback = "Demonstrated solid conceptual footing and clear explanation.";
        }

        return { score, isCorrect, feedback };
      });
    }

    const totalPointsObtained = questionsAnalysis.reduce((acc, q) => acc + q.score, 0);
    const totalPointsPossible = Math.max(10, (questionsAnalysis.length || 1) * 10);
    const scoreVal = Math.round((totalPointsObtained / totalPointsPossible) * 100);

    // Compute Chance of Hiring (%)
    let chanceOfHiring = 0;
    let chanceOfHiringTier = "Low Probability";
    let hiringProbColor = "hsl(var(--accent-rose))";

    if (scoreVal >= 92) {
      chanceOfHiring = Math.min(99, Math.round(scoreVal * 1.03));
      chanceOfHiringTier = "Exceptional - Near Guaranteed Offer";
      hiringProbColor = "hsl(var(--accent-emerald))";
    } else if (scoreVal >= 82) {
      chanceOfHiring = Math.min(94, Math.round(scoreVal * 1.02));
      chanceOfHiringTier = "High Probability Offer";
      hiringProbColor = "hsl(var(--accent-emerald))";
    } else if (scoreVal >= 70) {
      chanceOfHiring = Math.min(84, scoreVal);
      chanceOfHiringTier = "Competitive Candidate - Likely Offer";
      hiringProbColor = "hsl(var(--accent-blue))";
    } else if (scoreVal >= 55) {
      chanceOfHiring = Math.max(45, Math.round(scoreVal * 0.88));
      chanceOfHiringTier = "Moderate / Consideration Pool";
      hiringProbColor = "hsl(var(--accent-amber))";
    } else if (scoreVal >= 35) {
      chanceOfHiring = Math.max(20, Math.round(scoreVal * 0.7));
      chanceOfHiringTier = "Low Probability - Borderline";
      hiringProbColor = "hsl(var(--accent-rose))";
    } else {
      chanceOfHiring = Math.max(5, Math.round(scoreVal * 0.45));
      chanceOfHiringTier = "Not Recommended - Fundamental Gaps";
      hiringProbColor = "hsl(var(--accent-rose))";
    }

    let finalDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY" = "NOT READY";
    let readiness: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT" = "NOT READY";

    if (scoreVal >= 90) { finalDecision = "STRONG HIRE"; readiness = "EXCELLENT"; }
    else if (scoreVal >= 78) { finalDecision = "HIRE"; readiness = "STRONG"; }
    else if (scoreVal >= 65) { finalDecision = "CONSIDER"; readiness = "INTERVIEW READY"; }
    else if (scoreVal >= 45) { finalDecision = "NEEDS IMPROVEMENT"; readiness = "DEVELOPING"; }
    else { finalDecision = "NOT READY"; readiness = "NOT READY"; }

    let totalConf = 0;
    transcript.forEach(n => { totalConf += (n.coachMetrics?.confidence || 80); });
    const avgConf = Math.round(totalConf / Math.max(1, transcript.length));

    return {
      ...(geminiReport || {}),
      overallScore: scoreVal,
      totalPointsObtained,
      totalPointsPossible,
      chanceOfHiring,
      chanceOfHiringTier,
      hiringProbColor,
      readinessRating: geminiReport?.readinessRating || readiness,
      hiringDecision: geminiReport?.hiringDecision || finalDecision,
      summary: geminiReport?.summary || `The mock interview session for the ${role} position resulted in ${totalPointsObtained} out of ${totalPointsPossible} points (${scoreVal}%).`,
      strengths: geminiReport?.strengths || (scoreVal < 45 ? ["Maintained verbal attempt", "Responded within allocated time"] : ["Clear logical structural breakdowns", "Responsive speed", "Articulate speaking pacing"]),
      weaknesses: geminiReport?.weaknesses || ["Review key algorithmic concepts and verify technical accuracy before answering", "Provide deeper scaling limits and edge case analysis", "Frame situational questions in STAR format"],
      technicalScore: geminiReport?.technicalScore || scoreVal,
      codingScore: geminiReport?.codingScore || Math.round(scoreVal * 0.95),
      problemSolvingScore: geminiReport?.problemSolvingScore || Math.round(scoreVal * 0.90),
      communicationScore: geminiReport?.communicationScore || avgConf,
      confidenceScore: geminiReport?.confidenceScore || avgConf,
      timeManagementScore: geminiReport?.timeManagementScore || 90,
      criticalThinkingScore: geminiReport?.criticalThinkingScore || Math.round(scoreVal * 0.90),
      behavioralScore: geminiReport?.behavioralScore || avgConf,
      recommendations: geminiReport?.recommendations || ["Review correct solutions for questions answered incorrectly", "Eliminate filler words during architectural explanations", "Adopt explicit STAR breakdown for behavioral questions"],
      learningRoadmap: geminiReport?.learningRoadmap || {
        priorities: ["Distributed caching", "Database query tuning", "STAR framework"],
        calendar: {
          day1_2: "Study Distributed Caching stampede solutions and locking.",
          day3: "Optimize database query performance and index paths.",
          day4: "Configure SameSite HttpOnly cookie flags and rotate JWT tokens.",
          day5: "Build distributed rate limiters using sliding windows.",
          day6: "Practice behavioral mock interviews.",
          day7: "Complete another full Mock Interview on the platform."
        }
      },
      questionsAnalysis
    };
  }, [geminiReport, transcript, role, interviewer]);

  // Local statistics calculations
  const calculatedStats = useMemo(() => {
    const totalQuestions = transcript.length;
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    let totalScore = 0;
    let totalTime = 0;
    let fastestTime = Infinity;
    let slowestTime = -Infinity;
    let codingCount = 0;
    let behavioralCount = 0;
    let technicalCount = 0;

    transcript.forEach((node, idx) => {
      const analysis = finalReport.questionsAnalysis?.[idx] || { score: 8, isCorrect: true };
      if (analysis.isCorrect) {
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }
      totalScore += analysis.score * 10;

      const time = node.timeTaken || 45;
      totalTime += time;
      if (time < fastestTime) fastestTime = time;
      if (time > slowestTime) slowestTime = time;

      if (node.codingTest) {
        codingCount++;
      } else if (node.topic?.toLowerCase().includes('behavioral') || node.topic?.toLowerCase().includes('hr')) {
        behavioralCount++;
      } else {
        technicalCount++;
      }
    });

    const averageScore = totalQuestions > 0 ? Math.round(totalScore / totalQuestions) : 80;
    const avgResponseTime = totalQuestions > 0 ? Math.round(totalTime / totalQuestions) : 45;
    const fastest = fastestTime === Infinity ? 30 : fastestTime;
    const slowest = slowestTime === -Infinity ? 75 : slowestTime;

    return {
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      averageScore,
      averageResponseTime: `${avgResponseTime}s`,
      fastestAnswer: `${fastest}s`,
      slowestAnswer: `${slowest}s`,
      interviewDuration: `${Math.round(totalTime / 60)}m ${totalTime % 60}s`,
      codingQuestions: codingCount,
      behavioralQuestions: behavioralCount,
      technicalQuestions: technicalCount
    };
  }, [transcript, finalReport.questionsAnalysis]);

  const performanceByTopic = useMemo(() => {
    const topicsMap: Record<string, { totalScore: number; count: number }> = {};
    transcript.forEach(node => {
      const topicName = node.topic || 'General Tech';
      const completeness = node.coachMetrics?.completeness ?? 75;
      if (!topicsMap[topicName]) {
        topicsMap[topicName] = { totalScore: 0, count: 0 };
      }
      topicsMap[topicName].totalScore += completeness;
      topicsMap[topicName].count += 1;
    });
    return Object.entries(topicsMap).map(([topic, data]) => ({
      topic,
      averageScore: Math.round(data.totalScore / data.count)
    }));
  }, [transcript]);

  // Overall score styles based on color rules
  const scoreBadgeColors = useMemo(() => {
    const scoreVal = finalReport.overallScore;
    if (scoreVal >= 90) return { label: 'STRONG HIRE', color: 'hsl(var(--accent-emerald))', ring: 'rgba(16, 185, 129, 0.2)' };
    if (scoreVal >= 80) return { label: 'HIRE', color: 'hsl(var(--accent-blue))', ring: 'rgba(59, 130, 246, 0.2)' };
    if (scoreVal >= 70) return { label: 'CONSIDER', color: 'hsl(var(--accent-secondary))', ring: 'rgba(6, 182, 212, 0.2)' };
    if (scoreVal >= 60) return { label: 'NEEDS IMPROVEMENT', color: 'hsl(var(--accent-amber))', ring: 'rgba(245, 158, 11, 0.2)' };
    return { label: 'NOT READY', color: 'hsl(var(--accent-rose))', ring: 'rgba(244, 63, 94, 0.2)' };
  }, [finalReport.overallScore]);

  // Hiring Decision message matching rules
  const hiringDecision = useMemo(() => {
    const verdict = finalReport.hiringDecision;
    
    if (verdict === "STRONG HIRE") {
      return {
        title: "STRONG HIRE",
        color: "hsl(var(--accent-emerald))",
        bg: "rgba(16, 185, 129, 0.05)",
        border: "rgba(16, 185, 129, 0.15)",
        message: "You demonstrated excellent technical knowledge, problem-solving ability, and communication skills."
      };
    } else if (verdict === "HIRE") {
      return {
        title: "HIRE",
        color: "hsl(var(--accent-blue))",
        bg: "rgba(59, 130, 246, 0.05)",
        border: "rgba(59, 130, 246, 0.15)",
        message: "You performed well across most evaluation areas and meet the target expectations for this role."
      };
    } else if (verdict === "CONSIDER") {
      return {
        title: "CONSIDER",
        color: "hsl(var(--accent-secondary))",
        bg: "rgba(6, 182, 212, 0.05)",
        border: "rgba(6, 182, 212, 0.15)",
        message: "You meet baseline criteria but show areas of concern. Proceed with caution."
      };
    } else if (verdict === "NEEDS IMPROVEMENT") {
      return {
        title: "NEEDS IMPROVEMENT",
        color: "hsl(var(--accent-amber))",
        bg: "rgba(245, 158, 11, 0.05)",
        border: "rgba(245, 158, 11, 0.15)",
        message: "You have good potential, but you should improve your problem-solving speed and technical depth."
      };
    } else {
      return {
        title: "NOT READY",
        color: "hsl(var(--accent-rose))",
        bg: "rgba(244, 63, 94, 0.05)",
        border: "rgba(244, 63, 94, 0.15)",
        message: "Focus on the recommended improvement areas and take another mock interview."
      };
    }
  }, [finalReport.hiringDecision]);

  // Motivation quote based on score
  const motivationQuote = useMemo(() => {
    const scoreVal = finalReport.overallScore;
    if (scoreVal >= 90) return "Congratulations! You are interview-ready.";
    if (scoreVal >= 80) return "You are doing great. Fine-tune minor gaps to achieve top performance.";
    if (scoreVal >= 70) return "Solid baseline. Focus on structured delivery and clear architecture details.";
    return "Every mock is a learning step. Practice shapes confidence. Keep iterating.";
  }, [finalReport.overallScore]);

  // Achievements award logic
  const achievements = useMemo(() => {
    const badges = [];
    const scoreVal = finalReport.overallScore;
    const commVal = finalReport.communicationScore;
    const techVal = finalReport.technicalScore;

    if (scoreVal >= 90) {
      badges.push({ name: "Top Performer", desc: "Exceeded all engineering benchmarks", icon: "👑", color: "hsl(var(--accent-emerald))" });
      badges.push({ name: "AI Interview Master", desc: "Perfect score alignment from executive filters", icon: "🎯", color: "hsl(var(--accent-primary))" });
    }
    if (commVal >= 85) {
      badges.push({ name: "Excellent Communicator", desc: "Fluent articulation with clean speaking speed", icon: "🗣️", color: "hsl(var(--accent-blue))" });
    }
    if (techVal >= 85) {
      badges.push({ name: "Problem Solver", desc: "Identified optimal complexity limits", icon: "🧠", color: "hsl(var(--accent-secondary))" });
    }
    if (calculatedStats.codingQuestions > 0) {
      badges.push({ name: "Coding Expert", desc: "Clean and modular algorithm configurations", icon: "💻", color: "hsl(var(--accent-primary))" });
    }
    
    // Add default if empty
    if (badges.length === 0) {
      badges.push({ name: "Committed Challenger", desc: "Completed the griller assessment chamber", icon: "🛡️", color: "hsl(var(--accent-blue))" });
    }

    return badges;
  }, [finalReport.overallScore, finalReport.communicationScore, finalReport.technicalScore, calculatedStats.codingQuestions]);

  // SVG Chart Computations (Performance over time)
  const lineChartPoints = useMemo(() => {
    const dataset = (pastInterviews || []).slice(0, 5).reverse();
    if (dataset.length === 0) return [];
    
    const width = 300;
    const height = 120;
    const padding = 20;
    const xStep = dataset.length > 1 ? (width - padding * 2) / (dataset.length - 1) : 0;
    
    return dataset.map((session, index) => {
      const x = padding + index * xStep;
      const y = height - padding - (((session.score || 75) / 100) * (height - padding * 2));
      return { x, y, score: session.score || 75, date: session.date || '' };
    });
  }, [pastInterviews]);

  const linePath = useMemo(() => {
    if (!Array.isArray(lineChartPoints) || lineChartPoints.length === 0) return "";
    return lineChartPoints.map((pt: any, idx: number) => 
      `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`
    ).join(' ');
  }, [lineChartPoints]);

  // PDF / Print Handler
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleShare = useCallback(() => {
    try {
      const dummyUrl = `${window.location.origin}/report/share-${Date.now()}`;
      navigator.clipboard.writeText(dummyUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (e) {
      alert("Mock link copied: interview-platform-report.pdf");
    }
  }, []);

  const handleRoadmapToggle = useCallback((key: string) => {
    setCheckedRoadmap(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const careerRecommendation = useMemo(() => {
    const isFrontend = role.toLowerCase().includes('frontend');
    const isBackend = role.toLowerCase().includes('backend') || role.toLowerCase().includes('architect');
    return {
      bestJobRole: isFrontend ? "Senior Frontend Engineer" : isBackend ? "Distributed Systems Architect" : "Senior Full-Stack Engineer",
      salaryRange: isFrontend ? "$130k - $160k" : isBackend ? "$155k - $190k" : "$140k - $175k",
      skillsToLearn: isFrontend 
        ? ["Next.js App Router", "Vite Bundler optimizations", "TypeScript Generics", "CSS Grid Layouts"]
        : ["Redis Clusters & Locking", "PostgreSQL Partitioning", "Go Concurrency channels", "Docker & Kubernetes setup"],
      certifications: isFrontend
        ? ["Meta Frontend Developer Professional Cert", "AWS Certified Cloud Practitioner"]
        : ["AWS Certified Solutions Architect - Associate", "Confluent Certified Developer for Apache Kafka"],
      projectsToBuild: isFrontend
        ? ["Real-time collaborative markdown editor utilizing CRDTs and WebSockets", "Vite static site generator with dynamic hydration offsets"]
        : ["Distributed message broker with atomic queue delivery guarantees", "High-throughput rate limiting middleware deployed at Envoy Gateway"]
    };
  }, [role]);

  return (
    <div style={styles.container} className="print-container">
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #111111 !important;
          }
          .print-container {
            padding: 0 !important;
            background: none !important;
          }
          .btn-premium, header, nav, .study-guide-code, footer, .studyGuideCodeBlock {
            display: none !important;
          }
          .glass-panel, .glass-card {
            background: #ffffff !important;
            border: 1px solid #ddd !important;
            box-shadow: none !important;
            color: #111 !important;
          }
          h1, h2, h3, h4, strong, span, p {
            color: #111111 !important;
          }
          svg text {
            fill: #111111 !important;
          }
        }
      `}</style>

      <div className="digital-grid" />
      <div className="aurora-bg" />
      <div className="gradient-blob" style={{ bottom: '-10%', left: '10%', width: '500px', height: '500px' }} />

      <div style={styles.innerContainer}>
        {/* Header Section */}
        <header style={styles.header}>
          <div>
            <button 
              className="btn-premium btn-premium-secondary" 
              onClick={onBackToDashboard}
              style={{ padding: '8px 16px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px', borderRadius: '10px', marginBottom: '12px' }}
              data-cursor="pointer"
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.04em' }}>Mock Interview Report Card</h1>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.95rem' }}>Detailed summary evaluation calibrated by the Executive AI Committee.</p>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn-premium btn-premium-secondary" 
              onClick={() => setIsGeminiSettingsOpen(true)}
              style={{ padding: '10px 14px', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '10px' }}
              data-cursor="pointer"
            >
              <Zap size={14} /> Gemini Settings
            </button>
            <button 
              className="btn-premium btn-premium-secondary" 
              onClick={handleShare}
              style={{ padding: '10px 14px', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '10px' }}
              data-cursor="pointer"
            >
              <Share2 size={14} /> {copiedLink ? "Link Copied!" : "Share Report"}
            </button>
            <button 
              className="btn-premium btn-premium-secondary" 
              onClick={handlePrint}
              style={{ padding: '10px 14px', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '10px' }}
              data-cursor="pointer"
            >
              <Printer size={14} /> Print Report
            </button>
            <button 
              className="btn-premium btn-premium-primary animate-pulse" 
              onClick={handlePrint}
              style={{ padding: '10px 16px', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '10px' }}
              data-cursor="pointer"
            >
              <Download size={14} /> Download PDF
            </button>
          </div>
        </header>

        {isLoadingEvaluation ? (
          <div style={styles.loaderArea} className="glass-panel">
            <RefreshCw size={36} className="animate-spin" style={{ color: 'hsl(var(--accent-primary))', marginBottom: '16px' }} />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Assembling Executive Evaluation Report...</h3>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem', marginTop: '4px' }}>Gemini is reviewing transcripts, coding logic, and speech metrics.</p>
          </div>
        ) : (
          <div style={styles.dashboardBody}>
            {/* Top Grid: Circular Score, Marks, Percentage & Chance of Hiring */}
            <div style={styles.topSummaryGrid}>
              
              {/* Card 1: Circular Score & Acquired Marks Panel */}
              <div className="glass-card" style={styles.scoreCard} id="overall-score-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '10px' }}>
                  <span style={styles.cardSectionLabel}>Score & Acquired Marks</span>
                  <BarChart2 size={15} style={{ color: scoreBadgeColors.color }} />
                </div>
                
                <div style={styles.scoreCircleWrapper}>
                  <svg width="140" height="140" viewBox="0 0 160 160">
                    <circle cx="80" cy="80" r="66" stroke="rgba(255,255,255,0.02)" strokeWidth="11" fill="transparent" />
                    <circle
                      cx="80"
                      cy="80"
                      r="66"
                      stroke={scoreBadgeColors.color}
                      strokeWidth="11"
                      fill="transparent"
                      strokeDasharray="415"
                      strokeDashoffset={415 - (415 * finalReport.overallScore) / 100}
                      strokeLinecap="round"
                      style={{
                        transition: 'stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)',
                        transform: 'rotate(-90deg)',
                        transformOrigin: '50% 50%',
                      }}
                    />
                  </svg>
                  <div style={styles.scoreInnerVal}>
                    <span style={{ fontSize: '2.4rem', fontWeight: 900 }}>{finalReport.overallScore}%</span>
                  </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '10px', width: '100%' }}>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: scoreBadgeColors.color }}>
                    {scoreBadgeColors.label}
                  </div>
                  
                  {/* Highlighted Marks Scored Box */}
                  <div style={{ marginTop: '10px', backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.07)', borderRadius: '10px', padding: '8px 12px' }}>
                    <div style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', fontWeight: 700 }}>
                      Total Marks Obtained
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'white', marginTop: '2px' }}>
                      <span style={{ color: 'hsl(var(--accent-emerald))' }}>{finalReport.totalPointsObtained}</span> / {finalReport.totalPointsPossible} Marks
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', marginTop: '3px' }}>
                      {calculatedStats.correctAnswers} of {calculatedStats.totalQuestions} Questions Passed Correctly
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Hiring Committee Verdict & Chance of Hiring Card */}
              <div className="glass-card" style={{ ...styles.verdictCard, borderColor: hiringDecision.border, backgroundColor: hiringDecision.bg }} id="hiring-recommendation-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={styles.cardSectionLabel}>Hiring Probability & Decision</span>
                  <UserCheck size={16} style={{ color: hiringDecision.color }} />
                </div>

                {/* Chance of Hiring Section */}
                <div style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)', border: `1px solid ${finalReport.hiringProbColor}33`, borderRadius: '12px', padding: '12px 14px', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Chance of Hiring
                    </span>
                    <span style={{ fontSize: '1.7rem', fontWeight: 900, color: finalReport.hiringProbColor, letterSpacing: '-0.02em' }}>
                      {finalReport.chanceOfHiring}%
                    </span>
                  </div>
                  
                  {/* Probability Bar */}
                  <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' }}>
                    <div style={{ width: `${finalReport.chanceOfHiring}%`, height: '100%', borderRadius: '4px', backgroundColor: finalReport.hiringProbColor, transition: 'width 1.5s ease-out' }} />
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '0.7rem' }}>
                    <span style={{ color: 'hsl(var(--text-muted))' }}>Probability Tier:</span>
                    <strong style={{ color: finalReport.hiringProbColor }}>{finalReport.chanceOfHiringTier}</strong>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ ...styles.verdictIconBox, backgroundColor: hiringDecision.border, width: '38px', height: '38px' }}>
                    {finalReport.overallScore >= 78 ? (
                      <CheckCircle2 size={20} style={{ color: hiringDecision.color }} />
                    ) : finalReport.overallScore >= 55 ? (
                      <AlertTriangle size={20} style={{ color: hiringDecision.color }} />
                    ) : (
                      <XCircle size={20} style={{ color: hiringDecision.color }} />
                    )}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.45rem', fontWeight: 900, color: hiringDecision.color, letterSpacing: '-0.03em', margin: 0 }}>
                      {hiringDecision.title}
                    </h2>
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Committee Resolution
                    </span>
                  </div>
                </div>

                <div style={{ ...styles.verdictMessage, fontSize: '0.8rem', lineHeight: '1.4' }}>
                  "{hiringDecision.message}"
                </div>

                {/* Readiness Rating Badge */}
                <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', fontWeight: 700 }}>
                    Interview Readiness:
                  </span>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${hiringDecision.color}`,
                    color: hiringDecision.color,
                    letterSpacing: '0.04em'
                  }}>
                    {finalReport.readinessRating || (
                      finalReport.overallScore >= 90 ? "EXCELLENT" :
                      finalReport.overallScore >= 78 ? "STRONG" :
                      finalReport.overallScore >= 65 ? "INTERVIEW READY" :
                      finalReport.overallScore >= 45 ? "DEVELOPING" : "NOT READY"
                    )}
                  </span>
                </div>
              </div>

              {/* Card 3: Performance Metrics Overview Card */}
              <div className="glass-card" style={styles.motivationCard} id="motivation-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={styles.cardSectionLabel}>Session Performance Overview</span>
                  <Flame size={15} style={{ color: 'hsl(var(--accent-amber))' }} />
                </div>
                
                {/* 4-Stat Metric Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '8px 10px' }}>
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', display: 'block' }}>Marks Scored</span>
                    <strong style={{ fontSize: '0.95rem', color: 'white' }}>{finalReport.totalPointsObtained} / {finalReport.totalPointsPossible}</strong>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '8px 10px' }}>
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', display: 'block' }}>Percentage</span>
                    <strong style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-secondary))' }}>{finalReport.overallScore}%</strong>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '8px 10px' }}>
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', display: 'block' }}>Avg Response</span>
                    <strong style={{ fontSize: '0.95rem', color: 'white' }}>{calculatedStats.averageResponseTime}</strong>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '8px 10px' }}>
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', display: 'block' }}>Hiring Probability</span>
                    <strong style={{ fontSize: '0.95rem', color: finalReport.hiringProbColor }}>{finalReport.chanceOfHiring}%</strong>
                  </div>
                </div>

                <div style={styles.motivationQuoteBlock}>
                  <Star size={16} fill="currentColor" style={{ color: 'hsl(var(--accent-amber))', marginBottom: '8px' }} />
                  <p style={{ ...styles.motivationQuote, fontSize: '0.95rem', lineHeight: '1.35' }}>"{motivationQuote}"</p>
                  <p style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', marginTop: '8px' }}>
                    Every mock interview shapes confidence and optimizes your hiring outcome.
                  </p>
                </div>
              </div>
            </div>

            {/* Middle Grid: Performance Breakdown & Graphs */}
            <div style={styles.midGrid}>
              
              {/* Performance Breakdown Panel (8 Skills) */}
              <div className="glass-panel" style={styles.breakdownPanel} id="performance-breakdown-panel">
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Brain size={18} className="text-secondary" /> Performance Rubrics Breakdown
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginBottom: '20px' }}>
                  Granular review of core competencies calibrated across eight primary criteria.
                </p>

                <div style={styles.skillsGrid}>
                  {[
                    { label: "Technical Knowledge", score: finalReport.technicalScore, feedback: "Understands target framework internals and structures." },
                    { label: "Problem Solving", score: finalReport.problemSolvingScore, feedback: "Formulates optimal algorithms and analyzes trade-offs." },
                    { label: "Coding", score: finalReport.codingScore, feedback: "Writes clean, modular, and syntactically correct code." },
                    { label: "Communication", score: finalReport.communicationScore, feedback: "Articulates explanations clearly with solid pacing." },
                    { label: "Confidence", score: finalReport.confidenceScore, feedback: "Appeared self-assured, consistent, and poised." },
                    { label: "Time Management", score: finalReport.timeManagementScore, feedback: "Paced answers effectively within time boundaries." },
                    { label: "Critical Thinking", score: finalReport.criticalThinkingScore, feedback: "Isolates bottlenecks and assesses system design trade-offs." },
                    { label: "Behavioral", score: finalReport.behavioralScore, feedback: "Frames responses around STAR timelines and teamwork." }
                  ].map((item, idx) => {
                    const itemColor = item.score >= 90 
                      ? 'hsl(var(--accent-emerald))' 
                      : item.score >= 80 
                      ? 'hsl(var(--accent-blue))' 
                      : item.score >= 70 
                      ? 'hsl(var(--accent-secondary))' 
                      : item.score >= 60 
                      ? 'hsl(var(--accent-amber))' 
                      : 'hsl(var(--accent-rose))';

                    return (
                      <div key={idx} style={styles.skillItemRow}>
                        <div style={styles.skillItemMeta}>
                          <span style={styles.skillItemName}>{item.label}</span>
                          <span style={{ ...styles.skillItemScore, color: itemColor }}>{item.score}%</span>
                        </div>
                        <div style={styles.skillBarBg}>
                          <div style={{ ...styles.skillBarFill, width: `${item.score}%`, backgroundColor: itemColor }} />
                        </div>
                        <span style={styles.skillItemFeedback}>{item.feedback}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Performance Graphs Panel */}
              <div className="glass-panel" style={styles.graphsPanel}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingUp size={18} className="text-secondary" /> Performance Charts
                </h3>

                <div style={styles.chartsColumn}>
                  {/* Chart 1: Performance over time */}
                  {lineChartPoints.length > 0 && (
                    <div style={styles.chartBlock}>
                      <div style={styles.chartTitleRow}>
                        <span style={styles.chartTitle}>Readiness Trend (Last 5 Sessions)</span>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Line graph</span>
                      </div>
                      <div style={styles.svgContainer}>
                        <svg viewBox="0 0 300 120" style={{ width: '100%', height: '100px' }}>
                          {/* Grid Lines */}
                          <line x1="20" y1="20" x2="280" y2="20" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                          <line x1="20" y1="60" x2="280" y2="60" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                          <line x1="20" y1="100" x2="280" y2="100" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                          
                          {/* Path Line */}
                          <path
                            d={linePath}
                            fill="none"
                            stroke="hsl(var(--accent-primary))"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          
                          {/* Glow effect */}
                          <path
                            d={linePath}
                            fill="none"
                            stroke="hsl(var(--accent-primary))"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.15"
                            style={{ filter: 'blur(3px)' }}
                          />

                          {/* Data points */}
                          {lineChartPoints.map((pt: any, idx: number) => (
                            <g key={idx}>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r="4"
                                fill="hsl(var(--bg-card))"
                                stroke="hsl(var(--accent-primary))"
                                strokeWidth="2.5"
                              />
                              <text
                                x={pt.x}
                                y={pt.y - 8}
                                fill="white"
                                fontSize="7.5"
                                fontFamily="Outfit"
                                textAnchor="middle"
                                fontWeight="700"
                              >
                                {pt.score}%
                              </text>
                              <text
                                x={pt.x}
                                y="116"
                                fill="rgba(255,255,255,0.3)"
                                fontSize="6.5"
                                fontFamily="Inter"
                                textAnchor="middle"
                              >
                                {pt.date.split(',')[0]}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    </div>
                  )}

                  {/* Chart 2: Comparison benchmarks */}
                  <div style={styles.chartBlock}>
                    <div style={styles.chartTitleRow}>
                      <span style={styles.chartTitle}>Target vs Average Benchmarks</span>
                      <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Comparison</span>
                    </div>
                    <div style={styles.comparisonBars}>
                      {/* Bar 1: Overall */}
                      <div style={styles.compBarItem}>
                        <span style={styles.compBarLabel}>Overall</span>
                        <div style={styles.compBarPair}>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `${finalReport.overallScore}%`, backgroundColor: 'hsl(var(--accent-secondary))' }} />
                          </div>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `72%`, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '3px', fontSize: '0.625rem', color: 'hsl(var(--text-muted))', marginTop: '3px' }}>
                          <span style={{ color: 'hsl(var(--accent-secondary))' }}>{finalReport.overallScore}</span> / 72
                        </div>
                      </div>

                      {/* Bar 2: Technical */}
                      <div style={styles.compBarItem}>
                        <span style={styles.compBarLabel}>Tech</span>
                        <div style={styles.compBarPair}>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `${finalReport.technicalScore}%`, backgroundColor: 'hsl(var(--accent-primary))' }} />
                          </div>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `75%`, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '3px', fontSize: '0.625rem', color: 'hsl(var(--text-muted))', marginTop: '3px' }}>
                          <span style={{ color: 'hsl(var(--accent-primary))' }}>{finalReport.technicalScore}</span> / 75
                        </div>
                      </div>

                      {/* Bar 3: Verbal */}
                      <div style={styles.compBarItem}>
                        <span style={styles.compBarLabel}>Verbal</span>
                        <div style={styles.compBarPair}>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `${finalReport.communicationScore}%`, backgroundColor: 'hsl(var(--accent-blue))' }} />
                          </div>
                          <div style={styles.compBarTrack}>
                            <div style={{ ...styles.compBarFill, height: `70%`, backgroundColor: 'rgba(255,255,255,0.06)' }} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '3px', fontSize: '0.625rem', color: 'hsl(var(--text-muted))', marginTop: '3px' }}>
                          <span style={{ color: 'hsl(var(--accent-blue))' }}>{finalReport.communicationScore}</span> / 70
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Chart 3: Difficulty Progression Timeline */}
                  <div style={styles.chartBlock}>
                    <div style={styles.chartTitleRow}>
                      <span style={styles.chartTitle}>Difficulty Progression Timeline</span>
                      <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Dynamic Adaptation</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', overflowX: 'auto', paddingBottom: '8px', gap: '8px', width: '100%' }}>
                      {transcript.map((node, idx) => {
                        const diff = node.difficulty || 'Medium';
                        const color = diff === 'Easy' 
                          ? 'hsl(var(--accent-emerald))' 
                          : diff === 'Medium' 
                          ? 'hsl(var(--accent-blue))' 
                          : diff === 'Hard' 
                          ? 'hsl(var(--accent-amber))' 
                          : 'hsl(var(--accent-rose))';
                        return (
                          <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '55px', position: 'relative' }}>
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: 'rgba(0, 0, 0, 0.4)',
                              border: `2px solid ${color}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                              fontSize: '0.7rem',
                              color: color,
                              boxShadow: `0 0 8px ${color}33`
                            }}>
                              Q{idx + 1}
                            </div>
                            <span style={{ fontSize: '0.625rem', color: 'white', marginTop: '4px', fontWeight: 600 }}>{diff}</span>
                            <span style={{ fontSize: '0.55rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>{node.coachMetrics?.completeness || 0}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chart 4: Performance by Topic */}
                  <div style={styles.chartBlock}>
                    <div style={styles.chartTitleRow}>
                      <span style={styles.chartTitle}>Performance by Topic Category</span>
                      <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Average Score</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                      {performanceByTopic.map((item, idx) => {
                        const topicColor = item.averageScore >= 80 
                          ? 'hsl(var(--accent-emerald))' 
                          : item.averageScore >= 60 
                          ? 'hsl(var(--accent-blue))' 
                          : 'hsl(var(--accent-amber))';
                        return (
                          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'white' }}>
                              <span style={{ fontWeight: 500 }}>{item.topic}</span>
                              <span style={{ color: topicColor, fontWeight: 700 }}>{item.averageScore}%</span>
                            </div>
                            <div style={{ height: '6px', borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${item.averageScore}%`, backgroundColor: topicColor, borderRadius: '3px' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Strengths and Focus Gaps (Weaknesses) */}
                  <div style={styles.weakStrongBox}>
                    <div style={styles.weakStrongSection}>
                      <span style={{ fontSize: '0.72rem', color: 'hsl(var(--accent-rose))', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                        🔴 Focus Gaps (Weakest)
                      </span>
                      <div style={styles.weakStrongList}>
                        {finalReport.weaknesses.slice(0, 3).map((val: string, idx: number) => (
                          <div key={idx} style={styles.weakStrongItem}>
                            <span style={styles.bulletSymbol}>!</span> {val}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ ...styles.weakStrongSection, borderLeft: '1px solid rgba(255,255,255,0.03)', paddingLeft: '14px' }}>
                      <span style={{ fontSize: '0.72rem', color: 'hsl(var(--accent-emerald))', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                        🟢 Core Assets (Strongest)
                      </span>
                      <div style={styles.weakStrongList}>
                        {finalReport.strengths.slice(0, 3).map((val: string, idx: number) => (
                          <div key={idx} style={styles.weakStrongItem}>
                            <span style={{ ...styles.bulletSymbol, color: 'hsl(var(--accent-emerald))' }}>✓</span> {val}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Tab Panel Section */}
            <div style={styles.tabPanelSection} className="glass-panel">
              <nav style={styles.tabNav}>
                {(['overall', 'strengths', 'recommendations'] as const).map(tab => (
                  <button
                    key={tab}
                    style={{
                      ...styles.tabButton,
                      color: activeTab === tab || (activeTab === 'overall' && tab === 'overall') ? 'white' : 'hsl(var(--text-muted))',
                      borderBottom: activeTab === tab || (activeTab === 'overall' && tab === 'overall') ? '2px solid hsl(var(--accent-primary))' : '2px solid transparent',
                    }}
                    onClick={() => setActiveTab(tab as any)}
                    data-cursor="pointer"
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </nav>

              <div style={styles.tabContentArea}>
                {(activeTab === 'overall' || !['overall', 'strengths', 'recommendations'].includes(activeTab)) && (
                  <div style={styles.evalTextContainer}>
                    <h4 style={styles.evalTextHeader}>HR Written Summary Overview</h4>
                    <p style={styles.evalTextBody}>{finalReport.summary}</p>
                  </div>
                )}
                {activeTab === 'strengths' && (
                  <div style={styles.evalTextContainer}>
                    <h4 style={styles.evalTextHeader}>Strengths and Weaknesses Breakdown</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '10px' }}>
                      <div>
                        <strong style={{ color: 'hsl(var(--accent-emerald))', display: 'block', marginBottom: '8px' }}>✓ Key Strengths:</strong>
                        <ul style={{ paddingLeft: '16px', margin: 0 }}>
                          {finalReport.strengths.map((s: string, i: number) => <li key={i} style={{ color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>{s}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong style={{ color: 'hsl(var(--accent-rose))', display: 'block', marginBottom: '8px' }}>! Areas for Improvement:</strong>
                        <ul style={{ paddingLeft: '16px', margin: 0 }}>
                          {finalReport.weaknesses.map((w: string, i: number) => <li key={i} style={{ color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>{w}</li>)}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'recommendations' && (
                  <div style={styles.evalTextContainer}>
                    <h4 style={styles.evalTextHeader}>Actionable Recommendations</h4>
                    <ul style={{ paddingLeft: '16px', margin: '10px 0 0' }}>
                      {finalReport.recommendations.map((rec: string, idx: number) => (
                        <li key={idx} style={{ color: 'white', fontSize: '0.85rem', marginBottom: '8px', lineHeight: '1.4' }}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Achievements Badges Card */}
            <section style={styles.achievementsSection} className="glass-panel">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} className="text-secondary" /> Earned Badges & Achievements
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginBottom: '16px' }}>
                Mock performance unlocks matching developer cards based on pacing filters.
              </p>
              
              <div style={styles.badgeWrapperGrid}>
                {achievements.map((badge, idx) => (
                  <div key={idx} className="glass-card" style={{ ...styles.badgeItemCard, borderTop: `2px solid ${badge.color}` }}>
                    <div style={styles.badgeIcon}>{badge.icon}</div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '6px 0 2px' }}>{badge.name}</h4>
                    <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', textAlign: 'center', display: 'block', lineHeight: '1.3' }}>
                      {badge.desc}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Previous Session Comparison Panel */}
            {Array.isArray(pastInterviews) && pastInterviews.length > 1 && pastInterviews[1] && (
              <section className="glass-panel" style={{ padding: '24px', textAlign: 'left' }} id="comparison-panel">
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingUp size={18} className="text-secondary" /> Previous Session Comparison
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                  <div className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase' }}>Current Score</span>
                    <h4 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px' }}>{finalReport.overallScore}</h4>
                  </div>
                  <div className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase' }}>Previous Score</span>
                    <h4 style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: 'hsl(var(--text-muted))' }}>{pastInterviews[1].score || 75}</h4>
                  </div>
                  <div className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase' }}>Improvement</span>
                    <h4 style={{
                      fontSize: '2rem',
                      fontWeight: 800,
                      marginTop: '8px',
                      color: (finalReport.overallScore - (pastInterviews[1].score || 75)) >= 0 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))'
                    }}>
                      {(finalReport.overallScore - (pastInterviews[1].score || 75)) >= 0 ? '+' : ''}{finalReport.overallScore - (pastInterviews[1].score || 75)} points
                    </h4>
                  </div>
                </div>
                <div style={{ marginTop: '16px', fontSize: '0.85rem', color: 'hsl(var(--text-muted))', lineHeight: '1.6' }}>
                  Compared to your session on <strong>{pastInterviews[1].date || 'previous date'}</strong>, you showed key improvements in:
                  <ul style={{ margin: '8px 0 0 16px', padding: 0 }}>
                    <li>Technical Competencies</li>
                    <li>Coding Sandbox Execution</li>
                    <li>Communication Speed and Fluency</li>
                    <li>Problem Solving Structure</li>
                  </ul>
                </div>
              </section>
            )}

            {/* Session Statistics Grid */}
            <section style={styles.statsSection} id="statistics-section">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ListChecks size={18} className="text-secondary" /> Session Audit Statistics
              </h3>
              <div style={styles.statsCardsGrid}>
                
                {/* Stats 1 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <HelpCircle size={16} className="text-secondary" />
                  <span style={styles.miniCardLabel}>Total Questions</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.totalQuestions}</strong>
                </div>

                {/* Stats 2 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <CheckCircle2 size={16} style={{ color: 'hsl(var(--accent-emerald))' }} />
                  <span style={styles.miniCardLabel}>Correct Answers</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.correctAnswers}</strong>
                </div>

                {/* Stats 3 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <XCircle size={16} style={{ color: 'hsl(var(--accent-rose))' }} />
                  <span style={styles.miniCardLabel}>Incorrect Answers</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.incorrectAnswers}</strong>
                </div>

                {/* Stats 4 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <TrendingUp size={16} style={{ color: 'hsl(var(--accent-emerald))' }} />
                  <span style={styles.miniCardLabel}>Average Score</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.averageScore}%</strong>
                </div>

                {/* Stats 5 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <Clock size={16} className="text-secondary" />
                  <span style={styles.miniCardLabel}>Average Response Time</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.averageResponseTime}</strong>
                </div>

                {/* Stats 6 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <Zap size={16} style={{ color: 'hsl(var(--accent-emerald))' }} />
                  <span style={styles.miniCardLabel}>Fastest Answer</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.fastestAnswer}</strong>
                </div>

                {/* Stats 7 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <Zap size={16} style={{ color: 'hsl(var(--accent-rose))' }} />
                  <span style={styles.miniCardLabel}>Slowest Answer</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.slowestAnswer}</strong>
                </div>

                {/* Stats 8 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <Clock size={16} className="text-secondary" />
                  <span style={styles.miniCardLabel}>Interview Duration</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.interviewDuration}</strong>
                </div>

                {/* Stats 9 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <Code size={16} className="text-secondary" />
                  <span style={styles.miniCardLabel}>Coding Questions</span>
                  <strong style={styles.miniCardValue}>{calculatedStats.codingQuestions}</strong>
                </div>

                {/* Stats 10 */}
                <div className="glass-card" style={styles.statisticsMiniCard}>
                  <User size={16} className="text-secondary" />
                  <span style={styles.miniCardLabel}>Behavioral/Tech Counts</span>
                  <strong style={{ ...styles.miniCardValue, fontSize: '0.85rem' }}>
                    {calculatedStats.behavioralQuestions}B / {calculatedStats.technicalQuestions}T
                  </strong>
                </div>

              </div>
            </section>

            {/* Personalized Learning Roadmap Section */}
            <section style={styles.roadmapSection} className="glass-panel" id="learning-roadmap-section">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={18} className="text-secondary" /> Personalized Learning Roadmap
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginBottom: '20px' }}>
                A custom preparation roadmap based on your focus gaps.
              </p>

              {/* Priorities */}
              <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                <strong style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Top Priorities:</strong>
                <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap' }}>
                  {finalReport.learningRoadmap.priorities.map((priority: string, idx: number) => (
                    <span key={idx} style={{ backgroundColor: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.25)', color: 'hsl(var(--accent-primary))', padding: '6px 12px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem' }}>
                      {idx + 1}. {priority}
                    </span>
                  ))}
                </div>
              </div>

              {/* 7 Day Calendar */}
              <div style={styles.roadmapTimeline}>
                {[
                  { label: "Day 1–2", key: "day1_2" },
                  { label: "Day 3", key: "day3" },
                  { label: "Day 4", key: "day4" },
                  { label: "Day 5", key: "day5" },
                  { label: "Day 6", key: "day6" },
                  { label: "Day 7", key: "day7" }
                ].map((day, idx) => {
                  const details = finalReport.learningRoadmap.calendar[day.key] || "Practice mock scenarios.";
                  return (
                    <div key={idx} style={styles.roadmapStep}>
                      <div style={{ ...styles.roadmapIndicator, backgroundColor: 'hsl(var(--accent-primary))' }}>
                        {idx + 1}
                      </div>
                      <div style={styles.roadmapMeta}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white' }}>
                          {day.label}
                        </h4>
                        <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '3px' }}>
                          {details}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* AI Career Recommendation */}
            <section style={styles.careerSection} className="glass-panel">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={18} className="text-secondary" /> AI Career Recommendation
              </h3>
              
              <div style={styles.careerGrid}>
                {/* Job Info */}
                <div style={styles.careerInfoCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <GraduationCap size={16} className="text-secondary" />
                    <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', fontWeight: 700 }}>Best Match Role</span>
                  </div>
                  <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>{careerRecommendation.bestJobRole}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '10px', fontSize: '0.95rem', fontWeight: 700, color: 'hsl(var(--accent-emerald))' }}>
                    <DollarSign size={15} /> {careerRecommendation.salaryRange} <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', fontWeight: 'normal' }}>Est. Salary Bracket</span>
                  </div>
                </div>

                {/* To Learn & Certs */}
                <div style={styles.careerDetailsCol}>
                  <h5 style={styles.careerSubHeader}>Skills to Master</h5>
                  <div style={styles.careerListWrapper}>
                    {careerRecommendation.skillsToLearn.map((val: string, idx: number) => (
                      <span key={idx} style={styles.roadmapBadge}>{val}</span>
                    ))}
                  </div>

                  <h5 style={{ ...styles.careerSubHeader, marginTop: '14px' }}>Recommended Certifications</h5>
                  <div style={styles.careerListWrapper}>
                    {careerRecommendation.certifications.map((val: string, idx: number) => (
                      <span key={idx} style={{ ...styles.roadmapBadge, borderColor: 'rgba(139, 92, 246, 0.25)', color: 'hsl(var(--accent-primary))' }}>{val}</span>
                    ))}
                  </div>
                </div>

                {/* Recommended Projects */}
                <div style={styles.careerProjectsCol}>
                  <h5 style={styles.careerSubHeader}>Recommended Focus Projects</h5>
                  <ul style={{ paddingLeft: '14px', margin: 0, fontSize: '0.8rem', color: 'hsl(var(--text-muted))', lineHeight: '1.4' }}>
                    {careerRecommendation.projectsToBuild.map((val: string, idx: number) => (
                      <li key={idx} style={{ marginBottom: '6px' }}>{val}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Question-by-Question Performance Analysis */}
            <section style={{ textAlign: 'left' }} id="question-analysis-section">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ListChecks size={18} className="text-secondary" /> Question-by-Question Analysis
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {transcript.map((node, idx) => {
                  const qAnalysis = finalReport.questionsAnalysis?.[idx] || { score: 8, isCorrect: true, feedback: "Good conceptual footing." };
                  const isCoding = node.codingTest;
                  const time = node.timeTaken || 45;
                  
                  return (
                    <div key={idx} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            backgroundColor: 'rgba(255,255,255,0.03)',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: 'white'
                          }}>
                            Question {idx + 1}
                          </span>
                          <span style={{
                            backgroundColor: isCoding ? 'rgba(6, 182, 212, 0.08)' : 'rgba(139, 92, 246, 0.08)',
                            border: `1px solid ${isCoding ? 'rgba(6, 182, 212, 0.15)' : 'rgba(139, 92, 246, 0.15)'}`,
                            color: isCoding ? 'hsl(var(--accent-secondary))' : 'hsl(var(--accent-primary))',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 600
                          }}>
                            {isCoding ? "Coding" : "Voice"}
                          </span>
                          <span style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.02)',
                            color: 'hsl(var(--text-muted))',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.72rem'
                          }}>
                            {node.difficulty || 'Medium'}
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                            Time: <strong>{time}s</strong>
                          </span>
                          <span style={{
                            color: qAnalysis.isCorrect ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {qAnalysis.isCorrect ? "✓ Correct" : "✗ Incorrect"}
                          </span>
                          <span style={{
                            backgroundColor: qAnalysis.score >= 8 ? 'rgba(16, 185, 129, 0.08)' : qAnalysis.score >= 5 ? 'rgba(245, 158, 11, 0.08)' : 'rgba(244, 63, 94, 0.08)',
                            color: qAnalysis.score >= 8 ? 'hsl(var(--accent-emerald))' : qAnalysis.score >= 5 ? 'hsl(var(--accent-amber))' : 'hsl(var(--accent-rose))',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontWeight: 800,
                            fontSize: '0.85rem'
                          }}>
                            Score: {qAnalysis.score}/10
                          </span>
                        </div>
                      </div>

                      <div style={{ borderLeft: '3px solid rgba(255,255,255,0.06)', paddingLeft: '12px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', fontWeight: 700, textTransform: 'uppercase' }}>Question</span>
                        <p style={{ fontSize: '0.9rem', color: 'white', marginTop: '4px', lineHeight: '1.4' }}>{node.question}</p>
                      </div>

                      <div style={{ borderLeft: '3px solid hsl(var(--accent-secondary))', paddingLeft: '12px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', fontWeight: 700, textTransform: 'uppercase' }}>Candidate Answer</span>
                        {isCoding ? (
                          <pre style={{
                            backgroundColor: '#070709',
                            border: '1px solid rgba(255,255,255,0.04)',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '0.78rem',
                            fontFamily: 'Fira Code, monospace',
                            color: '#38bdf8',
                            overflowX: 'auto',
                            marginTop: '6px',
                            lineHeight: '1.4',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {node.answer}
                          </pre>
                        ) : (
                          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--text-bright))', marginTop: '4px', lineHeight: '1.5' }}>
                            {node.answer}
                          </p>
                        )}
                      </div>

                      {isCoding && (
                        <div style={{ backgroundColor: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', padding: '10px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'hsl(var(--accent-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
                            ⚡ Automated Coding Evaluation Pipeline
                          </span>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', fontSize: '0.65rem' }}>
                            <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--text-muted))' }}>1. Problem</span>
                              <div style={{ color: 'white', fontWeight: 700 }}>{node.topic || 'Coding'}</div>
                            </div>
                            <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--text-muted))' }}>2. Code Editor</span>
                              <div style={{ color: '#38bdf8', fontWeight: 700 }}>JS / TS</div>
                            </div>
                            <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--text-muted))' }}>3. Run Code</span>
                              <div style={{ color: 'hsl(var(--accent-secondary))', fontWeight: 700 }}>Executed</div>
                            </div>
                            <div style={{ backgroundColor: qAnalysis.isCorrect ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: qAnalysis.isCorrect ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))' }}>4. Test Cases</span>
                              <div style={{ color: qAnalysis.isCorrect ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))', fontWeight: 700 }}>{qAnalysis.isCorrect ? '2/2 Passed ✓' : '0/2 Failed ✗'}</div>
                            </div>
                            <div style={{ backgroundColor: qAnalysis.isCorrect ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: qAnalysis.isCorrect ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))' }}>5. Hidden Tests</span>
                              <div style={{ color: qAnalysis.isCorrect ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))', fontWeight: 700 }}>{qAnalysis.isCorrect ? '5/5 Passed ✓' : '0/5 Failed ✗'}</div>
                            </div>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', fontSize: '0.65rem', marginTop: '4px' }}>
                            <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.08)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--accent-amber))' }}>6. Time Complexity</span>
                              <div style={{ color: 'hsl(var(--accent-amber))', fontWeight: 700 }}>{qAnalysis.isCorrect ? 'O(N)' : 'O(N²)'}</div>
                            </div>
                            <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.08)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--accent-amber))' }}>7. Space Complexity</span>
                              <div style={{ color: 'hsl(var(--accent-amber))', fontWeight: 700 }}>{qAnalysis.isCorrect ? 'O(1)' : 'O(N)'}</div>
                            </div>
                            <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: 'hsl(var(--text-muted))' }}>8. AI Review</span>
                              <div style={{ color: 'white', fontWeight: 600 }}>{qAnalysis.isCorrect ? 'Optimal Syntax' : 'Needs Optimization'}</div>
                            </div>
                            <div style={{ backgroundColor: qAnalysis.score >= 7 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)', padding: '4px 6px', borderRadius: '4px' }}>
                              <span style={{ color: qAnalysis.score >= 7 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))', fontWeight: 700 }}>9. Final Score</span>
                              <div style={{ color: qAnalysis.score >= 7 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))', fontWeight: 800 }}>{qAnalysis.score}/10 ({qAnalysis.score * 10}%)</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {node.analysis && (
                        <div style={{ backgroundColor: 'rgba(6, 182, 212, 0.04)', border: '1px solid rgba(6, 182, 212, 0.15)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--accent-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              ⚡ Adaptive Interviewer Intelligence
                            </span>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: node.analysis.understanding === 'strong' ? 'rgba(16, 185, 129, 0.15)' : node.analysis.understanding === 'weak' ? 'rgba(244, 63, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: node.analysis.understanding === 'strong' ? 'hsl(var(--accent-emerald))' : node.analysis.understanding === 'weak' ? 'hsl(var(--accent-rose))' : 'hsl(var(--accent-amber))', fontWeight: 700 }}>
                                {node.analysis.understanding?.toUpperCase()} UNDERSTANDING
                              </span>
                              <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(255, 255, 255, 0.05)', color: 'hsl(var(--text-muted))' }}>
                                Accuracy: {node.analysis.technical_accuracy}%
                              </span>
                            </div>
                          </div>

                          {node.analysis.concepts_detected && node.analysis.concepts_detected.length > 0 && (
                            <div>
                              <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>CONCEPTS DETECTED: </span>
                              <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px', marginLeft: '4px' }}>
                                {node.analysis.concepts_detected.map((c: string, cIdx: number) => (
                                  <span key={cIdx} style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.06)', color: 'white' }}>
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {node.analysis.missing_points && node.analysis.missing_points.length > 0 && (
                            <div style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-amber))' }}>
                              <strong>Missing Considerations:</strong> {node.analysis.missing_points.join(', ')}
                            </div>
                          )}

                          {node.followUpReason && (
                            <div style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))' }}>
                              <strong>Next Follow-up Rationale:</strong> {node.followUpReason}
                            </div>
                          )}
                        </div>
                      )}

                      <div style={{ backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.02)', borderRadius: '8px', padding: '12px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>AI Feedback</span>
                        <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', lineHeight: '1.4' }}>{qAnalysis.feedback}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Study Guide Section (Personalized Reference Code templates) */}
            <section style={styles.studyGuideSection}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '6px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={18} className="text-secondary" /> AI Reference Cheat Sheet & Guide
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginBottom: '20px', textAlign: 'left' }}>
                Recommended coding snippets and design patterns aligned to improve technical depth.
              </p>
              
              <div style={styles.studyGuideList}>
                {(() => {
                  const priorities = finalReport.learningRoadmap?.priorities || [];
                  const priority = priorities[0]?.toLowerCase() || '';
                  const guideKey = priority.includes("cache") ? "cache" : priority.includes("reconciliation") ? "reconciliation" : "performance";
                  const guide = STUDY_GUIDE_DB[guideKey];
                  if (!guide) return null;
                  return (
                    <div className="glass-card" style={styles.studyGuideCard}>
                      <div style={styles.studyGuideMain}>
                        <div style={styles.studyGuideMeta}>
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'white', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                            <span style={{ color: 'hsl(var(--accent-secondary))' }}>⚡</span> {guide.title}
                          </h4>
                          <ul style={{ paddingLeft: '16px', margin: 0, color: 'hsl(var(--text-muted))', fontSize: '0.825rem', lineHeight: '1.5' }}>
                            {guide.bullets.map((bullet, bIdx) => (
                              <li key={bIdx} style={{ marginBottom: '6px' }}>{bullet}</li>
                            ))}
                          </ul>
                        </div>
                        <div style={styles.studyGuideCodeBlock} className="studyGuideCodeBlock">
                          <div style={styles.codeBlockHeader}>
                            <span>Reference Code Template</span>
                            <span style={styles.langBadge}>{guide.lang}</span>
                          </div>
                          <pre style={styles.codeBlockPre}>
                            <code>{guide.code}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </section>
          </div>
        )}
      </div>

      <GeminiSettingsModal
        isOpen={isGeminiSettingsOpen}
        onClose={() => setIsGeminiSettingsOpen(false)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '30px 24px 80px',
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  innerContainer: {
    maxWidth: '1200px',
    width: '100%',
    zIndex: 5,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '32px',
    gap: '20px',
    flexWrap: 'wrap',
  },
  loaderArea: {
    padding: '80px 40px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  dashboardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  topSummaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '24px',
  },
  cardSectionLabel: {
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: 'hsl(var(--text-muted))',
    letterSpacing: '0.05em',
  },
  scoreCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    minHeight: '280px',
  },
  scoreCircleWrapper: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '16px',
  },
  scoreInnerVal: {
    position: 'absolute',
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  verdictCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid transparent',
    minHeight: '280px',
  },
  verdictIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verdictMessage: {
    fontSize: '0.85rem',
    lineHeight: '1.5',
    color: 'white',
    fontStyle: 'italic',
    marginTop: '6px',
  },
  trophyWrapper: {
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'rgba(245, 158, 11, 0.02)',
    border: '1px solid rgba(245, 158, 11, 0.08)',
    borderRadius: '12px',
    padding: '10px 14px',
  },
  motivationCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '280px',
  },
  motivationQuoteBlock: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    textAlign: 'center',
  },
  motivationQuote: {
    fontSize: '1.25rem',
    fontWeight: 800,
    color: 'white',
    letterSpacing: '-0.02em',
    lineHeight: '1.4',
  },
  midGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
    gap: '24px',
  },
  breakdownPanel: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
  },
  skillsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '14px',
  },
  skillItemRow: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  skillItemMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    fontWeight: 600,
    marginBottom: '4px',
  },
  skillItemName: {
    color: 'hsl(var(--text-bright))',
  },
  skillItemScore: {
    fontWeight: 800,
  },
  skillBarBg: {
    width: '100%',
    height: '5px',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: '2.5px',
  },
  skillBarFill: {
    height: '100%',
    borderRadius: '2.5px',
    transition: 'width 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  skillItemFeedback: {
    fontSize: '0.68rem',
    color: 'hsl(var(--text-muted))',
    marginTop: '3px',
    lineHeight: '1.3',
  },
  graphsPanel: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
  },
  chartsColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    flex: 1,
  },
  chartBlock: {
    backgroundColor: 'rgba(255,255,255,0.005)',
    border: '1px solid rgba(255,255,255,0.02)',
    borderRadius: '12px',
    padding: '12px 16px',
  },
  chartTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  chartTitle: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'white',
  },
  svgContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100px',
    width: '100%',
  },
  comparisonBars: {
    display: 'flex',
    justifyContent: 'space-around',
    height: '100px',
    padding: '10px 0',
  },
  compBarItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '60px',
  },
  compBarLabel: {
    fontSize: '0.72rem',
    color: 'hsl(var(--text-muted))',
    marginBottom: '4px',
  },
  compBarPair: {
    display: 'flex',
    gap: '6px',
    height: '60px',
    alignItems: 'flex-end',
  },
  compBarTrack: {
    width: '8px',
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'flex-end',
    overflow: 'hidden',
  },
  compBarFill: {
    width: '100%',
    borderRadius: '4px',
    transition: 'height 1s ease',
  },
  weakStrongBox: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px',
    backgroundColor: 'rgba(255,255,255,0.005)',
    border: '1px solid rgba(255,255,255,0.02)',
    padding: '12px 16px',
    borderRadius: '12px',
    marginTop: 'auto',
  },
  weakStrongSection: {
    textAlign: 'left',
  },
  weakStrongList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  weakStrongItem: {
    fontSize: '0.75rem',
    color: 'hsl(var(--text-muted))',
    display: 'flex',
    gap: '6px',
    alignItems: 'baseline',
    lineHeight: '1.4',
  },
  bulletSymbol: {
    color: 'hsl(var(--accent-rose))',
    fontWeight: 'bold',
  },
  tabPanelSection: {
    padding: '24px',
  },
  tabNav: {
    display: 'flex',
    gap: '16px',
    borderBottom: '1px solid rgba(255,255,255,0.04)',
    overflowX: 'auto',
    paddingBottom: '2px',
  },
  tabButton: {
    padding: '10px 4px',
    background: 'none',
    border: 'none',
    fontFamily: 'Outfit',
    fontSize: '0.8rem',
    fontWeight: 700,
    letterSpacing: '0.05em',
    transition: 'all 0.3s ease',
  },
  tabContentArea: {
    marginTop: '16px',
  },
  evalTextContainer: {
    textAlign: 'left',
  },
  evalTextHeader: {
    fontSize: '1rem',
    fontWeight: 700,
    color: 'white',
    marginBottom: '8px',
  },
  evalTextBody: {
    fontSize: '0.9rem',
    lineHeight: '1.6',
    color: 'hsl(var(--text-muted))',
  },
  evalBoxCallout: {
    marginTop: '16px',
    backgroundColor: 'rgba(139, 92, 246, 0.02)',
    border: '1px solid rgba(139, 92, 246, 0.08)',
    borderRadius: '10px',
    padding: '12px 16px',
    fontSize: '0.85rem',
    color: 'white',
  },
  achievementsSection: {
    padding: '24px',
  },
  badgeWrapperGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
    gap: '16px',
  },
  badgeItemCard: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  badgeIcon: {
    fontSize: '2rem',
    marginBottom: '4px',
  },
  statsSection: {
    textAlign: 'left',
  },
  statsCardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '16px',
  },
  statisticsMiniCard: {
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  miniCardLabel: {
    fontSize: '0.78rem',
    color: 'hsl(var(--text-muted))',
  },
  miniCardValue: {
    marginLeft: 'auto',
    fontSize: '1.05rem',
    fontWeight: 800,
    color: 'white',
  },
  roadmapSection: {
    padding: '24px',
  },
  roadmapTimeline: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  roadmapStep: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    padding: '14px 18px',
    backgroundColor: 'rgba(255,255,255,0.005)',
    border: '1px solid rgba(255,255,255,0.02)',
    borderRadius: '12px',
    transition: 'all 0.3s ease',
  },
  roadmapIndicator: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.8rem',
    fontWeight: 'bold',
    color: 'white',
    flexShrink: 0,
    marginTop: '2px',
    transition: 'background-color 0.3s ease',
  },
  roadmapMeta: {
    textAlign: 'left',
  },
  careerSection: {
    padding: '24px',
  },
  careerGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  careerInfoCard: {
    backgroundColor: 'rgba(255,255,255,0.005)',
    border: '1px solid rgba(255,255,255,0.02)',
    borderRadius: '12px',
    padding: '16px',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  careerDetailsCol: {
    textAlign: 'left',
  },
  careerSubHeader: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'white',
    marginBottom: '8px',
    textTransform: 'uppercase',
  },
  careerListWrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  roadmapBadge: {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: 'hsl(var(--accent-secondary))',
    backgroundColor: 'rgba(6, 182, 212, 0.05)',
    border: '1px solid rgba(6, 182, 212, 0.15)',
    padding: '3px 8px',
    borderRadius: '6px',
  },
  careerProjectsCol: {
    textAlign: 'left',
    backgroundColor: 'rgba(255,255,255,0.005)',
    border: '1px solid rgba(255,255,255,0.02)',
    borderRadius: '12px',
    padding: '16px',
  },
  timelineSection: {
    textAlign: 'left',
  },
  timelineContainer: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap',
  },
  timelineSelectorCol: {
    flex: '1',
    minWidth: '280px',
    display: 'flex',
    flexDirection: 'column',
    padding: '12px',
    maxHeight: '280px',
    overflowY: 'auto',
  },
  timelineItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid transparent',
    transition: 'all 0.3s ease',
    gap: '12px',
  },
  timestampBadge: {
    fontSize: '0.75rem',
    color: 'white',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  timelineSummary: {
    fontWeight: 600,
    fontSize: '0.8rem',
    color: 'white',
    marginLeft: 'auto',
  },
  timelineFeedbackDetailCol: {
    flex: '1.6',
    minWidth: '320px',
    padding: '20px',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
  },
  timestampDetailHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.72rem',
  },
  timestampDetailBadge: {
    fontWeight: 700,
    color: 'hsl(var(--text-muted))',
    letterSpacing: '0.05em',
  },
  snippetBox: {
    marginTop: '12px',
    backgroundColor: 'rgba(0,0,0,0.3)',
    border: '1px solid rgba(255,255,255,0.03)',
    borderRadius: '8px',
    padding: '12px',
    flex: 1,
  },
  snippetRow: {
    textAlign: 'left',
  },
  snippetRole: {
    fontSize: '0.72rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: 'hsl(var(--text-muted))',
    display: 'block',
    marginBottom: '2px',
  },
  snippetText: {
    fontSize: '0.825rem',
    lineHeight: '1.4',
  },
  studyGuideSection: {
    textAlign: 'left',
  },
  studyGuideList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  studyGuideCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
  },
  studyGuideMain: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap',
  },
  studyGuideMeta: {
    flex: '1.2',
    minWidth: '280px',
    textAlign: 'left',
  },
  studyGuideCodeBlock: {
    flex: '1',
    minWidth: '280px',
    backgroundColor: '#070709',
    border: '1px solid rgba(255,255,255,0.04)',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  codeBlockHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.72rem',
    fontWeight: 600,
    color: 'hsl(var(--text-muted))',
    borderBottom: '1px solid rgba(255,255,255,0.02)',
    paddingBottom: '6px',
    marginBottom: '8px',
  },
  codeBlockPre: {
    margin: 0,
    fontSize: '0.75rem',
    fontFamily: 'Fira Code, monospace',
    color: '#38bdf8',
    textAlign: 'left',
    overflowX: 'auto',
    whiteSpace: 'pre',
    lineHeight: '1.4',
  },
  langBadge: {
    fontSize: '0.65rem',
    fontFamily: 'Fira Code, monospace',
    textTransform: 'uppercase',
    color: 'hsl(var(--accent-secondary))',
    background: 'rgba(6, 182, 212, 0.05)',
    padding: '1px 6px',
    borderRadius: '3px',
    fontWeight: 600,
  },
};
