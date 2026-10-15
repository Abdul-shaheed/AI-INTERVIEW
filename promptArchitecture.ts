// AI Prompt Architecture for Technical Interview Simulator
// Provides specialized prompts for System Interviewer, Adaptive Turn Processing,
// Question Generation, Answer Deep Analysis, and Final Report Generation.

import { 
  ROLE_PROFILES, 
  COMPANY_STYLES, 
  INTERVIEWER_PERSONALITIES, 
  DIFFICULTY_SCALE,
  DifficultyLevelNumber,
  InterviewTrackMode
} from './interviewTaxonomy';

export type InterviewQuestionType = 
  | "Conceptual" 
  | "Practical" 
  | "Coding" 
  | "Debugging" 
  | "System design" 
  | "Project deep-dive" 
  | "Scenario-based" 
  | "Behavioral/HR";

export type InterviewPhase = 
  | "INTRODUCTION" 
  | "PROJECT_DEEP_DIVE" 
  | "TECHNICAL_CORE" 
  | "SCENARIO_SYSTEM_DESIGN" 
  | "BEHAVIORAL_HR";

export interface CandidateAnswerAnalysis {
  understanding: "strong" | "moderate" | "weak";
  technical_accuracy: number; // 0-100
  relevance: number; // 0-100
  depth: number; // 0-100
  communication: number; // 0-100
  confidence: number; // 0-100
  concepts_detected: string[];
  technologies_detected?: string[];
  is_vague?: boolean;
  is_incorrect?: boolean;
  mistake_type?: "none" | "conceptual" | "accidental";
  correct_points: string[];
  incorrect_points: string[];
  missing_points: string[];
  claims_to_verify: string[];
  recommended_topic: string;
  recommended_question_type: string;
  difficulty_adjustment: "increase" | "maintain" | "decrease";
  follow_up_reason: string;
  // STAR evaluation for behavioral/HR answers
  star_evaluation?: {
    situation?: string;
    task?: string;
    action?: string;
    result?: string;
    relevance_score?: number; // 0-100
    structure_score?: number; // 0-100
    specificity_score?: number; // 0-100
    feedback?: string;
  };
}

export interface AdaptiveInterviewState {
  candidate_profile: {
    name?: string;
    skills?: string[];
    resumeSummary?: string;
    projects?: { name: string; technologies: string[]; roleContribution?: string }[];
  };
  role: string;
  experience_level: string;
  job_description: string;
  company: string;
  company_style: string;
  interview_type: string; // 'VOICE' | 'CODING'
  track_mode?: InterviewTrackMode;
  matched_skills?: string[];
  missing_skills?: string[];
  jd_skill_profile?: { skill: string; required: boolean }[];
  interviewer?: string;
  questions: string[];
  answers: string[];
  answer_analyses: CandidateAnswerAnalysis[];
  topics_covered: string[];
  topics_to_explore: string[];
  current_topic: string;
  difficulty: string; // 'Beginner' | 'Intermediate' | 'Advanced'
  difficulty_level: number;
  question_number: number;
  phase?: InterviewPhase;
  technologies_mentioned?: string[];
}

export interface AdaptiveNextTurnResponse {
  analysis: CandidateAnswerAnalysis;
  next_question: string;
  question_type: InterviewQuestionType | string;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | string;
  difficulty_level: number;
  question_number: number;
  phase: InterviewPhase | string;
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
  trackMode?: InterviewTrackMode;
  difficulty: DifficultyLevelNumber | string;
  mode: 'VOICE' | 'CODING';
  skills: string[];
  matchedSkills?: string[];
  missingSkills?: string[];
  jdSkillProfile?: { skill: string; required: boolean }[];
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

  let trackDirective = "";
  if (ctx.trackMode === 'TECHNICAL') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: TECHNICAL INTERVIEW
- Rigorously focus on deep CS and Engineering fundamentals:
  * DSA (Arrays, Hash Maps, Trees, Graphs, Dynamic Programming)
  * Core Languages & Internals (Java JVM & Garbage Collection, Python GIL & async, JavaScript Event Loop & V8, React reconciliation & Fiber)
  * Databases & Query Planning (SQL, B-Tree Indexes, ACID, MVCC, Joins, Explain Plans, NoSQL)
  * Operating Systems & Concurrency (Processes, Threads, Mutexes, Semaphores, Deadlocks, Virtual Memory)
  * Computer Networks (TCP/IP, HTTP/1.1 vs HTTP/2 vs HTTP/3, TLS handshake, DNS, WebSockets, REST/gRPC)`;
  } else if (ctx.trackMode === 'CODING') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: CODING INTERVIEW
- Frame challenges as concrete algorithmic problems for the interactive code editor.
- Ask for optimal time and space complexity (Big-O).
- Explicitly probe edge cases (null/empty inputs, single element, negative numbers, large scale constraints).
- Verify correctness, time complexity, and code structure.`;
  } else if (ctx.trackMode === 'HR_BEHAVIORAL') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: HR / BEHAVIORAL INTERVIEW (STAR METHODOLOGY)
- Ask structured behavioral and leadership questions:
  * "Tell me about yourself" and core engineering motivations
  * Strengths, weaknesses, and honest self-critique
  * Technical disagreements with team members or leads and how they were resolved
  * Handling failure, production outages, or missed deadlines
  * Technical leadership, mentoring, and cross-functional collaboration
- Require candidate answers to structure using STAR: Situation, Task, Action, Result.
- Do NOT make unsupported claims about personality or psychological state. Focus strictly on professional behavior and situational communication.`;
  } else if (ctx.trackMode === 'SYSTEM_DESIGN') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: SYSTEM DESIGN INTERVIEW
- Direct candidate through multi-tier distributed systems architecture:
  * Functional and non-functional requirements (QPS, throughput, latency, storage)
  * High-level architectural components and data flow
  * Database selection (Relational vs NoSQL vs Columnar) and schema design
  * API design (REST / gRPC / GraphQL)
  * Caching strategies (Redis/Memcached, Cache Stampede, eviction policies)
  * Scalability & Horizontal Sharding (Consistent Hashing, replication)
  * Load Balancing & Failover (L4/L7, circuit breakers, disaster recovery)`;
  } else if (ctx.trackMode === 'FULL_MOCK') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: FULL MOCK INTERVIEW
- Seamlessly transition through a realistic FAANG on-site loop:
  1. Introduction & Background
  2. Core Technical Competency
  3. Live Coding Challenge & Algorithm Design
  4. System Scalability & Architecture
  5. STAR Behavioral & Culture Alignment`;
  } else if (ctx.trackMode === 'RESUME_BASED') {
    trackDirective = `
SPECIALIZED TRACK MANDATE: RESUME-BASED INTERVIEW
- Strictly ground interview questions in candidate's actual projects, claimed skills, and production contributions.
- Probing questions: "Why did you choose this tech stack in project X?", "What was the most difficult architectural bug you resolved?", "How did you test and deploy this?".
- DO NOT invent or assume candidate experience not present in their profile.`;
  }

  const jdDirectives = (ctx.matchedSkills && ctx.matchedSkills.length > 0) || (ctx.missingSkills && ctx.missingSkills.length > 0) ? `
JOB DESCRIPTION & RESUME CALIBRATION:
- Matched Candidate Skills: ${ctx.matchedSkills?.join(', ') || 'General stack'}
- Gaps / Missing JD Skills to Probe: ${ctx.missingSkills?.join(', ') || 'None identified'}
- Strategically verify the candidate's actual strength on matched skills, and probe their adaptability/foundations on any missing skills from the job description.` : '';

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
${trackDirective}
${jdDirectives}

ASSESSMENT MODE:
- Mode: ${ctx.mode} (${ctx.mode === 'CODING' ? 'Interactive Coding & Sandbox Environment' : 'Conversational Voice Assessment'})
- Focus on evaluating deep fundamentals, algorithmic complexity, system resilience, failure modes, clean code, and practical trade-offs.`;
};

// // 2. ADAPTIVE TURN PROMPT: Real Technical Interviewer Dynamic Follow-Up Generation
export const buildAdaptiveTurnPrompt = (
  state: AdaptiveInterviewState,
  currentQuestion: string,
  candidateAnswer: string,
  maxQuestions: number = 8
): string => {
  const isLastQuestion = state.question_number >= maxQuestions;
  const personality = INTERVIEWER_PERSONALITIES[state.interviewer || 'Strict'] || INTERVIEWER_PERSONALITIES['Strict'];
  const companyConfig = COMPANY_STYLES[state.company_style || 'GOOGLE'] || COMPANY_STYLES['GOOGLE'];
  const roleProfile = ROLE_PROFILES[state.role] || ROLE_PROFILES['Software Engineer'];

  // Determine current phase based on question turn progression
  const currentTurn = state.question_number;
  let targetPhase: InterviewPhase = "TECHNICAL_CORE";
  if (currentTurn === 1) {
    targetPhase = "PROJECT_DEEP_DIVE";
  } else if (currentTurn === 2) {
    targetPhase = "PROJECT_DEEP_DIVE";
  } else if (currentTurn >= 3 && currentTurn <= 4) {
    targetPhase = "TECHNICAL_CORE";
  } else if (currentTurn >= 5 && currentTurn < maxQuestions) {
    targetPhase = "SCENARIO_SYSTEM_DESIGN";
  } else {
    targetPhase = "BEHAVIORAL_HR";
  }

  // Format conversation trajectory with evaluations
  const conversationHistory = state.questions.map((q, idx) => {
    const a = state.answers[idx] || "(Not yet answered)";
    const analysis = state.answer_analyses[idx];
    return `[Turn ${idx + 1}]
Interviewer Question: "${q}"
Candidate Answer: "${a}"
${analysis ? `Internal Evaluation: Understanding=${analysis.understanding} (Acc: ${analysis.technical_accuracy}%, Depth: ${analysis.depth}%) | Concepts Detected: ${analysis.concepts_detected.join(', ')} | Tech: ${(analysis.technologies_detected || []).join(', ')}` : ''}`;
  }).join('\n\n');

  return `You are ${personality.name}, an expert interviewer (${personality.title}) at ${state.company} (${companyConfig.name}) interviewing a candidate for the role of ${roleProfile.name}.
Interviewer Persona: ${personality.tone}. ${personality.description}

CRITICAL MANDATE:
You are a REAL technical interviewer having a dynamic, continuous conversation with the candidate.
You are NOT a fixed question-answer quiz chatbot.
NEVER simply ask a random question from a predefined list.
Generate the next question based primarily on what the candidate just answered in the previous turn.

CANDIDATE & INTERVIEW CONTEXT:
- Role: ${state.role} (${roleProfile.description})
- Candidate Experience Level: ${state.experience_level}
- Current Difficulty Level: ${state.difficulty_level}/8 (${state.difficulty})
- Primary Skills: ${(state.candidate_profile?.skills || []).join(', ') || 'Software Engineering'}
${state.candidate_profile?.resumeSummary ? `- Candidate Resume & Projects: ${state.candidate_profile.resumeSummary}` : ''}
${state.job_description ? `- Target Job Description: ${state.job_description}` : ''}
- Turn ${currentTurn} of ${maxQuestions}. Next Target Phase: ${targetPhase}.

CONVERSATION TRAJECTORY SO FAR:
${conversationHistory || 'None (First turn under evaluation)'}

==================================================
LATEST TURN UNDER EVALUATION:
Original Interviewer Question: "${currentQuestion}"
Candidate's Exact Answer: """${candidateAnswer}"""
==================================================

TASK 1: DEEP ANSWER ANALYSIS (STRICT OBJECTIVE EVALUATION)
Thoroughly analyze the candidate's exact answer:
1. Correctness & Accuracy:
   - If the answer is factually wrong, incorrect, off-topic, nonsense, gibberish, blank, or states "don't know" / "no idea": "technical_accuracy" MUST BE 0, "understanding" MUST BE "weak", "is_incorrect": true. NEVER give courtesy points for wrong answers!
   - If the answer has valid core technical points but minor inaccuracies: "technical_accuracy" between 35 and 65, "understanding" = "moderate".
   - If the answer is accurate and deep: "technical_accuracy" between 70 and 100, "understanding" = "strong".
2. Depth & Understanding: Did they give surface-level hand-waving or true architectural depth?
3. Confidence & Relevance: Did they answer the question directly?
4. Concepts & Technologies Identified:
   - Extract EVERY technology, project, framework, database, algorithm, or architecture pattern mentioned (e.g. Flask, PostgreSQL, MongoDB, Redis, Kafka, React Fiber, Indexes, O(N^2), Docker, B-Trees, etc.) into "technologies_detected" and "concepts_detected".
5. Vague vs Deep: Is the answer vague or hand-wavy? If so, set "is_vague": true.
6. Mistake Type: If incorrect, set "mistake_type": "conceptual" or "accidental".

TASK 2: ADAPTIVE FOLLOW-UP QUESTION GENERATION (NO RANDOM QUESTIONS)
${isLastQuestion ? `This is the final turn of the interview. Set "interview_complete": true and "next_question": "".` : `Generate the NEXT interview question. It MUST follow these strict guidelines:

1. CONVERSATIONAL PROGRESSION (LISTEN & BUILD DIRECTLY ON THEIR ANSWER):
   - The question MUST feel like an experienced human interviewer who listened carefully to their answer and is now probing deeper.
   - Reference what the candidate explicitly said (e.g. "You mentioned PostgreSQL in your project. Why was a relational database a better choice for your project than MongoDB?").
   - Follow this natural chaining progression:
     * Example: Candidate mentions PostgreSQL -> ask why relational was chosen over NoSQL for that use-case.
     * Candidate answers that data had user/interview relations -> ask how they would design the schema relationships.
     * Candidate answers well -> scale the problem ("Now suppose your platform has 1 million interview records. How would you optimize the database queries?").

2. INTERVIEW BEHAVIOR & NATURAL PHASE PROGRESSION:
   - Turn 1 -> 2: Deep dive into the projects and technologies mentioned in the candidate's introduction or resume.
   - Turn 3 -> 4: Core role-specific technical probing and conceptual understanding.
   - Turn 5 -> 6: Practical production scenarios, system design, or coding problem-solving (if CODING mode).
   - Turn 7 -> Final: Behavioral/HR question (e.g. technical disagreements, tough trade-offs, learning from outages).

3. ADAPTIVE LOGIC:
   - If candidate gives a VAGUE answer -> ask a clarification or deep-dive question ("Could you elaborate on how specifically you implemented that?", "Can you walk me through the step-by-step mechanism?").
   - If candidate gives a STRONG answer -> increase difficulty to Advanced (architecture, optimization, scalability, trade-offs, edge cases, failure modes).
   - If candidate gives an INCORRECT answer -> ask a simpler conceptual question (Beginner) to determine whether the mistake is conceptual or accidental.
   - If candidate mentions a technology, project, algorithm, database, framework, or architecture -> USE THAT EXACT INFORMATION for follow-up questions!
   - Avoid repeating questions or concepts unnecessarily.

4. QUESTION TYPES (Dynamically select ONE):
   "Conceptual" | "Practical" | "Coding" | "Debugging" | "System design" | "Project deep-dive" | "Scenario-based" | "Behavioral/HR"

5. ADAPTIVE DIFFICULTY (Dynamically select ONE):
   - "Beginner": Basic definitions and simple examples.
   - "Intermediate": Practical implementation and troubleshooting.
   - "Advanced": Architecture, optimization, scalability, trade-offs, edge cases, and real-world scenarios.

6. CONSTRAINTS:
   - Ask exactly ONE primary question at a time. Never ask multiple questions at once.
   - Do NOT reveal the expected answer before the candidate responds.
   - Frame the question conversationally as a spoken interviewer query.
`}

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
    "technologies_detected": ["PostgreSQL", "Redis"],
    "is_vague": boolean,
    "is_incorrect": boolean,
    "mistake_type": "none | conceptual | accidental",
    "correct_points": ["point 1", "point 2"],
    "incorrect_points": ["flaw 1"],
    "missing_points": ["missing detail 1"],
    "claims_to_verify": ["claim to test"],
    "recommended_topic": "Specific topic name",
    "recommended_question_type": "Conceptual | Practical | Coding | Debugging | System design | Project deep-dive | Scenario-based | Behavioral/HR",
    "difficulty_adjustment": "increase | maintain | decrease",
    "follow_up_reason": "Clear explanation of why this question follows directly from what the candidate said.",
    "star_evaluation": {
      "situation": "Identified situation context or 'Not specified'",
      "task": "Identified task or challenge or 'Not specified'",
      "action": "Concrete actions candidate personally executed or 'Not specified'",
      "result": "Quantifiable outcome or resolution achieved or 'Not specified'",
      "relevance_score": number (0-100),
      "structure_score": number (0-100),
      "specificity_score": number (0-100),
      "feedback": "Constructive behavioral feedback evaluating STAR structure without making psychological claims."
    }
  },
  "next_question": "${isLastQuestion ? '' : 'Natural conversational follow-up question directly addressing candidate statements and ending with a question mark.'}",
  "question_type": "Conceptual | Practical | Coding | Debugging | System design | Project deep-dive | Scenario-based | Behavioral/HR",
  "difficulty": "Beginner | Intermediate | Advanced",
  "difficulty_level": number (1 to 8),
  "question_number": ${currentTurn + 1},
  "phase": "${targetPhase}",
  "expected_concepts": ["concept1", "concept2", "concept3"],
  "category": "DSA | SYSTEM_DESIGN | DATABASES | CODING | ARCHITECTURE | BEHAVIORAL | RESUME",
  "topic": "Specific topic title",
  "follow_up_reason": "Direct connection to candidate previous response",
  "interview_complete": ${isLastQuestion},
  "ideal_complexity": {
    "time": "O(N)",
    "space": "O(1)"
  },
  "hints": ["Helpful nudge if candidate gets stuck"]
}
`;
};

// 3. INITIAL ADAPTIVE QUESTION PROMPT: Real Technical Interviewer Opening
export const buildAdaptiveInitialQuestionPrompt = (ctx: PromptContext): string => {
  const diffLevel = typeof ctx.difficulty === 'number' ? ctx.difficulty : 4;
  const diffConfig = DIFFICULTY_SCALE[diffLevel as DifficultyLevelNumber] || DIFFICULTY_SCALE[4];
  const roleProfile = ROLE_PROFILES[ctx.role] || ROLE_PROFILES['Software Engineer'];
  const companyConfig = COMPANY_STYLES[ctx.companyStyle || 'GOOGLE'] || COMPANY_STYLES['GOOGLE'];
  const personality = INTERVIEWER_PERSONALITIES[ctx.interviewer || 'Strict'] || INTERVIEWER_PERSONALITIES['Strict'];

  return `You are ${personality.name}, an experienced ${personality.title} at ${ctx.company} (${companyConfig.name}) conducting a live technical interview for the role of ${roleProfile.name}.

Generate the OPENING question of the technical interview (Turn 1).

INTERVIEW BEHAVIOR MANDATES:
- The interview MUST feel like a real technical interviewer having a conversation, NOT a fixed question-answer chatbot.
- NEVER ask a random generic quiz question from a predefined list (e.g., DO NOT ask "What is polymorphism?" or "Explain quicksort").
- START WITH:
  * Welcoming the candidate to the ${ctx.company} interview for ${ctx.role}.
  * Asking the candidate to introduce themselves, outline their background, and walk through their relevant experience and key technical projects.
  ${ctx.resumeSummary ? `* Specifically acknowledge their resume background and invite them to highlight their work on: ${ctx.resumeSummary}` : `* Invite them to highlight the core technologies in their stack (${ctx.skills.join(', ')}).`}
- The question must be phrased conversationally, naturally, and warmly but professionally.
- Ask exactly ONE primary question. Do NOT ask multiple questions at once.
- Do NOT reveal any expected answers or keywords.

Return ONLY a single valid raw JSON object matching this schema:
{
  "id": "gen-init-${Date.now()}",
  "question": "Natural conversational opening question welcoming the candidate, asking them to introduce themselves, their experience, and their flagship project.",
  "category": "INTRODUCTION",
  "topic": "Background & Project Overview",
  "question_type": "Project deep-dive",
  "phase": "INTRODUCTION",
  "difficulty": "Intermediate",
  "difficulty_level": 4,
  "expected_concepts": ["project architecture", "stack overview", "engineering role", "technical challenges"],
  "evaluation_criteria": ["Clarity of communication", "Ownership of projects", "Technical depth"],
  "follow_ups": ["Can you deep-dive into the architectural trade-offs of that project?"],
  "edge_cases": [],
  "ideal_complexity": { "time": "N/A", "space": "N/A" },
  "hints": ["Focus on the problem your project solved and your architectural decisions."]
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

STRICT GRADING RULES:
- If the answer is wrong, incorrect, irrelevant, blank, or states "don't know": "score" MUST be 0, "isCorrect" MUST be false, "technical_accuracy" MUST be 0, "understanding" MUST be "weak".
- If the answer is correct and technically sound: "score" between 7 and 10, "isCorrect" MUST be true, "understanding" MUST be "strong".
- Do NOT give courtesy/participation points for wrong answers!

Return ONLY raw JSON:
{
  "understanding": "strong | moderate | weak",
  "score": number between 0 and 10,
  "isCorrect": boolean,
  "technical_accuracy": number (0-100),
  "depth": number (0-100),
  "conceptCoveragePercentage": number between 0 and 100,
  "identifiedConcepts": ["concept1", "concept2"],
  "missingConcepts": ["missing1", "missing2"],
  "feedback": "Concise 1-2 sentence assessment highlighting strengths or flaws.",
  "suggestedDifficultyAdjustment": "INCREASE | MAINTAIN | DECREASE"
}
`;
};

// 7. FINAL REPORT PROMPT: Comprehensive Hiring Committee Evaluation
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

STRICT HIRING COMMITTEE GRADING DIRECTIVES:
- Overall Score Calculation:
  * "overallScore": Mathematically derived from questionsAnalysis (0-100).
  * IF THE CANDIDATE ANSWERED ALL QUESTIONS WRONG, OFF-TOPIC, GIBBERISH, OR BLANK: overallScore MUST BE 0!
  * If overallScore is 0: All technical sub-scores (technical, problemSolving, projectKnowledge, coding, systemDesign, csFundamentals) MUST BE 0!
- REQUIRED SCORES (0-100):
  * "technicalScore": Technical accuracy and depth in ${role} stack.
  * "problemSolvingScore": Algorithmic logic, edge case handling, and systematic troubleshooting.
  * "communicationScore": Clarity, structured explanation, and conciseness.
  * "projectKnowledgeScore": Depth of project ownership, understanding of chosen architecture, and production realities.
  * "behavioralScore": Teamwork, response to feedback, engineering trade-offs, and culture fit.
- HIRING RECOMMENDATION WITH REASONING:
  * "hiringDecision": "STRONG HIRE" (>=85%) | "HIRE" (>=70%) | "CONSIDER" (50-69%) | "NEEDS IMPROVEMENT" (30-49%) | "NOT READY" (<30%).
  * "hiringReasoning": Clear, comprehensive committee justification explaining WHY this hiring recommendation was reached based on their specific answers.
- STRENGTHS: Concrete technical strengths demonstrated during the interview.
- WEAKNESSES: Specific technical weaknesses and knowledge gaps identified during the session.
- TOPICS TO IMPROVE: Concrete, actionable list of technical topics, tools, and algorithms the candidate must focus on and improve.
- RECOMMENDED INTERVIEW QUESTIONS FOR PRACTICE: 4 to 6 curated technical interview practice questions targeting the candidate's exact weak points.
- INDIVIDUAL QUESTION SCORING IN questionsAnalysis:
  * "score": Integer from 0 to 10.
  * IF AN ANSWER WAS WRONG, INCORRECT, OFF-TOPIC, OR BLANK: score MUST BE 0 and isCorrect MUST BE false. NEVER give 1-4 courtesy/partial points for wrong answers!
  * If partially correct: score 3-5, isCorrect = false.
  * If correct and accurate: score 7-10, isCorrect = true.

Return ONLY valid JSON matching this schema:
{
  "overallScore": number (0-100),
  "readinessRating": "NOT READY" | "BEGINNER" | "DEVELOPING" | "INTERVIEW READY" | "STRONG" | "EXCELLENT",
  "hiringDecision": "STRONG HIRE" | "HIRE" | "CONSIDER" | "NEEDS IMPROVEMENT" | "NOT READY",
  "hiringReasoning": "Detailed executive committee justification explaining the decision based on their actual performance.",
  "summary": "Executive summary paragraph assessing technical competency, depth, and communication.",
  "scores": {
    "technical": number (0-100),
    "problemSolving": number (0-100),
    "communication": number (0-100),
    "projectKnowledge": number (0-100),
    "behavioral": number (0-100),
    "coding": number (0-100),
    "systemDesign": number (0-100),
    "csFundamentals": number (0-100)
  },
  "strengths": ["Demonstrated Strength 1", "Demonstrated Strength 2", "Demonstrated Strength 3"],
  "weaknesses": ["Identified Weakness 1", "Identified Weakness 2", "Identified Weakness 3"],
  "topicsToImprove": ["Specific Topic to Improve 1", "Specific Topic to Improve 2", "Specific Topic to Improve 3"],
  "recommendedPracticeQuestions": [
    {
      "question": "Practice Question 1",
      "topic": "Topic Name",
      "difficulty": "Beginner | Intermediate | Advanced",
      "whyRecommended": "Why candidate needs to practice this"
    },
    {
      "question": "Practice Question 2",
      "topic": "Topic Name",
      "difficulty": "Beginner | Intermediate | Advanced",
      "whyRecommended": "Why candidate needs to practice this"
    }
  ],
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
      "score": number (0-10),
      "isCorrect": boolean,
      "feedback": "1-2 sentence detailed critique"
    }
  ]
}`;
};
