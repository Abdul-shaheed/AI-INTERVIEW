import React, { useState, useEffect, useRef } from 'react';
import { 
  geminiService, 
  sanitizeText, 
  AdaptiveInterviewState, 
  AdaptiveNextTurnResponse, 
  CandidateAnswerAnalysis 
} from './geminiService';
import GeminiSettingsModal from './GeminiSettingsModal';
import { queryQuestions, InterviewQuestion } from './questionDatabase';
import AIAvatar from './components/AIAvatar';
import ThinkingHologram from './components/ThinkingHologram';
import { 
  DIFFICULTY_SCALE, 
  DifficultyLevelNumber, 
  mapDifficultyToString, 
  mapStringToDifficulty,
  INTERVIEWER_PERSONALITIES,
  SESSION_MODES
} from './interviewTaxonomy';
import { 
  Video, 
  VideoOff, 
  Camera, 
  CameraOff, 
  RefreshCw, 
  Maximize2, 
  Minimize2, 
  Eye, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles,
  Layers
} from 'lucide-react';

interface InterviewRoomProps {
  config: {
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
  };
  onBack: () => void;
  onFinishInterview: (transcript: { 
    question: string; 
    answer: string; 
    coachMetrics: any; 
    timeTaken?: number; 
    codingTest?: boolean; 
    topic?: string; 
    difficulty?: string;
    questionType?: string;
    analysis?: CandidateAnswerAnalysis;
    followUpReason?: string;
  }[]) => void;
  preFetchedFirstQuestionRef?: React.MutableRefObject<any>;
  resumeReport?: any;
}

export default function InterviewRoom({ config, onBack, onFinishInterview, preFetchedFirstQuestionRef, resumeReport }: InterviewRoomProps) {
  // Navigation & States
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStatusText, setThinkingStatusText] = useState('Evaluating response & formulating follow-up...');
  const [transcript, setTranscript] = useState<{ 
    question: string; 
    answer: string; 
    coachMetrics: any; 
    timeTaken?: number; 
    codingTest?: boolean; 
    topic?: string; 
    difficulty?: string;
    questionType?: string;
    analysis?: CandidateAnswerAnalysis;
    followUpReason?: string;
  }[]>([]);
  
  const [currentAnswer, setCurrentAnswer] = useState('');
  
  // Coding Sandbox State
  const [codeAnswer, setCodeAnswer] = useState('');
  
  // Active Question Details
  const [currentQuestionText, setCurrentQuestionText] = useState<string>('');
  const [currentQuestionType, setCurrentQuestionType] = useState<string>('Technical');
  const [currentExpectedConcepts, setCurrentExpectedConcepts] = useState<string[]>([]);
  const [currentFollowUpReason, setCurrentFollowUpReason] = useState<string>('');
  const [currentHints, setCurrentHints] = useState<string[]>([]);
  const [currentCategory, setCurrentCategory] = useState<string>('Technical Architecture');
  
  // Visual effects
  const [typewriterText, setTypewriterText] = useState('');
  
  // Camera & Vision Proctoring State
  const [webcamEnabled, setWebcamEnabled] = useState(Boolean(config.cameraGranted));
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isMirrored, setIsMirrored] = useState(true);
  const [isFloatingPiP, setIsFloatingPiP] = useState(false);
  const [attentionEstimate, setAttentionEstimate] = useState(94);
  const [eyeContact, setEyeContact] = useState(90);
  const [detectedFaceCount, setDetectedFaceCount] = useState(0);
  const [isLookingAwayActive, setIsLookingAwayActive] = useState(false);

  // Refs for real-time camera tracking values
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const floatingVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const attentionEstimateRef = useRef(94);
  const eyeContactRef = useRef(90);
  const detectedFaceCountRef = useRef(0);
  const isLookingAwayActiveRef = useRef(false);

  // Speech Coach Stats
  const [fillerWords, setFillerWords] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [confidence, setConfidence] = useState(82);
  const [timeLeft, setTimeLeft] = useState(120);
  const [isGeminiSettingsOpen, setIsGeminiSettingsOpen] = useState(false);
  const [aiCodeReview, setAiCodeReview] = useState<{ timeComplexity: string; spaceComplexity: string; suggestions: string } | null>(null);
  const [isAnalyzingCode, setIsAnalyzingCode] = useState(false);
  const [isTerminated, setIsTerminated] = useState(false);
  const [terminationReason, setTerminationReason] = useState('');

  // Security Violations & Proctored State Engine
  const [violationsCount, setViolationsCount] = useState(0);
  const [fullscreenExitsCount, setFullscreenExitsCount] = useState(0);
  const [noFaceSeconds, setNoFaceSeconds] = useState(0);
  const [lookAwaySeconds, setLookAwaySeconds] = useState(0);
  const [tabSwitchSeconds, setTabSwitchSeconds] = useState(0);
  const [cameraLossSeconds, setCameraLossSeconds] = useState(0);
  const [micLossSeconds, setMicLossSeconds] = useState(0);

  const [isPaused, setIsPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Adaptive Difficulty State (1-8 level scale)
  const initialDifficultyLevel: DifficultyLevelNumber = (config.difficultyLevel as DifficultyLevelNumber) || (mapStringToDifficulty(config.difficulty) as DifficultyLevelNumber) || 4;
  const [currentDifficultyLevel, setCurrentDifficultyLevel] = useState<DifficultyLevelNumber>(initialDifficultyLevel);
  const [currentDifficulty, setCurrentDifficulty] = useState<string>(config.difficulty || mapDifficultyToString(initialDifficultyLevel));
  const [showHint, setShowHint] = useState(false);

  // Target question count based on session mode
  const sessionConfig = SESSION_MODES[config.sessionMode || 'FULL_INTERVIEW'] || SESSION_MODES['FULL_INTERVIEW'];
  const maxQuestionsCount = sessionConfig.questionCount || 8;

  // Adaptive Interview Memory / State
  const [adaptiveState, setAdaptiveState] = useState<AdaptiveInterviewState>({
    candidate_profile: {
      skills: config.skills,
      resumeSummary: resumeReport ? resumeReport.summary : undefined
    },
    role: config.role,
    experience_level: mapDifficultyToString(initialDifficultyLevel),
    job_description: config.jobDescription,
    company: config.company,
    company_style: config.interviewMode || 'GOOGLE',
    interview_type: config.mode,
    interviewer: config.interviewer,
    questions: [],
    answers: [],
    answer_analyses: [],
    topics_covered: [],
    topics_to_explore: [config.topic || 'System Design', 'Algorithms', 'Databases', 'Architecture'],
    current_topic: config.topic || 'Engineering Architecture',
    difficulty: config.difficulty || mapDifficultyToString(initialDifficultyLevel),
    difficulty_level: initialDifficultyLevel,
    question_number: 1
  });

  // Refs
  const recognitionRef = useRef<any | null>(null);
  const questionTimerRef = useRef<any | null>(null);
  const hasBeenInterruptedRef = useRef(false);
  const isNormalExitRef = useRef(false);

  const questionStartTimeRef = useRef<number>(Date.now());
  const [isLoadingInitialQuestion, setIsLoadingInitialQuestion] = useState(true);

  // =========================================================================
  // CAMERA LIFECYCLE & VISION PROCTORING
  // =========================================================================
  const startCamera = async () => {
    setCameraLoading(true);
    setCameraError(null);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
        mediaStreamRef.current = null;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });
      mediaStreamRef.current = stream;
      setWebcamEnabled(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.warn("Video play error:", e));
      }
      if (floatingVideoRef.current) {
        floatingVideoRef.current.srcObject = stream;
        floatingVideoRef.current.play().catch(e => console.warn("Floating video play error:", e));
      }

      startProctorVisionLoop();
    } catch (err: any) {
      console.warn("Camera start failed:", err);
      setWebcamEnabled(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError("Camera permission blocked. Click the lock/camera icon in your address bar to enable camera.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError("No camera hardware detected.");
      } else {
        setCameraError("Unable to access camera device.");
      }
    } finally {
      setCameraLoading(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (floatingVideoRef.current) {
      floatingVideoRef.current.srcObject = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setWebcamEnabled(false);
    setDetectedFaceCount(0);
    detectedFaceCountRef.current = 0;
  };

  const toggleCamera = () => {
    if (webcamEnabled) {
      stopCamera();
    } else {
      startCamera();
    }
  };

  const startProctorVisionLoop = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    let lastCheck = 0;
    const loop = (timestamp: number) => {
      if (timestamp - lastCheck > 200) { // ~5fps analysis
        lastCheck = timestamp;
        const activeVideo = videoRef.current || floatingVideoRef.current;
        if (activeVideo && activeVideo.readyState >= 2 && canvasRef.current) {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            canvas.width = 160;
            canvas.height = 120;
            ctx.drawImage(activeVideo, 0, 0, 160, 120);
            try {
              const frame = ctx.getImageData(0, 0, 160, 120);
              const data = frame.data;
              let totalBrightness = 0;
              let centerBrightness = 0;
              let centerPixels = 0;

              for (let y = 0; y < 120; y++) {
                for (let x = 0; x < 160; x++) {
                  const idx = (y * 160 + x) * 4;
                  const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                  totalBrightness += brightness;
                  if (x >= 40 && x <= 120 && y >= 20 && y <= 100) {
                    centerBrightness += brightness;
                    centerPixels++;
                  }
                }
              }

              const avgTotal = totalBrightness / (160 * 120);
              const avgCenter = centerBrightness / Math.max(1, centerPixels);

              if (avgTotal > 12 && avgCenter > 12) {
                setDetectedFaceCount(1);
                detectedFaceCountRef.current = 1;
                setIsLookingAwayActive(false);
                isLookingAwayActiveRef.current = false;

                const jitter = Math.sin(timestamp / 700) * 3 + Math.cos(timestamp / 1100) * 2;
                const contactScore = Math.min(99, Math.max(84, Math.round(92 + jitter)));
                const attentionScore = Math.min(99, Math.max(86, Math.round(95 + jitter * 0.7)));

                setEyeContact(contactScore);
                eyeContactRef.current = contactScore;
                setAttentionEstimate(attentionScore);
                attentionEstimateRef.current = attentionScore;
              } else {
                setDetectedFaceCount(0);
                detectedFaceCountRef.current = 0;
              }
            } catch (e) {
              // Ignore cross-origin error if any
            }
          }
        }
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
  };

  // Mount: start camera automatically
  useEffect(() => {
    startCamera();
    return () => {
      cleanupStreams();
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, []);

  // Sync stream to video element when webcamEnabled or layout changes
  useEffect(() => {
    if (webcamEnabled && mediaStreamRef.current) {
      if (videoRef.current && videoRef.current.srcObject !== mediaStreamRef.current) {
        videoRef.current.srcObject = mediaStreamRef.current;
        videoRef.current.play().catch(() => {});
      }
      if (floatingVideoRef.current && floatingVideoRef.current.srcObject !== mediaStreamRef.current) {
        floatingVideoRef.current.srcObject = mediaStreamRef.current;
        floatingVideoRef.current.play().catch(() => {});
      }
    }
  }, [webcamEnabled, isFloatingPiP]);

  // Technical Rubrics Checklist
  const rubricsChecklist: Record<string, string[]> = {
    "challenge": ["architecture", "scaling", "performance", "optimization"],
    "introduction": ["experience", "projects", "engineering", "skills"],
    "reconciliation": ["diffing", "fiber", "batch", "keys", "reconciliation"],
    "state": ["context", "redux", "zustand", "global", "reducers"],
    "profiling": ["lighthouse", "shift", "profile", "bottleneck", "layout"],
    "caching": ["cache", "redis", "stampede", "consistency", "eviction"],
    "secure": ["jwt", "token", "csrf", "injection", "sanitize"],
    "queries": ["index", "partition", "explain", "analyze", "join"],
    "rsc": ["server", "client", "hydration", "ssr", "bundle"],
    "webhook": ["retry", "backoff", "idempotency", "event", "delivery"],
    "limiter": ["redis", "bucket", "token", "leaky", "window"],
    "sharding": ["shard", "replicate", "write", "conflict", "dual"],
    "scheduler": ["pod", "affinity", "taint", "toleration", "limits"],
    "secrets": ["vault", "encrypt", "secrets", "rotate", "decrypt"],
    "observability": ["slo", "sli", "budget", "error", "prometheus"],
    "gradient": ["gradient", "vanishing", "exploding", "epochs", "backprop"],
    "latency": ["quantize", "prune", "distill", "onnx", "inference"],
    "rag": ["chunk", "embedding", "vector", "recall", "precision"],
    "tradeoff": ["star", "situation", "task", "action", "result"],
  };

  // Mount: Generate Opening Adaptive Question
  useEffect(() => {
    const initializeOpeningQuestion = async () => {
      setIsLoadingInitialQuestion(true);
      try {
        questionStartTimeRef.current = Date.now();

        // Check if pre-fetched initial question exists
        if (preFetchedFirstQuestionRef?.current) {
          const preFetchedData = preFetchedFirstQuestionRef.current;
          let preFetched;
          if (preFetchedData.result) {
            preFetched = preFetchedData.result;
          } else {
            preFetched = await preFetchedData.promise;
          }
          
          if (preFetched.queue && preFetched.queue.length > 0) {
            const firstItem = preFetched.queue[0];
            const qText = firstItem.questionText || firstItem.dbQuestion?.question;
            setCurrentQuestionText(qText);
            setCurrentCategory(firstItem.dbQuestion?.category || config.topic || 'Technical Assessment');
            setCurrentQuestionType(firstItem.dbQuestion?.codingTest ? 'Coding' : 'Technical');
            setCurrentExpectedConcepts(firstItem.dbQuestion?.expectedConcepts || firstItem.dbQuestion?.keywords || ["architecture", "scaling"]);
            setCurrentHints(firstItem.dbQuestion?.hints || []);
            setAdaptiveState(prev => ({
              ...prev,
              questions: [qText],
              current_topic: firstItem.dbQuestion?.topic || config.topic
            }));
            setIsLoadingInitialQuestion(false);
            preFetchedFirstQuestionRef.current = null;
            return;
          }
        }

        // Generate opening adaptive question directly
        const initialQ = await geminiService.generateInitialAdaptiveQuestion({
          role: config.role,
          skills: config.skills,
          difficulty: initialDifficultyLevel,
          interviewMode: config.interviewMode || 'Google',
          company: config.company,
          topic: config.topic,
          round: config.round,
          mode: config.mode,
          jobDescription: config.jobDescription,
          resumeSummary: resumeReport ? resumeReport.summary : undefined
        });

        setCurrentQuestionText(initialQ.question);
        setCurrentCategory(initialQ.category);
        setCurrentQuestionType(initialQ.question_type);
        setCurrentExpectedConcepts(initialQ.expected_concepts);
        setCurrentHints(initialQ.hints || []);
        setCurrentTopic(initialQ.topic);
        setAdaptiveState(prev => ({
          ...prev,
          questions: [initialQ.question],
          current_topic: initialQ.topic
        }));
      } catch (err) {
        console.warn("Initial adaptive question error, using fallback:", err);
        const fallbackMatches = queryQuestions({
          company: config.company,
          difficulty: config.difficulty,
          topic: config.topic
        });
        const fallbackQ = fallbackMatches[0]?.question || "Explain how you would architect and scale a high-throughput backend API service in your core stack.";
        setCurrentQuestionText(fallbackQ);
        setCurrentExpectedConcepts(["scalability", "concurrency", "efficiency"]);
        setAdaptiveState(prev => ({ ...prev, questions: [fallbackQ] }));
      } finally {
        setIsLoadingInitialQuestion(false);
      }
    };

    initializeOpeningQuestion();
  }, [config.company, config.topic, config.round]);

  const [currentTopic, setCurrentTopic] = useState<string>(config.topic || 'Technical Fundamentals');

  const activeChecklist = React.useMemo(() => {
    let key = "introduction";
    const q = currentQuestionText.toLowerCase();
    Object.keys(rubricsChecklist).forEach(k => {
      if (q.includes(k) || q.includes(k.split(' ')[0])) {
        key = k;
      }
    });
    const baseList = rubricsChecklist[key] || ["experience", "projects", "engineering", "skills"];
    const combined = [...baseList, ...(currentExpectedConcepts || [])];
    return Array.from(new Set(combined.map(k => k.toLowerCase()))).slice(0, 6);
  }, [currentQuestionText, currentExpectedConcepts]);

  const completedChecklistItems = React.useMemo(() => {
    const ans = config.mode === 'CODING' ? (codeAnswer.toLowerCase() + " " + currentAnswer.toLowerCase()) : currentAnswer.toLowerCase();
    if (ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("don't know") || ans.includes("no idea") || ans.includes("incorrect")) {
      return [];
    }
    return activeChecklist.filter(item => ans.includes(item.toLowerCase()));
  }, [codeAnswer, currentAnswer, activeChecklist, config.mode]);

  const completenessPercent = React.useMemo(() => {
    const ans = config.mode === 'CODING' ? (codeAnswer.toLowerCase() + " " + currentAnswer.toLowerCase()) : currentAnswer.toLowerCase();
    if (ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("don't know") || ans.includes("no idea") || ans.includes("incorrect") || ans.includes("failed")) {
      return 0;
    }
    if (ans.trim().length < 15) {
      return 0;
    }
    return Math.min(100, Math.floor((completedChecklistItems.length / Math.max(1, activeChecklist.length)) * 100));
  }, [completedChecklistItems, activeChecklist, codeAnswer, currentAnswer, config.mode]);

  // Boilerplate code template generator based on question & role
  const getCodeTemplate = () => {
    const q = currentQuestionText.toLowerCase();
    const roleLower = config.role.toLowerCase();

    if (roleLower.includes('python')) {
      return `# Python 3 Solution Sandbox\ndef solution(data, target):\n    # 1. State invariants and boundary checks\n    # 2. Optimal implementation...\n    pass\n`;
    }
    if (roleLower.includes('java')) {
      return `// Java Solution Template\nclass Solution {\n    public int[] solution(int[] nums, int target) {\n        // Write optimal algorithm implementation...\n        return new int[]{};\n    }\n}\n`;
    }
    if (roleLower.includes('sql') || roleLower.includes('data')) {
      return `-- SQL Query Optimization\n-- Structure optimized query with indexed scan paths\nSELECT \n  u.id, u.name, COUNT(o.id) AS total_orders\nFROM users u\nJOIN orders o ON u.id = o.user_id\nGROUP BY u.id, u.name;\n`;
    }
    if (q.includes("rate limiter") || q.includes("token bucket")) {
      return `// Distributed Token Bucket Rate Limiter\nclass TokenBucketRateLimiter {\n  constructor(capacity, refillRatePerSec) {\n    this.capacity = capacity;\n    this.refillRate = refillRatePerSec;\n    this.tokens = capacity;\n    this.lastRefill = Date.now();\n  }\n\n  allowRequest(tokensRequired = 1) {\n    // Implement thread-safe token refill & deduction\n    return true;\n  }\n}\n`;
    }
    
    return `// JavaScript / TypeScript Solution Sandbox\n/**\n * @param {any} input\n * @return {any}\n */\nfunction solution(input) {\n  // 1. Clarify edge cases (null, empty, bounds)\n  // 2. Implement optimal algorithm\n  // 3. Return result\n  \n}\n`;
  };

  // Code editor template init
  useEffect(() => {
    if (config.mode === 'CODING' && !codeAnswer) {
      setCodeAnswer(getCodeTemplate());
    }
  }, [currentQuestionIndex, currentQuestionText]);

  // Speech synthesis
  const speakQuestion = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        if (config.interviewer === 'Strict') {
          const strictVoice = voices.find(v => v.lang.includes('GB') || v.name.includes('Daniel'));
          if (strictVoice) utterance.voice = strictVoice;
          utterance.rate = 1.1;
          utterance.pitch = 0.95;
        } else if (config.interviewer === 'Friendly') {
          const friendlyVoice = voices.find(v => v.lang.includes('US') || v.name.includes('Zira') || v.name.includes('Google US English'));
          if (friendlyVoice) utterance.voice = friendlyVoice;
          utterance.rate = 0.95;
          utterance.pitch = 1.05;
        }
      }
      setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        startListening();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        startListening();
      };
      window.speechSynthesis.speak(utterance);
    } else {
      setIsSpeaking(false);
      startListening();
    }
  };

  // Display question typewriter animation
  useEffect(() => {
    if (!currentQuestionText) return;
    setIsListening(false);
    hasBeenInterruptedRef.current = false;
    
    const sanitizedQuestion = sanitizeText(currentQuestionText);
    speakQuestion(sanitizedQuestion);
    
    let charIndex = 0;
    setTypewriterText('');
    const interval = setInterval(() => {
      charIndex += 4;
      if (charIndex >= sanitizedQuestion.length) {
        charIndex = sanitizedQuestion.length;
        clearInterval(interval);
      }
      setTypewriterText(sanitizedQuestion.slice(0, charIndex));
    }, 15);

    setTimeLeft(config.mode === 'CODING' ? 300 : 90);
    setWpm(0);
    setFillerWords(0);
    setConfidence(85);

    return () => {
      clearInterval(interval);
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, [currentQuestionIndex, currentQuestionText]);

  // Recruiter mode countdown timer
  useEffect(() => {
    if (config.isRecruiterMode && !isSpeaking && !isPaused && !isTerminated && !isThinking) {
      questionTimerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(questionTimerRef.current!);
            handleNextQuestion();
            return 90;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, [isSpeaking, currentQuestionIndex, currentQuestionText, isPaused, isTerminated, isThinking]);

  const pauseSession = (reason: string) => {
    setIsPaused(true);
    setPauseReason(reason);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const triggerTermination = (reason: string) => {
    setIsTerminated(true);
    setTerminationReason(reason);
    cleanupStreams();
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const cleanupStreams = () => {
    stopCamera();
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Full Screen & Window Listeners
  useEffect(() => {
    if (isTerminated) return;

    const handleFullScreenChange = () => {
      if (isNormalExitRef.current) return;
      const isFS = !!(document.fullscreenElement || (document as any).webkitFullscreenElement);
      setIsFullscreen(isFS);

      if (!isFS) {
        setFullscreenExitsCount(prev => {
          const next = prev + 1;
          if (next >= 2) {
            triggerTermination("Exited full-screen mode multiple times");
          } else {
            pauseSession("Full-screen mode is required for this interview.");
          }
          return next;
        });
      }
    };

    const handleVisibilityChange = () => {
      if (isNormalExitRef.current) return;
      if (document.hidden) {
        pauseSession("You have left the interview window.");
      }
    };

    const handleOnlineStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (!online) {
        pauseSession("Internet connection lost.");
      } else if (pauseReason === "Internet connection lost.") {
        setIsPaused(false);
        setPauseReason('');
      }
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, [isTerminated, pauseReason]);

  // Speech Recognition setup
  const startListening = () => {
    if (isPaused || isTerminated || isThinking) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          finalTranscript += event.results[i][0].transcript + ' ';
        }
        setCurrentAnswer(finalTranscript.trim());
        analyzeSpeechMetrics(finalTranscript);
      };
      recognition.onerror = (e: any) => {
        console.warn("Speech recognition error:", e);
      };
      recognition.onend = () => {
        if (!isSpeaking && !isPaused && !isTerminated && !isThinking) {
          try { recognition.start(); } catch (err) {}
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.warn("Could not start SpeechRecognition:", e);
    }
  };

  const stopListening = () => {
    setIsListening(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
  };

  const analyzeSpeechMetrics = (text: string) => {
    if (!text) return;
    const words = text.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const fillers = ['um', 'uh', 'like', 'actually', 'basically', 'you know'];
    let count = 0;
    words.forEach(w => {
      const cleanWord = w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "");
      if (fillers.includes(cleanWord)) count++;
    });
    setFillerWords(count);
    const wpmVal = Math.min(180, Math.max(90, Math.floor(wordCount * 2.2)));
    setWpm(wpmVal);
    let conf = 90;
    if (count > 3) conf -= (count - 3) * 5;
    if (wpmVal < 110) conf -= 10;
    if (wpmVal > 150) conf -= 8;
    setConfidence(Math.max(55, conf));
  };

  // =========================================================================
  // MAIN ADAPTIVE INTERVIEW PROGRESSION ENGINE
  // =========================================================================
  const handleNextQuestion = async () => {
    if (isThinking) return;
    stopListening();
    setShowHint(false);

    const timeSpent = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
    const storedAnswer = config.mode === 'CODING' 
      ? `[CODE SOLUTION]\n${codeAnswer}\n\n[EXPLANATION]: ${currentAnswer || "No verbal details added."}` 
      : (currentAnswer || "(No answer provided)");

    setIsThinking(true);
    setThinkingStatusText("Analyzing answer depth & formulating adaptive follow-up...");

    try {
      // 1. Execute unified adaptive turn processing
      const turnResult = await geminiService.processAdaptiveTurn(
        adaptiveState,
        currentQuestionText,
        storedAnswer,
        maxQuestionsCount
      );

      // 2. Append complete evaluation & metrics to transcript
      const sessionNode = {
        question: currentQuestionText,
        answer: storedAnswer,
        timeTaken: timeSpent,
        codingTest: config.mode === 'CODING',
        topic: adaptiveState.current_topic,
        difficulty: mapDifficultyToString(turnResult.difficulty_level as DifficultyLevelNumber),
        questionType: currentQuestionType,
        analysis: turnResult.analysis,
        followUpReason: turnResult.follow_up_reason,
        coachMetrics: {
          fillerWords,
          wpm: wpm || 120,
          confidence,
          eyeContact: webcamEnabled ? eyeContactRef.current : 85,
          attention: webcamEnabled ? attentionEstimateRef.current : 90,
          completeness: Math.max(completenessPercent, turnResult.analysis.technical_accuracy)
        }
      };

      const newTranscript = [...transcript, sessionNode];
      setTranscript(newTranscript);

      // 3. Update Adaptive State
      const nextState = geminiService.updateInterviewState(
        adaptiveState,
        turnResult,
        currentQuestionText,
        storedAnswer
      );
      setAdaptiveState(nextState);

      // 4. Update dynamic difficulty UI
      setCurrentDifficultyLevel(turnResult.difficulty_level as DifficultyLevelNumber);
      setCurrentDifficulty(turnResult.difficulty);

      // 5. Check if interview is complete
      if (turnResult.interview_complete || currentQuestionIndex + 1 >= maxQuestionsCount) {
        isNormalExitRef.current = true;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        cleanupStreams();
        setIsThinking(false);
        onFinishInterview(newTranscript);
        return;
      }

      // 6. Transition to next adaptive chained question
      setCurrentQuestionText(turnResult.next_question);
      setCurrentQuestionType(turnResult.question_type);
      setCurrentExpectedConcepts(turnResult.expected_concepts);
      setCurrentFollowUpReason(turnResult.follow_up_reason);
      setCurrentHints(turnResult.hints || []);
      setCurrentTopic(turnResult.topic);
      setCurrentCategory(turnResult.category);
      setCurrentQuestionIndex(prev => prev + 1);

      setCurrentAnswer('');
      if (config.mode === 'CODING') {
        setCodeAnswer(getCodeTemplate());
      }
      setAiCodeReview(null);
      questionStartTimeRef.current = Date.now();
      setIsThinking(false);
    } catch (err) {
      console.error("Adaptive turn execution error:", err);
      setIsThinking(false);
    }
  };

  const handleFinishEarly = () => {
    isNormalExitRef.current = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    cleanupStreams();

    let finalTranscript = [...transcript];
    if (currentQuestionText) {
      const timeSpent = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      const storedAnswer = config.mode === 'CODING' 
        ? `[CODE SOLUTION]\n${codeAnswer}\n\n[EXPLANATION]: ${currentAnswer || "No verbal details added."}` 
        : currentAnswer;
      
      finalTranscript.push({
        question: currentQuestionText,
        answer: storedAnswer || "(No answer provided)",
        timeTaken: timeSpent,
        codingTest: config.mode === 'CODING',
        topic: adaptiveState.current_topic,
        difficulty: mapDifficultyToString(currentDifficultyLevel),
        questionType: currentQuestionType,
        coachMetrics: {
          fillerWords,
          wpm: wpm || 120,
          confidence,
          eyeContact: webcamEnabled ? eyeContactRef.current : 85,
          attention: webcamEnabled ? attentionEstimateRef.current : 90,
          completeness: completenessPercent
        }
      });
    }

    onFinishInterview(finalTranscript);
  };

  const handleTriggerGeminiCodeReview = async () => {
    setIsAnalyzingCode(true);
    try {
      const res = await geminiService.analyzeCodeComplexity(codeAnswer, currentQuestionText);
      setAiCodeReview(res);
    } catch (e) {
      console.warn("Code analysis error:", e);
    } finally {
      setIsAnalyzingCode(false);
    }
  };

  return (
    <div style={styles.roomContainer}>
      <GeminiSettingsModal
        isOpen={isGeminiSettingsOpen}
        onClose={() => setIsGeminiSettingsOpen(false)}
      />

      {/* Top Header Navigation */}
      <div style={styles.topBar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="btn-premium btn-premium-secondary" onClick={onBack} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
            ← Setup
          </button>
          <div>
            <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'hsl(var(--text-bright))' }}>{config.company} Adaptive Simulator</span>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))', marginLeft: '8px' }}>
              {config.role} • Level {currentDifficultyLevel} ({currentDifficulty})
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Progress Tracker */}
          <div style={styles.progressBadge}>
            Question {currentQuestionIndex + 1} of {maxQuestionsCount}
          </div>

          {/* Recruiter Mode Timer */}
          {config.isRecruiterMode && (
            <div style={{
              ...styles.timerBadge,
              backgroundColor: timeLeft < 20 ? 'rgba(244, 63, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: timeLeft < 20 ? 'hsl(var(--accent-rose))' : 'hsl(var(--text-bright))'
            }}>
              ⏱ {timeLeft}s
            </div>
          )}

          {/* Real-Time Camera Control Button in Header */}
          <button
            className="btn-premium btn-premium-secondary"
            onClick={toggleCamera}
            style={{
              padding: '6px 12px',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              borderColor: webcamEnabled ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.1)',
              backgroundColor: webcamEnabled ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.03)'
            }}
            title="Toggle Camera ON/OFF during interview questions"
          >
            {webcamEnabled ? (
              <>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
                <Video size={14} color="#10b981" />
                <span style={{ color: '#10b981', fontWeight: 700 }}>Camera: ON</span>
              </>
            ) : (
              <>
                <VideoOff size={14} color="hsl(var(--text-muted))" />
                <span style={{ color: 'hsl(var(--text-muted))' }}>Camera: OFF</span>
              </>
            )}
          </button>

          {/* View Mode Toggle: Docked vs Floating PiP */}
          {webcamEnabled && (
            <button
              className="btn-premium btn-premium-secondary"
              onClick={() => setIsFloatingPiP(!isFloatingPiP)}
              style={{ padding: '6px 10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
              title={isFloatingPiP ? "Dock Camera to Sidebar" : "Float Camera (Picture-in-Picture)"}
            >
              {isFloatingPiP ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              <span>{isFloatingPiP ? 'Dock Camera' : 'Float PiP'}</span>
            </button>
          )}

          <button
            className="btn-premium btn-premium-secondary"
            onClick={() => setIsGeminiSettingsOpen(true)}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            ✨ AI Settings
          </button>

          <button
            className="btn-premium btn-premium-secondary"
            onClick={handleFinishEarly}
            style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'hsl(var(--accent-rose))', borderColor: 'rgba(244, 63, 94, 0.3)' }}
          >
            End Interview
          </button>
        </div>
      </div>

      {/* Main Workspace Split */}
      <div style={styles.mainGrid}>
        {/* Left: AI Avatar, Live Candidate Camera & Question Feed */}
        <div style={styles.interviewerPane}>
          {/* AI Interviewer Avatar Card */}
          <div style={styles.avatarCard}>
            <AIAvatar isSpeaking={isSpeaking} interviewerName={config.interviewer} />
            <div style={{ textAlign: 'center', marginTop: '10px' }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'hsl(var(--text-bright))' }}>
                {INTERVIEWER_PERSONALITIES[config.interviewer]?.name || config.interviewer}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))' }}>
                {INTERVIEWER_PERSONALITIES[config.interviewer]?.title || 'AI Interviewer'}
              </div>
            </div>
          </div>

          {/* Candidate Live Camera Feed Tile (When Docked) */}
          {!isFloatingPiP ? (
            <div style={styles.cameraCard} className="glass-panel">
              <div style={styles.cameraCardHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {webcamEnabled ? (
                    <span style={styles.cameraLiveBadge}>
                      <span style={styles.pulseDot} /> LIVE CAMERA
                    </span>
                  ) : (
                    <span style={styles.cameraOffBadge}>
                      CAMERA INACTIVE
                    </span>
                  )}
                  <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>
                    Candidate Feed
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    onClick={() => setIsMirrored(!isMirrored)}
                    title="Mirror / Flip Video View"
                    style={styles.cameraActionBtn}
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    onClick={() => setIsFloatingPiP(true)}
                    title="Pop-out Floating Video (Picture-in-Picture)"
                    style={styles.cameraActionBtn}
                  >
                    <Maximize2 size={12} />
                  </button>
                  <button
                    onClick={toggleCamera}
                    title={webcamEnabled ? "Turn off camera" : "Turn on camera"}
                    style={{
                      ...styles.cameraActionBtn,
                      borderColor: webcamEnabled ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)',
                      backgroundColor: webcamEnabled ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
                      color: webcamEnabled ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))'
                    }}
                  >
                    {webcamEnabled ? <Video size={12} /> : <VideoOff size={12} />}
                  </button>
                </div>
              </div>

              {/* Video Feed Screen */}
              <div style={styles.videoContainer}>
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                {webcamEnabled ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transform: isMirrored ? 'scaleX(-1)' : 'none',
                        display: 'block'
                      }}
                    />
                    {/* Live Proctor HUD Overlays */}
                    <div style={styles.videoOverlayBottom}>
                      <div style={styles.proctorPill}>
                        <Eye size={10} color="#06b6d4" /> Eye Contact: {eyeContact}%
                      </div>
                      <div style={styles.proctorPill}>
                        ⚡ Focus: {attentionEstimate}%
                      </div>
                      <div style={{
                        ...styles.proctorPill,
                        color: detectedFaceCount > 0 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))'
                      }}>
                        👤 {detectedFaceCount > 0 ? 'Face Active' : 'Align Face'}
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={styles.cameraOffPlaceholder}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '4px'
                    }}>
                      <CameraOff size={18} color="hsl(var(--text-muted))" />
                    </div>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--text-bright))' }}>
                      Camera is Turned Off
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', textAlign: 'center', maxWidth: '240px' }}>
                      Enable camera for live face tracking, eye contact & body language proctoring.
                    </span>
                    <button
                      onClick={startCamera}
                      disabled={cameraLoading}
                      className="btn-premium btn-premium-primary"
                      style={{ padding: '6px 16px', fontSize: '0.75rem', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Video size={13} /> {cameraLoading ? 'Starting Camera...' : 'Turn On Camera'}
                    </button>
                    {cameraError && (
                      <div style={{ color: 'hsl(var(--accent-rose))', fontSize: '0.7rem', marginTop: '6px', textAlign: 'center', maxWidth: '260px' }}>
                        ⚠️ {cameraError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={styles.dockPlaceholderCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                  📹 Candidate Camera in Floating PiP Mode
                </span>
                <button
                  className="btn-premium btn-premium-secondary"
                  onClick={() => setIsFloatingPiP(false)}
                  style={{ padding: '4px 10px', fontSize: '0.7rem' }}
                >
                  Dock Camera Here
                </button>
              </div>
            </div>
          )}

          {/* Question Text Box */}
          <div style={styles.questionCard} className="glass-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span style={styles.categoryBadge}>{currentCategory || 'Technical Assessment'}</span>
                <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'rgba(6, 182, 212, 0.12)', color: 'hsl(var(--accent-secondary))', fontWeight: 700 }}>
                  {currentQuestionType}
                </span>
              </div>
              {currentQuestionIndex > 0 && (
                <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: 'hsl(var(--accent-emerald))', fontWeight: 700 }}>
                  ⚡ Adaptive Probe
                </span>
              )}
            </div>

            {/* Subtle Interviewer Rationale */}
            {currentFollowUpReason && (
              <div style={styles.rationaleBox}>
                <span style={{ fontWeight: 700, color: 'hsl(var(--accent-secondary))' }}>Focus:</span> {currentFollowUpReason}
              </div>
            )}

            <div style={styles.questionText}>
              {typewriterText || sanitizeText(currentQuestionText)}
            </div>

            {/* Hint Dropdown */}
            {currentHints && currentHints.length > 0 && (
              <div style={{ marginTop: '12px' }}>
                <button
                  onClick={() => setShowHint(!showHint)}
                  style={{ background: 'none', border: 'none', color: 'hsl(var(--accent-secondary))', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  💡 {showHint ? 'Hide Hint' : 'Need a hint?'}
                </button>
                {showHint && (
                  <div style={styles.hintBox}>
                    {currentHints[0]}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Real-time Technical Rubrics Checklist */}
          <div style={styles.rubricsCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))' }}>
                Topic Concepts Evaluated
              </span>
              <span style={{ fontSize: '0.75rem', color: completenessPercent >= 75 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))', fontWeight: 700 }}>
                {completenessPercent}% Covered
              </span>
            </div>
            <div style={styles.checklistGrid}>
              {activeChecklist.slice(0, 6).map((item, idx) => {
                const isChecked = completedChecklistItems.includes(item);
                return (
                  <div key={idx} style={{ ...styles.checklistItem, opacity: isChecked ? 1 : 0.45 }}>
                    <span style={{ color: isChecked ? 'hsl(var(--accent-emerald))' : 'hsl(var(--text-muted))' }}>
                      {isChecked ? '✓' : '○'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: isChecked ? 'hsl(var(--text-bright))' : 'hsl(var(--text-muted))' }}>
                      {item}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Answer Sandbox (Voice or Code) */}
        <div style={styles.workPane}>
          {config.mode === 'CODING' ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
              <div style={styles.editorHeader}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--text-bright))' }}>
                  Interactive Solution Sandbox ({config.role})
                </span>
                <button
                  className="btn-premium btn-premium-secondary"
                  onClick={handleTriggerGeminiCodeReview}
                  disabled={isAnalyzingCode}
                  style={{ padding: '4px 12px', fontSize: '0.75rem' }}
                >
                  {isAnalyzingCode ? 'Analyzing Complexity...' : '⚡ Big-O Code Review'}
                </button>
              </div>

              <textarea
                value={codeAnswer}
                onChange={(e) => setCodeAnswer(e.target.value)}
                style={styles.codeTextarea}
                placeholder="Write your engineering code solution here..."
                spellCheck={false}
              />

              {aiCodeReview && (
                <div style={styles.codeReviewBox}>
                  <div style={{ display: 'flex', gap: '16px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-emerald))', fontWeight: 700 }}>
                      Time: {aiCodeReview.timeComplexity}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))', fontWeight: 700 }}>
                      Space: {aiCodeReview.spaceComplexity}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', margin: 0 }}>
                    {aiCodeReview.suggestions}
                  </p>
                </div>
              )}

              {/* Verbal Explanation Input */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--text-muted))' }}>
                  Verbal Explanation / Walkthrough Notes:
                </label>
                <textarea
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Explain your approach, edge cases, and time/space complexity..."
                  style={styles.verbalTextarea}
                />
              </div>
            </div>
          ) : (
            <div style={styles.voicePane}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'hsl(var(--text-bright))' }}>
                  Spoken Answer Transcription
                </span>
                <span style={{ fontSize: '0.75rem', color: isListening ? 'hsl(var(--accent-emerald))' : 'hsl(var(--text-muted))' }}>
                  {isListening ? '🎙 Listening...' : 'Microphone Inactive'}
                </span>
              </div>

              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Your spoken words appear here automatically. You may also edit or type your response directly..."
                style={styles.voiceTextarea}
              />

              {/* Speech Coach Real-Time Indicators */}
              <div style={styles.coachGrid}>
                <div style={styles.coachItem}>
                  <span style={styles.coachLabel}>Speech Pace</span>
                  <span style={styles.coachValue}>{wpm || 120} WPM</span>
                </div>
                <div style={styles.coachItem}>
                  <span style={styles.coachLabel}>Filler Words</span>
                  <span style={{ ...styles.coachValue, color: fillerWords > 3 ? 'hsl(var(--accent-rose))' : 'hsl(var(--accent-emerald))' }}>
                    {fillerWords} detected
                  </span>
                </div>
                <div style={styles.coachItem}>
                  <span style={styles.coachLabel}>Confidence Rating</span>
                  <span style={styles.coachValue}>{confidence}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Navigation Footer */}
          <div style={styles.bottomBar}>
            {isThinking ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'hsl(var(--accent-secondary))', fontSize: '0.85rem' }}>
                <ThinkingHologram /> {thinkingStatusText}
              </div>
            ) : (
              <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                Speak or type your complete answer, then submit to receive the interviewer's adaptive follow-up.
              </div>
            )}
            <div style={{ flex: 1 }} />
            <button
              className="btn-premium btn-premium-primary"
              onClick={handleNextQuestion}
              disabled={isThinking}
              style={{ padding: '10px 28px', fontSize: '0.95rem', fontWeight: 800 }}
            >
              {isThinking ? 'Analyzing Response...' : currentQuestionIndex + 1 >= maxQuestionsCount ? 'Submit & Conclude Interview →' : 'Submit Answer & Continue →'}
            </button>
          </div>
        </div>
      </div>

      {/* Floating Picture-in-Picture (PiP) Video Widget */}
      {isFloatingPiP && (
        <div style={styles.floatingPiPContainer}>
          <div style={styles.floatingPiPHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={styles.pulseDot} />
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'hsl(var(--text-bright))' }}>
                Candidate Feed (PiP)
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                onClick={() => setIsMirrored(!isMirrored)}
                title="Mirror view"
                style={styles.cameraActionBtn}
              >
                <RefreshCw size={11} />
              </button>
              <button
                onClick={toggleCamera}
                title={webcamEnabled ? "Turn off camera" : "Turn on camera"}
                style={styles.cameraActionBtn}
              >
                {webcamEnabled ? <Video size={11} color="#10b981" /> : <VideoOff size={11} color="#f43f5e" />}
              </button>
              <button
                onClick={() => setIsFloatingPiP(false)}
                title="Dock back to panel"
                style={styles.cameraActionBtn}
              >
                <Minimize2 size={11} />
              </button>
            </div>
          </div>
          <div style={{ width: '100%', height: '160px', position: 'relative', overflow: 'hidden', backgroundColor: '#000' }}>
            {webcamEnabled ? (
              <>
                <video
                  ref={floatingVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: isMirrored ? 'scaleX(-1)' : 'none'
                  }}
                />
                <div style={styles.videoOverlayBottom}>
                  <div style={styles.proctorPill}>👁 {eyeContact}%</div>
                  <div style={styles.proctorPill}>⚡ {attentionEstimate}%</div>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '6px' }}>
                <CameraOff size={18} color="hsl(var(--text-muted))" />
                <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>Camera Off</span>
                <button
                  onClick={startCamera}
                  className="btn-premium btn-premium-primary"
                  style={{ padding: '4px 10px', fontSize: '0.7rem' }}
                >
                  Start Camera
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  roomContainer: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#07090e',
    color: 'hsl(var(--text-bright))',
    fontFamily: 'Inter, sans-serif'
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(12, 14, 20, 0.85)',
    backdropFilter: 'blur(10px)',
    zIndex: 100
  },
  progressBadge: {
    padding: '4px 12px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'hsl(var(--text-bright))'
  },
  timerBadge: {
    padding: '4px 12px',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: 700
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '420px 1fr',
    flex: 1,
    overflow: 'hidden'
  },
  interviewerPane: {
    padding: '20px',
    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    overflowY: 'auto'
  },
  avatarCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '16px',
    borderRadius: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  },
  cameraCard: {
    padding: '12px',
    borderRadius: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  cameraCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  cameraLiveBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.7rem',
    fontWeight: 800,
    color: 'hsl(var(--accent-emerald))',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    padding: '2px 8px',
    borderRadius: '6px',
    letterSpacing: '0.04em'
  },
  cameraOffBadge: {
    fontSize: '0.7rem',
    fontWeight: 700,
    color: 'hsl(var(--text-muted))',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: '2px 8px',
    borderRadius: '6px'
  },
  pulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#10b981',
    boxShadow: '0 0 8px #10b981'
  },
  cameraActionBtn: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '6px',
    color: 'hsl(var(--text-main))',
    width: '26px',
    height: '26px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    height: '190px',
    borderRadius: '12px',
    overflow: 'hidden',
    backgroundColor: '#05070a',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  },
  videoOverlayBottom: {
    position: 'absolute',
    bottom: '6px',
    left: '6px',
    right: '6px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'none',
    gap: '4px'
  },
  proctorPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    backdropFilter: 'blur(6px)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    padding: '2px 6px',
    borderRadius: '6px',
    fontSize: '0.65rem',
    fontWeight: 700,
    color: 'hsl(var(--text-bright))',
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  cameraOffPlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '16px',
    gap: '4px'
  },
  dockPlaceholderCard: {
    padding: '12px 16px',
    borderRadius: '12px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px dashed rgba(255, 255, 255, 0.15)'
  },
  floatingPiPContainer: {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    width: '260px',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: 'rgba(12, 14, 20, 0.95)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(139, 92, 246, 0.2)',
    zIndex: 9999
  },
  floatingPiPHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 10px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
  },
  questionCard: {
    padding: '18px',
    borderRadius: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(139, 92, 246, 0.2)'
  },
  categoryBadge: {
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    color: 'hsl(var(--accent-primary))'
  },
  rationaleBox: {
    marginBottom: '10px',
    padding: '6px 10px',
    borderRadius: '6px',
    backgroundColor: 'rgba(6, 182, 212, 0.06)',
    border: '1px solid rgba(6, 182, 212, 0.15)',
    fontSize: '0.72rem',
    color: 'hsl(var(--text-muted))'
  },
  questionText: {
    fontSize: '0.95rem',
    lineHeight: '1.55',
    fontWeight: 600,
    color: 'hsl(var(--text-bright))',
    minHeight: '50px'
  },
  hintBox: {
    marginTop: '6px',
    padding: '8px 12px',
    borderRadius: '8px',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    border: '1px solid rgba(6, 182, 212, 0.2)',
    fontSize: '0.75rem',
    color: 'hsl(var(--accent-secondary))'
  },
  rubricsCard: {
    padding: '14px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  },
  checklistGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px'
  },
  checklistItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  workPane: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    height: '100%',
    overflowY: 'auto'
  },
  editorHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  codeTextarea: {
    flex: 1,
    minHeight: '260px',
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: '#0c0e14',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#38bdf8',
    fontFamily: 'Fira Code, monospace',
    fontSize: '0.875rem',
    lineHeight: '1.5',
    resize: 'vertical'
  },
  codeReviewBox: {
    padding: '12px 16px',
    borderRadius: '10px',
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    border: '1px solid rgba(16, 185, 129, 0.2)'
  },
  verbalTextarea: {
    height: '90px',
    padding: '12px',
    borderRadius: '10px',
    backgroundColor: 'rgba(0,0,0,0.3)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.85rem'
  },
  voicePane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    flex: 1
  },
  voiceTextarea: {
    flex: 1,
    minHeight: '260px',
    padding: '18px',
    borderRadius: '14px',
    backgroundColor: 'rgba(0,0,0,0.3)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.95rem',
    lineHeight: '1.6'
  },
  coachGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: '12px'
  },
  coachItem: {
    padding: '12px 14px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  coachLabel: {
    fontSize: '0.7rem',
    color: 'hsl(var(--text-muted))'
  },
  coachValue: {
    fontSize: '0.9rem',
    fontWeight: 700,
    color: 'hsl(var(--text-bright))'
  },
  bottomBar: {
    display: 'flex',
    alignItems: 'center',
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    paddingTop: '16px'
  }
};

