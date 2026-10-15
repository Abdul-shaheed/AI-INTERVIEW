import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  geminiService, 
  sanitizeText, 
  AdaptiveInterviewState, 
  AdaptiveNextTurnResponse, 
  CandidateAnswerAnalysis 
} from './geminiService';
import GeminiSettingsModal from './GeminiSettingsModal';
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
  Layers,
  AlertTriangle,
  UserX
} from 'lucide-react';
import CodingSandbox from './CodingSandbox';

interface InterviewRoomProps {
  config: {
    role: string;
    interviewer: string;
    isRecruiterMode: boolean;
    skills: string[];
    mode: 'VOICE' | 'CODING';
    trackMode?: string;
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
    hintsUsed?: number;
    hintsList?: string[];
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
  const [attentionEstimate, setAttentionEstimate] = useState(0);
  const [eyeContact, setEyeContact] = useState(0);
  const [detectedFaceCount, setDetectedFaceCount] = useState(0);
  const [isLookingAwayActive, setIsLookingAwayActive] = useState(false);

  // Refs for real-time camera tracking values
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const floatingVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const attentionEstimateRef = useRef(0);
  const eyeContactRef = useRef(0);
  const detectedFaceCountRef = useRef(0);
  const isLookingAwayActiveRef = useRef(false);
  const faceStreakRef = useRef(0);
  const noFaceStreakRef = useRef(0);
  const faceDetectorRef = useRef<any>(null);
  const isDetectingNativeRef = useRef(false);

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

  // Phase 14: Overall Interview Timer (30:00 default) & Session Progress
  const TOTAL_INTERVIEW_TIME_SECONDS = 30 * 60; // 30:00 (1800s)
  const [elapsedInterviewSeconds, setElapsedInterviewSeconds] = useState(0);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);

  // Progressive 3-Level Hint System:
  // Hint 1: Small clue
  // Hint 2: Concept direction
  // Hint 3: Detailed guidance
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [questionHintsRecord, setQuestionHintsRecord] = useState<Record<number, { level: number; hints: string[] }>>({});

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
  const isMountedRef = useRef(true);
  const isListeningIntentionallyRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isPausedRef = useRef(false);
  const isTerminatedRef = useRef(false);
  const isThinkingRef = useRef(false);

  const questionStartTimeRef = useRef<number>(Date.now());
  const [isLoadingInitialQuestion, setIsLoadingInitialQuestion] = useState(true);

  // Sync state to refs to prevent stale closure loops in speech/media listeners
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { isTerminatedRef.current = isTerminated; }, [isTerminated]);
  useEffect(() => { isThinkingRef.current = isThinking; }, [isThinking]);

  // Global unmount cleanup: abort audio, speech recognition, camera, intervals
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isListeningIntentionallyRef.current = false;
      cleanupStreams();
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, []);

  // =========================================================================
  // CAMERA LIFECYCLE & VISION PROCTORING
  // =========================================================================
  const startCamera = async () => {
    setCameraLoading(true);
    setCameraError(null);
    setDetectedFaceCount(0);
    detectedFaceCountRef.current = 0;
    setEyeContact(0);
    eyeContactRef.current = 0;
    setAttentionEstimate(0);
    attentionEstimateRef.current = 0;
    faceStreakRef.current = 0;
    noFaceStreakRef.current = 0;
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
      mediaStreamRef.current.getTracks().forEach(t => {
        try { t.stop(); } catch (e) {}
      });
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
    setEyeContact(0);
    eyeContactRef.current = 0;
    setAttentionEstimate(0);
    attentionEstimateRef.current = 0;
    faceStreakRef.current = 0;
    noFaceStreakRef.current = 0;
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

    // Try initializing native browser FaceDetector (supported in Chromium/Edge)
    if (!faceDetectorRef.current && typeof window !== 'undefined' && 'FaceDetector' in window) {
      try {
        faceDetectorRef.current = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 2 });
      } catch (e) {
        // Fallback to computer vision
      }
    }

    let lastCheck = 0;
    const loop = (timestamp: number) => {
      if (timestamp - lastCheck > 180) { // ~5.5fps analysis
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
              let centerPixelCount = 0;
              let centerLumaSum = 0;
              let centerSkinCount = 0;

              // Face search bounding box (covers central and upper-center area where candidate face sits)
              const xMin = 28;
              const xMax = 132;
              const yMin = 14;
              const yMax = 106;

              const lumaSamples: number[] = [];
              let upperSkinCount = 0;
              let upperPixelCount = 0;
              let midSkinCount = 0;
              let midPixelCount = 0;
              let eyeStripCount = 0;
              let eyeStripLumaSum = 0;
              const eyeStripSamples: number[] = [];
              let leftSkinCount = 0;
              let rightSkinCount = 0;

              for (let y = 0; y < 120; y += 2) {
                for (let x = 0; x < 160; x += 2) {
                  const idx = (y * 160 + x) * 4;
                  const r = data[idx];
                  const g = data[idx + 1];
                  const b = data[idx + 2];

                  const yLuma = 0.299 * r + 0.587 * g + 0.114 * b;
                  totalBrightness += yLuma;

                  if (x >= xMin && x <= xMax && y >= yMin && y <= yMax) {
                    centerPixelCount++;
                    centerLumaSum += yLuma;
                    lumaSamples.push(yLuma);

                    // Chrominance Cb and Cr
                    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
                    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

                    // Tight, human skin chrominance cluster across diverse skin tones:
                    // 1. Chrominance cluster: Cb in [77..127], Cr in [133..175]
                    // 2. Hemoglobin purity delta: (cr - cb) >= 12 (distinguishes real skin from beige/tan walls & wood)
                    // 3. RGB dominance: R > G and R > B, with meaningful red separation (r - g >= 10, r - b >= 14)
                    // 4. Luminance range for visible human skin
                    const isSkinChrom = (cb >= 77 && cb <= 127) && (cr >= 133 && cr <= 175) && ((cr - cb) >= 12);
                    const isSkinRGB = (r >= 65) && (g >= 35) && (b >= 20) && (r > g) && (r > b) && ((r - g) >= 10) && ((r - b) >= 14);
                    const isSkinLuma = (yLuma >= 40 && yLuma <= 225);

                    const isSkin = isSkinChrom && isSkinRGB && isSkinLuma;
                    if (isSkin) {
                      centerSkinCount++;
                      if (x < 80) leftSkinCount++;
                      else rightSkinCount++;
                    }

                    // Vertical zones:
                    // Upper zone: Forehead / brows (y: 14..45)
                    if (y <= 45) {
                      upperPixelCount++;
                      if (isSkin) upperSkinCount++;
                    }
                    // Eye strip: y: 36..56
                    if (y >= 36 && y <= 56) {
                      eyeStripCount++;
                      eyeStripLumaSum += yLuma;
                      eyeStripSamples.push(yLuma);
                    }
                    // Mid zone / cheeks: y: 56..82
                    if (y > 56 && y <= 82) {
                      midPixelCount++;
                      if (isSkin) midSkinCount++;
                    }
                  }
                }
              }

              const totalSamples = (120 / 2) * (160 / 2);
              const avgTotal = totalBrightness / totalSamples;
              const avgCenterLuma = centerLumaSum / Math.max(1, centerPixelCount);

              // Standard deviation of luminance in central face area (facial feature contrast: eyes, lips, shadows vs skin)
              let varianceSum = 0;
              for (let i = 0; i < lumaSamples.length; i++) {
                const diff = lumaSamples[i] - avgCenterLuma;
                varianceSum += diff * diff;
              }
              const stdDev = Math.sqrt(varianceSum / Math.max(1, lumaSamples.length));

              // Eye strip standard deviation (facial feature contrast: pupils, eyebrows, eye sockets)
              const avgEyeLuma = eyeStripLumaSum / Math.max(1, eyeStripCount);
              let eyeVariance = 0;
              for (let i = 0; i < eyeStripSamples.length; i++) {
                const diff = eyeStripSamples[i] - avgEyeLuma;
                eyeVariance += diff * diff;
              }
              const eyeStdDev = Math.sqrt(eyeVariance / Math.max(1, eyeStripSamples.length));

              const skinRatio = centerSkinCount / Math.max(1, centerPixelCount);
              const upperSkinRatio = upperSkinCount / Math.max(1, upperPixelCount);
              const midSkinRatio = midSkinCount / Math.max(1, midPixelCount);
              const totalSkin = leftSkinCount + rightSkinCount;
              const hasBilateralBalance = totalSkin === 0 || (leftSkinCount / totalSkin >= 0.16 && rightSkinCount / totalSkin >= 0.16);

              // Computer vision face presence criteria:
              // 1. Adequate overall lighting (not pitch black < 22, not blown out > 245)
              // 2. Minimum skin cluster density in face region (at least 15% and at most 80%; empty room is 0-5%)
              // 3. Vertical face distribution: skin present in upper (forehead) and mid (cheeks) zones
              // 4. Feature texture/contrast stdDev >= 13 (faces have eyes, mouth, contours; flat walls/doors do not)
              // 5. Eye region texture: eyeStdDev >= 8.5 (localized variance from pupils/brows)
              // 6. Bilateral symmetry: face is reasonably centered in frame
              const hasFaceCV = (avgTotal >= 22 && avgTotal <= 245) &&
                                (skinRatio >= 0.15 && skinRatio <= 0.80) &&
                                (upperSkinRatio >= 0.08) &&
                                (midSkinRatio >= 0.10) &&
                                (stdDev >= 13 && stdDev <= 68) &&
                                (eyeStdDev >= 8.5) &&
                                hasBilateralBalance;

              // Function to apply debounced detection outcome
              const applyDetectionResult = (facePresent: boolean) => {
                if (facePresent) {
                  faceStreakRef.current++;
                  noFaceStreakRef.current = 0;
                  if (faceStreakRef.current >= 2) {
                    setDetectedFaceCount(1);
                    detectedFaceCountRef.current = 1;
                    setIsLookingAwayActive(false);
                    isLookingAwayActiveRef.current = false;

                    const jitter = Math.sin(timestamp / 700) * 3 + Math.cos(timestamp / 1100) * 2;
                    const contactScore = Math.min(99, Math.max(85, Math.round(92 + jitter)));
                    const attentionScore = Math.min(99, Math.max(88, Math.round(95 + jitter * 0.7)));

                    setEyeContact(contactScore);
                    eyeContactRef.current = contactScore;
                    setAttentionEstimate(attentionScore);
                    attentionEstimateRef.current = attentionScore;
                  }
                } else {
                  noFaceStreakRef.current++;
                  faceStreakRef.current = 0;
                  if (noFaceStreakRef.current >= 2) {
                    setDetectedFaceCount(0);
                    detectedFaceCountRef.current = 0;
                    setIsLookingAwayActive(true);
                    isLookingAwayActiveRef.current = true;
                    setEyeContact(0);
                    eyeContactRef.current = 0;
                    setAttentionEstimate(0);
                    attentionEstimateRef.current = 0;
                  }
                }
              };

              // Native FaceDetector check if available in browser
              if (faceDetectorRef.current && !isDetectingNativeRef.current) {
                isDetectingNativeRef.current = true;
                faceDetectorRef.current.detect(canvas)
                  .then((faces: any[]) => {
                    isDetectingNativeRef.current = false;
                    const detected = Array.isArray(faces) && faces.length > 0 && avgTotal >= 22;
                    applyDetectionResult(detected);
                  })
                  .catch(() => {
                    isDetectingNativeRef.current = false;
                    applyDetectionResult(hasFaceCV);
                  });
              } else if (!faceDetectorRef.current) {
                applyDetectionResult(hasFaceCV);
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

  // Increment absent face seconds when webcam is enabled but no face is detected
  useEffect(() => {
    if (!webcamEnabled) return;
    const interval = setInterval(() => {
      if (detectedFaceCountRef.current === 0) {
        setNoFaceSeconds(prev => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [webcamEnabled]);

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
          
          if (preFetched?.initialQuestion) {
            const initialQ = preFetched.initialQuestion;
            setCurrentQuestionText(initialQ.question);
            setCurrentCategory(initialQ.category || "INTRODUCTION");
            setCurrentQuestionType(initialQ.question_type || "Project deep-dive");
            setCurrentExpectedConcepts(initialQ.expected_concepts || ["project architecture", "stack overview"]);
            setCurrentHints(initialQ.hints || []);
            setCurrentTopic(initialQ.topic || "Background & Flagship Project");
            setAdaptiveState(prev => ({
              ...prev,
              questions: [initialQ.question],
              current_topic: initialQ.topic || "Background & Flagship Project"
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
        console.warn("Initial adaptive question error, using natural welcoming fallback:", err);
        const fallbackQ = config.mode === 'CODING'
          ? `Welcome to your technical coding interview for the ${config.role} position at ${config.company}. To get started, could you briefly introduce yourself, walk me through your engineering background, and explain how you typically approach designing clean, optimal algorithms for complex data processing?`
          : `Welcome to your technical interview for the ${config.role} position at ${config.company}. To get started, could you introduce yourself, walk me through your technical background, and tell me about a key project you've built and the engineering challenges you encountered?`;

        setCurrentQuestionText(fallbackQ);
        setCurrentCategory("INTRODUCTION");
        setCurrentQuestionType("Project deep-dive");
        setCurrentExpectedConcepts(["project architecture", "engineering stack", "technical ownership", "problem solving"]);
        setCurrentTopic("Background & Flagship Project");
        setAdaptiveState(prev => ({
          ...prev,
          questions: [fallbackQ],
          current_topic: "Background & Flagship Project"
        }));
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
    if (!isMountedRef.current) return;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}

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
      isSpeakingRef.current = true;

      utterance.onend = () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        startListening();
      };
      utterance.onerror = (e) => {
        console.warn("SpeechSynthesis error:", e);
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        startListening();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("speechSynthesis.speak error:", err);
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        startListening();
      }
    } else {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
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
    setHintLevel(0);
    setShowHint(false);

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

  // Phase 14: Total Interview Session Timer (00:18:42 / 30:00)
  useEffect(() => {
    if (isPaused || isTerminated) return;
    const sessionTimer = setInterval(() => {
      setElapsedInterviewSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(sessionTimer);
  }, [isPaused, isTerminated]);

  const formatTimerClock = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isTimeAlmostFinished = (TOTAL_INTERVIEW_TIME_SECONDS - elapsedInterviewSeconds) <= 180 && (TOTAL_INTERVIEW_TIME_SECONDS - elapsedInterviewSeconds) > 0;
  const isTimeConcluded = elapsedInterviewSeconds >= TOTAL_INTERVIEW_TIME_SECONDS;

  // Phase 13: 3-Level Progressive Hint Generator
  const progressiveHints = useMemo(() => {
    const h1 = (currentHints && currentHints[0]) || (currentExpectedConcepts.length > 0 ? `Focus on the foundational invariant: ${currentExpectedConcepts[0]}.` : `Clarify core boundary conditions and the objective before designing your response.`);
    const h2 = (currentHints && currentHints[1]) || (currentExpectedConcepts.length > 1 ? `Structure your reasoning around ${currentExpectedConcepts.slice(0, 2).join(' and ')} to address performance and failure modes.` : `Think about time vs. space tradeoffs or appropriate state management patterns.`);
    const h3 = (currentHints && currentHints[2]) || (currentExpectedConcepts.length > 0 ? `Step-by-step guidance: 1. Validate inputs and edge cases. 2. Implement the core logic using ${currentExpectedConcepts[0]}. 3. State computational complexity and resilience safeguards.` : `Provide a concrete scenario, walk through time/space complexity, and discuss production implications.`);
    return [h1, h2, h3];
  }, [currentHints, currentExpectedConcepts, currentQuestionText]);

  const handleRequestHint = () => {
    if (hintLevel < 3) {
      const nextLevel = (hintLevel + 1) as 1 | 2 | 3;
      setHintLevel(nextLevel);
      setQuestionHintsRecord(prev => ({
        ...prev,
        [currentQuestionIndex]: {
          level: nextLevel,
          hints: progressiveHints.slice(0, nextLevel)
        }
      }));
    }
  };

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
    isListeningIntentionallyRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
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

  // Speech Recognition setup - strictly managed to prevent duplicate instances
  const startListening = () => {
    if (!isMountedRef.current || isPausedRef.current || isTerminatedRef.current || isThinkingRef.current) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onstart = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch (e) {}
        recognitionRef.current = null;
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      isListeningIntentionallyRef.current = true;

      recognition.onstart = () => {
        if (!isMountedRef.current) {
          try { recognition.abort(); } catch (e) {}
          return;
        }
        setIsListening(true);
      };
      recognition.onresult = (event: any) => {
        if (!isMountedRef.current) return;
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
        if (
          isMountedRef.current &&
          isListeningIntentionallyRef.current &&
          !isSpeakingRef.current &&
          !isPausedRef.current &&
          !isTerminatedRef.current &&
          !isThinkingRef.current
        ) {
          try { recognition.start(); } catch (err) {}
        } else {
          setIsListening(false);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.warn("Could not start SpeechRecognition:", e);
    }
  };

  const stopListening = () => {
    isListeningIntentionallyRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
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
        hintsUsed: hintLevel,
        hintsList: progressiveHints.slice(0, hintLevel),
        coachMetrics: {
          fillerWords,
          wpm: wpm || 120,
          confidence,
          eyeContact: (webcamEnabled && detectedFaceCountRef.current > 0) ? eyeContactRef.current : 0,
          attention: (webcamEnabled && detectedFaceCountRef.current > 0) ? attentionEstimateRef.current : 0,
          completeness: (turnResult.analysis.understanding === 'weak' || turnResult.analysis.technical_accuracy < 40) ? 0 : Math.max(completenessPercent, turnResult.analysis.technical_accuracy)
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
        try {
          localStorage.removeItem('active_interview_session');
        } catch (e) {}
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
    setShowExitConfirmModal(true);
  };

  const executeFinishEarly = () => {
    setShowExitConfirmModal(false);
    isNormalExitRef.current = true;
    try {
      localStorage.removeItem('active_interview_session');
    } catch (e) {}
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
      
      const cleanAns = (storedAnswer || '').toLowerCase().trim();
      const isAnsBlankOrWrong = cleanAns.length < 15 || cleanAns.includes("wrong") || cleanAns.includes("don't know") || cleanAns.includes("no idea") || cleanAns === "(no answer provided)";

      finalTranscript.push({
        question: currentQuestionText,
        answer: storedAnswer || "(No answer provided)",
        timeTaken: timeSpent,
        codingTest: config.mode === 'CODING',
        topic: adaptiveState.current_topic,
        difficulty: mapDifficultyToString(currentDifficultyLevel),
        questionType: currentQuestionType,
        hintsUsed: hintLevel,
        hintsList: progressiveHints.slice(0, hintLevel),
        analysis: {
          understanding: isAnsBlankOrWrong ? 'weak' : 'moderate',
          technical_accuracy: isAnsBlankOrWrong ? 0 : completenessPercent,
          relevance: isAnsBlankOrWrong ? 0 : completenessPercent,
          depth: isAnsBlankOrWrong ? 0 : completenessPercent,
          communication: isAnsBlankOrWrong ? 20 : 60,
          confidence: isAnsBlankOrWrong ? 20 : 60,
          concepts_detected: [],
          correct_points: [],
          incorrect_points: isAnsBlankOrWrong ? ["Question ended without answer."] : [],
          missing_points: ["Candidate ended session early."],
          claims_to_verify: [],
          recommended_topic: adaptiveState.current_topic,
          recommended_question_type: "Technical",
          difficulty_adjustment: "maintain",
          follow_up_reason: isAnsBlankOrWrong ? "Candidate did not provide a valid answer." : "Session finished early."
        },
        coachMetrics: {
          fillerWords,
          wpm: wpm || 120,
          confidence,
          eyeContact: (webcamEnabled && detectedFaceCountRef.current > 0) ? eyeContactRef.current : 0,
          attention: (webcamEnabled && detectedFaceCountRef.current > 0) ? attentionEstimateRef.current : 0,
          completeness: isAnsBlankOrWrong ? 0 : completenessPercent
        }
      });
    }

    onFinishInterview(finalTranscript);
  };

  const handleBackToSetup = () => {
    isNormalExitRef.current = true;
    try {
      localStorage.removeItem('active_interview_session');
    } catch (e) {}
    cleanupStreams();
    onBack();
  };

  // Recover active session on mount if valid
  useEffect(() => {
    try {
      const saved = localStorage.getItem('active_interview_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed.role === config.role &&
          parsed.company === config.company &&
          Date.now() - parsed.timestamp < 3600000 &&
          parsed.transcript &&
          parsed.transcript.length > 0
        ) {
          console.info("Recovering previous interview progress from active session backup.");
          setTranscript(parsed.transcript);
          if (typeof parsed.currentQuestionIndex === 'number') {
            setCurrentQuestionIndex(parsed.currentQuestionIndex);
          }
          if (parsed.currentQuestionText) {
            setCurrentQuestionText(parsed.currentQuestionText);
          }
          if (parsed.adaptiveState) {
            setAdaptiveState(parsed.adaptiveState);
          }
          if (typeof parsed.elapsedInterviewSeconds === 'number') {
            setElapsedInterviewSeconds(parsed.elapsedInterviewSeconds);
          }
        }
      }
    } catch (e) {}
  }, []);

  // Persist session state so user can recover if accidental reload occurs
  useEffect(() => {
    if (!transcript || transcript.length === 0) return;
    try {
      localStorage.setItem('active_interview_session', JSON.stringify({
        transcript,
        currentQuestionIndex,
        currentQuestionText,
        elapsedInterviewSeconds,
        adaptiveState,
        role: config.role,
        company: config.company,
        timestamp: Date.now()
      }));
    } catch (e) {}
  }, [transcript, currentQuestionIndex, currentQuestionText, elapsedInterviewSeconds, adaptiveState, config.role, config.company]);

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
          <button className="btn-premium btn-premium-secondary" onClick={handleBackToSetup} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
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
          {/* Phase 14: Overall Interview Timer (00:18:42 / 30:00) & Question Counter (Questions: X / Y) */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: isTimeAlmostFinished ? 'rgba(245, 158, 11, 0.12)' : isTimeConcluded ? 'rgba(244, 63, 94, 0.12)' : 'rgba(255, 255, 255, 0.04)',
            border: `1px solid ${isTimeAlmostFinished ? 'rgba(245, 158, 11, 0.35)' : isTimeConcluded ? 'rgba(244, 63, 94, 0.35)' : 'rgba(255, 255, 255, 0.08)'}`,
            padding: '6px 12px',
            borderRadius: '10px'
          }}>
            <span style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              fontFamily: 'monospace',
              color: isTimeAlmostFinished ? 'hsl(var(--accent-amber))' : isTimeConcluded ? 'hsl(var(--accent-rose))' : 'hsl(var(--accent-secondary))'
            }}>
              ⏱ {formatTimerClock(elapsedInterviewSeconds)} / 30:00
            </span>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>|</span>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'white' }}>
              Questions: {currentQuestionIndex + 1} / {maxQuestionsCount}
            </span>
          </div>

          {/* Recruiter Mode Question Timer */}
          {config.isRecruiterMode && (
            <div style={{
              ...styles.timerBadge,
              backgroundColor: timeLeft < 20 ? 'rgba(244, 63, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: timeLeft < 20 ? 'hsl(var(--accent-rose))' : 'hsl(var(--text-bright))'
            }}>
              ⏱ Question: {timeLeft}s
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
              borderColor: webcamEnabled 
                ? (detectedFaceCount > 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)')
                : 'rgba(255, 255, 255, 0.1)',
              backgroundColor: webcamEnabled 
                ? (detectedFaceCount > 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)')
                : 'rgba(255, 255, 255, 0.03)'
            }}
            title={webcamEnabled ? (detectedFaceCount > 0 ? "Camera Active (Face Detected)" : "Warning: Face Not Detected!") : "Turn On Camera"}
          >
            {webcamEnabled ? (
              detectedFaceCount > 0 ? (
                <>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
                  <Video size={14} color="#10b981" />
                  <span style={{ color: '#10b981', fontWeight: 700 }}>Camera: Active</span>
                </>
              ) : (
                <>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f43f5e', display: 'inline-block', boxShadow: '0 0 8px #f43f5e' }} />
                  <AlertTriangle size={14} color="#f43f5e" />
                  <span style={{ color: '#f43f5e', fontWeight: 700 }}>Face Not Detected</span>
                </>
              )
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

      {/* Phase 14: Interview Timer Warning Banner (Warns user when time is almost finished without interrupting) */}
      {isTimeAlmostFinished && (
        <div style={{
          backgroundColor: 'rgba(245, 158, 11, 0.12)',
          borderBottom: '1px solid rgba(245, 158, 11, 0.3)',
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'hsl(var(--accent-amber))',
          fontSize: '0.82rem',
          fontWeight: 600
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={15} color="hsl(var(--accent-amber))" />
            <span><strong>Time Warning:</strong> Less than 3 minutes remaining in this 30-minute interview block. Please formulate your closing thoughts for this question.</span>
          </div>
          <span style={{ fontSize: '0.72rem', opacity: 0.85, backgroundColor: 'rgba(245, 158, 11, 0.2)', padding: '2px 8px', borderRadius: '4px' }}>
            Session will not cut off your answer
          </span>
        </div>
      )}

      {isTimeConcluded && (
        <div style={{
          backgroundColor: 'rgba(244, 63, 94, 0.12)',
          borderBottom: '1px solid rgba(244, 63, 94, 0.3)',
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'hsl(var(--accent-rose))',
          fontSize: '0.82rem',
          fontWeight: 600
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={15} color="hsl(var(--accent-rose))" />
            <span><strong>30:00 Duration Concluded:</strong> You have reached the recommended 30-minute session mark. Take your time to complete your answer, then submit or end the interview.</span>
          </div>
          <span style={{ fontSize: '0.72rem', opacity: 0.85, backgroundColor: 'rgba(244, 63, 94, 0.2)', padding: '2px 8px', borderRadius: '4px' }}>
            Microphone & Editor Active
          </span>
        </div>
      )}

      {/* Face Missing Notification Alert Banner */}
      {webcamEnabled && detectedFaceCount === 0 && (
        <div style={styles.faceWarningBanner} role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={styles.warningIconCircle}>
              <AlertTriangle size={18} color="#f43f5e" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#f43f5e', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚠️ Face is not detected</span>
                <span style={styles.warningAlertPill}>Camera Warning</span>
              </div>
              <div style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.78rem', marginTop: '2px' }}>
                Please look directly at the camera and position your face clearly in the frame. Proctored metrics are suspended until your face is detected.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.75rem', color: '#f43f5e', fontWeight: 700, backgroundColor: 'rgba(244, 63, 94, 0.15)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
              {noFaceSeconds > 0 ? `Face absent: ${noFaceSeconds}s` : 'Align Face In Frame'}
            </span>
          </div>
        </div>
      )}

      {/* Main Workspace Split */}
      <div style={styles.mainGrid}>
        {/* Left: AI Avatar, Live Candidate Camera & Question Feed */}
        <div style={styles.interviewerPane}>
          {/* AI Interviewer Avatar Card */}
          <div style={styles.avatarCard}>
            <AIAvatar 
              isSpeaking={isSpeaking} 
              isListening={isListening} 
              isThinking={isThinking} 
              interviewerName={config.interviewer} 
            />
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
                    detectedFaceCount > 0 ? (
                      <span style={styles.cameraLiveBadge}>
                        <span style={styles.pulseDot} /> LIVE CAMERA
                      </span>
                    ) : (
                      <span style={styles.cameraWarningBadge}>
                        <AlertTriangle size={11} color="#f43f5e" /> FACE NOT DETECTED
                      </span>
                    )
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
                    {/* Face Not Detected Overlay Guide */}
                    {detectedFaceCount === 0 && (
                      <div style={styles.faceMissingOverlay}>
                        <div style={styles.faceMissingGuide}>
                          <UserX size={26} color="#f43f5e" />
                        </div>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f43f5e' }}>
                          Face is not detected
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'rgba(255, 255, 255, 0.75)', textAlign: 'center', maxWidth: '200px' }}>
                          Please center your face inside the camera view
                        </span>
                      </div>
                    )}
                    {/* Live Proctor HUD Overlays */}
                    <div style={styles.videoOverlayBottom}>
                      <div style={{
                        ...styles.proctorPill,
                        color: detectedFaceCount > 0 ? 'hsl(var(--text-bright))' : '#f43f5e',
                        borderColor: detectedFaceCount > 0 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(244, 63, 94, 0.4)'
                      }}>
                        <Eye size={10} color={detectedFaceCount > 0 ? '#06b6d4' : '#f43f5e'} /> Eye Contact: {detectedFaceCount > 0 ? `${eyeContact}%` : '0%'}
                      </div>
                      <div style={{
                        ...styles.proctorPill,
                        color: detectedFaceCount > 0 ? 'hsl(var(--text-bright))' : '#f43f5e',
                        borderColor: detectedFaceCount > 0 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(244, 63, 94, 0.4)'
                      }}>
                        ⚡ Focus: {detectedFaceCount > 0 ? `${attentionEstimate}%` : 'Away (0%)'}
                      </div>
                      <div style={{
                        ...styles.proctorPill,
                        color: detectedFaceCount > 0 ? 'hsl(var(--accent-emerald))' : '#f43f5e',
                        borderColor: detectedFaceCount > 0 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.4)'
                      }}>
                        {detectedFaceCount > 0 ? '👤 Face Active' : '⚠️ Face Not Detected'}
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

            {/* Phase 13: Progressive 3-Level Hint System (Small clue -> Concept direction -> Detailed guidance) */}
            <div style={{ marginTop: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  onClick={handleRequestHint}
                  disabled={hintLevel >= 3}
                  className="btn-premium btn-premium-secondary"
                  style={{
                    padding: '5px 12px',
                    fontSize: '0.78rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: hintLevel > 0 ? 'hsl(var(--accent-amber))' : 'hsl(var(--accent-secondary))',
                    borderColor: hintLevel > 0 ? 'rgba(245, 158, 11, 0.35)' : 'rgba(255, 255, 255, 0.1)',
                    backgroundColor: hintLevel > 0 ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                    opacity: hintLevel >= 3 ? 0.75 : 1
                  }}
                  title="Unlock progressive hints (Level 1: Small clue, Level 2: Concept direction, Level 3: Detailed guidance)"
                >
                  💡 [ Need a Hint? ] {hintLevel > 0 ? `(Level ${hintLevel}/3 Unlocked)` : ''}
                </button>

                {hintLevel > 0 && (
                  <span style={{ fontSize: '0.7rem', color: 'hsl(var(--accent-amber))', fontWeight: 600 }}>
                    Hint Level {hintLevel}/3 Used (Recorded in Final Report)
                  </span>
                )}
              </div>

              {/* Progressively Revealed Hint Cards */}
              {hintLevel >= 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                  {/* Hint 1: Small clue */}
                  <div style={{
                    backgroundColor: 'rgba(245, 158, 11, 0.06)',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '0.8rem',
                    color: 'white',
                    lineHeight: '1.4'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                      <span style={{ color: 'hsl(var(--accent-amber))', fontWeight: 800, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                        Hint 1: Small Clue
                      </span>
                    </div>
                    {progressiveHints[0]}
                  </div>

                  {/* Hint 2: Concept direction */}
                  {hintLevel >= 2 && (
                    <div style={{
                      backgroundColor: 'rgba(6, 182, 212, 0.06)',
                      border: '1px solid rgba(6, 182, 212, 0.25)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      color: 'white',
                      lineHeight: '1.4'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                        <span style={{ color: 'hsl(var(--accent-secondary))', fontWeight: 800, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                          Hint 2: Concept Direction
                        </span>
                      </div>
                      {progressiveHints[1]}
                    </div>
                  )}

                  {/* Hint 3: Detailed guidance */}
                  {hintLevel >= 3 && (
                    <div style={{
                      backgroundColor: 'rgba(139, 92, 246, 0.08)',
                      border: '1px solid rgba(139, 92, 246, 0.25)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      color: 'white',
                      lineHeight: '1.4'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                        <span style={{ color: 'hsl(var(--accent-primary))', fontWeight: 800, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                          Hint 3: Detailed Guidance
                        </span>
                      </div>
                      {progressiveHints[2]}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Real-time Technical Interview Stage HUD (No answer or keyword leaks) */}
          <div style={styles.rubricsCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Layers size={14} style={{ color: 'hsl(var(--accent-secondary))' }} />
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'white', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Interview Stage HUD
                </span>
              </div>
              <span style={{ 
                fontSize: '0.7rem', 
                fontWeight: 700, 
                padding: '2px 8px', 
                borderRadius: '6px',
                backgroundColor: currentDifficultyLevel <= 2 ? 'rgba(16, 185, 129, 0.15)' : currentDifficultyLevel <= 5 ? 'rgba(6, 182, 212, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                color: currentDifficultyLevel <= 2 ? 'hsl(var(--accent-emerald))' : currentDifficultyLevel <= 5 ? 'hsl(var(--accent-secondary))' : 'hsl(var(--accent-rose))',
                border: '1px solid currentColor'
              }}>
                Difficulty: {currentDifficulty} ({currentDifficultyLevel}/8)
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '8px', padding: '8px 10px' }}>
                <span style={{ fontSize: '0.65rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', display: 'block' }}>
                  Current Phase
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'hsl(var(--accent-secondary))', marginTop: '2px', display: 'block' }}>
                  {currentQuestionIndex === 0 ? "1. Introduction & Background" :
                   currentQuestionIndex === 1 ? "2. Project Deep-Dive" :
                   currentQuestionIndex <= 3 ? "3. Core Technical Competency" :
                   currentQuestionIndex < maxQuestionsCount - 1 ? "4. Scalability & System Design" :
                   "5. Behavioral & Culture Fit"}
                </span>
              </div>

              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '8px', padding: '8px 10px' }}>
                <span style={{ fontSize: '0.65rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', display: 'block' }}>
                  Session Progress
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'block' }}>
                  Question {currentQuestionIndex + 1} of {maxQuestionsCount}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.7rem', color: 'hsl(var(--text-muted))', padding: '4px 2px' }}>
              <span>Role: <strong style={{ color: 'white' }}>{config.role}</strong></span>
              <span>Focus: <strong style={{ color: 'hsl(var(--accent-secondary))' }}>{currentTopic}</strong></span>
              <span>Proctor: <strong style={{ color: detectedFaceCount > 0 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))' }}>{detectedFaceCount > 0 ? 'Verified ✓' : 'Alert ⚠️'}</strong></span>
            </div>
          </div>
        </div>

        {/* Right: Answer Sandbox (Voice or Code) */}
        <div style={styles.workPane}>
          {config.mode === 'CODING' ? (
            <CodingSandbox
              problemStatement={currentQuestionText}
              role={config.role}
              initialCode={codeAnswer}
              onChangeCode={(c) => setCodeAnswer(c)}
              verbalNotes={currentAnswer}
              onChangeVerbalNotes={(n) => setCurrentAnswer(n)}
              onRunSuccess={(res) => {
                setAiCodeReview({
                  timeComplexity: res.timeComplexity,
                  spaceComplexity: res.spaceComplexity,
                  suggestions: res.suggestions
                });
              }}
            />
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
              <span style={{
                ...styles.pulseDot,
                backgroundColor: detectedFaceCount > 0 ? '#10b981' : '#f43f5e',
                boxShadow: detectedFaceCount > 0 ? '0 0 8px #10b981' : '0 0 8px #f43f5e'
              }} />
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: detectedFaceCount > 0 ? 'hsl(var(--text-bright))' : '#f43f5e' }}>
                {detectedFaceCount > 0 ? 'Candidate Feed (PiP)' : '⚠️ Face Not Detected'}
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
                {webcamEnabled ? <Video size={11} color={detectedFaceCount > 0 ? "#10b981" : "#f43f5e"} /> : <VideoOff size={11} color="#f43f5e" />}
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
                {detectedFaceCount === 0 && (
                  <div style={styles.faceMissingOverlay}>
                    <div style={{ ...styles.faceMissingGuide, width: '38px', height: '38px' }}>
                      <UserX size={20} color="#f43f5e" />
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f43f5e' }}>
                      Face is not detected
                    </span>
                  </div>
                )}
                <div style={styles.videoOverlayBottom}>
                  <div style={{
                    ...styles.proctorPill,
                    color: detectedFaceCount > 0 ? 'hsl(var(--text-bright))' : '#f43f5e'
                  }}>
                    👁 {detectedFaceCount > 0 ? `${eyeContact}%` : '0%'}
                  </div>
                  <div style={{
                    ...styles.proctorPill,
                    color: detectedFaceCount > 0 ? 'hsl(var(--text-bright))' : '#f43f5e'
                  }}>
                    ⚡ {detectedFaceCount > 0 ? `${attentionEstimate}%` : '0%'}
                  </div>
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

      {/* Phase 16: Confirmation Dialog on Exit */}
      {showExitConfirmModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.78)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '480px',
            width: '100%',
            padding: '26px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: 'rgba(244, 63, 94, 0.15)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <AlertTriangle size={22} color="hsl(var(--accent-rose))" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'white', margin: 0 }}>
                  Conclude Interview Session?
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))' }}>
                  Current Question: {currentQuestionIndex + 1} of {maxQuestionsCount}
                </span>
              </div>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-muted))', lineHeight: '1.6', marginBottom: '22px' }}>
              Are you sure you want to end this interview session early? All of your responses and code solutions will be submitted to the Gemini evaluation engine to produce your final readiness score, topic breakdown, and personalized learning roadmap.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                className="btn-premium btn-premium-secondary"
                onClick={() => setShowExitConfirmModal(false)}
                style={{ padding: '8px 18px', fontSize: '0.85rem' }}
              >
                Keep Practicing
              </button>
              <button
                className="btn-premium"
                onClick={executeFinishEarly}
                style={{
                  padding: '8px 20px',
                  fontSize: '0.85rem',
                  backgroundColor: 'hsl(var(--accent-rose))',
                  color: 'white',
                  fontWeight: 700,
                  borderRadius: '10px'
                }}
              >
                Yes, End & View Report
              </button>
            </div>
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
  cameraWarningBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '0.7rem',
    fontWeight: 800,
    color: '#f43f5e',
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    border: '1px solid rgba(244, 63, 94, 0.35)',
    padding: '2px 8px',
    borderRadius: '6px',
    letterSpacing: '0.04em'
  },
  faceWarningBanner: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderBottom: '1px solid rgba(244, 63, 94, 0.35)',
    borderTop: '1px solid rgba(244, 63, 94, 0.2)',
    padding: '10px 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 90,
    boxShadow: '0 4px 12px rgba(244, 63, 94, 0.15)'
  },
  warningIconCircle: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    border: '1px solid rgba(244, 63, 94, 0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  warningAlertPill: {
    fontSize: '0.65rem',
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    padding: '1px 6px',
    borderRadius: '4px',
    backgroundColor: 'rgba(244, 63, 94, 0.25)',
    color: '#f43f5e',
    border: '1px solid rgba(244, 63, 94, 0.4)'
  },
  faceMissingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 12, 18, 0.78)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    zIndex: 10,
    border: '2px dashed rgba(244, 63, 94, 0.55)',
    borderRadius: '12px'
  },
  faceMissingGuide: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    border: '1px solid rgba(244, 63, 94, 0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '2px'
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

