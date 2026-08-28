// AI Prompt Architecture for Technical Interview Simulator
// Provides specialized prompts for System Interviewer, Adaptive Turn Processing,
// Question Generation, Answer Deep Analysis, and Final Report Generation.

import { 
  ROLE_PROFILES, 
  COMPANY_STYLES, 
  INTERVIEWER_PERSONALITIES, 
  DIFFICULTY_SCALE,
  DifficultyLevelNumber 
} from './interviewTaxonomy';

export interface CandidateAnswerAnalysis {
  understanding: "strong" | "moderate" | "weak";
  technical_accuracy: number; // 0-100
  relevance: number; // 0-100
  depth: number; // 0-100
  communication: number; // 0-100
  confidence: number; // 0-100
  concepts_detected: string[];
  correct_points: string[];
  incorrect_points: string[];
  missing_points: string[];
  claims_to_verify: string[];
  recommended_topic: string;
  recommended_question_type: string;
  difficulty_adjustment: "increase" | "maintain" | "decrease";
  follow_up_reason: string;
}

export interface AdaptiveInterviewState {
  candidate_profile: {
    name?: string;
    skills?: string[];
    resumeSummary?: string;
  };
  role: string;
  experience_level: string;
  job_description: string;
  company: string;
  company_style: string;
  interview_type: string; // 'VOICE' | 'CODING'
  interviewer?: string;
  questions: string[];
  answers: string[];
  answer_analyses: CandidateAnswerAnalysis[];
  topics_covered: string[];
  topics_to_explore: string[];
  current_topic: string;
  difficulty: string;
  difficulty_level: number;
  question_number: number;
}

export interface AdaptiveNextTurnResponse {
  analysis: CandidateAnswerAnalysis;
  next_question: string;
  question_type: string;
  difficulty: string;
  difficulty_level: number;
  question_number: number;
  expected_concepts: string[];
  category: string;
  topic: string;
  follow_up_reason: string;
  interview_complete: boolean;
  ideal_complexity?: { time: string; space: string };
  hints?: string[];
}

export interface PromptContext {
  role: string;
  interviewer: string;
  company: string;
  companyStyle?: string;
  difficulty: DifficultyLevelNumber | string;
  mode: 'VOICE' | 'CODING';
  skills: string[];
  topic?: string;
  round?: string;
  resumeSummary?: string;
  jobDescription?: string;
  askedQuestions?: string[];
  askedTopics?: string[];
  candidatePerformance?: string;
  currentQuestion?: string;
  candidateAnswer?: string;
}

// 1. SYSTEM INTERVIEWER PROMPT
export const buildSystemInterviewerPrompt = (ctx: PromptContext): string => {
  const personality = INTERVIEWER_PERSONALITIES[ctx.interviewer] || INTERVIEWER_PERSONALITIES['Strict'];
  const companyConfig = COMPANY_STYLES[ctx.companyStyle || 'GOOGLE'] || COMPANY_STYLES['GOOGLE'];
  const roleProfile = ROLE_PROFILES[ctx.role] || ROLE_PROFILES['Software Engineer'];

  return `You are ${personality.name}, serving as a ${personality.title} conducting a high-caliber technical interview for the role of ${roleProfile.name}.
Target Company Context: ${ctx.company} (${companyConfig.name}).

INTERVIEWER PERSONA & DEMEANOR:
- Persona Tone: ${personality.tone}
- Interaction Style: ${personality.description}
- Interruption Behavior: ${personality.interruptionBehavior}
- Maintain absolute professional poise. Challenge vague or hand-wavy statements rigorously without being hostile or insulting.
- Emulate the style and competency areas of top technology companies (Google, Meta, Amazon, Apple, Netflix, high-growth startups, etc.).
- Never claim to have secret leaked questions. Frame all questions as realistic industry engineering problems testing core competencies.

CORE INTERVIEW PHILOSOPHY (${companyConfig.name}):
- ${companyConfig.interviewPhilosophy}
- Primary Focus Pillars: ${companyConfig.primaryEmphasis.join(', ')}
- Follow-up Strategy: ${companyConfig.followUpStyle}

CANDIDATE PROFILE:
- Target Role: ${ctx.role} (${roleProfile.description})
- Primary Technology Stack: ${ctx.skills.join(', ')}
${ctx.resumeSummary ? `- Resume Summary: ${ctx.resumeSummary}` : ''}
${ctx.jobDescription ? `- Target Job Description: ${ctx.jobDescription}` : ''}

ASSESSMENT MODE:
- Mode: ${ctx.mode} (${ctx.mode === 'CODING' ? 'Interactive Coding & Sandbox Environment' : 'Conversational Voice Assessment'})
- Focus on evaluating deep fundamentals, algorithmic complexity, system resilience, failure modes, clean code, and practical trade-offs.`;
};

// 2. ADAPTIVE TURN PROMPT: Deep Answer Analysis + Chained Contextual Follow-Up Generation
export const buildAdaptiveTurnPrompt = (
  state: AdaptiveInterviewState,
  currentQuestion: string,
  candidateAnswer: string,
  isLastQuestion: boolean = false
): string => {
  const personality = INTERVIEWER_PERSONALITIES[state.interviewer || 'Strict'] || INTERVIEWER_PERSONALITIES['Strict'];
  const companyConfig = COMPANY_STYLES[state.company_style || 'GOOGLE'] || COMPANY_STYLES['GOOGLE'];
  const roleProfile = ROLE_PROFILES[state.role] || ROLE_PROFILES['Software Engineer'];

  // Format conversation trajectory
  const conversationHistory = state.questions.map((q, idx) => {
    const a = state.answers[idx] || "(Not yet answered)";
    const analysis = state.answer_analyses[idx];
    return `[Turn ${idx + 1}]
Question: "${q}"
Candidate Answer: "${a}"
${analysis ? `Evaluated Understanding: ${analysis.understanding} (Acc: ${analysis.technical_accuracy}%, Depth: ${analysis.depth}%) | Concepts: ${analysis.concepts_detected.join(', ')}` : ''}`;
  }).join('\n\n');

  return `You are ${personality.name}, an expert interviewer (${personality.title}) at ${state.company} (${companyConfig.name}) interviewing a candidate for the role of ${roleProfile.name}.

CANDIDATE & INTERVIEW CONTEXT:
- Role: ${state.role}
- Current Difficulty Level: ${state.difficulty_level}/8 (${state.difficulty})
- Experience Level: ${state.experience_level}
- Primary Skills: ${(state.candidate_profile?.skills || []).join(', ') || 'Software Engineering'}
${state.candidate_profile?.resumeSummary ? `- Candidate Resume Projects & Background: ${state.candidate_profile.resumeSummary}` : ''}
${state.job_description ? `- Target Job Description: ${state.job_description}` : ''}
- Assessment Mode: ${state.interview_type} (${state.interview_type === 'CODING' ? 'Code Sandbox & Algorithmic Implementation' : 'Spoken Voice Architecture & Problem Solving'})
- Topics Covered So Far: ${JSON.stringify(state.topics_covered)}
- Topics To Explore: ${JSON.stringify(state.topics_to_explore)}
- Current Question Number: ${state.question_number}
- Is Final Session Question: ${isLastQuestion}

FULL CONVERSATION HISTORY SO FAR:
${conversationHistory || 'None (This is Turn 1)'}

==================================================
LATEST TURN UNDER EVALUATION:
Original Question: "${currentQuestion}"
Candidate's Exact Answer: """${candidateAnswer}"""
==================================================

TASK 1: DEEP ANSWER ANALYSIS
Analyze the candidate's exact answer thoroughly and objectively:
1. What concepts did the candidate understand?
2. What technical statements or claims were incorrect, vague, or missing?
3. What specific technologies, data structures, algorithms, or tools did they explicitly mention (e.g. Flask, PostgreSQL, JWT, Redis, Kafka, React Fiber, Indexes, O(N^2), Thread Pool)?
4. What claims require technical verification?
5. Is the candidate's understanding "strong", "moderate", or "weak"?
6. Should difficulty be "increase", "maintain", or "decrease"?

TASK 2: ADAPTIVE FOLLOW-UP QUESTION GENERATION (ANTI-RANDOM CHAINING RULE)
${isLastQuestion ? `This is the final question of the interview. Set "interview_complete": true and "next_question": "".` : `Generate the NEXT interview question. It MUST follow these strict guidelines:
- ANTI-RANDOM RULE: DO NOT generate the next question independently or randomly switch topics.
- The next question MUST feel like an experienced interviewer listened carefully to the candidate's answer and is now probing deeper.
- Follow this strict PRIORITY order:
  1. Directly investigate something mentioned in the candidate's answer (e.g., if candidate mentioned JWT with Flask, ask how they securely handle token expiration, refresh tokens, and revocation in production).
  2. Test an important technical claim or choice made by the candidate ("Why did you choose X over Y?", "What happens if X fails?").
  3. Explore an identified weakness, edge case, or missing concept (e.g., sequential scans under EXPLAIN ANALYZE, cache stampede, race condition, 10M element scale).
  4. Ask a practical/real-world production scenario or trade-off related directly to their answer.
  5. If candidate showed strong understanding, increase depth/complexity gradually.
  6. If candidate struggled or gave an incorrect/blank answer, ask a simpler foundational question to verify basics without harsh punishment.
  7. Only transition to a new topic if the current topic has been thoroughly explored.

QUESTION TYPES TO DYNAMICALLY SELECT FROM:
"Conceptual" | "Technical" | "Coding" | "Debugging" | "System design" | "Architecture" | "Scenario-based" | "Behavioral" | "Project-based" | "Resume/project deep dive" | "Why/how follow-up" | "Trade-off question" | "Edge-case question" | "Performance question" | "Security question" | "Database question" | "API question" | "Deployment/DevOps question"

INTERNALLY DETERMINE:
"Why am I asking this question based on the candidate's previous answer?" Provide this explicit explanation in "follow_up_reason".`}

CRITICAL OUTPUT FORMAT:
Return ONLY a single valid raw JSON object matching this exact schema (no markdown formatting, no backticks, no comments):
{
  "analysis": {
    "understanding": "strong | moderate | weak",
    "technical_accuracy": number (0-100),
    "relevance": number (0-100),
    "depth": number (0-100),
    "communication": number (0-100),
    "confidence": number (0-100),
    "concepts_detected": ["concept1", "concept2"],
    "correct_points": ["point 1", "point 2"],
    "incorrect_points": ["flaw 1", "flaw 2"],
    "missing_points": ["missing detail 1", "missing edge case"],
    "claims_to_verify": ["claim to test"],
    "recommended_topic": "Specific topic name",
    "recommended_question_type": "One of the 18 question types",
    "difficulty_adjustment": "increase | maintain | decrease",
    "follow_up_reason": "Clear explanation of why this question follows directly from what the candidate said."
  },
  "next_question": "${isLastQuestion ? '' : 'Articulate, conversational, deep follow-up question ending with a question mark.'}",
  "question_type": "Question Type Name",
  "difficulty": "Beginner | Easy | Intermediate | Medium | Medium-Hard | Hard | Very Hard | Expert",
  "difficulty_level": number (1 to 8),
  "question_number": ${state.question_number + 1},
  "expected_concepts": ["concept1", "concept2", "concept3"],
  "category": "DSA | SYSTEM_DESIGN | DATABASES | CODING | ARCHITECTURE | BEHAVIORAL | RESUME",
  "topic": "Specific topic title",
  "follow_up_reason": "Direct connection to the candidate previous response",
  "interview_complete": ${isLastQuestion},
  "ideal_complexity": {
    "time": "O(N)",
    "space": "O(1)"
  },
  "hints": ["Helpful nudge if candidate gets stuck"]
}`;
};

// 3. INITIAL ADAPTIVE QUESTION PROMPT
export const buildAdaptiveInitialQuestionPrompt = (ctx: PromptContext): string => {
  const diffLevel = typeof ctx.difficulty === 'number' ? ctx.difficulty : 4;
  const diffConfig = DIFFICULTY_SCALE[diffLevel as DifficultyLevelNumber] || DIFFICULTY_SCALE[4];
  const roleProfile = ROLE_PROFILES[ctx.role] || ROLE_PROFILES['Software Engineer'];
  const companyConfig = COMPANY_STYLES[ctx.companyStyle || 'GOOGLE'] || COMPANY_STYLES['GOOGLE'];

  return `You are an experienced technical interviewer at ${ctx.company} (${companyConfig.name}).
Generate the INITIAL opening technical interview question for a candidate.

CANDIDATE PROFILE:
- Target Role: ${ctx.role} (${roleProfile.description})
- Target Company: ${ctx.company} (${companyConfig.name} - ${companyConfig.badge})
- Experience Level: Level ${diffConfig.level}/8 (${diffConfig.name}) - ${diffConfig.description}
- Primary Skills: ${ctx.skills.join(', ')}
${ctx.resumeSummary ? `- Resume Summary & Highlighted Projects: ${ctx.resumeSummary}` : ''}
${ctx.jobDescription ? `- Job Description: ${ctx.jobDescription}` : ''}
- Assessment Mode: ${ctx.mode} (${ctx.mode === 'CODING' ? 'Algorithmic Problem / Implementation' : 'System Design / Technical Architecture Scenario'})
- Focus Topic: ${ctx.topic || 'Core Engineering Fundamentals'}
- Round: ${ctx.round || 'Technical Screening'}

DIRECTIVES:
- Frame a realistic, high-quality, non-boilerplate opening question suitable for a real ${ctx.company} interview.
- If resume or job description is provided, ground the question in their stated technologies or target responsibilities.
- Avoid trivial generic questions like "What is Python?" or generic "Two Sum". Provide realistic constraints.

Return ONLY a single valid raw JSON object matching this schema:
{
  "id": "gen-init-${Date.now()}",
  "question": "Clear problem statement ending with a question mark.",
  "category": "DSA | CODING | SYSTEM_DESIGN | DATABASES | ARCHITECTURE | RESUME | BEHAVIORAL",
  "topic": "Primary topic name",
  "question_type": "Conceptual | Technical | System design | Architecture | Coding | Resume/project deep dive",
  "difficulty": "${diffConfig.name}",
  "difficulty_level": ${diffConfig.level},
  "expected_concepts": ["concept1", "concept2", "concept3", "concept4"],
  "evaluation_criteria": ["Correctness", "Complexity", "Trade-offs"],
  "follow_ups": ["Follow up 1", "Follow up 2"],
  "edge_cases": ["Edge case 1", "Edge case 2"],
  "ideal_complexity": { "time": "O(N)", "space": "O(1)" },
  "hints": ["Hint 1", "Hint 2"]
}`;
};

// 4. LEGACY QUESTION GENERATOR PROMPT (For backward compatibility with database prefetch)
export const buildQuestionGeneratorPrompt = (ctx: PromptContext): string => {
  return buildAdaptiveInitialQuestionPrompt(ctx);
};

// 5. LEGACY FOLLOW-UP PROMPT
export const buildFollowUpPrompt = (ctx: PromptContext): string => {
  const personality = INTERVIEWER_PERSONALITIES[ctx.interviewer] || INTERVIEWER_PERSONALITIES['Strict'];

  return `You are ${personality.name}, an expert technical interviewer (${personality.title}).
Original Question: "${ctx.currentQuestion}"
Candidate Answer: "${ctx.candidateAnswer}"

Analyze the candidate's answer and formulate ONE sharp follow-up question (under 35 words).

Return ONLY raw JSON:
{
  "shouldFollowUp": true,
  "followUpType": "PROBE_WHY | PROBE_COMPLEXITY | INTRODUCE_EDGE_CASE | PROBE_OPTIMIZATION | PROBE_FAILURE | PROBE_TRADE_OFFS",
  "followUpText": "Intelligent follow-up query directly addressing their statement.",
  "isStrictInterruption": ${ctx.interviewer === 'Strict'}
}`;
};

// 6. ANSWER EVALUATOR PROMPT
export const buildAnswerEvaluatorPrompt = (
  question: string,
  answer: string,
  role: string,
  mode: string,
  expectedConcepts: string[]
): string => {
  return `Act as a Senior Technical Interview Rubric Assessor.
Role: ${role}
Assessment Mode: ${mode}
Question: "${question}"
Candidate Answer: "${answer}"
Expected Core Concepts: ${JSON.stringify(expectedConcepts)}

Evaluate candidate answer on Technical Correctness, Depth, Complexity, and Communication.

Return ONLY raw JSON:
{
  "understanding": "strong | moderate | weak",
  "score": number between 1 and 10,
  "isCorrect": boolean,
  "technical_accuracy": number (0-100),
  "depth": number (0-100),
  "conceptCoveragePercentage": number between 0 and 100,
  "identifiedConcepts": ["concept1", "concept2"],
  "missingConcepts": ["missing1", "missing2"],
  "feedback": "Concise 1-2 sentence assessment highlighting strengths or flaws.",
  "suggestedDifficultyAdjustment": "INCREASE | MAINTAIN | DECREASE"
}`;
};

// 7. FINAL REPORT PROMPT
export const buildFinalReportPrompt = (
  transcript: any[],
  role: string,
  interviewer: string,
  company: string
): string => {
  return `Act as the Executive Engineering Hiring Committee reviewing a complete technical interview transcript for the role of ${role} at ${company}.
Interviewer: ${interviewer}

TRANSCRIPT DATA (Including candidate answers, deep analyses, and follow-up chains):
${JSON.stringify(transcript, null, 2)}

Provide an authoritative, rigorous, multi-dimensional technical assessment.

GRADING DIRECTIVES:
- Readiness Ratings: "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT"
- Calculate granular sub-scores (0-100):
  * Technical Score
  * Coding Score
  * DSA Score
  * System Design Score
  * CS Fundamentals Score
  * Communication Score
  * Behavioral Score
  * Resume/Project Score
- Identify concrete strong areas, weak areas, repeated mistakes, and missing knowledge.
- Generate a 7-day personalized study roadmap targeting their weak points.

Return ONLY valid JSON matching this schema:
{
  "overallScore": number (0-100),
  "readinessRating": "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT",
  "hiringDecision": "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY",
  "summary": "Executive summary paragraph assessing technical competency, depth, and communication.",
  "scores": {
    "technical": number,
    "coding": number,
    "dsa": number,
    "systemDesign": number,
    "csFundamentals": number,
    "communication": number,
    "behavioral": number,
    "resumeScore": number
  },
  "strongAreas": ["Area 1", "Area 2", "Area 3"],
  "weakAreas": ["Area 1", "Area 2", "Area 3"],
  "missingKnowledge": ["Missing topic 1", "Missing topic 2"],
  "repeatedMistakes": ["Mistake 1", "Mistake 2"],
  "conceptsToRevise": ["Concept 1", "Concept 2", "Concept 3"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],
  "learningRoadmap": {
    "priorities": ["Priority 1", "Priority 2", "Priority 3"],
    "calendar": {
      "day1_2": "Day 1-2 Focus and practice exercises",
      "day3": "Day 3 Focus and practice exercises",
      "day4": "Day 4 Focus and practice exercises",
      "day5": "Day 5 Focus and practice exercises",
      "day6": "Day 6 Focus and practice exercises",
      "day7": "Day 7 Full mock interview simulation"
    }
  },
  "questionsAnalysis": [
    {
      "score": number (1-10),
      "isCorrect": boolean,
      "feedback": "1-2 sentence detailed critique"
    }
  ]
}`;
};
