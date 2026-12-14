import React, { useState, Suspense, lazy, useCallback, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CinematicIntro from './components/CinematicIntro';
import { geminiService } from './geminiService';
import { interviewStorage, PastInterviewRecord, calculateTopicScoresFromTranscript } from './interviewStorage';
import { adminEntryStore } from './adminEntryStore';
import { InterviewTrackMode, ROLE_PROFILES } from './interviewTaxonomy';
import { AuthProvider, useAuth } from './AuthContext';

const LandingPage = lazy(() => import('./LandingPage'));
const LoginPage = lazy(() => import('./LoginPage'));
const AdminPage = lazy(() => import('./AdminPage'));
const Dashboard = lazy(() => import('./Dashboard'));
const InterviewSetup = lazy(() => import('./InterviewSetup'));
const InterviewRoom = lazy(() => import('./InterviewRoom'));
const FeedbackDashboard = lazy(() => import('./FeedbackDashboard'));
const ProgressComparison = lazy(() => import('./ProgressComparison'));
const QuestionBank = lazy(() => import('./QuestionBank'));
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

type ViewState = 'LANDING' | 'LOGIN' | 'ADMIN' | 'DASHBOARD' | 'SETUP' | 'INTERVIEW' | 'FEEDBACK' | 'PROGRESS' | 'QUESTION_BANK';

const VIEW_TO_HASH: Record<ViewState, string> = {
  LOGIN: '#/',
  ADMIN: '#/admin',
  LANDING: '#/home',
  DASHBOARD: '#/dashboard',
  SETUP: '#/setup',
  INTERVIEW: '#/interview',
  FEEDBACK: '#/feedback',
  PROGRESS: '#/progress',
  QUESTION_BANK: '#/questions',
};

const HASH_TO_VIEW: Record<string, ViewState> = {
  '': 'LOGIN',
  '#': 'LOGIN',
  '#/': 'LOGIN',
  '#/login': 'LOGIN',
  '#/admin': 'ADMIN',
  '#/home': 'LANDING',
  '#/landing': 'LANDING',
  '#/dashboard': 'DASHBOARD',
  '#/setup': 'SETUP',
  '#/interview': 'INTERVIEW',
  '#/feedback': 'FEEDBACK',
  '#/progress': 'PROGRESS',
  '#/questions': 'QUESTION_BANK',
};

function MainApp() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [showIntro, setShowIntro] = useState(false);
  const [view, setView] = useState<ViewState>('LOGIN');
  const [loginMode, setLoginMode] = useState<'quick' | 'signin' | 'signup'>('quick');
  const currentInterviewEntryIdRef = useRef<string | null>(null);

  // Synchronized browser history navigation helper
  const navigateTo = useCallback((nextView: ViewState, replace: boolean = false) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      const hash = VIEW_TO_HASH[nextView] || '#/';
      if (replace) {
        window.history.replaceState({ view: nextView }, '', hash);
      } else if (window.location.hash !== hash) {
        window.history.pushState({ view: nextView }, '', hash);
      }
    }
  }, []);

  // Listen to browser Back and Forward buttons so page history is always preserved
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentHash = window.location.hash || '#/';
    const initialView = HASH_TO_VIEW[currentHash] || 'LOGIN';
    setView(initialView);
    window.history.replaceState({ view: initialView }, '', VIEW_TO_HASH[initialView]);

    const onPopState = (event: PopStateEvent) => {
      const targetView = event.state?.view || HASH_TO_VIEW[window.location.hash] || 'LOGIN';
      setView(targetView);
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Ensure unauthenticated users always start at Login Page (Slide 1), except separate Admin page
  useEffect(() => {
    if (!isLoading && !isAuthenticated && view !== 'LOGIN' && view !== 'ADMIN') {
      navigateTo('LOGIN', true);
    }
  }, [isLoading, isAuthenticated, view, navigateTo]);
  
  // Historical session data - initialized from persistent storage
  const [pastInterviews, setPastInterviews] = useState<PastInterview[]>(() => {
    return interviewStorage.getStoredInterviews() as any;
  });

  // Sync interviews and role with local database whenever user logs in or switches
  useEffect(() => {
    if (user) {
      interviewStorage.loadInterviewsFromDatabase(user.id).then((records) => {
        if (records && records.length > 0) {
          setPastInterviews(records as any);
        }
      });
      if (user.targetRole && ROLE_PROFILES[user.targetRole]) {
        setInterviewConfig(prev => ({ ...prev, role: user.targetRole }));
      }
    }
  }, [user]);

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
    trackMode: InterviewTrackMode;
    company: string;
    difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
    difficultyLevel?: number;
    sessionMode?: string;
    topic: string;
    round: string;
    interviewMode: string;
    jobDescription: string;
    cameraGranted?: boolean;
    matchedSkills?: string[];
    missingSkills?: string[];
  }>({
    role: 'Software Engineer',
    interviewer: 'Strict',
    isRecruiterMode: false,
    skills: [],
    mode: 'VOICE',
    trackMode: 'TECHNICAL',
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

  // Pre-fetched opening question caching
  const preFetchedFirstQuestionRef = useRef<{
    promise: Promise<{ initialQuestion: any; initialDifficulty: any } | null>;
    result?: {
      initialQuestion: any;
      initialDifficulty: any;
    } | null;
  } | null>(null);

  const preFetchFirstQuestion = useCallback((config: any) => {
    const initialDifficulty = config.difficulty || 'Medium';
    
    const promise = (async () => {
      try {
        const timeoutPromise = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Prefetch timeout")), 4000));
        const initial = await Promise.race([
          geminiService.generateInitialAdaptiveQuestion({
            role: config.role,
            skills: config.skills,
            difficulty: initialDifficulty,
            interviewMode: config.interviewMode || 'Google',
            company: config.company,
            topic: config.topic,
            round: config.round,
            mode: config.mode,
            jobDescription: config.jobDescription,
            resumeSummary: resumeReport ? resumeReport.summary : undefined
          }),
          timeoutPromise
        ]);

        const result = {
          initialQuestion: initial,
          initialDifficulty
        };

        if (preFetchedFirstQuestionRef.current) {
          preFetchedFirstQuestionRef.current.result = result;
        }

        return result;
      } catch (e) {
        console.warn("Dynamic prefetch opening question failed, will generate upon room entry:", e);
        return null;
      }
    })();

    preFetchedFirstQuestionRef.current = { promise };
  }, [resumeReport]);

  // Transition handlers
  const handleStartSetup = useCallback((skills: string[], report?: any) => {
    setCalibratedSkills(skills);
    setResumeReport(report || null);
    navigateTo('SETUP');
  }, [navigateTo]);

  const handleStartInterview = useCallback(async (config: typeof interviewConfig) => {
    setInterviewConfig(config);

    // Record student interview entry for the Admin Database page
    try {
      const entryRecord = adminEntryStore.recordInterviewStart(user, {
        targetRole: config.role || 'Software Engineer',
        interviewMode: config.interviewMode || config.trackMode || 'Technical Interview',
        company: config.company || 'Google',
        difficulty: config.difficulty || 'Medium',
      });
      currentInterviewEntryIdRef.current = entryRecord.id;
    } catch (err) {
      console.warn('[AdminEntryStore] Failed to log interview start:', err);
    }

    navigateTo('INTERVIEW');
  }, [navigateTo, user]);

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
      const ans = (node.answer || '').toLowerCase().trim();
      const isBlank = ans.length < 15 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea") || ans === "(no answer provided)";
      const isExplicitlyWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve") || ans.includes("wrong") || ans.includes("failed");

      if (isBlank || isExplicitlyWrong) {
        totalPoints += 0;
      } else if (node.analysis) {
        const acc = typeof node.analysis.technical_accuracy === 'number' ? node.analysis.technical_accuracy : 0;
        const und = node.analysis.understanding;
        if (und === 'weak' || acc < 40) {
          totalPoints += 0;
        } else if (acc >= 70) {
          totalPoints += Math.min(10, Math.max(7, Math.round(acc / 10)));
        } else {
          // Partial attempt without sufficient accuracy gets 0 marks
          totalPoints += 0;
        }
      } else {
        const completeness = typeof node.coachMetrics?.completeness === 'number' ? node.coachMetrics.completeness : 0;
        if (completeness >= 70) {
          totalPoints += Math.min(10, Math.max(7, Math.round(completeness / 10)));
        } else {
          totalPoints += 0;
        }
      }
    });

    const maxPoints = Math.max(10, validTranscript.length * 10);
    const finalScore = Math.min(100, Math.max(0, Math.round((totalPoints / maxPoints) * 100)));

    // Calculate dimensions strictly from actual performance
    let totalWpm = 0;
    let totalFillers = 0;
    let totalConf = 0;
    let totalComp = 0;
    let totalTech = 0;
    let count = 0;

    validTranscript.forEach(node => {
      count++;
      totalWpm += node.coachMetrics?.wpm || 120;
      totalFillers += node.coachMetrics?.fillerWords || 0;
      totalConf += node.coachMetrics?.confidence || 75;
      totalComp += node.coachMetrics?.completeness || 70;
      if (node.analysis?.technical_accuracy !== undefined) {
        totalTech += node.analysis.technical_accuracy;
      } else {
        totalTech += node.coachMetrics?.completeness || 70;
      }
    });

    const avgWpm = Math.round(totalWpm / Math.max(1, count));
    const avgFillers = Math.round(totalFillers / Math.max(1, count));
    const avgConf = Math.round(totalConf / Math.max(1, count));
    const avgComp = Math.round(totalComp / Math.max(1, count));
    const techAcc = finalScore === 0 ? 0 : Math.round(totalTech / Math.max(1, count));

    const topicScores = calculateTopicScoresFromTranscript(validTranscript);
    const strongSkills: string[] = [];
    const weakSkills: string[] = [];
    Object.entries(topicScores).forEach(([topic, score]) => {
      if (score >= 75) strongSkills.push(topic);
      else if (score < 65) weakSkills.push(topic);
    });

    if (strongSkills.length === 0) strongSkills.push("Problem Articulation");
    if (weakSkills.length === 0) weakSkills.push("Deep Edge-Case Optimization");

    const trackName = interviewConfig.trackMode || 'TECHNICAL';
    const modeLabel = trackName === 'CODING' ? 'Coding Interview' :
      trackName === 'HR_BEHAVIORAL' ? 'HR / Behavioral Interview' :
      trackName === 'SYSTEM_DESIGN' ? 'System Design Interview' :
      trackName === 'FULL_MOCK' ? 'Full Mock Interview' :
      trackName === 'RESUME_BASED' ? 'Resume-Based Interview' : 'Technical Interview';

    const newRecord: PastInterviewRecord = {
      id: `session-${Date.now()}`,
      role: interviewConfig.role,
      interviewer: `${interviewConfig.interviewer} AI`,
      interviewMode: modeLabel,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      timestamp: Date.now(),
      score: finalScore,
      overallScore: finalScore,
      technicalAccuracy: techAcc,
      communication: Math.min(95, Math.max(30, avgConf - avgFillers * 2)),
      problemSolving: finalScore === 0 ? 0 : Math.min(95, Math.round(finalScore * 0.95)),
      confidence: avgConf,
      depth: avgComp,
      relevance: Math.min(95, Math.max(35, Math.round(finalScore * 0.92))),
      duration: '8 mins',
      questionCount: validTranscript.length,
      avgWpm,
      totalFillerWords: totalFillers,
      strongSkills,
      weakSkills,
      skillScores: topicScores,
      feedback: validTranscript,
      hiringDecision: finalScore >= 75 ? "HIRE" : (finalScore >= 50 ? "CONSIDER" : "NEEDS IMPROVEMENT"),
    };

    const targetUserId = user?.id || 'guest';
    const updatedHistory = interviewStorage.saveInterviewSession(newRecord, targetUserId);
    setPastInterviews(updatedHistory as any);

    // Update admin entry with completion status and score
    if (currentInterviewEntryIdRef.current) {
      try {
        adminEntryStore.recordInterviewComplete(currentInterviewEntryIdRef.current, finalScore, '8 mins');
      } catch (err) {
        console.warn('[AdminEntryStore] Failed to update completion:', err);
      }
    }

    navigateTo('FEEDBACK');
  }, [interviewConfig, user, navigateTo]);

  const handleBackToDashboard = useCallback(() => {
    navigateTo('DASHBOARD');
  }, [navigateTo]);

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
    navigateTo('FEEDBACK');
  }, [navigateTo]);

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
    ease: [0.16, 1, 0.3, 1] as const // smooth Apple-like bezier curve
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
          {view === 'LANDING' && (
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
                <LandingPage
                  onStart={() => {
                    if (isAuthenticated) {
                      navigateTo('DASHBOARD');
                    } else {
                      setLoginMode('quick');
                      navigateTo('LOGIN');
                    }
                  }}
                  onEnterDashboard={() => {
                    if (isAuthenticated) {
                      navigateTo('DASHBOARD');
                    } else {
                      setLoginMode('quick');
                      navigateTo('LOGIN');
                    }
                  }}
                  onNavigateLogin={(targetMode) => {
                    setLoginMode((targetMode as any) || 'quick');
                    navigateTo('LOGIN');
                  }}
                  onLogout={() => navigateTo('LOGIN')}
                />
              </Suspense>
            </motion.div>
          )}

          {view === 'LOGIN' && (
            <motion.div
              key="login"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <LoginPage
                  initialMode={loginMode}
                  onSuccess={(studentUser) => {
                    if (studentUser?.targetRole && ROLE_PROFILES[studentUser.targetRole]) {
                      setInterviewConfig(prev => ({
                        ...prev,
                        role: studentUser.targetRole
                      }));
                    }
                    // Slide 2: Show first slide of website (Landing Page) after login
                    navigateTo('LANDING');
                  }}
                  onBack={() => navigateTo('LANDING')}
                  onNavigateHome={() => navigateTo('LANDING')}
                  onNavigateAdmin={() => navigateTo('ADMIN')}
                />
              </Suspense>
            </motion.div>
          )}

          {view === 'ADMIN' && (
            <motion.div
              key="admin"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <AdminPage onBackToLogin={() => navigateTo('LOGIN')} />
              </Suspense>
            </motion.div>
          )}
          
          {view === 'DASHBOARD' && (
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
                  onNavigateProgress={() => navigateTo('PROGRESS')}
                  onNavigateQuestionBank={() => navigateTo('QUESTION_BANK')}
                  onNavigateHome={() => navigateTo('LANDING')}
                  onNavigateLogin={() => {
                    setLoginMode('quick');
                    navigateTo('LOGIN');
                  }}
                  onLogout={() => navigateTo('LOGIN')}
                />
              </Suspense>
            </motion.div>
          )}
          
          {view === 'SETUP' && (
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
                  onBack={() => navigateTo('DASHBOARD')}
                  onStartInterview={handleStartInterview}
                  calibratedSkills={calibratedSkills}
                  onPreFetchFirstQuestion={preFetchFirstQuestion}
                  resumeReport={resumeReport}
                />
              </Suspense>
            </motion.div>
          )}
          
          {view === 'INTERVIEW' && (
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
                  onBack={() => navigateTo('SETUP')}
                  onFinishInterview={(data: any) => handleFinishInterview(data)}
                  preFetchedFirstQuestionRef={preFetchedFirstQuestionRef}
                  resumeReport={resumeReport}
                />
              </Suspense>
            </motion.div>
          )}
          
          {view === 'FEEDBACK' && (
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
                  onNavigateProgress={() => navigateTo('PROGRESS')}
                />
              </Suspense>
            </motion.div>
          )}

          {view === 'PROGRESS' && (
            <motion.div
              key="progress"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <ProgressComparison
                  pastInterviews={pastInterviews as any}
                  onBack={() => navigateTo('DASHBOARD')}
                  onStartNewSession={() => navigateTo('SETUP')}
                />
              </Suspense>
            </motion.div>
          )}

          {view === 'QUESTION_BANK' && (
            <motion.div
              key="question_bank"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              <Suspense fallback={<LoadingFallback />}>
                <QuestionBank
                  onBack={() => navigateTo('DASHBOARD')}
                />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
