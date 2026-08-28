// Automated test verification script for AI Interview Question Engine
import { 
  DIFFICULTY_SCALE, 
  ROLE_PROFILES, 
  COMPANY_STYLES, 
  QUESTION_CATEGORIES, 
  INTERVIEWER_PERSONALITIES,
  mapDifficultyToString,
  mapStringToDifficulty
} from './interviewTaxonomy.js';

import { 
  generateQuestionFingerprint, 
  calculateQuestionSimilarity, 
  checkAntiMemorization, 
  validateGeneratedQuestion 
} from './questionValidationEngine.js';

import { 
  getQuestionsDatabase, 
  queryQuestions 
} from './questionDatabase.js';

import {
  buildSystemInterviewerPrompt,
  buildQuestionGeneratorPrompt,
  buildFollowUpPrompt,
  buildAnswerEvaluatorPrompt,
  buildFinalReportPrompt
} from './promptArchitecture.js';

console.log("==================================================");
console.log("RUNNING AI INTERVIEW ENGINE VERIFICATION TESTS");
console.log("==================================================");

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${testName}`);
  }
}

// TEST SUITE 1: Taxonomy & Roles
console.log("\n--- TEST SUITE 1: Taxonomy & Roles ---");
assert(Object.keys(QUESTION_CATEGORIES).length === 12, "12 Core Question Categories Defined");
assert(Object.keys(ROLE_PROFILES).length >= 24, "24+ Professional Roles Configured");
assert(Object.keys(COMPANY_STYLES).length >= 7, "Company Styles (Google, Meta, Amazon, Microsoft, Startup, Bengaluru Tech, Custom) Configured");
assert(Object.keys(DIFFICULTY_SCALE).length === 8, "8-Level Adaptive Difficulty Scale Defined");
assert(mapStringToDifficulty('Hard') === 6, "mapStringToDifficulty('Hard') returns 6");
assert(mapDifficultyToString(8) === 'Expert', "mapDifficultyToString(8) returns 'Expert'");

// TEST SUITE 2: Anti-Memorization & Fingerprinting
console.log("\n--- TEST SUITE 2: Anti-Memorization & Fingerprinting ---");
const q1 = "Given an array of integers nums and an integer target, return indices of two numbers adding to target.";
const q2 = "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.";
const q3 = "Design a distributed rate limiter using token bucket algorithm in Redis.";

const sim1_2 = calculateQuestionSimilarity(q1, q2);
const sim1_3 = calculateQuestionSimilarity(q1, q3);

assert(sim1_2 >= 0.70, `Similar questions similarity score (${sim1_2.toFixed(2)}) is high (>=0.70)`);
assert(sim1_3 < 0.2, `Dissimilar questions similarity score (${sim1_3.toFixed(2)}) is low (<0.2)`);

const antiDupResult = checkAntiMemorization(q1, [q2], "DSA");
assert(antiDupResult.isDuplicateOrTooSimilar === true, "Anti-memorization detects near-duplicate problem statement");

const antiDupDifferent = checkAntiMemorization(q3, [q1], "SYSTEM_DESIGN");
assert(antiDupDifferent.isDuplicateOrTooSimilar === false, "Anti-memorization approves unique problem statement");

// TEST SUITE 3: Question Validation Engine
console.log("\n--- TEST SUITE 3: Question Validation Engine ---");
const validQ = {
  question: "How do you handle distributed cache stampedes using single-flight mutex locking in Redis?",
  category: "SYSTEM_DESIGN",
  expectedConcepts: ["cache stampede", "distributed lock", "mutex", "ttl", "redis"],
  evaluationCriteria: ["Lock acquisition timeout", "Cache eviction", "Concurrency"],
  difficulty: "Hard",
  timeLimit: 1200,
  idealComplexity: { time: "O(1)", space: "O(K)" }
};

const validationRes = validateGeneratedQuestion(validQ, "Backend Developer");
assert(validationRes.isValid === true, "Valid technical question passes validation engine");
assert(validationRes.score >= 80, `Validation score (${validationRes.score}) is >= 80`);

const invalidQ = {
  question: "What does HTML stand for?",
  category: "INTRODUCTION",
  expectedConcepts: [],
  evaluationCriteria: []
};

const invalidRes = validateGeneratedQuestion(invalidQ, "Frontend Developer");
assert(invalidRes.isValid === false, "Trivial/low-value question fails validation");

// TEST SUITE 4: Question Database Queries & Coverage
console.log("\n--- TEST SUITE 4: Question Database & Query Engine ---");
const allQuestions = getQuestionsDatabase();
assert(allQuestions.length >= 800, `Question database contains ${allQuestions.length} curated & synthetic questions`);

const dsaQuestions = queryQuestions({ category: 'DSA' });
assert(dsaQuestions.length > 0, `DSA category queries return ${dsaQuestions.length} questions`);

const googleQuestions = queryQuestions({ company: 'Google' });
assert(googleQuestions.length > 0, `Google company queries return ${googleQuestions.length} questions`);

const hardQuestions = queryQuestions({ difficulty: 'Hard' });
assert(hardQuestions.length > 0, `Hard difficulty queries return ${hardQuestions.length} questions`);

// TEST SUITE 5: Modular Prompt Generation
console.log("\n--- TEST SUITE 5: Modular Prompt Generation ---");
const promptCtx = {
  role: "Backend Developer",
  interviewer: "Strict",
  company: "Google",
  companyStyle: "GOOGLE",
  difficulty: 6,
  mode: "CODING",
  skills: ["Go", "Distributed Systems", "Redis", "Kafka"],
  topic: "System Design",
  round: "Technical Round 2",
  resumeSummary: "Built distributed event processing pipeline handling 100k QPS in Go.",
  candidateAnswer: "I used Redis for caching."
};

const sysPrompt = buildSystemInterviewerPrompt(promptCtx);
assert(sysPrompt.includes("Sarah Chen") && sysPrompt.includes("Google"), "System Interviewer prompt generated with persona and company context");

const genPrompt = buildQuestionGeneratorPrompt(promptCtx);
assert(genPrompt.includes("Level 6 / 8 (Hard)") && genPrompt.includes("idealComplexity"), "Question generator prompt generated with Section 8 JSON schema");

const followUpPrompt = buildFollowUpPrompt(promptCtx);
assert(followUpPrompt.includes("PROBE_WHY") && followUpPrompt.includes("Redis"), "Follow-up prompt generated probing candidate statement");

const reportPrompt = buildFinalReportPrompt([], "Backend Developer", "Strict", "Google");
assert(reportPrompt.includes("readinessRating") && reportPrompt.includes("learningRoadmap"), "Final report prompt generated with readiness ratings and calendar plan");

console.log("\n==================================================");
console.log(`TEST RESULTS: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log("==================================================");

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
