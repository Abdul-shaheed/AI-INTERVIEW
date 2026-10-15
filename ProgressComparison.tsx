import React, { useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, Award, ArrowLeft, Calendar, 
  Flame, Zap, Brain, Clock, Sparkles, CheckCircle2, 
  BarChart3, Activity, ShieldCheck
} from 'lucide-react';
import { PastInterviewRecord } from './interviewStorage';

interface ProgressComparisonProps {
  pastInterviews: PastInterviewRecord[];
  onBack: () => void;
  onStartNewSession: () => void;
}

export default function ProgressComparison({
  pastInterviews,
  onBack,
  onStartNewSession
}: ProgressComparisonProps) {
  // Sort interviews chronologically for comparison (earliest to latest)
  const chronological = useMemo(() => {
    return [...pastInterviews].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  }, [pastInterviews]);

  const latest = chronological[chronological.length - 1];
  const earliest = chronological[0];

  // Improvement calculations
  const improvements = useMemo(() => {
    if (chronological.length < 2) {
      return {
        scoreDiff: 0,
        fillerDiff: 0,
        wpmDiff: 0,
        techDiff: 0,
        commDiff: 0
      };
    }

    const first = chronological[0];
    const last = chronological[chronological.length - 1];

    return {
      scoreDiff: last.overallScore - first.overallScore,
      fillerDiff: (last.totalFillerWords || 0) - (first.totalFillerWords || 0),
      wpmDiff: (last.avgWpm || 120) - (first.avgWpm || 120),
      techDiff: (last.technicalAccuracy || last.overallScore) - (first.technicalAccuracy || first.overallScore),
      commDiff: (last.communication || 75) - (first.communication || 75)
    };
  }, [chronological]);

  return (
    <div style={styles.container}>
      <div className="digital-grid" />
      <div className="aurora-bg" />
      <div className="gradient-blob" style={{ top: '-10%', left: '20%', width: '500px', height: '500px' }} />

      <div style={styles.innerContainer}>
        {/* Navigation & Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="btn-premium btn-premium-secondary" onClick={onBack} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              <ArrowLeft size={14} style={{ marginRight: '6px' }} /> Back to Dashboard
            </button>
            <span style={styles.badge}>ANALYTICS & PROGRESS TRACKER</span>
          </div>

          <button className="btn-premium btn-premium-primary" onClick={onStartNewSession} style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
            <Zap size={14} style={{ marginRight: '6px' }} /> Launch Next Mock Round
          </button>
        </div>

        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'white', letterSpacing: '-0.03em' }}>
            Interview Readiness & Growth Progression
          </h1>
          <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.95rem', marginTop: '4px' }}>
            Compare historical mock rounds, speech coaching metrics, and technical accuracy improvements over time.
          </p>
        </div>

        {/* Highlight Improvement Banners */}
        <div style={styles.highlightGrid}>
          <div className="glass-card" style={styles.highlightCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={styles.highlightLabel}>Overall Score Growth</span>
              {improvements.scoreDiff >= 0 ? (
                <TrendingUp size={18} color="hsl(var(--accent-emerald))" />
              ) : (
                <TrendingDown size={18} color="hsl(var(--accent-rose))" />
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 900, color: 'white' }}>
                {improvements.scoreDiff >= 0 ? `+${improvements.scoreDiff}%` : `${improvements.scoreDiff}%`}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                from Attempt 1 ({earliest?.overallScore || 0}%) to Attempt {chronological.length} ({latest?.overallScore || 0}%)
              </span>
            </div>
          </div>

          <div className="glass-card" style={styles.highlightCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={styles.highlightLabel}>Filler Word Reduction</span>
              <Sparkles size={18} color="hsl(var(--accent-secondary))" />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 900, color: improvements.fillerDiff <= 0 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))' }}>
                {improvements.fillerDiff <= 0 ? `${Math.abs(improvements.fillerDiff)} fewer` : `+${improvements.fillerDiff}`}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                down from {earliest?.totalFillerWords || 0} to {latest?.totalFillerWords || 0} fillers/session
              </span>
            </div>
          </div>

          <div className="glass-card" style={styles.highlightCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={styles.highlightLabel}>Speaking Cadence</span>
              <Activity size={18} color="hsl(var(--accent-primary))" />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 900, color: 'white' }}>
                {latest?.avgWpm || 120} WPM
              </span>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-emerald))' }}>
                Optimal Engineering Flow (110-140 WPM)
              </span>
            </div>
          </div>
        </div>

        {/* Chronological Attempts Step-by-Step Progression */}
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px', marginBottom: '28px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={18} color="hsl(var(--accent-secondary))" /> Score Progression Across Attempts
          </h3>

          <div style={styles.progressionSteps}>
            {chronological.map((item, idx) => {
              const prev = idx > 0 ? chronological[idx - 1] : null;
              const delta = prev ? item.overallScore - prev.overallScore : null;

              return (
                <div key={item.id} style={styles.stepCard}>
                  <div style={styles.stepHeader}>
                    <span style={styles.attemptTag}>Attempt #{idx + 1}</span>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{item.date}</span>
                  </div>

                  <div style={{ margin: '12px 0' }}>
                    <div style={{ fontSize: '1.8rem', fontWeight: 900, color: item.overallScore >= 70 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))' }}>
                      {item.overallScore}%
                    </div>
                    {delta !== null && (
                      <div style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: delta >= 0 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))',
                        marginTop: '2px'
                      }}>
                        {delta >= 0 ? `▲ +${delta}% increase` : `▼ ${delta}% decrease`}
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>Mode: <strong style={{ color: 'white' }}>{item.interviewMode || 'Technical'}</strong></div>
                    <div>Role: <strong style={{ color: 'white' }}>{item.role}</strong></div>
                    <div>Interviewer: <strong style={{ color: 'white' }}>{item.interviewer}</strong></div>
                    <div>Filler Words: <strong style={{ color: item.totalFillerWords > 5 ? 'hsl(var(--accent-rose))' : 'hsl(var(--accent-emerald))' }}>{item.totalFillerWords || 0}</strong></div>
                    <div>Speech Pace: <strong style={{ color: 'white' }}>{item.avgWpm || 120} WPM</strong></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Multi-Dimensional Competency Evolution Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {/* Dimension 1: Technical & Communication Growth */}
          <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'white', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Brain size={16} color="hsl(var(--accent-secondary))" /> Core Skill Growth Trends
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>Technical Accuracy</span>
                  <span style={{ color: 'hsl(var(--accent-emerald))', fontWeight: 700 }}>
                    {earliest?.technicalAccuracy || earliest?.overallScore || 0}% → {latest?.technicalAccuracy || latest?.overallScore || 0}%
                  </span>
                </div>
                <div style={styles.barTrack}>
                  <div style={{ ...styles.barFill, width: `${latest?.technicalAccuracy || latest?.overallScore || 0}%`, backgroundColor: 'hsl(var(--accent-emerald))' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>Communication & Structure</span>
                  <span style={{ color: 'hsl(var(--accent-secondary))', fontWeight: 700 }}>
                    {earliest?.communication || 70}% → {latest?.communication || 85}%
                  </span>
                </div>
                <div style={styles.barTrack}>
                  <div style={{ ...styles.barFill, width: `${latest?.communication || 85}%`, backgroundColor: 'hsl(var(--accent-secondary))' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>Problem Solving Rigor</span>
                  <span style={{ color: 'hsl(var(--accent-primary))', fontWeight: 700 }}>
                    {earliest?.problemSolving || 65}% → {latest?.problemSolving || 82}%
                  </span>
                </div>
                <div style={styles.barTrack}>
                  <div style={{ ...styles.barFill, width: `${latest?.problemSolving || 82}%`, backgroundColor: 'hsl(var(--accent-primary))' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>Executive Confidence</span>
                  <span style={{ color: 'hsl(var(--accent-amber))', fontWeight: 700 }}>
                    {earliest?.confidence || 60}% → {latest?.confidence || 88}%
                  </span>
                </div>
                <div style={styles.barTrack}>
                  <div style={{ ...styles.barFill, width: `${latest?.confidence || 88}%`, backgroundColor: 'hsl(var(--accent-amber))' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Dimension 2: Speech & Delivery Transformation */}
          <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'white', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={16} color="hsl(var(--accent-rose))" /> Speech Coach Evolution
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={styles.statRow}>
                <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.825rem' }}>Initial Attempt Filler Words:</span>
                <strong style={{ color: 'hsl(var(--accent-rose))' }}>{earliest?.totalFillerWords || 18} fillers</strong>
              </div>
              <div style={styles.statRow}>
                <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.825rem' }}>Latest Attempt Filler Words:</span>
                <strong style={{ color: 'hsl(var(--accent-emerald))' }}>{latest?.totalFillerWords || 7} fillers</strong>
              </div>
              <div style={styles.statRow}>
                <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.825rem' }}>Pacing Stability:</span>
                <strong style={{ color: 'white' }}>{latest?.avgWpm || 125} WPM (Consistent)</strong>
              </div>
              <div style={styles.statRow}>
                <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.825rem' }}>Hiring Decision Trajectory:</span>
                <strong style={{ color: latest?.overallScore && latest.overallScore >= 70 ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))' }}>
                  {earliest?.hiringDecision || 'CONSIDER'} → {latest?.hiringDecision || 'HIRE'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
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
    overflow: 'hidden'
  },
  innerContainer: {
    maxWidth: '1200px',
    width: '100%',
    zIndex: 5
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    flexWrap: 'wrap',
    gap: '16px'
  },
  badge: {
    fontSize: '0.72rem',
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: '6px',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    color: 'hsl(var(--accent-primary))',
    border: '1px solid rgba(139, 92, 246, 0.3)'
  },
  highlightGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '16px',
    marginBottom: '28px'
  },
  highlightCard: {
    padding: '20px',
    borderRadius: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },
  highlightLabel: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: 'hsl(var(--text-muted))',
    textTransform: 'uppercase'
  },
  progressionSteps: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px'
  },
  stepCard: {
    padding: '16px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.08)'
  },
  stepHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  attemptTag: {
    fontSize: '0.75rem',
    fontWeight: 800,
    padding: '2px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    color: 'hsl(var(--accent-secondary))'
  },
  barTrack: {
    height: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  barFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.8s ease'
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 12px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.05)'
  }
};
