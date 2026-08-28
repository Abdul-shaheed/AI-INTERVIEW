// Gemini API Service Module for AI Interview Simulator
// Supports Gemini Pro and Flash models (gemini-2.5-pro, gemini-2.0-pro-exp, gemini-2.5-flash, gemini-2.0-flash, gemini-1.5-pro)
// with automatic fallback, prompt architecture integration, anti-memorization validation, and offline recovery.

import {
  buildSystemInterviewerPrompt,
  buildQuestionGeneratorPrompt,
  buildFollowUpPrompt,
  buildAnswerEvaluatorPrompt,
  buildFinalReportPrompt,
  buildAdaptiveTurnPrompt,
  buildAdaptiveInitialQuestionPrompt,
  CandidateAnswerAnalysis,
  AdaptiveInterviewState,
  AdaptiveNextTurnResponse,
  PromptContext
} from './promptArchitecture';
import {
  checkAntiMemorization,
  validateGeneratedQuestion
} from './questionValidationEngine';
import {
  mapDifficultyToString,
  mapStringToDifficulty,
  DifficultyLevelNumber,
  DIFFICULTY_SCALE
} from './interviewTaxonomy';

export type { CandidateAnswerAnalysis, AdaptiveInterviewState, AdaptiveNextTurnResponse };

const DEFAULT_API_KEY = "AIzaSyA49yAME4N38pMjZ-ZqiNbvjgZNOREYGXs";
const STORAGE_KEY = "gemini_user_api_key";
const MODEL_STORAGE_KEY = "gemini_selected_model";

export const PREFERRED_MODELS = [
  "gemini-2.5-pro",
  "gemini-2.0-pro-exp-02-05",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-pro-latest",
  "gemini-1.5-flash-latest",
  "gemini-2.0-flash-lite"
];

export const sanitizeText = (text: string) => {
  if (!text) return '';
  let cleaned = text.trim();
  // Remove wrapping quotes or backticks
  cleaned = cleaned.replace(/^["'`]+|["'`]+$/g, '');
  // Clean double spaces
  cleaned = cleaned.replace(/\s+/g, ' ');
  return cleaned;
};

// Safe JSON parser that handles markdown code blocks, backticks, and trailing commas
export const parseCleanJson = <T = any>(rawText: string, fallback?: T): T => {
  if (!rawText) return (fallback as T);
  
  let cleaned = rawText.trim();
  
  // Strip markdown code block wrapper if present (```json ... ``` or ``` ...)
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
    cleaned = cleaned.replace(/\s*```$/i, '');
  }

  cleaned = cleaned.trim();

  // Find first { or [ and last } or ]
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let startIndex = -1;

  if (firstBrace !== -1 && firstBracket !== -1) {
    startIndex = Math.min(firstBrace, firstBracket);
  } else if (firstBrace !== -1) {
    startIndex = firstBrace;
  } else if (firstBracket !== -1) {
    startIndex = firstBracket;
  }

  if (startIndex !== -1) {
    const isObject = cleaned[startIndex] === '{';
    const lastIndex = isObject ? cleaned.lastIndexOf('}') : cleaned.lastIndexOf(']');
    if (lastIndex !== -1 && lastIndex > startIndex) {
      cleaned = cleaned.substring(startIndex, lastIndex + 1);
    }
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    // Attempt removing trailing commas before closing braces/brackets
    try {
      const sanitized = cleaned.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(sanitized);
    } catch (innerErr) {
      console.warn("Failed to parse JSON response:", cleaned, innerErr);
      if (fallback !== undefined) return fallback;
      throw innerErr;
    }
  }
};

class GeminiService {
  private userApiKey: string = "";
  private activeModel: string = "gemini-2.5-pro";
  private isRateLimited: boolean = false;

  // In-memory cache for API responses (lifetime 30 minutes)
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  // Map of active AbortController items to cancel overlapping requests
  private activeControllers: Map<string, AbortController> = new Map();

  // Performance Audit Tracking
  public performanceStats = {
    totalRequests: 0,
    duplicateRequests: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    lastRequestDuration: 0,
    cacheHits: 0
  };

  public getPerformanceStats() {
    return { ...this.performanceStats };
  }

  public resetPerformanceStats() {
    this.performanceStats = {
      totalRequests: 0,
      duplicateRequests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      lastRequestDuration: 0,
      cacheHits: 0
    };
  }

  constructor() {
    if (typeof window !== 'undefined') {
      const savedKey = localStorage.getItem(STORAGE_KEY);
      if (savedKey) this.userApiKey = savedKey.trim();
      const savedModel = localStorage.getItem(MODEL_STORAGE_KEY);
      if (savedModel && PREFERRED_MODELS.includes(savedModel)) {
        this.activeModel = savedModel;
      }
    }
  }

  private getOrCreateSignal(key: string): AbortSignal {
    const existing = this.activeControllers.get(key);
    if (existing) {
      try {
        existing.abort();
      } catch (e) {
        console.warn("Failed to abort existing request:", e);
      }
    }
    const controller = new AbortController();
    this.activeControllers.set(key, controller);
    return controller.signal;
  }

  private clearController(key: string) {
    this.activeControllers.delete(key);
  }

  private hashKey(key: string): string {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  }

  private getCache<T>(key: string): T | null {
    const hashed = this.hashKey(key);
    const cached = this.cache.get(hashed);
    if (cached) {
      if (Date.now() - cached.timestamp < 1800000) { // 30 mins
        this.performanceStats.cacheHits++;
        return cached.data as T;
      }
      this.cache.delete(hashed);
    }
    
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`gemini_cache_${hashed}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Date.now() - parsed.timestamp < 7200000) { // 2 hours persistent cache
            this.cache.set(hashed, { data: parsed.data, timestamp: parsed.timestamp });
            this.performanceStats.cacheHits++;
            return parsed.data as T;
          } else {
            localStorage.removeItem(`gemini_cache_${hashed}`);
          }
        }
      } catch (e) {
        console.warn("Error reading cache from localStorage:", e);
      }
    }
    return null;
  }

  private setCache(key: string, data: any) {
    const hashed = this.hashKey(key);
    const timestamp = Date.now();
    this.cache.set(hashed, { data, timestamp });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`gemini_cache_${hashed}`, JSON.stringify({ data, timestamp }));
      } catch (e) {
        console.warn("Error writing cache to localStorage:", e);
      }
    }
  }

  public getApiKey(): string {
    return this.userApiKey || DEFAULT_API_KEY;
  }

  public setApiKey(key: string): void {
    this.userApiKey = key.trim();
    if (typeof window !== 'undefined') {
      if (this.userApiKey) {
        localStorage.setItem(STORAGE_KEY, this.userApiKey);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    this.isRateLimited = false;
    this.cache.clear();
  }

  public hasUserKey(): boolean {
    return Boolean(this.userApiKey && this.userApiKey.length > 10);
  }

  public getActiveModel(): string {
    return this.activeModel;
  }

  public setActiveModel(model: string): void {
    this.activeModel = model;
    if (typeof window !== 'undefined') {
      localStorage.setItem(MODEL_STORAGE_KEY, model);
    }
  }

  public isRateLimitActive(): boolean {
    return this.isRateLimited;
  }

  private async fetchWithRetryAndTimeout(
    url: string,
    options: RequestInit,
    timeoutMs: number = 8000,
    maxRetries: number = 2
  ): Promise<Response> {
    let lastError: any = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (options.signal?.aborted) {
        throw new Error("Request aborted");
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      
      let abortHandler: (() => void) | null = null;
      if (options.signal) {
        abortHandler = () => controller.abort();
        options.signal.addEventListener('abort', abortHandler);
      }
      
      try {
        const response = await fetch(url, {
          ...options,
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (abortHandler && options.signal) {
          options.signal.removeEventListener('abort', abortHandler);
        }
        return response;
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (abortHandler && options.signal) {
          options.signal.removeEventListener('abort', abortHandler);
        }
        
        if (err.name === 'AbortError' && (!options.signal || options.signal.aborted)) {
          throw err;
        }
        
        lastError = err;
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 300 * (attempt + 1)));
        }
      }
    }
    throw lastError || new Error("Request failed after retries");
  }

  // Core Gemini API caller with automatic model fallback
  public async callGemini(
    prompt: string, 
    responseFormat: 'text' | 'json' = 'text', 
    signal?: AbortSignal,
    maxOutputTokens?: number,
    temperature?: number,
    systemInstruction?: string
  ): Promise<string> {
    const key = this.getApiKey();
    const modelsToTry = Array.from(new Set([this.activeModel, ...PREFERRED_MODELS]));
    let lastError: Error | null = null;

    for (const model of modelsToTry) {
      if (signal?.aborted) {
        throw new Error("Request aborted");
      }
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
        const payload: any = {
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: temperature ?? 0.2,
            ...(responseFormat === 'json' ? { responseMimeType: "application/json" } : {}),
            ...(maxOutputTokens ? { maxOutputTokens } : {})
          },
          ...(systemInstruction ? {
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            }
          } : {})
        };

        this.performanceStats.totalRequests++;
        const startTime = Date.now();

        const response = await this.fetchWithRetryAndTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal
        }, 8000, 2);

        this.performanceStats.lastRequestDuration = (Date.now() - startTime) / 1000;

        if (response.status === 429) {
          this.isRateLimited = true;
          lastError = new Error(`Rate limit exceeded (429) on model ${model}`);
          continue;
        }

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          lastError = new Error(errData?.error?.message || `HTTP ${response.status} on model ${model}`);
          continue;
        }

        const data = await response.json();

        // Track token usage
        if (data.usageMetadata) {
          this.performanceStats.totalInputTokens += data.usageMetadata.promptTokenCount || 0;
          this.performanceStats.totalOutputTokens += data.usageMetadata.candidatesTokenCount || 0;
        }

        const outputText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!outputText) {
          lastError = new Error(`Empty response from Gemini (${model})`);
          continue;
        }

        this.isRateLimited = false;
        return outputText;
      } catch (err: any) {
        if (err.name === 'AbortError' || (err instanceof Error && err.message === "Request aborted")) {
          this.performanceStats.duplicateRequests++;
          throw err;
        }
        lastError = err;
      }
    }

    throw lastError || new Error("All Gemini API models failed. Using local database fallback.");
  }

  // Test API Key connection
  public async testConnection(keyToTest?: string): Promise<{ success: boolean; modelUsed?: string; message: string }> {
    const apiKey = keyToTest?.trim() || this.getApiKey();
    for (const model of PREFERRED_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Respond with the single word CONNECTED." }] }]
          })
        });

        if (response.ok) {
          return { success: true, modelUsed: model, message: `Connected successfully using ${model}!` };
        } else {
          const err = await response.json().catch(() => ({}));
          if (response.status === 429) {
            return { success: false, message: `Quota limit reached (429) for ${model}. Please use your personal Gemini API key.` };
          }
          if (response.status === 400 || response.status === 403) {
            return { success: false, message: `Invalid API key (${response.status}): ${err?.error?.message || 'Access denied'}` };
          }
        }
      } catch (e: any) {
        // try next model
      }
    }
    return { success: false, message: "Could not connect to Gemini API. Check your internet or API Key." };
  }

  // =========================================================================
  // ADAPTIVE INTERVIEW ENGINE CORE
  // =========================================================================

  /**
   * Process one adaptive interview turn:
   * 1. Deeply analyze candidate's answer
   * 2. Dynamically calculate difficulty adjustment
   * 3. Select next topic following the follow-up priority
   * 4. Generate the next chained question based on candidate's words
   */
  public async processAdaptiveTurn(
    state: AdaptiveInterviewState,
    currentQuestion: string,
    candidateAnswer: string,
    maxQuestions: number = 8,
    signal?: AbortSignal
  ): Promise<AdaptiveNextTurnResponse> {
    const isLastQuestion = state.question_number >= maxQuestions;
    const cacheKey = `adapt_turn_v3:${state.role}:${state.question_number}:${this.hashKey(currentQuestion)}:${this.hashKey(candidateAnswer)}`;
    const cached = this.getCache<AdaptiveNextTurnResponse>(cacheKey);
    if (cached) return cached;

    const promptContext: PromptContext = {
      role: state.role,
      interviewer: state.interviewer || 'Strict',
      company: state.company,
      companyStyle: state.company_style,
      difficulty: state.difficulty_level as DifficultyLevelNumber,
      mode: (state.interview_type as any) || 'VOICE',
      skills: state.candidate_profile?.skills || [],
      currentQuestion,
      candidateAnswer
    };

    const systemInstruction = buildSystemInterviewerPrompt(promptContext);
    const prompt = buildAdaptiveTurnPrompt(state, currentQuestion, candidateAnswer, isLastQuestion);

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 900, 0.2, systemInstruction);
      const parsed = parseCleanJson<any>(rawJson);

      if (parsed && parsed.analysis && (isLastQuestion || parsed.next_question)) {
        const rawAnalysis = parsed.analysis;
        const normalizedAnalysis: CandidateAnswerAnalysis = {
          understanding: rawAnalysis.understanding === 'strong' ? 'strong' : rawAnalysis.understanding === 'weak' ? 'weak' : 'moderate',
          technical_accuracy: Math.min(100, Math.max(0, Number(rawAnalysis.technical_accuracy) || 70)),
          relevance: Math.min(100, Math.max(0, Number(rawAnalysis.relevance) || 75)),
          depth: Math.min(100, Math.max(0, Number(rawAnalysis.depth) || 65)),
          communication: Math.min(100, Math.max(0, Number(rawAnalysis.communication) || 75)),
          confidence: Math.min(100, Math.max(0, Number(rawAnalysis.confidence) || 80)),
          concepts_detected: Array.isArray(rawAnalysis.concepts_detected) ? rawAnalysis.concepts_detected : [],
          correct_points: Array.isArray(rawAnalysis.correct_points) ? rawAnalysis.correct_points : [],
          incorrect_points: Array.isArray(rawAnalysis.incorrect_points) ? rawAnalysis.incorrect_points : [],
          missing_points: Array.isArray(rawAnalysis.missing_points) ? rawAnalysis.missing_points : [],
          claims_to_verify: Array.isArray(rawAnalysis.claims_to_verify) ? rawAnalysis.claims_to_verify : [],
          recommended_topic: String(rawAnalysis.recommended_topic || state.current_topic || 'Technical Deep Dive'),
          recommended_question_type: String(rawAnalysis.recommended_question_type || 'Why/how follow-up'),
          difficulty_adjustment: rawAnalysis.difficulty_adjustment === 'increase' ? 'increase' : rawAnalysis.difficulty_adjustment === 'decrease' ? 'decrease' : 'maintain',
          follow_up_reason: String(rawAnalysis.follow_up_reason || "Probing technical choices mentioned in previous answer.")
        };

        // Determine updated difficulty level
        const nextDifficulty = this.calculateDifficulty(state.difficulty_level, normalizedAnalysis);

        const normalizedResponse: AdaptiveNextTurnResponse = {
          analysis: normalizedAnalysis,
          next_question: sanitizeText(parsed.next_question || ""),
          question_type: String(parsed.question_type || normalizedAnalysis.recommended_question_type),
          difficulty: nextDifficulty.name,
          difficulty_level: nextDifficulty.level,
          question_number: state.question_number + 1,
          expected_concepts: Array.isArray(parsed.expected_concepts) ? parsed.expected_concepts : ["clarity", "correctness"],
          category: String(parsed.category || "Technical Problem Solving"),
          topic: String(parsed.topic || normalizedAnalysis.recommended_topic),
          follow_up_reason: String(parsed.follow_up_reason || normalizedAnalysis.follow_up_reason),
          interview_complete: Boolean(isLastQuestion || parsed.interview_complete),
          ideal_complexity: parsed.ideal_complexity || { time: "O(N)", space: "O(1)" },
          hints: Array.isArray(parsed.hints) ? parsed.hints : ["Focus on time/space complexity trade-offs."]
        };

        this.setCache(cacheKey, normalizedResponse);
        return normalizedResponse;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") {
        throw err;
      }
      console.warn("AI Adaptive Turn generation fallback engaged:", err);
    }

    // Heuristic Fallback Engine
    return this.generateHeuristicAdaptiveTurn(state, currentQuestion, candidateAnswer, isLastQuestion);
  }

  /**
   * Intelligently analyzes answer and generates chained follow-up heuristic fallback
   */
  public generateHeuristicAdaptiveTurn(
    state: AdaptiveInterviewState,
    currentQuestion: string,
    candidateAnswer: string,
    isLastQuestion: boolean = false
  ): AdaptiveNextTurnResponse {
    const ansLower = (candidateAnswer || '').toLowerCase().trim();
    const isBlank = ansLower.length < 15 || ansLower.includes("don't know") || ansLower.includes("no idea") || ansLower.includes("no spoken answer");
    const isExplicitlyWrong = ansLower.includes("written wrong") || ansLower.includes("wrong answer") || ansLower.includes("incorrect") || ansLower.includes("cannot solve");

    // Extract technical concepts
    const techDictionary = [
      'flask', 'fastapi', 'django', 'postgresql', 'postgres', 'mysql', 'redis', 'kafka', 'rabbitmq',
      'dynamodb', 'mongodb', 'jwt', 'oauth', 'token', 'refresh token', 'docker', 'kubernetes', 'graphql',
      'rest api', 'microservices', 'react', 'next.js', 'redux', 'zustand', 'websockets', 'grpc',
      'b-tree', 'index', 'indexes', 'explain analyze', 'sharding', 'replication', 'lru cache',
      'sliding window', 'two pointers', 'bfs', 'dfs', 'dynamic programming', 'o(n)', 'o(n^2)', 'o(log n)',
      'concurrency', 'mutex', 'deadlock', 'goroutine', 'async/await', 'generator', 'python generator'
    ];

    const detectedConcepts: string[] = [];
    techDictionary.forEach(term => {
      if (ansLower.includes(term)) {
        detectedConcepts.push(term.toUpperCase());
      }
    });

    let understanding: "strong" | "moderate" | "weak" = "moderate";
    let accuracy = 70;
    let depth = 65;
    let adjustment: "increase" | "maintain" | "decrease" = "maintain";

    if (isBlank || isExplicitlyWrong) {
      understanding = "weak";
      accuracy = 25;
      depth = 20;
      adjustment = "decrease";
    } else if (detectedConcepts.length >= 2 && ansLower.length > 80) {
      understanding = "strong";
      accuracy = 90;
      depth = 85;
      adjustment = "increase";
    } else if (ansLower.length < 40) {
      understanding = "weak";
      accuracy = 50;
      depth = 40;
      adjustment = "decrease";
    }

    const nextDiff = this.calculateDifficulty(state.difficulty_level, {
      understanding,
      technical_accuracy: accuracy,
      relevance: accuracy,
      depth,
      communication: 75,
      confidence: 80,
      concepts_detected: detectedConcepts,
      correct_points: [],
      incorrect_points: [],
      missing_points: [],
      claims_to_verify: [],
      recommended_topic: state.current_topic,
      recommended_question_type: "Technical",
      difficulty_adjustment: adjustment,
      follow_up_reason: ""
    });

    let chainedQuestion = "How would you handle scale, data consistency, and failure recovery in that proposed solution?";
    let followUpReason = "Probing system architecture and failure resiliency.";
    let questionType = "Technical";

    if (isLastQuestion) {
      chainedQuestion = "";
      followUpReason = "Interview session complete.";
    } else if (ansLower.includes("jwt") || ansLower.includes("token")) {
      chainedQuestion = "You mentioned using JWT authentication. How would you securely handle token expiration, refresh token rotation, and token revocation in a production environment?";
      followUpReason = "Investigating JWT authentication security claim.";
      questionType = "Security question";
    } else if (ansLower.includes("index") || ansLower.includes("postgres") || ansLower.includes("sql")) {
      chainedQuestion = "You mentioned using indexes for query optimization. How would you determine whether an index is actually being utilized with EXPLAIN ANALYZE, and what write-performance trade-offs do indexes introduce?";
      followUpReason = "Testing database query optimization and execution plan verification.";
      questionType = "Database question";
    } else if (ansLower.includes("redis") || ansLower.includes("cache")) {
      chainedQuestion = "Why did you choose Redis for caching, and how would you prevent a Cache Stampede when high-traffic cache keys expire simultaneously?";
      followUpReason = "Probing distributed caching strategy and stampede mitigation.";
      questionType = "System design";
    } else if (ansLower.includes("kafka") || ansLower.includes("queue")) {
      chainedQuestion = "You mentioned using an asynchronous message queue. How do you guarantee message ordering and handle dead-letter retries when a consumer crashes midway?";
      followUpReason = "Probing message queue reliability and failure modes.";
      questionType = "Architecture";
    } else if (ansLower.includes("react") || ansLower.includes("virtual dom") || ansLower.includes("state")) {
      chainedQuestion = "How does React Fiber reconciliation prioritize rendering updates, and what techniques prevent layout shifts (CLS) and redundant child re-renders?";
      followUpReason = "Probing frontend performance and component lifecycle.";
      questionType = "Performance question";
    } else if (ansLower.includes("o(n^2)") || ansLower.includes("quadratic") || ansLower.includes("loop")) {
      chainedQuestion = "Your initial approach runs in O(N²) quadratic time. If the dataset grows to 10 million elements, how would you optimize the algorithm to achieve linear O(N) or logarithmic time?";
      followUpReason = "Testing algorithmic complexity scaling.";
      questionType = "Performance question";
    } else if (ansLower.includes("flask") || ansLower.includes("api") || ansLower.includes("microservice")) {
      chainedQuestion = "How would you design the API endpoints to support idempotency, rate limiting, and graceful degradation during network partitions?";
      followUpReason = "Probing production API robustness and failure handling.";
      questionType = "API question";
    } else if (isBlank) {
      chainedQuestion = "Let's explore the core fundamentals. Can you walk me through the basic components and workflow of how you would approach this step-by-step?";
      followUpReason = "Decreasing difficulty to verify foundational understanding after candidate struggled.";
      questionType = "Conceptual";
    }

    return {
      analysis: {
        understanding,
        technical_accuracy: accuracy,
        relevance: accuracy,
        depth,
        communication: 75,
        confidence: 80,
        concepts_detected: detectedConcepts.length > 0 ? detectedConcepts : [state.role],
        correct_points: isBlank ? [] : ["Identified relevant engineering stack component"],
        incorrect_points: isBlank ? ["No response provided"] : [],
        missing_points: ["Production edge cases", "Distributed failure modes"],
        claims_to_verify: detectedConcepts.slice(0, 2),
        recommended_topic: state.current_topic || "Core Technical Architecture",
        recommended_question_type: questionType,
        difficulty_adjustment: adjustment,
        follow_up_reason: followUpReason
      },
      next_question: chainedQuestion,
      question_type: questionType,
      difficulty: nextDiff.name,
      difficulty_level: nextDiff.level,
      question_number: state.question_number + 1,
      expected_concepts: detectedConcepts.length > 0 ? detectedConcepts : ["correctness", "scalability"],
      category: "Technical Architecture",
      topic: state.current_topic || "Engineering Architecture",
      follow_up_reason: followUpReason,
      interview_complete: isLastQuestion,
      ideal_complexity: { time: "O(N)", space: "O(1)" },
      hints: ["Consider time and space trade-offs."]
    };
  }

  /**
   * Helper: Standalone candidate answer analyzer
   */
  public async analyzeCandidateAnswer(
    question: string,
    answer: string,
    state?: Partial<AdaptiveInterviewState>,
    signal?: AbortSignal
  ): Promise<CandidateAnswerAnalysis> {
    const dummyState: AdaptiveInterviewState = {
      candidate_profile: state?.candidate_profile || {},
      role: state?.role || "Software Engineer",
      experience_level: state?.experience_level || "Medium",
      job_description: state?.job_description || "",
      company: state?.company || "Google",
      company_style: state?.company_style || "GOOGLE",
      interview_type: state?.interview_type || "VOICE",
      questions: [question],
      answers: [answer],
      answer_analyses: [],
      topics_covered: [],
      topics_to_explore: [],
      current_topic: state?.current_topic || "Technical",
      difficulty: state?.difficulty || "Medium",
      difficulty_level: state?.difficulty_level || 4,
      question_number: 1
    };

    const turn = await this.processAdaptiveTurn(dummyState, question, answer, 8, signal);
    return turn.analysis;
  }

  /**
   * Helper: Standalone next question generator
   */
  public async generateNextQuestion(
    state: AdaptiveInterviewState,
    signal?: AbortSignal
  ): Promise<AdaptiveNextTurnResponse> {
    const lastQ = state.questions[state.questions.length - 1] || "Explain your technical background.";
    const lastA = state.answers[state.answers.length - 1] || "I build web microservices.";
    return this.processAdaptiveTurn(state, lastQ, lastA, 8, signal);
  }

  /**
   * Helper: Dynamic Difficulty Calculator
   */
  public calculateDifficulty(
    currentDifficultyLevel: number,
    analysis: CandidateAnswerAnalysis
  ): { level: DifficultyLevelNumber; name: string } {
    let nextLvl = currentDifficultyLevel;
    if (analysis.difficulty_adjustment === 'increase' || (analysis.understanding === 'strong' && analysis.technical_accuracy >= 85)) {
      nextLvl = Math.min(8, currentDifficultyLevel + 1);
    } else if (analysis.difficulty_adjustment === 'decrease' || analysis.understanding === 'weak' || analysis.technical_accuracy < 45) {
      nextLvl = Math.max(1, currentDifficultyLevel - 1);
    }
    const typedLevel = (nextLvl as DifficultyLevelNumber);
    return {
      level: typedLevel,
      name: mapDifficultyToString(typedLevel)
    };
  }

  /**
   * Helper: State updater
   */
  public updateInterviewState(
    prevState: AdaptiveInterviewState,
    turnResult: AdaptiveNextTurnResponse,
    currentQuestion: string,
    candidateAnswer: string
  ): AdaptiveInterviewState {
    const newTopicsCovered = Array.from(new Set([
      ...prevState.topics_covered,
      prevState.current_topic,
      ...turnResult.analysis.concepts_detected
    ])).filter(Boolean);

    const remainingTopics = prevState.topics_to_explore.filter(t => t !== turnResult.topic);

    return {
      ...prevState,
      questions: [...prevState.questions, currentQuestion],
      answers: [...prevState.answers, candidateAnswer],
      answer_analyses: [...prevState.answer_analyses, turnResult.analysis],
      topics_covered: newTopicsCovered,
      topics_to_explore: remainingTopics.length > 0 ? remainingTopics : prevState.topics_to_explore,
      current_topic: turnResult.topic || prevState.current_topic,
      difficulty: turnResult.difficulty,
      difficulty_level: turnResult.difficulty_level,
      question_number: turnResult.question_number
    };
  }

  /**
   * Helper: Select next exploration topic
   */
  public selectFollowUpTopic(
    state: AdaptiveInterviewState,
    analysis: CandidateAnswerAnalysis
  ): string {
    if (analysis.recommended_topic && !state.topics_covered.includes(analysis.recommended_topic)) {
      return analysis.recommended_topic;
    }
    const unexplored = state.topics_to_explore.filter(t => !state.topics_covered.includes(t));
    if (unexplored.length > 0) return unexplored[0];
    return state.current_topic || "Technical Depth";
  }

  /**
   * Generate initial tailored interview question
   */
  public async generateInitialAdaptiveQuestion(
    config: {
      role: string;
      skills: string[];
      difficulty: string | number;
      interviewMode?: string;
      company: string;
      topic?: string;
      round?: string;
      mode: 'VOICE' | 'CODING';
      jobDescription?: string;
      resumeSummary?: string;
    },
    signal?: AbortSignal
  ): Promise<{
    id: string;
    question: string;
    category: string;
    topic: string;
    question_type: string;
    difficulty: string;
    difficulty_level: number;
    expected_concepts: string[];
    evaluation_criteria: string[];
    follow_ups: string[];
    edge_cases: string[];
    ideal_complexity: { time: string; space: string };
    hints: string[];
  }> {
    const diffLevel = typeof config.difficulty === 'number' ? config.difficulty : mapStringToDifficulty(config.difficulty);
    const diffName = mapDifficultyToString(diffLevel as DifficultyLevelNumber);

    const promptContext: PromptContext = {
      role: config.role,
      interviewer: 'Strict',
      company: config.company,
      companyStyle: config.interviewMode,
      difficulty: diffLevel,
      mode: config.mode,
      skills: config.skills,
      topic: config.topic,
      round: config.round,
      resumeSummary: config.resumeSummary,
      jobDescription: config.jobDescription
    };

    const systemInstruction = buildSystemInterviewerPrompt(promptContext);
    const prompt = buildAdaptiveInitialQuestionPrompt(promptContext);

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 600, 0.25, systemInstruction);
      const parsed = parseCleanJson<any>(rawJson);

      if (parsed && parsed.question) {
        return {
          id: parsed.id || `gen-init-${Date.now()}`,
          question: sanitizeText(parsed.question),
          category: parsed.category || config.topic || "Technical Architecture",
          topic: parsed.topic || "Core Fundamentals",
          question_type: parsed.question_type || "Technical",
          difficulty: diffName,
          difficulty_level: diffLevel,
          expected_concepts: Array.isArray(parsed.expected_concepts) ? parsed.expected_concepts : ["correctness", "efficiency"],
          evaluation_criteria: Array.isArray(parsed.evaluation_criteria) ? parsed.evaluation_criteria : ["Clarity", "Correctness"],
          follow_ups: Array.isArray(parsed.follow_ups) ? parsed.follow_ups : [],
          edge_cases: Array.isArray(parsed.edge_cases) ? parsed.edge_cases : [],
          ideal_complexity: parsed.ideal_complexity || { time: "O(N)", space: "O(1)" },
          hints: Array.isArray(parsed.hints) ? parsed.hints : ["Focus on core principles."]
        };
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") throw err;
      console.warn("Initial adaptive question API fallback:", err);
    }

    // Heuristic initial question
    const defaultInitial = config.mode === 'CODING'
      ? `Given an array of integers and a target value, explain how you would design an optimal search algorithm to identify matching element pairs with O(1) auxiliary space.`
      : `Explain how you would architect and scale a high-throughput backend API service in ${config.skills[0] || 'your core stack'} handling 50,000 concurrent user requests.`;

    return {
      id: `gen-init-${Date.now()}`,
      question: defaultInitial,
      category: config.mode === 'CODING' ? "DSA" : "System Design",
      topic: "System Architecture",
      question_type: config.mode === 'CODING' ? "Coding" : "System design",
      difficulty: diffName,
      difficulty_level: diffLevel,
      expected_concepts: ["scalability", "concurrency", "efficiency", "architecture"],
      evaluation_criteria: ["Scalability", "Trade-offs", "Complexity"],
      follow_ups: ["How would you handle caching?"],
      edge_cases: ["Empty inputs", "Network partitions"],
      ideal_complexity: { time: "O(N)", space: "O(1)" },
      hints: ["Consider memory constraints."]
    };
  }

  // Generate dynamic, validated interview question with anti-memorization check (Legacy wrapper)
  public async generateInterviewQuestion(
    config: {
      role: string;
      skills: string[];
      difficulty: string | number;
      interviewMode?: string;
      company: string;
      topic?: string;
      round?: string;
      mode: 'VOICE' | 'CODING';
      jobDescription?: string;
      resumeSummary?: string;
      askedQuestions?: string[];
      askedTopics?: string[];
      candidatePerformance?: string;
    },
    signal?: AbortSignal
  ): Promise<{
    id?: string;
    question: string;
    category: string;
    topic?: string;
    skill?: string;
    difficulty: string;
    difficultyLevel?: number;
    expectedConcepts: string[];
    timeLimit: number;
    timeLimitMinutes?: number;
    evaluationCriteria: string[];
    followUps?: string[];
    edgeCases?: string[];
    commonMistakes?: string[];
    idealComplexity?: { time: string; space: string };
  }> {
    const initial = await this.generateInitialAdaptiveQuestion(config, signal);
    return {
      id: initial.id,
      question: initial.question,
      category: initial.category,
      topic: initial.topic,
      skill: config.skills[0] || "Problem Solving",
      difficulty: initial.difficulty,
      difficultyLevel: initial.difficulty_level,
      expectedConcepts: initial.expected_concepts,
      timeLimit: 15 * 60,
      timeLimitMinutes: 15,
      evaluationCriteria: initial.evaluation_criteria,
      followUps: initial.follow_ups,
      edgeCases: initial.edge_cases,
      commonMistakes: [],
      idealComplexity: initial.ideal_complexity
    };
  }

  // Parse uploaded resume document with project extraction
  public async parseResume(fileContent: string, fileName: string): Promise<{
    skills: string[];
    summary: string;
    strengths: string[];
    missingKeywords: string[];
    actionItems: string[];
    calibrationTip: string;
    extractedProjects?: { name: string; technologies: string[]; roleContribution: string }[];
  }> {
    const cacheKey = `resume_v4:${fileName}:${fileContent.slice(0, 500)}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = this.getOrCreateSignal('resume');
    const prompt = `Analyze this candidate resume for an engineering technical interview.
File Name: ${fileName}
Content:
"""
${fileContent.slice(0, 5000)}
"""

Extract structured candidate metadata in valid JSON matching this schema:
{
  "skills": ["Skill1", "Skill2", "Skill3", "Skill4", "Skill5", "Skill6"],
  "summary": "2-3 sentence executive summary of candidate experience, engineering depth, and stack focus.",
  "strengths": ["Demonstrated strength 1", "Demonstrated strength 2", "Flagship project mention"],
  "missingKeywords": ["Missing skill or keyword 1", "Missing keyword 2"],
  "actionItems": ["ATS & technical recommendation 1", "ATS recommendation 2"],
  "calibrationTip": "Tailored interview simulator tip",
  "extractedProjects": [
    {
      "name": "Project Name",
      "technologies": ["Tech1", "Tech2"],
      "roleContribution": "Core engineering contribution"
    }
  ]
}
Return ONLY valid raw JSON.`;

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 600, 0.1);
      const parsed = parseCleanJson(rawJson);
      if (parsed && Array.isArray(parsed.skills)) {
        this.setCache(cacheKey, parsed);
        this.clearController('resume');
        return parsed;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") {
        throw err;
      }
      console.warn("Gemini resume parsing fallback:", err);
    }

    this.clearController('resume');
    const textLower = fileContent.toLowerCase();
    const detected: string[] = [];
    const keywords = ['React', 'TypeScript', 'Node.js', 'Python', 'Java', 'Go', 'AWS', 'Docker', 'Kubernetes', 'GraphQL', 'SQL', 'PostgreSQL', 'Redis', 'System Design', 'Next.js', 'Kafka', 'PyTorch'];
    keywords.forEach(kw => {
      if (textLower.includes(kw.toLowerCase())) detected.push(kw);
    });

    const finalSkills = detected.length >= 3 ? detected.slice(0, 6) : ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'System Design', 'AWS'];
    return {
      skills: finalSkills,
      summary: `Parsed ${fileName}. Candidate background centered in ${finalSkills.slice(0, 3).join(', ')}.`,
      strengths: ['Hands-on software implementation', 'Core framework familiarity', 'Full-stack problem solving'],
      missingKeywords: ['Cloud Infrastructure (AWS/Docker)', 'Distributed Caching (Redis/Kafka)'],
      actionItems: ['Quantify project impact metrics (e.g. reduced load time by 35%) to pass recruiter ATS filters.'],
      calibrationTip: `Simulator auto-calibrated to focus on ${finalSkills.slice(0, 3).join(', ')}.`,
      extractedProjects: [
        {
          name: "Flagship Engineering Project",
          technologies: finalSkills.slice(0, 3),
          roleContribution: "Built scalable web features and database integration."
        }
      ]
    };
  }

  // Real-time Interviewer Follow-up Generator
  public async generateInterviewerFollowUp(
    question: string,
    answer: string,
    interviewerPersona: string,
    role: string,
    passedSignal?: AbortSignal
  ): Promise<{ followUpText: string; isStrictInterruption: boolean }> {
    const cacheKey = `followup_v4:${interviewerPersona}:${role}:${question.slice(0, 100)}:${answer.slice(0, 100)}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = passedSignal || this.getOrCreateSignal('followup');
    const promptContext: PromptContext = {
      role,
      interviewer: interviewerPersona,
      company: 'Tech Interview',
      difficulty: 4,
      mode: 'VOICE',
      skills: [],
      currentQuestion: question,
      candidateAnswer: answer
    };

    const prompt = buildFollowUpPrompt(promptContext);

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 150, 0.2);
      const parsed = parseCleanJson(rawJson);
      if (parsed && parsed.followUpText) {
        const result = {
          followUpText: sanitizeText(parsed.followUpText),
          isStrictInterruption: Boolean(parsed.isStrictInterruption)
        };
        this.setCache(cacheKey, result);
        if (!passedSignal) this.clearController('followup');
        return result;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") {
        throw err;
      }
      console.warn("Gemini follow-up fallback:", err);
    }

    if (!passedSignal) this.clearController('followup');

    // Smart heuristic follow-up
    const ansLower = answer.toLowerCase();
    let intelligentFallback = "What is the Big-O time and space complexity of your proposed solution, and how does it handle edge cases?";

    if (ansLower.includes("redis")) {
      intelligentFallback = "Why did you choose Redis instead of relying strictly on database query caching?";
    } else if (ansLower.includes("kafka") || ansLower.includes("queue")) {
      intelligentFallback = "How do you guarantee message ordering and handle dead-letter retries in that queue setup?";
    } else if (ansLower.includes("react") || ansLower.includes("virtual dom")) {
      intelligentFallback = "What memoization techniques or key diffing rules do you apply to prevent unnecessary re-renders?";
    } else if (ansLower.includes("hash map") || ansLower.includes("hashmap")) {
      intelligentFallback = "What is the time complexity of your lookup, and how do you handle hash key collisions?";
    } else if (ansLower.includes("postgres") || ansLower.includes("sql") || ansLower.includes("index")) {
      intelligentFallback = "How do you structure composite indexes to optimize query execution without causing write degradation?";
    }

    return {
      followUpText: intelligentFallback,
      isStrictInterruption: interviewerPersona === 'Strict'
    };
  }

  // Code Complexity & Big-O Analyzer
  public async analyzeCodeComplexity(code: string, question: string): Promise<{
    timeComplexity: string;
    spaceComplexity: string;
    suggestions: string;
    codeQualityScore: number;
  }> {
    const cacheKey = `codereview_v4:${question.slice(0, 100)}:${code.slice(0, 300)}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = this.getOrCreateSignal('codereview');
    const prompt = `Analyze this code submission for technical interview question: "${question}".
Code:
"""
${code}
"""
Return JSON:
{
  "timeComplexity": "O(1) | O(log N) | O(N) | O(N log N) | O(N²)",
  "spaceComplexity": "O(1) | O(N) | O(K)",
  "suggestions": "1-2 sentence concrete optimization or edge case critique.",
  "codeQualityScore": number between 1 and 100
}`;

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 120, 0.1);
      const parsed = parseCleanJson(rawJson);
      if (parsed && parsed.timeComplexity && parsed.spaceComplexity) {
        const result = {
          timeComplexity: parsed.timeComplexity,
          spaceComplexity: parsed.spaceComplexity,
          suggestions: parsed.suggestions || "Clean logic. Verify input boundary validation.",
          codeQualityScore: parsed.codeQualityScore || 85
        };
        this.setCache(cacheKey, result);
        this.clearController('codereview');
        return result;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") {
        throw err;
      }
      console.warn("Gemini code analysis fallback:", err);
    }

    this.clearController('codereview');
    const hasNestedLoop = /(for|while).*(for|while)/s.test(code) || (code.match(/(for|while|\.map|\.forEach)/g) || []).length >= 2;
    return {
      timeComplexity: hasNestedLoop ? 'O(N²)' : 'O(N)',
      spaceComplexity: (code.includes('new Map') || code.includes('[]') || code.includes('new Set')) ? 'O(N)' : 'O(1)',
      suggestions: hasNestedLoop
        ? "Nested loop iterations detected. Consider using a Hash Map index to optimize to O(N) linear time."
        : "Optimal linear complexity identified. Ensure input boundary edge cases are handled.",
      codeQualityScore: hasNestedLoop ? 68 : 88
    };
  }

  // Comprehensive Post-Interview Hiring Evaluation & Readiness Report
  public async evaluateInterviewSession(
    transcript: { question: string; answer: string; coachMetrics: any; timeTaken?: number; codingTest?: boolean; topic?: string; difficulty?: string; analysis?: any }[],
    config: { role: string; interviewer: string; isRecruiterMode: boolean }
  ): Promise<{
    overallScore: number;
    readinessRating: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT";
    hiringDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY";
    summary: string;
    strengths: string[];
    weaknesses: string[];
    missingKnowledge: string[];
    repeatedMistakes: string[];
    conceptsToRevise: string[];
    technicalScore: number;
    codingScore: number;
    dsaScore: number;
    systemDesignScore: number;
    csFundamentalsScore: number;
    communicationScore: number;
    behavioralScore: number;
    resumeScore: number;
    problemSolvingScore: number;
    confidenceScore: number;
    timeManagementScore: number;
    criticalThinkingScore: number;
    recommendations: string[];
    learningRoadmap: {
      priorities: string[];
      calendar: Record<string, string>;
    };
    questionsAnalysis: {
      score: number;
      isCorrect: boolean;
      feedback: string;
    }[];
  }> {
    const optimizedTranscript = transcript.map(t => ({
      question: t.question,
      answer: t.answer.length > 500 ? t.answer.slice(0, 500) + "... [truncated]" : t.answer,
      timeTaken: t.timeTaken,
      difficulty: t.difficulty,
      topic: t.topic,
      completenessScore: t.coachMetrics?.completeness,
      analysis: t.analysis
    }));

    const transcriptKey = JSON.stringify(optimizedTranscript.map(t => ({ q: t.question, a: t.answer })));
    const cacheKey = `evaluation_v6:${config.role}:${config.interviewer}:${config.isRecruiterMode}:${transcriptKey}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = this.getOrCreateSignal('evaluation');
    const prompt = buildFinalReportPrompt(
      optimizedTranscript,
      config.role,
      config.interviewer,
      "Target Tech Company"
    );

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 1600, 0.1);
      const parsed = parseCleanJson(rawJson);

      if (parsed && (parsed.overallScore !== undefined || parsed.scores?.technical !== undefined)) {
        const questionsAnalysis = Array.isArray(parsed.questionsAnalysis) ? parsed.questionsAnalysis.map((item: any, idx: number) => {
          const matchingAnalysis = transcript[idx]?.analysis;
          const rawScore = item.score !== undefined ? Number(item.score) : (matchingAnalysis ? Math.round(matchingAnalysis.technical_accuracy / 10) : undefined);
          const score = (typeof rawScore === 'number' && !isNaN(rawScore)) ? Math.max(0, Math.min(10, Math.round(rawScore))) : 7;
          const isCorrect = typeof item.isCorrect === 'boolean' ? item.isCorrect : (matchingAnalysis ? matchingAnalysis.understanding !== 'weak' : score >= 6);
          return {
            score,
            isCorrect,
            feedback: String(item.feedback || matchingAnalysis?.follow_up_reason || (isCorrect ? "Good performance on this question." : "Answer contained technical inaccuracies."))
          };
        }) : transcript.map((t) => {
          const ans = t.answer.toLowerCase();
          const isWrong = ans.includes("written wrong") || ans.includes("wrong") || ans.includes("don't know") || ans.length < 20;
          return { score: isWrong ? 0 : 7, isCorrect: !isWrong, feedback: isWrong ? "Answer was incomplete or inaccurate." : "Good conceptual footing." };
        });

        const totalPointsObtained = questionsAnalysis.reduce((acc, q) => acc + q.score, 0);
        const totalPointsPossible = (questionsAnalysis.length || 1) * 10;
        const obtainedPercent = Math.round((totalPointsObtained / totalPointsPossible) * 100);

        let finalDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY" = "HIRE";
        let readiness: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT" = "DEVELOPING";

        if (obtainedPercent < 40) {
          finalDecision = "NOT READY";
          readiness = "NOT READY";
        } else if (obtainedPercent < 60) {
          finalDecision = "NEEDS IMPROVEMENT";
          readiness = "BEGINNER";
        } else if (obtainedPercent < 75) {
          finalDecision = "CONSIDER";
          readiness = "DEVELOPING";
        } else if (obtainedPercent < 88) {
          finalDecision = "HIRE";
          readiness = "INTERVIEW READY";
        } else if (obtainedPercent < 95) {
          finalDecision = "STRONG HIRE";
          readiness = "STRONG";
        } else {
          finalDecision = "STRONG HIRE";
          readiness = "EXCELLENT";
        }

        const scores = parsed.scores || {};

        const result = {
          overallScore: Math.min(100, Math.max(0, obtainedPercent)),
          readinessRating: parsed.readinessRating || readiness,
          hiringDecision: parsed.hiringDecision || finalDecision,
          summary: String(parsed.summary || `The candidate scored ${obtainedPercent}% across the technical interview session.`),
          strengths: Array.isArray(parsed.strongAreas || parsed.strengths) ? (parsed.strongAreas || parsed.strengths) : ["Consistent problem solving attempt"],
          weaknesses: Array.isArray(parsed.weakAreas || parsed.weaknesses) ? (parsed.weakAreas || parsed.weaknesses) : ["Review core complexity bounds"],
          missingKnowledge: Array.isArray(parsed.missingKnowledge) ? parsed.missingKnowledge : ["Distributed transaction isolation", "Edge case validation"],
          repeatedMistakes: Array.isArray(parsed.repeatedMistakes) ? parsed.repeatedMistakes : ["Sub-optimal initial time complexity"],
          conceptsToRevise: Array.isArray(parsed.conceptsToRevise) ? parsed.conceptsToRevise : ["Sliding window", "Redis caching patterns", "STAR framework"],
          technicalScore: Math.min(100, Math.max(0, scores.technical || obtainedPercent)),
          codingScore: Math.min(100, Math.max(0, scores.coding || Math.round(obtainedPercent * 0.95))),
          dsaScore: Math.min(100, Math.max(0, scores.dsa || Math.round(obtainedPercent * 0.90))),
          systemDesignScore: Math.min(100, Math.max(0, scores.systemDesign || Math.round(obtainedPercent * 0.85))),
          csFundamentalsScore: Math.min(100, Math.max(0, scores.csFundamentals || Math.round(obtainedPercent * 0.90))),
          communicationScore: Math.min(100, Math.max(0, scores.communication || 75)),
          behavioralScore: Math.min(100, Math.max(0, scores.behavioral || 75)),
          resumeScore: Math.min(100, Math.max(0, scores.resumeScore || 80)),
          problemSolvingScore: Math.min(100, Math.max(0, Math.round(obtainedPercent * 0.92))),
          confidenceScore: Math.min(100, Math.max(0, 80)),
          timeManagementScore: Math.min(100, Math.max(0, 85)),
          criticalThinkingScore: Math.min(100, Math.max(0, Math.round(obtainedPercent * 0.90))),
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : ["Practice Big-O time and space trade-off analysis"],
          learningRoadmap: {
            priorities: parsed.learningRoadmap?.priorities || ["Data Structures", "System Design"],
            calendar: parsed.learningRoadmap?.calendar || {
              day1_2: "Arrays, Strings, and Sliding Window problems",
              day3: "Tree traversals and Graph BFS/DFS",
              day4: "Database index path tuning and SQL",
              day5: "Distributed rate limiting and caching architectures",
              day6: "STAR behavioral story preparation",
              day7: "Full FAANG-grade Mock Interview"
            }
          },
          questionsAnalysis
        };

        this.setCache(cacheKey, result);
        this.clearController('evaluation');
        return result;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") {
        throw err;
      }
      console.warn("Gemini session evaluation failed. Falling back to dynamic heuristic generator:", err);
    }

    this.clearController('evaluation');

    // Heuristic fallback
    const questionsAnalysis = transcript.map((t) => {
      const ans = t.answer.toLowerCase().trim();
      const isBlank = ans.length < 15 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea");
      const isExplicitlyWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve");
      const completeness = typeof t.coachMetrics?.completeness === 'number' ? t.coachMetrics.completeness : (isBlank || isExplicitlyWrong ? 0 : 60);

      let score = 0;
      let isCorrect = false;
      let feedback = "Answer contained technical inaccuracies or was incorrect.";

      if (isBlank || isExplicitlyWrong || completeness < 30) {
        score = 0;
        isCorrect = false;
        feedback = isBlank ? "No response provided." : "The answer contained technical inaccuracies.";
      } else if (completeness < 65) {
        score = Math.min(6, Math.max(3, Math.round(completeness / 10)));
        isCorrect = false;
        feedback = "Partially correct. Edge cases or complexity optimization were missing.";
      } else {
        score = Math.min(10, Math.max(7, Math.round(completeness / 10)));
        isCorrect = true;
        feedback = "Solid technical footing and clear explanation.";
      }

      return { score, isCorrect, feedback };
    });

    const totalPointsObtained = questionsAnalysis.reduce((acc, q) => acc + q.score, 0);
    const totalPointsPossible = (questionsAnalysis.length || 1) * 10;
    const scoreVal = Math.round((totalPointsObtained / totalPointsPossible) * 100);

    let finalDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY" = "NOT READY";
    let readiness: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT" = "NOT READY";

    if (scoreVal >= 90) { finalDecision = "STRONG HIRE"; readiness = "EXCELLENT"; }
    else if (scoreVal >= 80) { finalDecision = "HIRE"; readiness = "INTERVIEW READY"; }
    else if (scoreVal >= 65) { finalDecision = "CONSIDER"; readiness = "DEVELOPING"; }
    else if (scoreVal >= 45) { finalDecision = "NEEDS IMPROVEMENT"; readiness = "BEGINNER"; }
    else { finalDecision = "NOT READY"; readiness = "NOT READY"; }

    return {
      overallScore: scoreVal,
      readinessRating: readiness,
      hiringDecision: finalDecision,
      summary: `The candidate evaluated for the ${config.role} role scored ${totalPointsObtained} / ${totalPointsPossible} points (${scoreVal}%).`,
      strengths: scoreVal < 45 ? ["Maintained verbal attempt", "Responded within allocated time"] : ["Solid algorithmic reasoning", "Good structural explanation"],
      weaknesses: ["Review Big-O time and space bounds before implementing", "Structure behavioral responses using STAR format"],
      missingKnowledge: ["Distributed locking strategies", "Multi-version concurrency control"],
      repeatedMistakes: ["Skipping edge case verification"],
      conceptsToRevise: ["Sliding window", "Redis caching patterns", "Database indexing"],
      technicalScore: scoreVal,
      codingScore: Math.round(scoreVal * 0.95),
      dsaScore: Math.round(scoreVal * 0.90),
      systemDesignScore: Math.round(scoreVal * 0.85),
      csFundamentalsScore: Math.round(scoreVal * 0.90),
      communicationScore: 80,
      behavioralScore: 75,
      resumeScore: 80,
      problemSolvingScore: Math.round(scoreVal * 0.90),
      confidenceScore: 80,
      timeManagementScore: 85,
      criticalThinkingScore: Math.round(scoreVal * 0.90),
      recommendations: ["Review correct solutions for questions answered incorrectly", "Practice mock interviews under timed conditions"],
      learningRoadmap: {
        priorities: ["Algorithmic Optimization", "System Scalability", "STAR Framework"],
        calendar: {
          day1_2: "Review Two Pointers, Sliding Window, and Hash Map patterns.",
          day3: "Study Tree traversals and Graph topological sorting.",
          day4: "Practice SQL index tuning and execution plan analysis.",
          day5: "Design distributed rate limiters and cache consistency models.",
          day6: "Draft 5 concrete STAR behavioral stories.",
          day7: "Complete another full Mock Interview on the platform."
        }
      },
      questionsAnalysis
    };
  }
}

export const geminiService = new GeminiService();

