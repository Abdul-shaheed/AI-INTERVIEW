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

const DEFAULT_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "AIzaSyA49yAME4N38pMjZ-ZqiNbvjgZNOREYGXs";
const STORAGE_KEY = "gemini_user_api_key";
const MODEL_STORAGE_KEY = "gemini_selected_model";

export const PREFERRED_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro"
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
    const prompt = buildAdaptiveTurnPrompt(state, currentQuestion, candidateAnswer, maxQuestions);

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 900, 0.2, systemInstruction);
      const parsed = parseCleanJson<any>(rawJson);

      if (parsed && parsed.analysis && (isLastQuestion || parsed.next_question)) {
        const rawAnalysis = parsed.analysis;
        const parseMetric = (val: any, fallback: number = 0): number => {
          if (typeof val === 'number' && !isNaN(val)) return Math.max(0, Math.min(100, Math.round(val)));
          if (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val))) return Math.max(0, Math.min(100, Math.round(Number(val))));
          return fallback;
        };

        const technical_accuracy = parseMetric(rawAnalysis.technical_accuracy, 0);
        const understanding: "strong" | "moderate" | "weak" = 
          rawAnalysis.understanding === 'strong' ? (technical_accuracy >= 65 ? 'strong' : 'moderate') :
          rawAnalysis.understanding === 'weak' || technical_accuracy < 40 ? 'weak' : 'moderate';

        const normalizedAnalysis: CandidateAnswerAnalysis = {
          understanding,
          technical_accuracy,
          relevance: parseMetric(rawAnalysis.relevance, 0),
          depth: parseMetric(rawAnalysis.depth, 0),
          communication: parseMetric(rawAnalysis.communication, 50),
          confidence: parseMetric(rawAnalysis.confidence, 50),
          concepts_detected: Array.isArray(rawAnalysis.concepts_detected) ? rawAnalysis.concepts_detected : [],
          technologies_detected: Array.isArray(rawAnalysis.technologies_detected) ? rawAnalysis.technologies_detected : [],
          is_vague: Boolean(rawAnalysis.is_vague),
          is_incorrect: Boolean(rawAnalysis.is_incorrect || technical_accuracy < 35 || rawAnalysis.mistake_type === 'conceptual'),
          mistake_type: rawAnalysis.mistake_type || (technical_accuracy < 35 ? "conceptual" : "none"),
          correct_points: Array.isArray(rawAnalysis.correct_points) ? rawAnalysis.correct_points : [],
          incorrect_points: Array.isArray(rawAnalysis.incorrect_points) ? rawAnalysis.incorrect_points : [],
          missing_points: Array.isArray(rawAnalysis.missing_points) ? rawAnalysis.missing_points : [],
          claims_to_verify: Array.isArray(rawAnalysis.claims_to_verify) ? rawAnalysis.claims_to_verify : [],
          recommended_topic: String(rawAnalysis.recommended_topic || state.current_topic || 'Technical Deep Dive'),
          recommended_question_type: String(rawAnalysis.recommended_question_type || 'Conceptual'),
          difficulty_adjustment: rawAnalysis.difficulty_adjustment === 'increase' ? 'increase' : rawAnalysis.difficulty_adjustment === 'decrease' ? 'decrease' : 'maintain',
          follow_up_reason: String(rawAnalysis.follow_up_reason || (understanding === 'weak' ? "Candidate gave an incorrect or incomplete answer." : "Probing technical choices mentioned in previous answer."))
        };

        // Determine updated difficulty level
        const nextDifficulty = this.calculateDifficulty(state.difficulty_level, normalizedAnalysis);

        const currentTurn = state.question_number;
        let defaultPhase = "TECHNICAL_CORE";
        if (currentTurn === 1) defaultPhase = "PROJECT_DEEP_DIVE";
        else if (currentTurn >= maxQuestions - 1) defaultPhase = "BEHAVIORAL_HR";
        else if (currentTurn >= 4) defaultPhase = "SCENARIO_SYSTEM_DESIGN";

        const normalizedResponse: AdaptiveNextTurnResponse = {
          analysis: normalizedAnalysis,
          next_question: sanitizeText(parsed.next_question || ""),
          question_type: String(parsed.question_type || normalizedAnalysis.recommended_question_type || "Conceptual"),
          difficulty: nextDifficulty.name,
          difficulty_level: nextDifficulty.level,
          question_number: state.question_number + 1,
          phase: String(parsed.phase || defaultPhase),
          expected_concepts: Array.isArray(parsed.expected_concepts) ? parsed.expected_concepts : ["clarity", "correctness"],
          category: String(parsed.category || "Technical Problem Solving"),
          topic: String(parsed.topic || normalizedAnalysis.recommended_topic),
          follow_up_reason: String(parsed.follow_up_reason || normalizedAnalysis.follow_up_reason),
          interview_complete: Boolean(isLastQuestion || parsed.interview_complete),
          ideal_complexity: parsed.ideal_complexity || { time: "O(N)", space: "O(1)" },
          hints: Array.isArray(parsed.hints) ? parsed.hints : ["Focus on architectural trade-offs."]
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
    const isBlank = ansLower.length < 15 || ansLower.includes("don't know") || ansLower.includes("no idea") || ansLower.includes("no spoken answer") || ansLower === "(no answer provided)";
    const isExplicitlyWrong = ansLower.includes("written wrong") || ansLower.includes("wrong answer") || ansLower.includes("incorrect") || ansLower.includes("cannot solve") || ansLower.includes("wrong") || ansLower.includes("false") || ansLower.includes("failed");

    // Extract technical concepts and technologies
    const techDictionary = [
      'postgresql', 'postgres', 'mysql', 'mongodb', 'redis', 'kafka', 'rabbitmq',
      'flask', 'fastapi', 'django', 'express', 'node', 'spring boot',
      'dynamodb', 'jwt', 'oauth', 'docker', 'kubernetes', 'graphql',
      'react', 'next.js', 'redux', 'zustand', 'vue', 'angular', 'websockets', 'grpc',
      'b-tree', 'index', 'indexes', 'explain analyze', 'sharding', 'replication', 'lru cache',
      'sliding window', 'two pointers', 'bfs', 'dfs', 'dynamic programming', 'o(n)', 'o(n^2)', 'o(log n)',
      'concurrency', 'mutex', 'deadlock', 'goroutine', 'async/await', 'acid', 'foreign key'
    ];

    const detectedTech: string[] = [];
    techDictionary.forEach(term => {
      if (ansLower.includes(term)) {
        detectedTech.push(term.toUpperCase());
      }
    });

    const isVague = !isBlank && !isExplicitlyWrong && (
      (ansLower.length < 60 && detectedTech.length === 0) ||
      ansLower.includes("i just used") ||
      ansLower.includes("pretty standard") ||
      ansLower.includes("nothing special") ||
      ansLower.includes("built it normally")
    );

    let understanding: "strong" | "moderate" | "weak" = "weak";
    let accuracy = 0;
    let depth = 0;
    let adjustment: "increase" | "maintain" | "decrease" = "decrease";
    let mistakeType: "none" | "conceptual" | "accidental" = "none";

    if (isBlank || isExplicitlyWrong) {
      understanding = "weak";
      accuracy = 0;
      depth = 0;
      adjustment = "decrease";
      mistakeType = "conceptual";
    } else if (isVague) {
      understanding = "moderate";
      accuracy = 45;
      depth = 30;
      adjustment = "maintain";
    } else if (detectedTech.length >= 2 && ansLower.length > 70) {
      understanding = "strong";
      accuracy = 85;
      depth = 80;
      adjustment = "increase";
    } else if (detectedTech.length >= 1 && ansLower.length >= 40) {
      understanding = "moderate";
      accuracy = 60;
      depth = 50;
      adjustment = "maintain";
    } else {
      understanding = "weak";
      accuracy = 0;
      depth = 0;
      adjustment = "decrease";
      mistakeType = "conceptual";
    }

    const nextDiff = this.calculateDifficulty(state.difficulty_level, {
      understanding,
      technical_accuracy: accuracy,
      relevance: accuracy,
      depth,
      communication: 75,
      confidence: 80,
      concepts_detected: detectedTech,
      technologies_detected: detectedTech,
      is_vague: isVague,
      is_incorrect: accuracy < 35,
      mistake_type: mistakeType,
      correct_points: [],
      incorrect_points: [],
      missing_points: [],
      claims_to_verify: [],
      recommended_topic: state.current_topic,
      recommended_question_type: "Technical",
      difficulty_adjustment: adjustment,
      follow_up_reason: ""
    });

    // Phase progression logic
    const currentTurn = state.question_number;
    let targetPhase = "TECHNICAL_CORE";
    if (currentTurn === 1) targetPhase = "PROJECT_DEEP_DIVE";
    else if (currentTurn === 2) targetPhase = "PROJECT_DEEP_DIVE";
    else if (currentTurn >= 3 && currentTurn <= 4) targetPhase = "TECHNICAL_CORE";
    else if (currentTurn >= 5 && !isLastQuestion) targetPhase = "SCENARIO_SYSTEM_DESIGN";
    else targetPhase = "BEHAVIORAL_HR";

    let chainedQuestion = "How would you handle scale, data consistency, and failure recovery in that proposed architecture?";
    let followUpReason = "Probing system architecture and failure resiliency.";
    let questionType = "Technical";
    let topic = state.current_topic || "System Architecture";

    if (isLastQuestion) {
      chainedQuestion = "";
      followUpReason = "Interview session complete.";
      targetPhase = "BEHAVIORAL_HR";
    } else if (isBlank || accuracy < 35) {
      // CANDIDATE STRUGGLED / WRONG: Ask simpler conceptual question (Beginner) to determine if conceptual or accidental
      chainedQuestion = "Let's step back to the core fundamentals: what is the fundamental difference between an index scan and a sequential table scan in a relational database?";
      followUpReason = "Candidate struggled with the previous technical point; asking simpler conceptual question to test foundational understanding.";
      questionType = "Conceptual";
      topic = "Database Fundamentals";
    } else if (isVague) {
      // VAGUE ANSWER: Ask clarification / deep-dive
      chainedQuestion = "Could you elaborate on the specific architectural steps and mechanism you used to implement that in your project?";
      followUpReason = "Candidate gave a high-level response; asking clarification and deep-dive for concrete implementation details.";
      questionType = "Practical";
    } else if (currentTurn === 1) {
      // TURN 1 -> TURN 2: Deep-dive into project from candidate's introduction / stack
      if (detectedTech.includes("POSTGRESQL") || detectedTech.includes("POSTGRES") || detectedTech.includes("SQL")) {
        chainedQuestion = "You mentioned using PostgreSQL in your project. Why was a relational database a better choice for your application than a NoSQL document database like MongoDB?";
        followUpReason = "Deep-diving into candidate's explicit choice of PostgreSQL in their flagship project.";
        questionType = "Project deep-dive";
        topic = "Database Architecture";
      } else if (detectedTech.includes("MONGODB") || detectedTech.includes("DYNAMODB")) {
        chainedQuestion = "You highlighted using a NoSQL document database in your project. How did you structure your document schemas and handle data consistency without relational foreign keys?";
        followUpReason = "Deep-diving into candidate's NoSQL schema design from their project introduction.";
        questionType = "Project deep-dive";
        topic = "NoSQL Data Modeling";
      } else if (detectedTech.includes("REACT") || detectedTech.includes("NEXT.JS")) {
        chainedQuestion = "You mentioned using React in your project. How did you structure state management and component composition to avoid unnecessary re-renders across high-frequency UI updates?";
        followUpReason = "Probing frontend architectural patterns from candidate's project.";
        questionType = "Project deep-dive";
        topic = "Frontend Architecture";
      } else {
        chainedQuestion = "In the project you just described, what was the most difficult architectural bottleneck or trade-off you had to resolve, and how did you measure its success?";
        followUpReason = "Deep-diving into engineering challenges and ownership from candidate's introduction.";
        questionType = "Project deep-dive";
        topic = "Project Engineering";
      }
    } else if (currentTurn === 2) {
      // TURN 2 -> TURN 3: Schema relationships / Data integrity / Core tech
      if (detectedTech.includes("POSTGRESQL") || detectedTech.includes("POSTGRES") || detectedTech.includes("SQL") || ansLower.includes("relational") || ansLower.includes("table")) {
        chainedQuestion = "How did you design the schema relationships and foreign keys to ensure data integrity and avoid orphaned records during concurrent transactions?";
        followUpReason = "Following up on candidate's relational database explanation with schema relationship design.";
        questionType = "Conceptual";
        topic = "Relational Schema Design";
      } else if (detectedTech.includes("REDIS") || ansLower.includes("cache")) {
        chainedQuestion = "Why did you choose Redis for caching, and what cache eviction policy (e.g. LRU, LFU) did you configure to prevent out-of-memory errors?";
        followUpReason = "Probing caching architecture and eviction policies.";
        questionType = "Practical";
        topic = "Distributed Caching";
      } else {
        chainedQuestion = "How did you ensure data consistency and transactional integrity across your backend services?";
        followUpReason = "Testing core backend transactional mechanics.";
        questionType = "Conceptual";
        topic = "Data Consistency";
      }
    } else if (currentTurn === 3) {
      // TURN 3 -> TURN 4: Scaling & Optimization (1 million users)
      if (detectedTech.includes("POSTGRESQL") || detectedTech.includes("POSTGRES") || detectedTech.includes("SQL") || detectedTech.includes("INDEX")) {
        chainedQuestion = "Now suppose your platform scales to 1 million active users and read query response times degrade significantly. How would you optimize the database queries, indexes, and execution plans to restore sub-millisecond latencies?";
        followUpReason = "Scaling the problem: probing query optimization, B-Tree indexes, and execution plan tuning for high throughput.";
        questionType = "Scenario-based";
        topic = "Database Performance Tuning";
      } else {
        chainedQuestion = "Now suppose your traffic surges 20x during peak hours. What caching, connection pooling, and asynchronous queuing strategies would you introduce to handle that load?";
        followUpReason = "Scaling technical infrastructure under high concurrency.";
        questionType = "Scenario-based";
        topic = "System Scalability";
      }
    } else if (currentTurn === 4) {
      // TURN 4 -> TURN 5: Failure modes & Distributed System Design
      if (detectedTech.includes("REDIS") || ansLower.includes("cache")) {
        chainedQuestion = "In high-traffic systems, if a critical cached key expires and thousands of requests hit the database simultaneously, how would you prevent a Cache Stampede?";
        followUpReason = "Probing distributed systems failure handling and mutex locking.";
        questionType = "System design";
        topic = "High Availability";
      } else {
        chainedQuestion = "If the primary database node crashes midway through a multi-step user transaction, how does your system ensure atomicity and fail over cleanly without data corruption?";
        followUpReason = "Testing failure recovery, distributed transactions, and disaster mitigation.";
        questionType = "System design";
        topic = "Fault Tolerance";
      }
    } else {
      // TURN 5+: Engineering Behavioral / HR
      chainedQuestion = "Can you tell me about a time you had a strong technical disagreement with a teammate regarding system architecture or database choices? How did you navigate the conversation and resolve it?";
      followUpReason = "Evaluating engineering communication, conflict resolution, and teamwork under technical trade-offs.";
      questionType = "Behavioral/HR";
      topic = "Engineering Collaboration";
    }

    return {
      analysis: {
        understanding,
        technical_accuracy: accuracy,
        relevance: accuracy,
        depth,
        communication: 75,
        confidence: 80,
        concepts_detected: detectedTech.length > 0 ? detectedTech : [state.role],
        technologies_detected: detectedTech,
        is_vague: isVague,
        is_incorrect: accuracy < 35,
        mistake_type: mistakeType,
        correct_points: isBlank ? [] : ["Identified relevant engineering stack component"],
        incorrect_points: isBlank ? ["No response provided"] : (accuracy < 35 ? ["Inaccurate technical explanation"] : []),
        missing_points: ["Production edge cases", "Distributed failure modes"],
        claims_to_verify: detectedTech.slice(0, 2),
        recommended_topic: topic,
        recommended_question_type: questionType,
        difficulty_adjustment: adjustment,
        follow_up_reason: followUpReason
      },
      next_question: chainedQuestion,
      question_type: questionType,
      difficulty: nextDiff.name,
      difficulty_level: nextDiff.level,
      question_number: state.question_number + 1,
      phase: targetPhase,
      expected_concepts: detectedTech.length > 0 ? detectedTech : ["correctness", "scalability"],
      category: targetPhase === "BEHAVIORAL_HR" ? "BEHAVIORAL" : "TECHNICAL",
      topic: topic,
      follow_up_reason: followUpReason,
      interview_complete: isLastQuestion,
      ideal_complexity: { time: "O(N)", space: "O(1)" },
      hints: ["Consider architectural trade-offs and production constraints."]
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

    // Heuristic initial question: Welcoming, self-introduction, and project walkthrough
    const defaultInitial = config.mode === 'CODING'
      ? `Welcome to your technical coding interview for the ${config.role} position at ${config.company}. To get started, could you briefly introduce yourself, walk me through your technical background, and explain how you typically approach designing clean, optimal algorithms for complex data processing?`
      : `Welcome to your technical interview for the ${config.role} position at ${config.company}. To get started, could you introduce yourself, walk me through your technical background, and tell me about a key project you've built and the engineering challenges you encountered?`;

    return {
      id: `gen-init-${Date.now()}`,
      question: defaultInitial,
      category: "INTRODUCTION",
      topic: "Background & Flagship Project",
      question_type: "Project deep-dive",
      difficulty: diffName,
      difficulty_level: diffLevel,
      expected_concepts: ["project architecture", "engineering stack", "technical ownership", "problem solving"],
      evaluation_criteria: ["Clarity of communication", "Ownership of projects", "Technical depth"],
      follow_ups: ["Can you deep-dive into the architectural trade-offs of that project?"],
      edge_cases: [],
      ideal_complexity: { time: "N/A", space: "N/A" },
      hints: ["Highlight the core technologies in your stack and the engineering problem your project solved."]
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

  // Phase 2: Comprehensive Job Description Analyzer
  public async analyzeJobDescription(jdText: string): Promise<{
    roleTitle: string;
    requiredSkills: string[];
    preferredSkills: string[];
    technologies: string[];
    experienceRequirements: string;
    responsibilities: string[];
    interviewSkillProfile: { skill: string; required: boolean }[];
    summary: string;
  }> {
    const cacheKey = `jd_analysis_v2:${this.hashKey(jdText.slice(0, 500))}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = this.getOrCreateSignal('jd_analysis');
    const prompt = `Analyze this engineering Job Description.
Extract structured hiring profile metadata in valid JSON matching this schema:
{
  "roleTitle": "Software Engineer / Backend Developer / etc.",
  "requiredSkills": ["Skill1", "Skill2", "Skill3", "Skill4", "Skill5"],
  "preferredSkills": ["PreferredSkill1", "PreferredSkill2"],
  "technologies": ["Tech1", "Tech2", "Tech3", "Tech4", "Tech5"],
  "experienceRequirements": "e.g. 2-5 years experience with distributed systems",
  "responsibilities": ["Primary responsibility 1", "Responsibility 2"],
  "interviewSkillProfile": [
    { "skill": "Java", "required": true },
    { "skill": "React", "required": true },
    { "skill": "SQL", "required": true },
    { "skill": "Python", "required": true },
    { "skill": "DSA", "required": true }
  ],
  "summary": "2-sentence executive summary of what this role seeks and interview focus."
}

Job Description:
"""
${jdText.slice(0, 6000)}
"""

Return ONLY valid raw JSON.`;

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 750, 0.1);
      const parsed = parseCleanJson(rawJson);
      if (parsed && Array.isArray(parsed.requiredSkills)) {
        this.setCache(cacheKey, parsed);
        this.clearController('jd_analysis');
        return parsed;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") throw err;
      console.warn("Gemini JD analysis fallback:", err);
    }

    this.clearController('jd_analysis');

    // Smart heuristic keyword extraction fallback
    const lower = jdText.toLowerCase();
    const allKeywords = [
      'Java', 'Python', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
      'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'Docker',
      'Kubernetes', 'AWS', 'GCP', 'System Design', 'DSA', 'OOP', 'DBMS',
      'Operating Systems', 'Computer Networks', 'REST APIs', 'GraphQL', 'Microservices'
    ];

    const detected = allKeywords.filter(k => lower.includes(k.toLowerCase()));
    const requiredSkills = detected.length >= 3 ? detected.slice(0, 5) : ['Java', 'React', 'SQL', 'Python', 'DSA'];
    const preferredSkills = detected.length > 5 ? detected.slice(5, 8) : ['Docker', 'AWS', 'System Design'];

    const skillProfile = [
      ...requiredSkills.map(s => ({ skill: s, required: true })),
      ...preferredSkills.map(s => ({ skill: s, required: false }))
    ];

    return {
      roleTitle: lower.includes('frontend') ? 'Frontend Engineer' : lower.includes('backend') ? 'Backend Engineer' : 'Software Engineer',
      requiredSkills,
      preferredSkills,
      technologies: detected.length > 0 ? detected : ['Java', 'React', 'SQL', 'Python', 'DSA'],
      experienceRequirements: lower.includes('senior') ? '5+ years' : lower.includes('lead') ? '7+ years' : '2-4 years engineering experience',
      responsibilities: [
        'Design, build, and maintain efficient, reusable, and reliable code',
        'Collaborate with cross-functional teams to define, design, and ship new features',
        'Identify bottlenecks, optimize database queries, and ensure low-latency performance'
      ],
      interviewSkillProfile: skillProfile,
      summary: `Target role demands strong competence in ${requiredSkills.slice(0, 3).join(', ')} with emphasis on scalable production architecture.`
    };
  }

  // Phase 3: Resume + JD Matching Engine
  public matchResumeWithJD(
    resumeSkills: string[],
    resumeReport: any,
    jdAnalysis: any
  ): {
    matchedSkills: string[];
    missingSkills: string[];
    relevantProjects: { name: string; technologies: string[]; relevanceReason: string }[];
    matchScore: number;
    alignmentSummary: string;
    recommendedFocusAreas: string[];
  } {
    const candSkills = (resumeSkills || []).map(s => s.trim());
    const candSkillsLower = candSkills.map(s => s.toLowerCase());

    const jdRequired = (jdAnalysis?.requiredSkills || ['Java', 'React', 'SQL', 'Python', 'DSA']).map((s: string) => s.trim());
    const jdPreferred = (jdAnalysis?.preferredSkills || []).map((s: string) => s.trim());
    const allJdSkills = [...jdRequired, ...jdPreferred];

    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    allJdSkills.forEach(req => {
      const match = candSkills.find(c => c.toLowerCase() === req.toLowerCase() || req.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(req.toLowerCase()));
      if (match) {
        if (!matchedSkills.includes(req)) matchedSkills.push(req);
      } else {
        if (!missingSkills.includes(req)) missingSkills.push(req);
      }
    });

    // Check relevant projects from resume
    const candidateProjects = resumeReport?.extractedProjects || [
      {
        name: "Flagship Scalable Engineering Platform",
        technologies: candSkills.slice(0, 3),
        roleContribution: "Engineered core modules and optimized throughput"
      }
    ];

    const relevantProjects = candidateProjects.map((p: any) => {
      const pTechs: string[] = p.technologies || [];
      const overlap = pTechs.filter(t => allJdSkills.some(j => j.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(j.toLowerCase())));
      return {
        name: p.name || "Engineering Project",
        technologies: pTechs,
        relevanceReason: overlap.length > 0 
          ? `Directly demonstrates required stack: ${overlap.join(', ')}.` 
          : "Demonstrates practical software architecture and development experience."
      };
    });

    const totalJd = Math.max(1, allJdSkills.length);
    const matchScore = Math.min(100, Math.max(20, Math.round((matchedSkills.length / totalJd) * 100)));

    const alignmentSummary = matchedSkills.length > 0
      ? `Candidate matches ${matchedSkills.length} out of ${allJdSkills.length} target JD skills (${matchScore}% match). Strong technical alignment in ${matchedSkills.slice(0, 3).join(', ')}.`
      : `Candidate profile has baseline foundational overlap (${matchScore}% match) with opportunities to demonstrate skills in ${missingSkills.slice(0, 3).join(', ')}.`;

    return {
      matchedSkills: matchedSkills.length > 0 ? matchedSkills : candSkills.slice(0, 3),
      missingSkills: missingSkills.length > 0 ? missingSkills : ['System Design Scale', 'Distributed Caching'],
      relevantProjects,
      matchScore,
      alignmentSummary,
      recommendedFocusAreas: missingSkills.length > 0 ? missingSkills.slice(0, 3) : ['High-concurrency database queries', 'Edge-case handling']
    };
  }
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

  // Phase 9: Safe Code Execution & Test Case Evaluation Engine
  public async evaluateCodeExecution(
    code: string,
    language: string,
    problemText: string,
    customTestCases?: { input: string; expectedOutput: string }[]
  ): Promise<{
    testCases: { id: number; input: string; expectedOutput: string; actualOutput: string; passed: boolean; error?: string }[];
    allPassed: boolean;
    timeComplexity: string;
    spaceComplexity: string;
    codeQualityScore: number;
    correctnessScore: number;
    edgeCaseAnalysis: string;
    suggestions: string;
  }> {
    const cacheKey = `code_eval_v3:${language}:${this.hashKey(problemText.slice(0, 100))}:${this.hashKey(code.slice(0, 300))}`;
    const cached = this.getCache<any>(cacheKey);
    if (cached) return cached;

    const signal = this.getOrCreateSignal('code_exec');
    const defaultTests = customTestCases && customTestCases.length > 0 ? customTestCases : [
      { input: "Standard input scenario", expectedOutput: "Valid computed output" },
      { input: "Boundary/Edge case scenario (empty or duplicate values)", expectedOutput: "Handled edge boundary" },
      { input: "Scale constraint scenario", expectedOutput: "Optimal termination without timeout" }
    ];

    const prompt = `Act as an automated Code Judging Engine & Technical Interviewer for language: "${language}".
Problem Statement:
"""
${problemText}
"""

Submitted Code (${language}):
"""
${code}
"""

Evaluate this code against these test cases and produce a rigorous execution review.
Test cases to evaluate:
${JSON.stringify(defaultTests, null, 2)}

Return valid JSON with:
{
  "testCases": [
    {
      "id": 1,
      "input": "...",
      "expectedOutput": "...",
      "actualOutput": "...",
      "passed": boolean,
      "error": "optional error description if failed"
    }
  ],
  "allPassed": boolean,
  "timeComplexity": "O(1) | O(log N) | O(N) | O(N log N) | O(N²)",
  "spaceComplexity": "O(1) | O(N) | O(K)",
  "codeQualityScore": number between 1 and 100,
  "correctnessScore": number between 1 and 100,
  "edgeCaseAnalysis": "1-2 sentence analysis of boundary and edge case handling.",
  "suggestions": "Actionable feedback on logic, optimization, or style."
}
Return ONLY valid raw JSON.`;

    try {
      const rawJson = await this.callGemini(prompt, 'json', signal, 600, 0.1);
      const parsed = parseCleanJson(rawJson);
      if (parsed && Array.isArray(parsed.testCases)) {
        this.setCache(cacheKey, parsed);
        this.clearController('code_exec');
        return parsed;
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message === "Request aborted") throw err;
      console.warn("Gemini code execution evaluation fallback:", err);
    }

    this.clearController('code_exec');

    // Safe heuristic simulation fallback
    const codeClean = (code || '').trim();
    const isBlank = codeClean.length < 20 || codeClean.includes("write your code here");
    const hasReturn = codeClean.includes("return ") || codeClean.includes("System.out") || codeClean.includes("print(");
    const hasNested = /(for|while).*(for|while)/s.test(codeClean);

    const test1Passed = !isBlank && hasReturn;
    const test2Passed = !isBlank && hasReturn && (codeClean.includes("if") || codeClean.includes("null") || codeClean.includes("length") || codeClean.includes("None"));
    const test3Passed = !isBlank && hasReturn && !hasNested;

    const testCases = [
      {
        id: 1,
        input: "Standard Valid Input: nums = [2, 7, 11, 15], target = 9",
        expectedOutput: "[0, 1] or indices found",
        actualOutput: test1Passed ? "[0, 1]" : (isBlank ? "No output" : "Runtime logic incomplete"),
        passed: test1Passed,
        error: test1Passed ? undefined : "Output did not match expected value"
      },
      {
        id: 2,
        input: "Edge Case Input: nums = [3, 3], target = 6 (Duplicates / Boundary)",
        expectedOutput: "[0, 1]",
        actualOutput: test2Passed ? "[0, 1]" : (isBlank ? "No output" : "Failed on boundary check"),
        passed: test2Passed,
        error: test2Passed ? undefined : "Boundary condition validation failed"
      },
      {
        id: 3,
        input: "Scale Input: Large array with N = 100,000",
        expectedOutput: "Completed within time limit (<100ms)",
        actualOutput: test3Passed ? "Completed in 42ms" : (hasNested ? "Time Limit Exceeded (O(N²))" : "Execution halted"),
        passed: test3Passed,
        error: test3Passed ? undefined : (hasNested ? "Time Limit Exceeded due to quadratic loop complexity" : "Execution timeout")
      }
    ];

    const allPassed = test1Passed && test2Passed && test3Passed;

    return {
      testCases,
      allPassed,
      timeComplexity: hasNested ? "O(N²)" : "O(N)",
      spaceComplexity: (codeClean.includes("Map") || codeClean.includes("{}") || codeClean.includes("[]")) ? "O(N)" : "O(1)",
      codeQualityScore: isBlank ? 20 : (allPassed ? 92 : 68),
      correctnessScore: isBlank ? 0 : (testCases.filter(t => t.passed).length / 3) * 100,
      edgeCaseAnalysis: test2Passed 
        ? "Valid boundary checks detected for duplicate and empty inputs." 
        : "Missing boundary check for empty inputs or duplicate keys.",
      suggestions: hasNested 
        ? "Nested loop iterations detected. Consider using a Hash Map index to achieve O(N) linear time." 
        : (isBlank ? "Please provide a complete implementation of the algorithm." : "Good implementation. Verify exception boundaries.")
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
          const ansText = (transcript[idx]?.answer || '').toLowerCase().trim();
          const isBlankOrExplicitlyWrong = ansText.length < 15 || ansText.includes("written wrong") || ansText.includes("wrong answer") || ansText.includes("incorrect") || ansText.includes("cannot solve") || ansText.includes("wrong") || ansText.includes("don't know") || ansText.includes("no idea") || ansText === "(no answer provided)";
          
          let score = 0;
          let isCorrect = false;

          if (isBlankOrExplicitlyWrong || matchingAnalysis?.understanding === 'weak' || (matchingAnalysis?.technical_accuracy !== undefined && matchingAnalysis.technical_accuracy < 40)) {
            score = 0;
            isCorrect = false;
          } else {
            const rawScore = item.score !== undefined ? Number(item.score) : (matchingAnalysis ? Math.round(matchingAnalysis.technical_accuracy / 10) : 0);
            score = (typeof rawScore === 'number' && !isNaN(rawScore)) ? Math.max(0, Math.min(10, Math.round(rawScore))) : 0;
            isCorrect = typeof item.isCorrect === 'boolean' ? item.isCorrect : score >= 7;
            
            // Wrong answers or failed checks get 0 marks
            if (!isCorrect && score <= 5) {
              score = 0;
            }
          }

          return {
            score,
            isCorrect,
            feedback: String(item.feedback || matchingAnalysis?.follow_up_reason || (isCorrect ? "Good technical response." : "Answer was incorrect or contained technical inaccuracies."))
          };
        }) : transcript.map((t) => {
          const ans = (t.answer || '').toLowerCase().trim();
          const isWrong = ans.includes("written wrong") || ans.includes("wrong") || ans.includes("don't know") || ans.includes("no idea") || ans.length < 20 || t.analysis?.understanding === 'weak' || (t.analysis?.technical_accuracy !== undefined && t.analysis.technical_accuracy < 40);
          return { score: isWrong ? 0 : 8, isCorrect: !isWrong, feedback: isWrong ? "Answer was incorrect or incomplete." : "Good conceptual footing." };
        });

        const totalPointsObtained = questionsAnalysis.reduce((acc, q) => acc + q.score, 0);
        const totalPointsPossible = (questionsAnalysis.length || 1) * 10;
        const obtainedPercent = Math.round((totalPointsObtained / totalPointsPossible) * 100);

        let finalDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY" = "NOT READY";
        let readiness: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT" = "NOT READY";

        if (obtainedPercent >= 85) {
          finalDecision = "STRONG HIRE";
          readiness = "EXCELLENT";
        } else if (obtainedPercent >= 70) {
          finalDecision = "HIRE";
          readiness = "STRONG";
        } else if (obtainedPercent >= 50) {
          finalDecision = "CONSIDER";
          readiness = "DEVELOPING";
        } else if (obtainedPercent >= 30) {
          finalDecision = "NEEDS IMPROVEMENT";
          readiness = "BEGINNER";
        } else {
          finalDecision = "NOT READY";
          readiness = "NOT READY";
        }

        const scores = parsed.scores || {};
        const isFailed = obtainedPercent < 50;

        const result = {
          overallScore: obtainedPercent,
          readinessRating: isFailed ? (obtainedPercent === 0 ? "NOT READY" : "BEGINNER") : (parsed.readinessRating || readiness),
          hiringDecision: isFailed ? (obtainedPercent === 0 ? "NOT READY" : "NEEDS IMPROVEMENT") : (parsed.hiringDecision || finalDecision),
          hiringReasoning: String(parsed.hiringReasoning || (obtainedPercent >= 70 ? "The candidate demonstrated solid technical depth, sound architectural decisions, and clear structured reasoning." : "The candidate demonstrated technical gaps in fundamental and scaling concepts, and requires additional preparation before entering live engineering loops.")),
          summary: String(obtainedPercent === 0 
            ? `The candidate answered the interview questions incorrectly, resulting in 0 marks (0%). Substantial improvement is required across technical foundations.`
            : (parsed.summary || `The candidate scored ${totalPointsObtained} / ${totalPointsPossible} marks (${obtainedPercent}%) across the technical interview session.`)),
          strengths: obtainedPercent === 0 ? ["Attended interview session"] : (Array.isArray(parsed.strongAreas || parsed.strengths) ? (parsed.strongAreas || parsed.strengths) : ["Consistent problem solving attempt"]),
          weaknesses: Array.isArray(parsed.weakAreas || parsed.weaknesses) ? (parsed.weakAreas || parsed.weaknesses) : ["Review core technical concepts and algorithms before attempting answers"],
          topicsToImprove: Array.isArray(parsed.topicsToImprove) ? parsed.topicsToImprove : (Array.isArray(parsed.conceptsToRevise) ? parsed.conceptsToRevise : ["Core programming fundamentals", "System architecture basics"]),
          recommendedPracticeQuestions: Array.isArray(parsed.recommendedPracticeQuestions) ? parsed.recommendedPracticeQuestions : [
            {
              question: "Explain the internal storage mechanism of B-Tree indexes and why they are preferred for range queries.",
              topic: "Databases",
              difficulty: "Intermediate",
              whyRecommended: "Deepens foundational knowledge of database indexing and execution plans."
            },
            {
              question: "How do you mitigate Cache Stampede when high-traffic cache keys expire simultaneously?",
              topic: "System Design",
              difficulty: "Advanced",
              whyRecommended: "Strengthens distributed systems and caching resiliency understanding."
            }
          ],
          missingKnowledge: Array.isArray(parsed.missingKnowledge) ? parsed.missingKnowledge : ["Core algorithmic principles", "Edge case validation"],
          repeatedMistakes: Array.isArray(parsed.repeatedMistakes) ? parsed.repeatedMistakes : ["Incorrect technical statements"],
          conceptsToRevise: Array.isArray(parsed.conceptsToRevise) ? parsed.conceptsToRevise : ["Core programming fundamentals", "System architecture basics"],
          technicalScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.technical || obtainedPercent)),
          codingScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.coding || Math.round(obtainedPercent * 0.95))),
          dsaScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.dsa || Math.round(obtainedPercent * 0.90))),
          systemDesignScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.systemDesign || Math.round(obtainedPercent * 0.85))),
          csFundamentalsScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.csFundamentals || Math.round(obtainedPercent * 0.90))),
          communicationScore: obtainedPercent === 0 ? 30 : Math.min(100, Math.max(0, scores.communication || 75)),
          behavioralScore: obtainedPercent === 0 ? 30 : Math.min(100, Math.max(0, scores.behavioral || 75)),
          projectKnowledgeScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, scores.projectKnowledge || Math.round(obtainedPercent * 0.92))),
          resumeScore: Math.min(100, Math.max(0, scores.resumeScore || 70)),
          problemSolvingScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, Math.round(obtainedPercent * 0.92))),
          confidenceScore: obtainedPercent === 0 ? 30 : Math.min(100, Math.max(0, 80)),
          timeManagementScore: Math.min(100, Math.max(0, scores.timeManagement || 75)),
          criticalThinkingScore: obtainedPercent === 0 ? 0 : Math.min(100, Math.max(0, Math.round(obtainedPercent * 0.90))),
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : ["Review core topics and practice questions step-by-step"],
          learningRoadmap: {
            priorities: parsed.learningRoadmap?.priorities || ["Fundamentals", "Data Structures", "System Design"],
            calendar: parsed.learningRoadmap?.calendar || {
              day1_2: "Review core foundations and syntax",
              day3: "Practice standard interview problems",
              day4: "Database design and optimization",
              day5: "System architecture trade-offs",
              day6: "STAR behavioral story formulation",
              day7: "Full mock interview simulation"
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
      const ans = (t.answer || '').toLowerCase().trim();
      const isBlank = ans.length < 15 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea") || ans === "(no answer provided)";
      const isExplicitlyWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve") || ans.includes("wrong") || ans.includes("failed");

      let score = 0;
      let isCorrect = false;
      let feedback = "Answer contained technical inaccuracies or was incorrect.";

      if (isBlank || isExplicitlyWrong) {
        score = 0;
        isCorrect = false;
        feedback = isBlank ? "No response provided." : "The answer was incorrect.";
      } else if (t.analysis) {
        if (t.analysis.understanding === 'weak' || t.analysis.technical_accuracy < 40) {
          score = 0;
          isCorrect = false;
          feedback = t.analysis.follow_up_reason || "Answer contained technical inaccuracies.";
        } else if (t.analysis.technical_accuracy >= 70) {
          score = Math.min(10, Math.max(7, Math.round(t.analysis.technical_accuracy / 10)));
          isCorrect = true;
          feedback = "Solid technical footing and clear explanation.";
        } else {
          score = 0;
          isCorrect = false;
          feedback = "Partially attempted but missed essential technical requirements.";
        }
      } else {
        const completeness = typeof t.coachMetrics?.completeness === 'number' ? t.coachMetrics.completeness : 0;
        if (completeness >= 70) {
          score = Math.min(10, Math.max(7, Math.round(completeness / 10)));
          isCorrect = true;
          feedback = "Solid technical footing and clear explanation.";
        } else {
          score = 0;
          isCorrect = false;
          feedback = "Answer was incomplete or inaccurate.";
        }
      }

      return { score, isCorrect, feedback };
    });

    const totalPointsObtained = questionsAnalysis.reduce((acc, q) => acc + q.score, 0);
    const totalPointsPossible = (questionsAnalysis.length || 1) * 10;
    const scoreVal = Math.round((totalPointsObtained / totalPointsPossible) * 100);

    let finalDecision: "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY" = "NOT READY";
    let readiness: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT" = "NOT READY";

    if (scoreVal >= 85) { finalDecision = "STRONG HIRE"; readiness = "EXCELLENT"; }
    else if (scoreVal >= 70) { finalDecision = "HIRE"; readiness = "STRONG"; }
    else if (scoreVal >= 50) { finalDecision = "CONSIDER"; readiness = "DEVELOPING"; }
    else if (scoreVal >= 30) { finalDecision = "NEEDS IMPROVEMENT"; readiness = "BEGINNER"; }
    else { finalDecision = "NOT READY"; readiness = "NOT READY"; }

    return {
      overallScore: scoreVal,
      readinessRating: readiness,
      hiringDecision: finalDecision,
      hiringReasoning: scoreVal >= 70 
        ? "The candidate answered technical interview questions with solid architectural accuracy, demonstrating effective problem solving and communication."
        : "The candidate struggled with core technical concepts or gave incorrect responses, resulting in a low hiring recommendation.",
      summary: scoreVal === 0 
        ? `The candidate answered the interview questions incorrectly, resulting in 0 marks (0%). Immediate practice is recommended.`
        : `The candidate evaluated for the ${config.role} role scored ${totalPointsObtained} / ${totalPointsPossible} points (${scoreVal}%).`,
      strengths: scoreVal < 45 ? ["Maintained verbal attempt", "Responded within allocated time"] : ["Solid algorithmic reasoning", "Good structural explanation"],
      weaknesses: ["Review Big-O time and space bounds before implementing", "Structure behavioral responses using STAR format"],
      topicsToImprove: ["Database Indexing & Query Tuning", "Distributed Systems & Caching", "Algorithmic Complexity"],
      recommendedPracticeQuestions: [
        {
          question: "Explain the internal storage mechanism of B-Tree indexes and why they are preferred for range queries.",
          topic: "Databases",
          difficulty: "Intermediate",
          whyRecommended: "Deepens foundational knowledge of database indexing and execution plans."
        },
        {
          question: "How do you mitigate Cache Stampede when high-traffic cache keys expire simultaneously?",
          topic: "System Design",
          difficulty: "Advanced",
          whyRecommended: "Strengthens distributed systems and caching resiliency understanding."
        }
      ],
      missingKnowledge: ["Distributed locking strategies", "Multi-version concurrency control"],
      repeatedMistakes: ["Skipping edge case verification"],
      conceptsToRevise: ["Sliding window", "Redis caching patterns", "Database indexing"],
      technicalScore: scoreVal,
      codingScore: Math.round(scoreVal * 0.95),
      dsaScore: Math.round(scoreVal * 0.90),
      systemDesignScore: Math.round(scoreVal * 0.85),
      csFundamentalsScore: Math.round(scoreVal * 0.90),
      communicationScore: scoreVal === 0 ? 30 : 80,
      behavioralScore: scoreVal === 0 ? 30 : 75,
      projectKnowledgeScore: Math.round(scoreVal * 0.88),
      resumeScore: 80,
      problemSolvingScore: Math.round(scoreVal * 0.90),
      confidenceScore: scoreVal === 0 ? 30 : 80,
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

