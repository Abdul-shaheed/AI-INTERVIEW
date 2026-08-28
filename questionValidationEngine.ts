// Question Validation & Anti-Memorization Engine
// Guarantees quality, uniqueness, non-triviality, and accuracy of generated interview questions.

export interface QuestionValidationResult {
  isValid: boolean;
  score: number; // 0 - 100
  reasons: string[];
  suggestedAction: 'APPROVE' | 'REPLACE' | 'REFINE';
}

export interface AntiMemorizationCheck {
  isDuplicateOrTooSimilar: boolean;
  similarityScore: number; // 0.0 to 1.0
  matchedQuestionText?: string;
  fingerprint: string;
}

// Generates a canonical semantic fingerprint for a question
export const generateQuestionFingerprint = (questionText: string, category: string, topic?: string): string => {
  const clean = questionText
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => !['what', 'how', 'why', 'explain', 'design', 'implement', 'write', 'given', 'an', 'a', 'the', 'is', 'in', 'to', 'for', 'of', 'and', 'with'].includes(word))
    .slice(0, 8)
    .sort()
    .join('-');

  const catPrefix = (category || 'GEN').slice(0, 3).toUpperCase();
  const topPrefix = (topic || 'TOP').slice(0, 3).toUpperCase();
  return `${catPrefix}_${topPrefix}_${clean}`;
};

// Calculates Jaccard / Token-overlap similarity between two question texts
export const calculateQuestionSimilarity = (textA: string, textB: string): number => {
  if (!textA || !textB) return 0;
  
  const extractTokens = (t: string) => new Set(
    t.toLowerCase()
     .replace(/[^\w\s]/g, '')
     .split(/\s+/)
     .filter(w => w.length > 2 && !['what', 'how', 'why', 'explain', 'design', 'using', 'would', 'could', 'describe', 'given', 'find', 'such', 'that', 'they', 'with', 'from'].includes(w))
  );

  const tokensA = extractTokens(textA);
  const tokensB = extractTokens(textB);

  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersectionCount = 0;
  tokensA.forEach(token => {
    if (tokensB.has(token)) intersectionCount++;
  });

  const unionSize = new Set([...tokensA, ...tokensB]).size;
  return unionSize > 0 ? intersectionCount / unionSize : 0;
};

// Checks if a candidate question is too similar to any previously asked or queued questions
export const checkAntiMemorization = (
  candidateQuestion: string,
  askedQuestions: string[],
  category: string,
  threshold = 0.55
): AntiMemorizationCheck => {
  const currentFingerprint = generateQuestionFingerprint(candidateQuestion, category);

  for (const prevQuestion of askedQuestions) {
    const similarity = calculateQuestionSimilarity(candidateQuestion, prevQuestion);
    if (similarity >= threshold) {
      return {
        isDuplicateOrTooSimilar: true,
        similarityScore: similarity,
        matchedQuestionText: prevQuestion,
        fingerprint: currentFingerprint
      };
    }
  }

  return {
    isDuplicateOrTooSimilar: false,
    similarityScore: 0,
    fingerprint: currentFingerprint
  };
};

// Validates a generated question object against interview standards
export const validateGeneratedQuestion = (
  q: {
    question: string;
    category?: string;
    expectedConcepts?: string[];
    evaluationCriteria?: string[];
    difficulty?: string | number;
    timeLimit?: number | string;
    idealComplexity?: { time?: string; space?: string };
    followUps?: string[];
  },
  role: string
): QuestionValidationResult => {
  const reasons: string[] = [];
  let score = 100;

  if (!q.question || q.question.trim().length < 20) {
    reasons.push('Question statement is too brief or empty.');
    score -= 40;
  }

  if (q.question && !q.question.includes('?')) {
    reasons.push('Question statement does not end with a question mark.');
    score -= 10;
  }

  // Check if question contains trivial quiz patterns
  const trivialPatterns = [
    /what does [a-z0-9]+ stand for/i,
    /what is the full form/i,
    /who invented/i,
    /which year was .* released/i
  ];
  if (trivialPatterns.some(pattern => pattern.test(q.question))) {
    reasons.push('Question contains low-value trivia rather than engineering problem solving.');
    score -= 50;
  }

  // Check expected concepts
  if (!q.expectedConcepts || !Array.isArray(q.expectedConcepts) || q.expectedConcepts.length === 0) {
    reasons.push('Missing hidden evaluation concepts / expected keywords.');
    score -= 20;
  }

  // Check evaluation criteria
  if (!q.evaluationCriteria || !Array.isArray(q.evaluationCriteria) || q.evaluationCriteria.length === 0) {
    reasons.push('Missing structured evaluation criteria.');
    score -= 15;
  }

  const isValid = score >= 60;
  const suggestedAction: 'APPROVE' | 'REPLACE' | 'REFINE' = 
    score >= 80 ? 'APPROVE' : (score >= 60 ? 'REFINE' : 'REPLACE');

  return {
    isValid,
    score,
    reasons,
    suggestedAction
  };
};
