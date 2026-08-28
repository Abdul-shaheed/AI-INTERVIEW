import React, { useState, Suspense, lazy, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CinematicIntro from './components/CinematicIntro';
import { queryQuestions } from './questionDatabase';
import { geminiService } from './geminiService';

const LandingPage = lazy(() => import('./LandingPage'));
const Dashboard = lazy(() => import('./Dashboard'));
const InterviewSetup = lazy(() => import('./InterviewSetup'));
const InterviewRoom = lazy(() => import('./InterviewRoom'));
const FeedbackDashboard = lazy(() => import('./FeedbackDashboard'));
const InteractiveBackground = lazy(() => import('./components/InteractiveBackground'));

function LoadingFallback() {
  return (
    <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <div style={{
        width: '40px',
        height: '40px',
        border: '3px solid rgba(139, 92, 246, 0.1)',
        borderTop: '3px solid hsl(var(--accent-primary))',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }} />
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

interface PastInterview {
  id: string;
  role: string;
  interviewer: string;
  date: string;
  score: number;
  duration: string;
  feedback: any;
}

type ViewState = 'LANDING' | 'DASHBOARD' | 'SETUP' | 'INTERVIEW' | 'FEEDBACK';

function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [view, setView] = useState<ViewState>('LANDING');
  
  // Historical session data - pre-populated with high fidelity records
  const [pastInterviews, setPastInterviews] = useState<PastInterview[]>([
    {
      id: "session-1",
      role: "Software Engineer",
      interviewer: "Sarah AI",
      date: "Jul 26, 2026",
      score: 82,
      duration: "8 mins",
      feedback: [
        {
          question: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
          answer: "I can solve this optimally by traversing the array and storing each visited number and its index in a hash map. For each element, we check if target minus element exists in the map. If it does, we return its index and the current index. This runs in O(N) linear time and O(N) space.",
          coachMetrics: { fillerWords: 1, wpm: 125, confidence: 90, eyeContact: 88, attention: 92, completeness: 90 }
        },
        {
          question: "Explain Virtual DOM reconciliation in React. How does Fiber optimize rendering, and what strategies prevent layout shifts (CLS)?",
          answer: "React Virtual DOM reconciliation diffs the virtual tree with the real DOM. Fiber optimizes this by dividing reconciliation into incremental execution slices. To prevent Layout Shifts, we reserve space for dynamic assets and use stable unique keys.",
          coachMetrics: { fillerWords: 2, wpm: 130, confidence: 85, eyeContact: 85, attention: 90, completeness: 85 }
        },
        {
          question: "How do you handle state lifecycle across complex components?",
          answer: "I use React Context for basic props passing, and Redux or Zustand for large global states.",
          coachMetrics: { fillerWords: 3, wpm: 115, confidence: 80, eyeContact: 88, attention: 91, completeness: 70 }
        },
        {
          question: "Describe code reviews and engineering tradeoffs you solved.",
          answer: "I focus on readability, test coverage, and documentation. During conflict, we run objective benchmark tests.",
          coachMetrics: { fillerWords: 1, wpm: 120, confidence: 88, eyeContact: 90, attention: 95, completeness: 80 }
        }
      ]
    },
    {
      id: "session-2",
      role: "Backend Architect",
      interviewer: "David AI",
      date: "Jul 24, 2026",
      score: 55,
      duration: "8 mins",
      feedback: [
        {
          question: "Introduce yourself and discuss your experience scaling backend API microservices.",
          answer: "I am a backend developer. I have worked on Node and Express apps. I use databases like Postgres.",
          coachMetrics: { fillerWords: 5, wpm: 100, confidence: 60, eyeContact: 70, attention: 75, completeness: 50 }
        },
        {
          question: "Design a distributed caching architecture. How do you resolve Cache Stampede?",
          answer: "I don't know much about Cache Stampede. I would probably restart the Redis cache when it goes down.",
          coachMetrics: { fillerWords: 6, wpm: 105, confidence: 45, eyeContact: 55, attention: 60, completeness: 20 }
        },
        {
          question: "How do you secure REST/GraphQL controllers against SQL injection and CSRF?",
          answer: "I sanitize inputs and use HTTPS cookies. I don't know how token rotation works.",
          coachMetrics: { fillerWords: 4, wpm: 110, confidence: 65, eyeContact: 65, attention: 70, completeness: 60 }
        },
        {
          question: "What indexing and database partitioning strategies do you apply to optimize queries?",
          answer: "I add indexes on primary keys. I haven't done database sharding or partitioning.",
          coachMetrics: { fillerWords: 3, wpm: 115, confidence: 70, eyeContact: 75, attention: 80, completeness: 40 }
        }
      ]
    }
  ]);

  // Calibration skills (passed from resume upload)
  const [calibratedSkills, setCalibratedSkills] = useState<string[]>([]);
  const [resumeReport, setResumeReport] = useState<any>(null);
  
  // Active config
  const [interviewConfig, setInterviewConfig] = useState<{
    role: string;
    interviewer: string;
    isRecruiterMode: boolean;
    skills: string[];
    mode: 'VOICE' | 'CODING';
    company: string;
    difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
    difficultyLevel?: number;
    sessionMode?: string;
    topic: string;
    round: string;
    interviewMode: string;
    jobDescription: string;
    cameraGranted?: boolean;
  }>({
    role: 'Software Engineer',
    interviewer: 'Strict',
    isRecruiterMode: false,
    skills: [],
    mode: 'VOICE',
    company: 'Google',
    difficulty: 'Medium',
    difficultyLevel: 4,
    sessionMode: 'FULL_INTERVIEW',
    topic: 'All',
    round: 'All',
    interviewMode: 'Google',
    jobDescription: '',
    cameraGranted: false,
  });

  // Active transcript result
  const [activeTranscript, setActiveTranscript] = useState<{
    question: string;
    answer: string;
    coachMetrics: any;
    timeTaken?: number;
    codingTest?: boolean;
    topic?: string;
    difficulty?: string;
    questionType?: string;
    analysis?: any;
    followUpReason?: string;
  }[]>([]);

  // Pre-fetched question caching
  const preFetchedFirstQuestionRef = useRef<{
    promise: Promise<{ queue: { questionText: string; dbQuestion: any }[]; questionsList: any[]; initialDifficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert' }>;
    result?: {
      queue: { questionText: string; dbQuestion: any }[];
      questionsList: any[];
      initialDifficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
    };
  } | null>(null);

  const preFetchFirstQuestion = useCallback((config: any) => {
    const initialDifficulty = config.difficulty || 'Medium';
    
    const promise = (async () => {
      // Pre-fetch the first 3 questions in parallel using Promise.all()
      // Generate them dynamically using geminiService.generateInterviewQuestion!
      // If dynamic generation fails, fall back to local database query questions.
      const initialQuestionsCount = 3;
      const questionPromises = Array.from({ length: initialQuestionsCount }).map(async (_, idx) => {
        let diff = initialDifficulty;
        if (idx === 2) {
          if (initialDifficulty === 'Easy') diff = 'Medium';
          else if (initialDifficulty === 'Medium') diff = 'Hard';
          else if (initialDifficulty === 'Hard') diff = 'Expert';
        }
        
        try {
          const timeoutPromise = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Prefetch timeout")), 2500));
          const generated = await Promise.race([
            geminiService.generateInterviewQuestion({
              role: config.role,
              skills: config.skills,
              difficulty: diff,
              interviewMode: config.interviewMode || 'Startup',
              company: config.company,
              topic: config.topic,
              round: config.round,
              mode: config.mode,
              jobDescription: config.jobDescription,
              resumeSummary: resumeReport ? resumeReport.summary : undefined,
              askedQuestions: []
            }),
            timeoutPromise
          ]);

          const dbQ = {
            id: `gen-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
            company: config.company,
            role: config.role,
            difficulty: (generated.difficulty || diff) as any,
            topic: generated.category || config.topic,
            subTopic: generated.skill || '',
            question: generated.question,
            expectedAnswer: (generated.expectedConcepts || []).join(', '),
            keywords: generated.expectedConcepts || [],
            hints: (generated.expectedConcepts || []).slice(0, 2),
            followUpQuestions: [],
            timeLimit: typeof generated.timeLimit === 'number' ? `${Math.round(generated.timeLimit / 60)} mins` : "15 mins",
            evaluationCriteria: generated.evaluationCriteria || [],
            commonMistakes: [],
            sampleExcellentAnswer: "",
            sampleAverageAnswer: "",
            codingTest: config.mode === 'CODING',
            frequency: "Medium" as const,
            round: config.round
          };

          return { questionText: generated.question, dbQuestion: dbQ };
        } catch (e) {
          console.warn(`Dynamic prefetch question ${idx + 1} failed, falling back to local DB:`, e);
          
          const matches = queryQuestions({
            company: config.company,
            difficulty: diff as any,
            topic: config.topic,
            round: config.round,
            skills: config.skills
          });
          
          let selected = matches;
          if (selected.length === 0) {
            selected = queryQuestions({ difficulty: diff as any });
          }
          const dbQ = selected[idx % selected.length] || queryQuestions({})[0];
          return { questionText: dbQ.question, dbQuestion: dbQ };
        }
      });

      const queue = await Promise.all(questionPromises);
      
      const result = {
        queue,
        questionsList: queue.map(item => item.dbQuestion),
        initialDifficulty
      };
      
      if (preFetchedFirstQuestionRef.current) {
        preFetchedFirstQuestionRef.current.result = result;
      }
      
      return result;
    })();

    preFetchedFirstQuestionRef.current = { promise };
  }, [resumeReport]);

  // Transition handlers
  const handleStartSetup = useCallback((skills: string[], report?: any) => {
    setCalibratedSkills(skills);
    setResumeReport(report || null);
    setView('SETUP');
  }, []);

  const handleStartInterview = useCallback((config: typeof interviewConfig) => {
    setInterviewConfig(config);
    setView('INTERVIEW');
  }, []);

  const handleFinishInterview = useCallback((transcript: typeof activeTranscript) => {
    const validTranscript = (!transcript || transcript.length === 0) ? [
      {
        question: "Explain your background and core engineering approach.",
        answer: "I specialize in building scalable web applications with clean architecture and modern software design principles.",
        coachMetrics: { fillerWords: 1, wpm: 125, confidence: 85, eyeContact: 88, attention: 90, completeness: 80 }
      }
    ] : transcript;

    setActiveTranscript(validTranscript);
    
    let totalPoints = 0;
    validTranscript.forEach(node => {
      if (node.analysis?.technical_accuracy !== undefined) {
        totalPoints += Math.max(0, Math.min(10, Math.round(node.analysis.technical_accuracy / 10)));
      } else {
        const ans = (node.answer || '').toLowerCase().trim();
        const isBlank = ans.length < 15 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea");
        const isExplicitlyWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve");
        const completeness = typeof node.coachMetrics?.completeness === 'number' ? node.coachMetrics.completeness : (isBlank || isExplicitlyWrong ? 0 : 70);
        
        if (isBlank || isExplicitlyWrong || completeness < 30) {
          totalPoints += 0;
        } else if (completeness < 65) {
          totalPoints += Math.min(6, Math.max(3, Math.round(completeness / 10)));
        } else {
          totalPoints += Math.min(10, Math.max(7, Math.round(completeness / 10)));
        }
      }
    });

    const maxPoints = Math.max(10, validTranscript.length * 10);
    const finalScore = Math.min(100, Math.max(0, Math.round((totalPoints / maxPoints) * 100)));

    const newSession: PastInterview = {
      id: `session-${Date.now()}`,
      role: interviewConfig.role,
      interviewer: `${interviewConfig.interviewer} AI`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      score: finalScore,
      duration: '8 mins',
      feedback: validTranscript,
    };
    setPastInterviews(prev => [newSession, ...prev]);
    setView('FEEDBACK');
  }, [interviewConfig]);

  const handleBackToDashboard = useCallback(() => {
    setView('DASHBOARD');
  }, []);

  const handleViewPastFeedback = useCallback((session: PastInterview) => {
    if (session.role) {
      setInterviewConfig(prev => ({
        ...prev,
        role: session.role,
        interviewer: session.interviewer.replace(' AI', '')
      }));
    }
    if (!session.feedback || session.feedback.length === 0) {
      setActiveTranscript([
        {
          question: "Tell me about your background and how you solve challenges using React.",
          answer: "I build responsive apps using React, Hooks, Redux. I scale layouts and fix performance shift issues.",
          coachMetrics: { fillerWords: 2, wpm: 120, confidence: 85, eyeContact: 85, attention: 90 }
        },
        {
          question: "Explain Virtual DOM reconciliation in React.",
          answer: "It diffs the virtual DOM with the real DOM and batches updates. Sometimes lists render slowly without keys.",
          coachMetrics: { fillerWords: 4, wpm: 135, confidence: 70, eyeContact: 82, attention: 88 }
        },
        {
          question: "How do you handle state lifecycle across complex components?",
          answer: "I choose React Context for basic props passing, and Redux or Zustand for large global states.",
          coachMetrics: { fillerWords: 1, wpm: 115, confidence: 90, eyeContact: 92, attention: 95 }
        },
        {
          question: "Describe code reviews and engineering tradeoffs you solved.",
          answer: "I focus on readability and modularity. I provide friendly reviews and detailed code comments.",
          coachMetrics: { fillerWords: 3, wpm: 140, confidence: 80, eyeContact: 88, attention: 91 }
        }
      ]);
    } else {
      setActiveTranscript(session.feedback);
    }
    setView('FEEDBACK');
  }, []);

  // Transitions: Fade, blur, zoom, 3D rotation, smooth easing
  const pageVariants = {
    initial: { 
      opacity: 0, 
      scale: 0.97, 
      filter: 'blur(10px)',
      rotateX: 1.5,
      transformPerspective: 1000
    },
    animate: { 
      opacity: 1, 
      scale: 1, 
      filter: 'blur(0px)',
      rotateX: 0
    },
    exit: { 
      opacity: 0, 
      scale: 1.03, 
      filter: 'blur(12px)',
      rotateX: -1.5
    }
  };

  const pageTransition = {
    duration: 0.65,
    ease: [0.16, 1, 0.3, 1] // smooth Apple-like bezier curve
  };

  return (
    <>
      {/* 5-Second Cinematic Intro on Load */}
      {showIntro && (
        <CinematicIntro onComplete={() => setShowIntro(false)} />
      )}

      {/* Global Interactive Space Background */}
      <Suspense fallback={null}>
        <InteractiveBackground />
      </Suspense>
      
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%' }}>
        <AnimatePresence mode="wait">
          {!showIntro && view === 'LANDING' && (
            <motion.div
              key="landing"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <LandingPage onStart={() => setView('DASHBOARD')} />
              </Suspense>
            </motion.div>
          )}
          
          {!showIntro && view === 'DASHBOARD' && (
            <motion.div
              key="dashboard"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <Dashboard
                  onStartSetup={handleStartSetup}
                  onViewFeedback={handleViewPastFeedback}
                  pastInterviews={pastInterviews}
                />
              </Suspense>
            </motion.div>
          )}
          
          {!showIntro && view === 'SETUP' && (
            <motion.div
              key="setup"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <InterviewSetup
                  onBack={() => setView('DASHBOARD')}
                  onStartInterview={handleStartInterview}
                  calibratedSkills={calibratedSkills}
                  onPreFetchFirstQuestion={preFetchFirstQuestion}
                  resumeReport={resumeReport}
                />
              </Suspense>
            </motion.div>
          )}
          
          {!showIntro && view === 'INTERVIEW' && (
            <motion.div
              key="interview"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <InterviewRoom
                  config={interviewConfig}
                  onBack={() => setView('SETUP')}
                  onFinishInterview={(data: any) => handleFinishInterview(data)}
                  preFetchedFirstQuestionRef={preFetchedFirstQuestionRef}
                  resumeReport={resumeReport}
                />
              </Suspense>
            </motion.div>
          )}
          
          {!showIntro && view === 'FEEDBACK' && (
            <motion.div
              key="feedback"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <FeedbackDashboard
                  transcript={activeTranscript}
                  isRecruiterMode={interviewConfig.isRecruiterMode}
                  role={interviewConfig.role}
                  interviewer={interviewConfig.interviewer}
                  pastInterviews={pastInterviews}
                  onBackToDashboard={handleBackToDashboard}
                />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

export default App;
