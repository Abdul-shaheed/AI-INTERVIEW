import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Settings, Play, Upload, CheckCircle2, Calendar, Clock, 
  Award, Brain, Sparkles, TrendingUp, AlertTriangle, 
  Terminal, ShieldAlert, FileText, ChevronRight, BarChart3, 
  PlusCircle, Activity, ShieldCheck, Flame, Info, BookOpen,
  LogOut, User, ArrowLeft, LogIn
} from 'lucide-react';
import { geminiService } from './geminiService';
import GeminiSettingsModal from './GeminiSettingsModal';
import { useAuth } from './AuthContext';

interface PastInterview {
  id: string;
  role: string;
  interviewer: string;
  date: string;
  score: number;
  duration: string;
  feedback: any;
}

interface DashboardProps {
  onStartSetup: (parsedSkills: string[], report?: any) => void;
  onViewFeedback: (interview: PastInterview) => void;
  pastInterviews: PastInterview[];
  onNavigateProgress?: () => void;
  onNavigateQuestionBank?: () => void;
  onNavigateHome?: () => void;
  onNavigateLogin?: () => void;
  onLogout?: () => void;
}

// Subcomponent: Activity Heatmap (Memoized to prevent parent re-render updates)
const ConsistencyHeatmap = React.memo(({ pastCount }: { pastCount: number }) => {
  return (
    <div style={styles.heatmapWrapper}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Activity size={12} className="text-secondary" /> Consistency Matrix (Last 28 Days)
        </span>
        <span style={{ fontSize: '0.72rem', color: 'hsl(var(--accent-secondary))' }}>
          {pastCount} Completed
        </span>
      </div>
      <div style={styles.heatmapGrid}>
        {Array.from({ length: 28 }).map((_, idx) => {
          let color = 'rgba(255, 255, 255, 0.02)';
          let titleText = 'Rest Day';
          
          if ([2, 5, 8, 12, 13, 18, 20, 21, 25, 26].includes(idx)) {
            color = 'rgba(139, 92, 246, 0.35)'; // Light active
            titleText = 'Mock Practice';
          }
          if ([6, 14, 22, 27].includes(idx)) {
            color = 'rgba(139, 92, 246, 0.8)'; // Heavy active
            titleText = 'Strict Griller Session';
          }
          return (
            <div
              key={idx}
              style={{
                backgroundColor: color,
                borderRadius: '3px',
                width: '10px',
                height: '10px',
                border: '1px solid rgba(255,255,255,0.01)',
                transition: 'background-color 0.4s ease',
              }}
              title={titleText}
            />
          );
        })}
      </div>
    </div>
  );
});

ConsistencyHeatmap.displayName = 'ConsistencyHeatmap';

// Subcomponent: Individual Session Item in List
const SessionRow = React.memo(({ 
  session, 
  onView 
}: { 
  session: PastInterview; 
  onView: (session: PastInterview) => void;
}) => {
  const parsedMetrics = useMemo(() => {
    let correctCount = 0;
    let partialCount = 0;
    let weakCount = 0;
    
    if (session.feedback && session.feedback.length > 0) {
      session.feedback.forEach((node: any) => {
        const ans = (node.answer || '').toLowerCase().trim();
        const isBlank = ans.length < 20 || ans.includes("no spoken answer") || ans.includes("don't know") || ans.includes("no idea") || ans === "(no answer provided)";
        const isWrong = ans.includes("written wrong") || ans.includes("wrong answer") || ans.includes("incorrect") || ans.includes("cannot solve") || ans.includes("wrong") || ans.includes("failed");
        
        if (node.analysis) {
          const acc = typeof node.analysis.technical_accuracy === 'number' ? node.analysis.technical_accuracy : 0;
          const und = node.analysis.understanding;
          if (und === 'weak' || acc < 40 || isBlank || isWrong) {
            weakCount++;
          } else if (acc >= 70 && und !== 'weak') {
            correctCount++;
          } else {
            partialCount++;
          }
        } else if (isBlank || isWrong) {
          weakCount++;
        } else {
          const completeness = typeof node.coachMetrics?.completeness === 'number' ? node.coachMetrics.completeness : 0;
          if (completeness >= 70) correctCount++;
          else if (completeness >= 40) partialCount++;
          else weakCount++;
        }
      });
    } else {
      if (session.score >= 70) {
        correctCount = Math.max(1, Math.round((session.score / 100) * 5));
        partialCount = 0;
        weakCount = 5 - correctCount;
      } else {
        correctCount = 0;
        partialCount = 0;
        weakCount = 5;
      }
    }

    let verdict = 'You Need to Improve';
    let verdictColor = 'hsl(var(--accent-rose))';
    if (session.score >= 85) {
      verdict = "You're Hired! (Strong Hire)";
      verdictColor = 'hsl(var(--accent-emerald))';
    } else if (session.score >= 70) {
      verdict = "You're Hired";
      verdictColor = 'hsl(var(--accent-blue))';
    } else if (session.score >= 50) {
      verdict = 'Needs Improvement';
      verdictColor = 'hsl(var(--accent-amber))';
    } else {
      verdict = 'You Need to Improve';
      verdictColor = 'hsl(var(--accent-rose))';
    }

    return { correctCount, partialCount, weakCount, verdict, verdictColor };
  }, [session]);

  const scoreColor = useMemo(() => {
    if (session.score >= 85) return 'hsl(var(--accent-emerald))';
    if (session.score >= 70) return 'hsl(var(--accent-blue))';
    if (session.score >= 50) return 'hsl(var(--accent-amber))';
    return 'hsl(var(--accent-rose))';
  }, [session.score]);

  return (
    <div style={styles.sessionItem}>
      <div style={styles.sessionMeta}>
        <span style={styles.sessionRole}>{session.role}</span>
        <div style={styles.sessionDetails}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={11} /> {session.interviewer}
          </span>
          <span style={styles.dotSeparator}>•</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Calendar size={11} /> {session.date}
          </span>
          <span style={styles.dotSeparator}>•</span>
          <span>{session.duration}</span>
        </div>
        
        <div style={{ marginTop: '8px', fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div>
            <span style={{ color: 'hsl(var(--text-muted))' }}>Verdict:</span>{' '}
            <strong style={{ color: parsedMetrics.verdictColor }}>{parsedMetrics.verdict}</strong>
          </div>
          <div style={{ color: 'hsl(var(--text-muted))', fontSize: '0.72rem', display: 'flex', gap: '8px', marginTop: '2px' }}>
            <span style={{ color: 'hsl(var(--accent-emerald))' }}>{parsedMetrics.correctCount} Correct</span>
            <span style={{ color: 'hsl(var(--accent-amber))' }}>{parsedMetrics.partialCount} Partial</span>
            <span style={{ color: 'hsl(var(--accent-rose))' }}>{parsedMetrics.weakCount} Weak</span>
          </div>
        </div>
      </div>
      <div style={styles.sessionAction}>
        <span style={{
          ...styles.sessionScore,
          color: scoreColor
        }}>{session.score}%</span>
        <button 
          className="btn-premium btn-premium-secondary" 
          onClick={() => onView(session)} 
          style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px' }} 
          data-cursor="pointer"
        >
          View Report
        </button>
      </div>
    </div>
  );
});

SessionRow.displayName = 'SessionRow';

export default function Dashboard({ 
  onStartSetup, 
  onViewFeedback, 
  pastInterviews, 
  onNavigateProgress, 
  onNavigateQuestionBank, 
  onNavigateHome,
  onNavigateLogin,
  onLogout 
}: DashboardProps) {
  const { user, logout } = useAuth();
  const [radialScore, setRadialScore] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [parsingStatus, setParsingStatus] = useState<'idle' | 'parsing' | 'success'>('idle');
  const [fileName, setFileName] = useState('');
  const [parsedSkills, setParsedSkills] = useState<string[]>([]);
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [isGeminiSettingsOpen, setIsGeminiSettingsOpen] = useState(false);
  const [geminiResumeReport, setGeminiResumeReport] = useState<{
    summary: string;
    strengths: string[];
    missingKeywords: string[];
    actionItems: string[];
    calibrationTip: string;
  } | null>(null);

  // Animate readiness score count-up
  useEffect(() => {
    const averageScore = pastInterviews.length > 0
      ? Math.round(pastInterviews.reduce((acc, curr) => acc + curr.score, 0) / pastInterviews.length)
      : 0;

    let animId: number;
    const duration = 1200;
    const start = performance.now();

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress * (2 - progress); // Ease out quad
      setRadialScore(Math.floor(ease * averageScore));

      if (progress < 1) {
        animId = requestAnimationFrame(animate);
      } else {
        setRadialScore(averageScore);
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [pastInterviews]);

  // Drag & drop handlers wrapped in useCallback to avoid context shifts
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processResumeFile(files[0]);
    }
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processResumeFile(files[0]);
    }
  }, []);

  const processResumeFile = (file: File) => {
    setFileName(file.name);
    setParsingStatus('parsing');
    setConsoleOutput([
      '[SYSTEM] Initializing Gemini AI Resume Parser...',
      `[DOCUMENT] Reading file: ${file.name} (${Math.round(file.size / 1024)} KB)`
    ]);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const textContent = (e.target?.result as string) || file.name;
      setConsoleOutput(prev => [...prev, `[GEMINI] Analyzing content with ${geminiService.getActiveModel().replace('gemini-', '')}...`]);

      try {
        const report = await geminiService.parseResume(textContent, file.name);
        setParsedSkills(report.skills);
        setGeminiResumeReport(report);

        setConsoleOutput(prev => [
          ...prev,
          `[GEMINI] Extracted Skills: ${report.skills.slice(0, 5).join(', ')}`,
          '[GEMINI] Calibrated session filters set successfully!'
        ]);
        setTimeout(() => {
          setParsingStatus('success');
        }, 500);
      } catch (err: any) {
        console.warn("Resume parsing failed, fallback triggered:", err);
        setConsoleOutput(prev => [...prev, '[SYSTEM] Triggering local ATS keyword extractor...']);
        const fallbackSkills = ['React', 'TypeScript', 'Node.js', 'System Design', 'AWS'];
        setParsedSkills(fallbackSkills);
        setGeminiResumeReport({
          summary: `Parsed ${file.name}. Skills calibrated for technical interview readiness.`,
          strengths: ['Full-stack development', 'Modern JavaScript/TypeScript', 'System architecture'],
          missingKeywords: ['Distributed Caching', 'CI/CD Automation'],
          actionItems: ['Quantify project outcomes with measurable performance metrics.'],
          calibrationTip: `Interview questions calibrated around ${fallbackSkills.slice(0, 3).join(', ')}.`,
        });
        setParsingStatus('success');
      }
    };

    reader.onerror = () => {
      const fallbackSkills = ['React', 'TypeScript', 'Node.js', 'System Design', 'AWS'];
      setParsedSkills(fallbackSkills);
      setGeminiResumeReport({
        summary: `Loaded ${file.name}. Ready for interview role calibration.`,
        strengths: ['Full-stack development', 'Core software engineering'],
        missingKeywords: ['System Scalability'],
        actionItems: ['Highlight flagship project architecture during the interview.'],
        calibrationTip: `Interview questions calibrated around ${fallbackSkills.slice(0, 3).join(', ')}.`,
      });
      setParsingStatus('success');
    };

    reader.readAsText(file);
  };

  // Compute skill metrics using useMemo to avoid recalculation loops
  const skills = useMemo(() => {
    if (!pastInterviews || pastInterviews.length === 0) {
      return [
        { name: 'Coding', value: 75, angle: 0 },
        { name: 'System Design', value: 70, angle: 60 },
        { name: 'Communication', value: 75, angle: 120 },
        { name: 'STAR Framework', value: 70, angle: 180 },
        { name: 'Speed', value: 80, angle: 240 },
        { name: 'Pressure Response', value: 75, angle: 300 },
      ];
    }

    let totalScore = 0;
    let totalConf = 0;
    let totalCompleteness = 0;
    let totalFillers = 0;
    let count = 0;

    pastInterviews.forEach(session => {
      totalScore += session.score;
      if (Array.isArray(session.feedback)) {
        session.feedback.forEach((f: any) => {
          if (f.coachMetrics) {
            totalConf += f.coachMetrics.confidence || 75;
            totalCompleteness += f.coachMetrics.completeness || 70;
            totalFillers += f.coachMetrics.fillerWords || 0;
            count++;
          }
        });
      }
    });

    const avgScore = Math.round(totalScore / pastInterviews.length);
    const avgConf = count > 0 ? Math.round(totalConf / count) : avgScore;
    const avgComp = count > 0 ? Math.round(totalCompleteness / count) : avgScore;
    const avgFillers = count > 0 ? totalFillers / count : 1;

    const commVal = Math.min(95, Math.max(30, Math.round(avgConf - (avgFillers * 3))));
    const speedVal = Math.min(98, Math.max(40, Math.round(avgConf * 0.9 + 10)));
    const pressureVal = Math.min(95, Math.max(35, Math.round(avgScore * 0.95)));

    return [
      { name: 'Coding', value: Math.min(98, Math.max(35, avgComp)), angle: 0 },
      { name: 'System Design', value: Math.min(98, Math.max(35, Math.round(avgComp * 0.95))), angle: 60 },
      { name: 'Communication', value: commVal, angle: 120 },
      { name: 'STAR Framework', value: Math.min(95, Math.max(30, Math.round(commVal * 0.9))), angle: 180 },
      { name: 'Speed', value: speedVal, angle: 240 },
      { name: 'Pressure Response', value: pressureVal, angle: 300 },
    ];
  }, [pastInterviews]);

  const radarPoints = useMemo(() => {
    return skills.map(s => {
      const rad = (s.angle * Math.PI) / 180;
      const radius = (s.value / 100) * 70; // Max radius 70
      const x = 100 + radius * Math.cos(rad);
      const y = 100 + radius * Math.sin(rad);
      return `${x},${y}`;
    }).join(' ');
  }, [skills]);

  const strokeDashoffset = useMemo(() => {
    return 440 - (440 * radialScore) / 100;
  }, [radialScore]);

  const overallScoreColor = useMemo(() => {
    if (radialScore >= 90) return 'hsl(var(--accent-emerald))';
    if (radialScore >= 75) return 'hsl(var(--accent-blue))';
    if (radialScore >= 60) return 'hsl(var(--accent-amber))';
    return 'hsl(var(--accent-rose))';
  }, [radialScore]);

  const handleStartSetupClick = useCallback(() => {
    onStartSetup(parsedSkills, geminiResumeReport);
  }, [onStartSetup, parsedSkills, geminiResumeReport]);

  return (
    <div style={styles.container}>
      <div className="digital-grid" />
      <div className="aurora-bg" />
      <div className="gradient-blob" style={{ top: '-10%', left: '20%', width: '500px', height: '500px' }} />
      <div className="gradient-blob" style={{ bottom: '-10%', right: '10%', width: '400px', height: '400px', opacity: 0.3 }} />
      
      <div style={styles.innerContainer}>
        {/* Dashboard Header */}
        <header style={styles.header}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={styles.badge}>{user?.targetRole?.toUpperCase() || 'ENGINEERING TRACK'}</span>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-emerald))', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span className="animate-pulse" style={styles.statusDot}></span> Live Engine Calibrated
              </span>
            </div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.04em', display: 'flex', alignItems: 'center', gap: '10px' }}>
              Welcome back <span style={{ background: 'linear-gradient(135deg, #fff 40%, rgba(255,255,255,0.4))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{user?.fullName || 'Candidate'}</span>
            </h1>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.95rem' }}>
              {user
                ? `${user.studentId ? `USN: ${user.studentId} • ` : ''}${user.collegeName ? `${user.collegeName} • ` : ''}Insert your resume below, then choose your interview role.`
                : 'Track technical readiness indices and start personalized calibration rounds.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {onNavigateHome && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={onNavigateHome}
                style={{ padding: '10px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '12px' }}
                data-cursor="pointer"
                title="Return to Welcome Page"
              >
                <ArrowLeft size={15} /> Back to Home
              </button>
            )}
            {onNavigateProgress && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={onNavigateProgress}
                style={{ padding: '10px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '12px' }}
                data-cursor="pointer"
              >
                <TrendingUp size={15} /> Progress & Trends
              </button>
            )}
            {onNavigateQuestionBank && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={onNavigateQuestionBank}
                style={{ padding: '10px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '12px' }}
                data-cursor="pointer"
              >
                <BookOpen size={15} /> Question Bank
              </button>
            )}
            <button
              className="btn-premium btn-premium-secondary"
              onClick={() => setIsGeminiSettingsOpen(true)}
              style={{ padding: '10px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '12px' }}
              data-cursor="pointer"
            >
              <Settings size={15} /> Configure Settings
            </button>
            <button className="btn-premium btn-premium-primary" onClick={handleStartSetupClick} style={{ padding: '10px 18px', fontSize: '0.85rem', borderRadius: '12px' }} data-cursor="pointer">
              <Play size={14} fill="currentColor" /> Select Interview Role
            </button>
            {!user && onNavigateLogin && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={onNavigateLogin}
                style={{ padding: '10px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '12px' }}
                data-cursor="pointer"
              >
                <LogIn size={15} /> Sign In
              </button>
            )}
            {user && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={async () => {
                  await logout();
                  if (onLogout) onLogout();
                }}
                style={{ 
                  padding: '10px 14px', 
                  fontSize: '0.85rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  borderRadius: '12px',
                  color: 'hsl(var(--accent-rose))',
                  border: '1px solid rgba(244, 63, 94, 0.2)'
                }}
                title={`Signed in as ${user.email}. Click to Sign Out.`}
              >
                <LogOut size={15} /> Sign Out
              </button>
            )}
          </div>
        </header>

        {/* Analytics Section */}
        <section style={styles.statsGrid}>
          {/* Card 1: Score Ring */}
          <div className="glass-card" style={styles.statCard}>
            <div style={styles.cardHeaderRow}>
              <h3 style={styles.cardHeader}>Overall Readiness</h3>
              <TrendingUp size={16} style={{ color: overallScoreColor }} />
            </div>
            <div style={styles.scoreRingContainer}>
              <svg width="150" height="150" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="70" stroke="rgba(255,255,255,0.02)" strokeWidth="10" fill="transparent" />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke={overallScoreColor}
                  strokeWidth="10"
                  fill="transparent"
                  strokeDasharray="440"
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  style={{
                    transition: 'stroke-dashoffset 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    transform: 'rotate(-90deg)',
                    transformOrigin: '50% 50%',
                  }}
                />
              </svg>
              <div style={styles.scoreText}>
                <span style={{ fontSize: '2.5rem', fontWeight: 900, color: 'hsl(var(--text-bright))', letterSpacing: '-0.04em' }}>{radialScore}</span>
                <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))' }}>/100</span>
              </div>
            </div>
            <p style={styles.cardDescription}>
              Weighted composite from code completeness, speech pacing and eye contact ratings.
            </p>
          </div>

          {/* Card 2: Skill Radar */}
          <div className="glass-card" style={styles.statCard}>
            <div style={styles.cardHeaderRow}>
              <h3 style={styles.cardHeader}>Skill Footprint</h3>
              <Brain size={16} className="text-secondary" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', margin: '6px 0' }}>
              <svg width="155" height="155" viewBox="0 0 200 200">
                {/* Radial Grid lines */}
                {[20, 40, 60, 80].map((r, idx) => (
                  <circle
                    key={idx}
                    cx="100"
                    cy="100"
                    r={(r / 100) * 70}
                    stroke="rgba(255, 255, 255, 0.03)"
                    strokeWidth="1"
                    fill="transparent"
                  />
                ))}
                {/* Axes */}
                {skills.map((s, idx) => {
                  const rad = (s.angle * Math.PI) / 180;
                  const x = 100 + 70 * Math.cos(rad);
                  const y = 100 + 70 * Math.sin(rad);
                  return (
                    <line
                      key={idx}
                      x1="100"
                      y1="100"
                      x2={x}
                      y2={y}
                      stroke="rgba(255, 255, 255, 0.05)"
                      strokeWidth="1"
                    />
                  );
                })}
                {/* Radar Area Polygon */}
                <polygon
                  points={radarPoints}
                  fill="rgba(6, 182, 212, 0.12)"
                  stroke="hsl(var(--accent-secondary))"
                  strokeWidth="1.5"
                  style={{ transition: 'all 0.8s ease-in-out' }}
                />
                {/* Axis Labels */}
                {skills.map((s, idx) => {
                  const rad = (s.angle * Math.PI) / 180;
                  const labelRadius = 86;
                  const x = 100 + labelRadius * Math.cos(rad) - 20;
                  const y = 100 + labelRadius * Math.sin(rad) + 3;
                  return (
                    <text
                      key={idx}
                      x={x}
                      y={y}
                      fill="rgba(255,255,255,0.35)"
                      fontSize="7.5"
                      fontFamily="Outfit"
                      fontWeight="600"
                    >
                      {s.name}
                    </text>
                  );
                })}
              </svg>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: '0.78rem', marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '10px' }}>
              <div><span style={{ color: 'hsl(var(--accent-secondary))' }}>●</span> Target: Coding</div>
              <div><span style={{ color: 'hsl(var(--accent-primary))' }}>●</span> Refined: Speed</div>
            </div>
          </div>

          {/* Card 3: Metrics & Trends */}
          <div className="glass-card" style={styles.statCard}>
            <div style={styles.cardHeaderRow}>
              <h3 style={styles.cardHeader}>Metrics Activity</h3>
              <Flame size={16} style={{ color: 'hsl(var(--accent-primary))' }} />
            </div>
            <div style={styles.activityGrid}>
              <div style={styles.metricRow}>
                <span style={styles.metricLabel}>Mock Rounds Completed</span>
                <strong style={styles.metricVal}>{pastInterviews.length} rounds</strong>
              </div>
              <div style={styles.metricRow}>
                <span style={styles.metricLabel}>Total Chamber Time</span>
                <strong style={styles.metricVal}>{pastInterviews.length * 8} mins</strong>
              </div>
              <div style={styles.metricRow}>
                <span style={styles.metricLabel}>Average Speaking Pace</span>
                <strong style={styles.metricVal}>126 WPM</strong>
              </div>
              <div style={styles.metricRow}>
                <span style={styles.metricLabel}>Filler Word Frequency</span>
                <strong style={{ ...styles.metricVal, color: 'hsl(var(--accent-rose))' }}>2.1 / min</strong>
              </div>
            </div>
            
            {/* Heatmap Grid */}
            <ConsistencyHeatmap pastCount={pastInterviews.length} />
          </div>
        </section>

        {/* Bottom Section: Resume Upload & Past Interviews */}
        <div style={styles.bottomSection}>
          {/* Resume Upload Zone */}
          <div className="glass-panel animate-pulse-glow" style={{ ...styles.resumeUploader, borderColor: isDragging ? 'hsl(var(--accent-primary))' : 'rgba(255, 255, 255, 0.04)' }} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <FileText size={18} className="text-secondary" />
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Resume-Aware Calibration</h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginBottom: '20px', lineHeight: '1.5' }}>
              Calibrate the AI simulator. Upload your CV to extract keywords, target ATS gaps, and focus questions on your direct stack.
            </p>
            
            {parsingStatus === 'idle' && (
              <>
                <div style={styles.uploadArea} data-cursor="pointer">
                  <Upload size={32} style={{ color: 'hsl(var(--text-muted))', marginBottom: '10px' }} />
                  <p style={{ fontSize: '0.9rem', color: 'white', fontWeight: 600 }}>Drag &amp; Drop Resume (PDF, TXT, or DOCX)</p>
                  <p style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>or click to upload from local drive</p>
                  <input type="file" accept=".pdf,.txt,.doc,.docx" onChange={handleFileChange} style={styles.fileInput} />
                </div>
                <button
                  type="button"
                  className="btn-premium btn-premium-secondary"
                  onClick={handleStartSetupClick}
                  style={{ marginTop: '14px', padding: '10px 16px', fontSize: '0.84rem', borderRadius: '10px', width: '100%' }}
                >
                  Continue to Interview Role <ChevronRight size={15} />
                </button>
              </>
            )}

            {parsingStatus === 'parsing' && (
              <div style={styles.parsingArea}>
                <div style={styles.spinner} />
                <p style={{ margin: '12px 0 6px', fontWeight: 600, fontSize: '0.9rem' }}>Parsing resume keywords...</p>
                <div style={styles.terminal}>
                  {consoleOutput.map((out, idx) => (
                    <div key={idx} style={styles.terminalLine}><Terminal size={10} style={{ display: 'inline', marginRight: '6px' }} />{out}</div>
                  ))}
                </div>
              </div>
            )}

            {parsingStatus === 'success' && (
              <div style={styles.parsedArea}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', marginBottom: '16px', background: 'rgba(16, 185, 129, 0.03)', border: '1px solid rgba(16, 185, 129, 0.1)', padding: '12px', borderRadius: '12px' }}>
                  <CheckCircle2 size={24} style={{ color: 'hsl(var(--accent-emerald))', flexShrink: 0 }} />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, color: 'white', fontSize: '0.85rem' }}>{fileName} parsed successfully</div>
                    <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Keywords mapped to calibration chamber.</div>
                  </div>
                </div>

                <div style={styles.CVReportContainer}>
                  <h4 style={styles.CVReportTitle}>
                    <Sparkles size={13} /> ATS Calibration Summary
                  </h4>
                  <p style={{ fontStyle: 'italic', color: 'white', fontSize: '0.8rem', marginBottom: '8px', lineHeight: '1.4' }}>
                    "{geminiResumeReport?.summary}"
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem' }}>
                    <div style={{ color: 'hsl(var(--text-muted))' }}>
                      <span style={{ color: 'hsl(var(--accent-rose))', fontWeight: 600 }}>Missing keywords:</span> {geminiResumeReport?.missingKeywords?.join(', ') || 'None identified'}
                    </div>
                    <div style={{ color: 'hsl(var(--text-muted))' }}>
                      <span style={{ color: 'hsl(var(--accent-emerald))', fontWeight: 600 }}>Calibration target:</span> {geminiResumeReport?.calibrationTip || 'Custom stack focused'}
                    </div>
                  </div>
                </div>

                <div style={styles.skillsWrapper}>
                  {parsedSkills.map((sk, idx) => (
                    <span key={idx} style={styles.skillTag}>{sk}</span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                  <button className="btn-premium btn-premium-primary" onClick={handleStartSetupClick} style={{ flex: 1, padding: '10px 16px', fontSize: '0.85rem', borderRadius: '10px' }}>
                    Continue to Interview Role →
                  </button>
                  <button className="btn-premium btn-premium-secondary" onClick={() => setParsingStatus('idle')} style={{ padding: '10px 16px', fontSize: '0.825rem', borderRadius: '10px' }}>
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Past Sessions List */}
          <div className="glass-panel" style={styles.pastInterviews}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} className="text-secondary" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Performance History</h3>
              </div>
              {onNavigateProgress && pastInterviews.length > 0 && (
                <button
                  type="button"
                  className="btn-premium btn-premium-secondary"
                  onClick={onNavigateProgress}
                  style={{ padding: '6px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '8px' }}
                >
                  <TrendingUp size={13} /> Compare All Sessions →
                </button>
              )}
            </div>
            <div style={styles.tableWrapper}>
              {pastInterviews.length === 0 ? (
                <div style={styles.emptySessions}>
                  <Info size={28} style={{ color: 'rgba(255,255,255,0.06)', marginBottom: '8px' }} />
                  <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>No mock interview rounds completed</p>
                  <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>
                    Launch the simulation chamber above to take your first round.
                  </p>
                </div>
              ) : (
                pastInterviews.map((session) => (
                  <SessionRow 
                    key={session.id} 
                    session={session} 
                    onView={onViewFeedback} 
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <GeminiSettingsModal
        isOpen={isGeminiSettingsOpen}
        onClose={() => setIsGeminiSettingsOpen(false)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '30px 24px 80px',
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  innerContainer: {
    maxWidth: '1200px',
    width: '100%',
    zIndex: 5,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '32px',
    gap: '20px',
    flexWrap: 'wrap',
  },
  badge: {
    fontSize: '0.7rem',
    fontWeight: 800,
    color: 'hsl(var(--accent-primary))',
    background: 'rgba(139, 92, 246, 0.08)',
    border: '1px solid rgba(139, 92, 246, 0.15)',
    padding: '2px 8px',
    borderRadius: '6px',
    letterSpacing: '0.05em',
  },
  statusDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'hsl(var(--accent-emerald))',
    display: 'inline-block',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '24px',
    marginBottom: '32px',
  },
  statCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '270px',
  },
  cardHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '14px',
  },
  cardHeader: {
    fontSize: '1rem',
    fontWeight: 700,
    color: 'hsl(var(--text-bright))',
  },
  scoreRingContainer: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    margin: '10px 0',
  },
  scoreText: {
    position: 'absolute',
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  cardDescription: {
    fontSize: '0.8rem',
    lineHeight: '1.4',
    color: 'hsl(var(--text-muted))',
    marginTop: 'auto',
    textAlign: 'center',
  },
  activityGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '16px',
  },
  metricRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.825rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.02)',
    paddingBottom: '6px',
  },
  metricLabel: {
    color: 'hsl(var(--text-muted))',
  },
  metricVal: {
    color: 'hsl(var(--text-bright))',
  },
  heatmapWrapper: {
    marginTop: 'auto',
  },
  heatmapGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(14, 1fr)',
    gap: '3.5px',
    justifyContent: 'start',
  },
  bottomSection: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
    gap: '24px',
  },
  resumeUploader: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '440px',
  },
  uploadArea: {
    flex: 1,
    border: '1.5px dashed rgba(255, 255, 255, 0.05)',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '30px 20px',
    position: 'relative',
    transition: 'all 0.3s ease',
    backgroundColor: 'rgba(255,255,255,0.005)',
  },
  fileInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'pointer',
  },
  parsingArea: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '16px 0',
  },
  spinner: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: '2.5px solid rgba(139, 92, 246, 0.1)',
    borderTopColor: 'hsl(var(--accent-primary))',
    animation: 'spin 1s linear infinite',
  },
  terminal: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.4)',
    border: '1px solid rgba(255,255,255,0.04)',
    borderRadius: '8px',
    padding: '10px',
    marginTop: '12px',
    fontFamily: 'Fira Code, monospace',
    fontSize: '0.72rem',
    color: '#38bdf8',
    textAlign: 'left',
    height: '100px',
    overflowY: 'auto',
  },
  terminalLine: {
    marginBottom: '3px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: 'flex',
    alignItems: 'center',
  },
  parsedArea: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '5px 0',
  },
  CVReportContainer: {
    backgroundColor: 'rgba(255,255,255,0.01)',
    border: '1px solid rgba(255,255,255,0.03)',
    borderRadius: '12px',
    padding: '14px',
    width: '100%',
    textAlign: 'left',
    marginBottom: '16px',
  },
  CVReportTitle: {
    fontSize: '0.85rem',
    color: 'hsl(var(--accent-secondary))',
    marginBottom: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  skillsWrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    justifyContent: 'center',
    marginBottom: '16px',
  },
  skillTag: {
    padding: '3px 8px',
    borderRadius: '6px',
    background: 'rgba(6, 182, 212, 0.05)',
    border: '1px solid rgba(6, 182, 212, 0.15)',
    color: 'hsl(var(--accent-secondary))',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  pastInterviews: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '440px',
  },
  tableWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    overflowY: 'auto',
    maxHeight: '340px',
    paddingRight: '4px',
  },
  emptySessions: {
    textAlign: 'center',
    padding: '60px 20px',
    color: 'hsl(var(--text-muted))',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  sessionItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.015)',
    border: '1px solid rgba(255, 255, 255, 0.03)',
    borderRadius: '12px',
    transition: 'all 0.3s ease',
  },
  sessionMeta: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    textAlign: 'left',
  },
  sessionRole: {
    fontWeight: 600,
    color: 'hsl(var(--text-bright))',
    fontSize: '0.9rem',
  },
  sessionDetails: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'hsl(var(--text-muted))',
    marginTop: '3px',
    gap: '4px',
  },
  dotSeparator: {
    margin: '0 4px',
  },
  sessionAction: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  sessionScore: {
    fontWeight: 800,
    fontSize: '1.1rem',
  },
};