import React, { useState } from 'react';
import { 
  FileText, CheckCircle2, AlertTriangle, Sparkles, Upload, 
  ArrowRight, Briefcase, Check, X, RefreshCw, Layers
} from 'lucide-react';
import { geminiService } from './geminiService';

interface JobDescriptionAnalyzerProps {
  initialJd?: string;
  calibratedSkills: string[];
  resumeReport?: any;
  onApplyCalibration: (data: {
    jobDescription: string;
    jdAnalysis: any;
    resumeJdMatch: any;
    recommendedSkills: string[];
  }) => void;
  onClose?: () => void;
}

const SAMPLE_JDS: Record<string, string> = {
  'Software Engineer': `Role: Software Engineer (Full Stack & Systems)
Location: Bengaluru / Remote

About the Role:
We are looking for a Software Engineer to join our core product engineering team. You will build high-concurrency web microservices, scalable distributed APIs, and maintain our database systems.

Required Qualifications & Skills:
- Strong proficiency in Java or Python and modern JavaScript/TypeScript (React).
- Solid foundation in Data Structures & Algorithms (DSA), time/space complexity optimization, and OOP design.
- Hands-on experience with Relational Databases (SQL, PostgreSQL, MySQL) including query indexing and ACID transactions.
- Experience building RESTful APIs and microservice architectures.
- Experience with Git version control and modern testing practices.

Preferred Qualifications:
- Experience with Docker, Kubernetes, and AWS cloud infrastructure.
- Familiarity with Redis in-memory caching and distributed message queues (Apache Kafka).
- Understanding of System Design scalability and load balancing.`,

  'Backend Architect': `Role: Senior Backend & Distributed Systems Engineer
About the Role:
You will architect high-throughput backend services capable of handling millions of requests per second with sub-10ms latencies.

Required Skills:
- Deep experience with Java (Spring Boot) or Python or Go.
- Expertise in Database Query Tuning, B-Tree Indexes, Horizontal Sharding, and Concurrency.
- Strong mastery of System Design, CAP Theorem, and Distributed Locking (Redis / Zookeeper).
- Advanced Data Structures and Algorithm optimization (DSA).
- Experience with event-driven architectures using Apache Kafka.

Preferred Skills:
- Cloud-native deployments on AWS / Kubernetes.
- High availability payment systems, idempotency keys, and Saga distributed transactions.`,

  'Frontend Lead': `Role: Senior Frontend Engineer (React & Web Performance)
About the Role:
Drive our responsive web applications and scale our design systems with focus on runtime performance and Core Web Vitals.

Required Skills:
- Expert in JavaScript (ES6+), TypeScript, and React architecture.
- In-depth understanding of React Virtual DOM reconciliation, Fiber scheduler, and state management.
- Solid understanding of web fundamentals: DOM, CSS architecture, browser rendering pipeline, and Core Web Vitals (LCP, CLS, FID).
- Experience writing automated unit and integration tests (Jest, React Testing Library).

Preferred Skills:
- Next.js SSR/SSG, GraphQL, and micro-frontend architecture.
- WebSockets real-time state synchronization.`
};

export default function JobDescriptionAnalyzer({
  initialJd = '',
  calibratedSkills = [],
  resumeReport,
  onApplyCalibration,
  onClose
}: JobDescriptionAnalyzerProps) {
  const [jdText, setJdText] = useState(initialJd);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [jdAnalysis, setJdAnalysis] = useState<any>(null);
  const [matchResult, setMatchResult] = useState<any>(null);

  const handleAnalyze = async () => {
    if (!jdText.trim()) return;
    setIsAnalyzing(true);
    try {
      const analysis = await geminiService.analyzeJobDescription(jdText);
      setJdAnalysis(analysis);

      // Perform Resume + JD match if candidate resume/skills are available
      const skillsToMatch = calibratedSkills.length > 0 ? calibratedSkills : ['React', 'JavaScript', 'Node.js', 'SQL'];
      const match = geminiService.matchResumeWithJD(skillsToMatch, resumeReport, analysis);
      setMatchResult(match);
    } catch (err) {
      console.warn("JD analysis error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApply = () => {
    if (!jdAnalysis) return;
    const combinedSkills = Array.from(new Set([
      ...jdAnalysis.requiredSkills,
      ...calibratedSkills
    ]));

    onApplyCalibration({
      jobDescription: jdText,
      jdAnalysis,
      resumeJdMatch: matchResult,
      recommendedSkills: combinedSkills
    });

    if (onClose) onClose();
  };

  const loadSample = (sampleKey: string) => {
    const text = SAMPLE_JDS[sampleKey] || '';
    setJdText(text);
  };

  return (
    <div style={styles.container} className="glass-panel">
      {/* Header */}
      <div style={styles.headerRow}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={styles.iconCircle}>
            <Briefcase size={20} color="hsl(var(--accent-secondary))" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>
              Job Description (JD) Skill Analyzer & Matching
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>
              Extract required technical competencies and compare against your resume profile to calibrate custom interview questions.
            </p>
          </div>
        </div>

        {onClose && (
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={18} />
          </button>
        )}
      </div>

      {/* Quick Sample JD Buttons */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Try sample JD:</span>
        {Object.keys(SAMPLE_JDS).map(key => (
          <button
            key={key}
            onClick={() => loadSample(key)}
            className="btn-premium btn-premium-secondary"
            style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '6px' }}
          >
            {key}
          </button>
        ))}
      </div>

      {/* JD Input Area */}
      <div style={{ marginBottom: '16px' }}>
        <textarea
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Paste Job Description here (responsibilities, required skills, preferred qualifications)..."
          style={styles.textarea}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
          <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))' }}>
            {jdText.length > 0 ? `${jdText.split(/\s+/).filter(Boolean).length} words entered` : 'Supports pasted job postings and descriptions'}
          </span>
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !jdText.trim()}
            className="btn-premium btn-premium-primary"
            style={{ padding: '8px 20px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {isAnalyzing ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Analyzing Job Profile...
              </>
            ) : (
              <>
                <Sparkles size={14} /> Analyze & Extract Skills Profile
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Results Display */}
      {jdAnalysis && (
        <div style={styles.resultsGrid}>
          {/* Left: Extracted Skill Profile */}
          <div style={styles.resultCard}>
            <div style={styles.sectionHeader}>
              <CheckCircle2 size={16} color="hsl(var(--accent-emerald))" />
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white' }}>
                Extracted Job Profile: {jdAnalysis.roleTitle}
              </h4>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginBottom: '12px' }}>
              {jdAnalysis.summary}
            </p>

            <div style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--accent-secondary))', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                Required Skills Checklist
              </span>
              <div style={styles.checklist}>
                {jdAnalysis.requiredSkills.map((skill: string, idx: number) => (
                  <div key={idx} style={styles.checkItem}>
                    <span style={{ color: 'white', fontWeight: 600 }}>{skill}</span>
                    <span style={{ color: 'hsl(var(--accent-emerald))', fontWeight: 800, fontSize: '0.85rem' }}>✓ Required</span>
                  </div>
                ))}
              </div>
            </div>

            {jdAnalysis.preferredSkills.length > 0 && (
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-muted))', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Preferred / Bonus Qualifications
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {jdAnalysis.preferredSkills.map((sk: string, idx: number) => (
                    <span key={idx} style={styles.bonusTag}>{sk}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Resume vs JD Matching Comparison */}
          {matchResult && (
            <div style={styles.resultCard}>
              <div style={styles.sectionHeader}>
                <Layers size={16} color="hsl(var(--accent-primary))" />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white' }}>
                  Resume vs JD Alignment Comparison
                </h4>
                <span style={{
                  marginLeft: 'auto',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  color: matchResult.matchScore >= 70 ? 'hsl(var(--accent-emerald))' : matchResult.matchScore >= 50 ? 'hsl(var(--accent-amber))' : 'hsl(var(--accent-rose))',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid currentColor'
                }}>
                  {matchResult.matchScore}% Match
                </span>
              </div>

              <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginBottom: '12px' }}>
                {matchResult.alignmentSummary}
              </p>

              {/* Matched Skills */}
              <div style={{ marginBottom: '10px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'hsl(var(--accent-emerald))', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                  ✓ Matched Skills ({matchResult.matchedSkills.length})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {matchResult.matchedSkills.map((sk: string, idx: number) => (
                    <span key={idx} style={styles.matchedTag}>
                      <Check size={11} /> {sk}
                    </span>
                  ))}
                </div>
              </div>

              {/* Missing / Weak Skills */}
              <div style={{ marginBottom: '10px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'hsl(var(--accent-rose))', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                  ⚠️ Missing / Weak Skills to Target ({matchResult.missingSkills.length})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {matchResult.missingSkills.map((sk: string, idx: number) => (
                    <span key={idx} style={styles.missingTag}>
                      <AlertTriangle size={11} /> {sk}
                    </span>
                  ))}
                </div>
              </div>

              {/* Relevant Candidate Projects */}
              {matchResult.relevantProjects.length > 0 && (
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'hsl(var(--accent-secondary))', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                    Flagship Relevant Projects
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {matchResult.relevantProjects.map((p: any, idx: number) => (
                      <div key={idx} style={styles.projectItem}>
                        <div style={{ fontWeight: 600, color: 'white', fontSize: '0.78rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>{p.relevanceReason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      {jdAnalysis && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', gap: '10px' }}>
          {onClose && (
            <button className="btn-premium btn-premium-secondary" onClick={onClose} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              Cancel
            </button>
          )}
          <button
            className="btn-premium btn-premium-primary"
            onClick={handleApply}
            style={{ padding: '8px 24px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            Apply JD Profile to Interview Chamber <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '24px',
    borderRadius: '20px',
    backgroundColor: 'rgba(12, 14, 20, 0.95)',
    border: '1px solid rgba(139, 92, 246, 0.25)',
    width: '100%',
    marginBottom: '20px'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px'
  },
  iconCircle: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    border: '1px solid rgba(6, 182, 212, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    cursor: 'pointer',
    padding: '4px'
  },
  textarea: {
    width: '100%',
    minHeight: '120px',
    padding: '12px 14px',
    borderRadius: '12px',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.85rem',
    fontFamily: 'Inter, sans-serif',
    lineHeight: '1.5',
    resize: 'vertical'
  },
  resultsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '16px',
    marginTop: '16px'
  },
  resultCard: {
    padding: '16px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px'
  },
  checklist: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  checkItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 10px',
    borderRadius: '8px',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    border: '1px solid rgba(16, 185, 129, 0.15)',
    fontSize: '0.8rem'
  },
  bonusTag: {
    padding: '3px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.72rem'
  },
  matchedTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: 'hsl(var(--accent-emerald))',
    fontSize: '0.72rem',
    fontWeight: 600
  },
  missingTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    border: '1px solid rgba(244, 63, 94, 0.3)',
    color: 'hsl(var(--accent-rose))',
    fontSize: '0.72rem',
    fontWeight: 600
  },
  projectItem: {
    padding: '6px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)'
  }
};
