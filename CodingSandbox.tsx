import React, { useState, useEffect } from 'react';
import { 
  Play, CheckCircle2, XCircle, AlertTriangle, Code, 
  Terminal, Sparkles, RefreshCw, Layers, Clock, Zap
} from 'lucide-react';
import { geminiService } from './geminiService';

export type CodingLanguage = 'javascript' | 'python' | 'java' | 'cpp' | 'c';

interface CodingSandboxProps {
  problemStatement: string;
  role: string;
  initialCode?: string;
  onChangeCode: (code: string) => void;
  verbalNotes: string;
  onChangeVerbalNotes: (notes: string) => void;
  onRunSuccess?: (results: any) => void;
}

const LANGUAGE_TEMPLATES: Record<CodingLanguage, { name: string; template: string }> = {
  javascript: {
    name: 'JavaScript (Node.js)',
    template: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}
`
  },
  python: {
    name: 'Python 3',
    template: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        lookup = {}
        for idx, val in enumerate(nums):
            complement = target - val
            if complement in lookup:
                return [lookup[complement], idx]
            lookup[val] = idx
        return []
`
  },
  java: {
    name: 'Java 17 (OpenJDK)',
    template: `import java.util.HashMap;
import java.util.Map;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[0];
    }
}
`
  },
  cpp: {
    name: 'C++ (g++ 20)',
    template: `#include <vector>
#include <unordered_map>

class Solution {
public:
    std::vector<int> twoSum(std::vector<int>& nums, int target) {
        std::unordered_map<int, int> lookup;
        for (int i = 0; i < nums.size(); ++i) {
            int complement = target - nums[i];
            if (lookup.find(complement) != lookup.end()) {
                return {lookup[complement], i};
            }
            lookup[nums[i]] = i;
        }
        return {};
    }
};
`
  },
  c: {
    name: 'C (GCC 11)',
    template: `#include <stdio.h>
#include <stdlib.h>

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    int* result = (int*)malloc(2 * sizeof(int));
    *returnSize = 2;
    for (int i = 0; i < numsSize; i++) {
        for (int j = i + 1; j < numsSize; j++) {
            if (nums[i] + nums[j] == target) {
                result[0] = i;
                result[1] = j;
                return result;
            }
        }
    }
    *returnSize = 0;
    return NULL;
}
`
  }
};

export default function CodingSandbox({
  problemStatement,
  role,
  initialCode,
  onChangeCode,
  verbalNotes,
  onChangeVerbalNotes,
  onRunSuccess
}: CodingSandboxProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<CodingLanguage>('javascript');
  const [code, setCode] = useState(initialCode || LANGUAGE_TEMPLATES['javascript'].template);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'testcases' | 'notes'>('editor');
  
  const [evalResult, setEvalResult] = useState<{
    testCases: { id: number; input: string; expectedOutput: string; actualOutput: string; passed: boolean; error?: string }[];
    allPassed: boolean;
    timeComplexity: string;
    spaceComplexity: string;
    codeQualityScore: number;
    correctnessScore: number;
    edgeCaseAnalysis: string;
    suggestions: string;
  } | null>(null);

  // Sync initial code when template changes
  const handleLanguageChange = (newLang: CodingLanguage) => {
    setSelectedLanguage(newLang);
    const template = LANGUAGE_TEMPLATES[newLang].template;
    setCode(template);
    onChangeCode(template);
    setEvalResult(null);
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCode(e.target.value);
    onChangeCode(e.target.value);
  };

  const handleRunTestCases = async () => {
    setIsRunning(true);
    try {
      const result = await geminiService.evaluateCodeExecution(
        code,
        LANGUAGE_TEMPLATES[selectedLanguage].name,
        problemStatement
      );
      setEvalResult(result);
      setActiveTab('testcases');
      if (onRunSuccess) onRunSuccess(result);
    } catch (err) {
      console.warn("Code execution error:", err);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div style={styles.sandboxWrapper}>
      {/* Editor Top Bar: Language Selector & Actions */}
      <div style={styles.toolbar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))', textTransform: 'uppercase' }}>
            Language:
          </span>
          {(['javascript', 'python', 'java', 'cpp', 'c'] as CodingLanguage[]).map((lang) => (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang)}
              style={{
                ...styles.langBtn,
                backgroundColor: selectedLanguage === lang ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                borderColor: selectedLanguage === lang ? 'hsl(var(--accent-emerald))' : 'rgba(255, 255, 255, 0.08)',
                color: selectedLanguage === lang ? 'hsl(var(--accent-emerald))' : 'hsl(var(--text-muted))'
              }}
            >
              {lang === 'javascript' ? 'JS' : lang.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            className="btn-premium btn-premium-primary"
            onClick={handleRunTestCases}
            disabled={isRunning || !code.trim()}
            style={{ padding: '6px 16px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {isRunning ? (
              <>
                <RefreshCw size={13} className="animate-spin" /> Running Tests...
              </>
            ) : (
              <>
                <Play size={13} fill="currentColor" /> Run & Test Cases
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={styles.tabBar}>
        <button
          onClick={() => setActiveTab('editor')}
          style={{
            ...styles.tabBtn,
            borderBottomColor: activeTab === 'editor' ? 'hsl(var(--accent-secondary))' : 'transparent',
            color: activeTab === 'editor' ? 'white' : 'hsl(var(--text-muted))'
          }}
        >
          <Code size={13} /> Code Editor ({LANGUAGE_TEMPLATES[selectedLanguage].name})
        </button>
        <button
          onClick={() => setActiveTab('testcases')}
          style={{
            ...styles.tabBtn,
            borderBottomColor: activeTab === 'testcases' ? 'hsl(var(--accent-secondary))' : 'transparent',
            color: activeTab === 'testcases' ? 'white' : 'hsl(var(--text-muted))'
          }}
        >
          <Terminal size={13} /> Test Cases {evalResult ? (evalResult.allPassed ? '✓ (All Pass)' : '⚠️ (Failures)') : ''}
        </button>
        <button
          onClick={() => setActiveTab('notes')}
          style={{
            ...styles.tabBtn,
            borderBottomColor: activeTab === 'notes' ? 'hsl(var(--accent-secondary))' : 'transparent',
            color: activeTab === 'notes' ? 'white' : 'hsl(var(--text-muted))'
          }}
        >
          <Layers size={13} /> Verbal Notes & Complexity
        </button>
      </div>

      {/* Editor Body */}
      {activeTab === 'editor' && (
        <div style={styles.editorContainer}>
          <textarea
            value={code}
            onChange={handleCodeChange}
            placeholder={`// Write your ${LANGUAGE_TEMPLATES[selectedLanguage].name} solution here...`}
            spellCheck={false}
            style={styles.codeTextarea}
          />
        </div>
      )}

      {/* Test Cases Results Tab */}
      {activeTab === 'testcases' && (
        <div style={styles.testCasesPane}>
          {evalResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Summary Banner */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: evalResult.allPassed ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
                border: evalResult.allPassed ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(244, 63, 94, 0.3)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {evalResult.allPassed ? (
                    <CheckCircle2 size={18} color="hsl(var(--accent-emerald))" />
                  ) : (
                    <XCircle size={18} color="hsl(var(--accent-rose))" />
                  )}
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: evalResult.allPassed ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))' }}>
                    {evalResult.testCases.filter(t => t.passed).length} / {evalResult.testCases.length} Test Cases Passed
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem' }}>
                  <span style={{ color: 'hsl(var(--accent-secondary))' }}>
                    Time: <strong>{evalResult.timeComplexity}</strong>
                  </span>
                  <span style={{ color: 'hsl(var(--accent-primary))' }}>
                    Space: <strong>{evalResult.spaceComplexity}</strong>
                  </span>
                  <span style={{ color: 'hsl(var(--accent-emerald))' }}>
                    Quality: <strong>{evalResult.codeQualityScore}%</strong>
                  </span>
                </div>
              </div>

              {/* Individual Test Cases List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {evalResult.testCases.map((tc) => (
                  <div
                    key={tc.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.06)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'white' }}>
                        Test Case {tc.id}
                      </span>
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: tc.passed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                        color: tc.passed ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))'
                      }}>
                        {tc.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.72rem' }}>
                      <div style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)', padding: '6px 8px', borderRadius: '6px' }}>
                        <span style={{ color: 'hsl(var(--text-muted))', display: 'block' }}>Input:</span>
                        <code style={{ color: 'white' }}>{tc.input}</code>
                      </div>
                      <div style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)', padding: '6px 8px', borderRadius: '6px' }}>
                        <span style={{ color: 'hsl(var(--text-muted))', display: 'block' }}>Output:</span>
                        <code style={{ color: tc.passed ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))' }}>
                          {tc.actualOutput}
                        </code>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Edge Case & Feedback Box */}
              <div style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: 'rgba(139, 92, 246, 0.05)',
                border: '1px solid rgba(139, 92, 246, 0.15)',
                fontSize: '0.75rem'
              }}>
                <div style={{ fontWeight: 700, color: 'hsl(var(--accent-secondary))', marginBottom: '2px' }}>
                  ⚡ Edge Case & Complexity Review:
                </div>
                <div style={{ color: 'hsl(var(--text-bright))', marginBottom: '4px' }}>
                  {evalResult.edgeCaseAnalysis}
                </div>
                <div style={{ color: 'hsl(var(--text-muted))' }}>
                  {evalResult.suggestions}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'hsl(var(--text-muted))' }}>
              <Terminal size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>No test cases executed yet</div>
              <p style={{ fontSize: '0.75rem', marginTop: '4px' }}>
                Write your code in the editor tab and click "Run & Test Cases" to run test cases and Big-O complexity evaluation.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Verbal Notes Tab */}
      {activeTab === 'notes' && (
        <div style={styles.notesPane}>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '6px' }}>
            Candidate Verbal Walkthrough & Big-O Explanation:
          </label>
          <textarea
            value={verbalNotes}
            onChange={(e) => onChangeVerbalNotes(e.target.value)}
            placeholder="Explain your approach step-by-step: how you traversed data, why this data structure was chosen, edge cases considered, and expected Big-O runtime..."
            style={styles.notesTextarea}
          />
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sandboxWrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    borderRadius: '16px',
    backgroundColor: '#0a0c12',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    overflow: 'hidden'
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 14px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)'
  },
  langBtn: {
    padding: '3px 8px',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: 700,
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'all 0.15s ease'
  },
  tabBar: {
    display: 'flex',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
    padding: '0 8px'
  },
  tabBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    fontSize: '0.75rem',
    fontWeight: 600,
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  editorContainer: {
    flex: 1,
    display: 'flex',
    minHeight: '260px',
    padding: '8px'
  },
  codeTextarea: {
    width: '100%',
    height: '100%',
    minHeight: '260px',
    padding: '12px',
    borderRadius: '10px',
    backgroundColor: '#07090e',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    color: '#a7f3d0',
    fontFamily: 'Fira Code, Consolas, Monaco, monospace',
    fontSize: '0.85rem',
    lineHeight: '1.5',
    resize: 'none',
    outline: 'none'
  },
  testCasesPane: {
    flex: 1,
    padding: '14px',
    overflowY: 'auto',
    minHeight: '260px'
  },
  notesPane: {
    flex: 1,
    padding: '14px',
    display: 'flex',
    flexDirection: 'column'
  },
  notesTextarea: {
    flex: 1,
    minHeight: '220px',
    padding: '12px',
    borderRadius: '10px',
    backgroundColor: '#07090e',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    color: 'hsl(var(--text-bright))',
    fontFamily: 'Inter, sans-serif',
    fontSize: '0.85rem',
    lineHeight: '1.5',
    resize: 'none'
  }
};
