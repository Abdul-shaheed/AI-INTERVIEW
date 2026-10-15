import React from 'react';
import { 
  Terminal, Code, Users, Layers, Award, FileText, 
  CheckCircle2, Sparkles, ChevronRight, BookOpen
} from 'lucide-react';
import { 
  INTERVIEW_TRACK_MODES, 
  InterviewTrackMode, 
  InterviewTrackConfig 
} from './interviewTaxonomy';

interface InterviewModeSelectorProps {
  selectedMode: InterviewTrackMode;
  onSelectMode: (mode: InterviewTrackMode) => void;
  hasResume?: boolean;
}

const getModeIcon = (iconName: string, color: string) => {
  switch (iconName) {
    case 'Terminal': return <Terminal size={22} style={{ color }} />;
    case 'Code': return <Code size={22} style={{ color }} />;
    case 'Users': return <Users size={22} style={{ color }} />;
    case 'Layers': return <Layers size={22} style={{ color }} />;
    case 'Award': return <Award size={22} style={{ color }} />;
    case 'FileText': return <FileText size={22} style={{ color }} />;
    default: return <Sparkles size={22} style={{ color }} />;
  }
};

export default function InterviewModeSelector({
  selectedMode,
  onSelectMode,
  hasResume = false
}: InterviewModeSelectorProps) {
  const modesList = Object.values(INTERVIEW_TRACK_MODES);

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'hsl(var(--text-bright))', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} style={{ color: 'hsl(var(--accent-secondary))' }} /> Select Interview Mode
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>
            Choose a dedicated simulation mode. Each mode activates a specialized question generation and evaluation strategy.
          </p>
        </div>
        <span style={{
          fontSize: '0.75rem',
          padding: '4px 10px',
          borderRadius: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          color: 'hsl(var(--accent-secondary))',
          fontWeight: 600,
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          6 Specialized Engines
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
        gap: '14px',
        marginBottom: '20px'
      }}>
        {modesList.map((modeConfig: InterviewTrackConfig) => {
          const isSelected = selectedMode === modeConfig.id;
          const isResumeMode = modeConfig.id === 'RESUME_BASED';

          return (
            <div
              key={modeConfig.id}
              onClick={() => onSelectMode(modeConfig.id)}
              style={{
                position: 'relative',
                padding: '16px 18px',
                borderRadius: '16px',
                cursor: 'pointer',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.02)',
                border: isSelected 
                  ? `2px solid ${modeConfig.color}` 
                  : '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: isSelected 
                  ? `0 10px 30px -10px ${modeConfig.color}40, inset 0 0 20px -5px ${modeConfig.color}20` 
                  : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              {/* Header row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    backgroundColor: `${modeConfig.color}15`,
                    border: `1px solid ${modeConfig.color}35`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {getModeIcon(modeConfig.iconName, modeConfig.color)}
                  </div>
                  <div>
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: isSelected ? 'white' : 'hsl(var(--text-bright))',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      {modeConfig.name}
                    </h4>
                    <span style={{ fontSize: '0.72rem', color: modeConfig.color, fontWeight: 600 }}>
                      {modeConfig.tagline}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isResumeMode && hasResume && (
                    <span style={{
                      fontSize: '0.65rem',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(16, 185, 129, 0.2)',
                      color: 'hsl(var(--accent-emerald))',
                      fontWeight: 700
                    }}>
                      Resume Ready
                    </span>
                  )}
                  {isSelected ? (
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: modeConfig.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <CheckCircle2 size={13} color="#000" strokeWidth={3} />
                    </div>
                  ) : (
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: '1.5px solid rgba(255, 255, 255, 0.2)'
                    }} />
                  )}
                </div>
              </div>

              {/* Description */}
              <p style={{
                fontSize: '0.78rem',
                color: 'hsl(var(--text-muted))',
                lineHeight: '1.4',
                margin: 0
              }}>
                {modeConfig.description}
              </p>

              {/* Topic Tags */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
                {modeConfig.topics.slice(0, 5).map((topic, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.68rem',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      color: isSelected ? 'white' : 'rgba(255, 255, 255, 0.7)'
                    }}
                  >
                    {topic}
                  </span>
                ))}
                {modeConfig.topics.length > 5 && (
                  <span style={{ fontSize: '0.68rem', padding: '2px 6px', color: 'hsl(var(--text-muted))' }}>
                    +{modeConfig.topics.length - 5} more
                  </span>
                )}
              </div>

              {/* Sample question prompt preview */}
              {isSelected && modeConfig.sampleQuestions.length > 0 && (
                <div style={{
                  marginTop: '4px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  border: `1px dashed ${modeConfig.color}40`,
                  fontSize: '0.72rem',
                  color: 'rgba(255, 255, 255, 0.85)'
                }}>
                  <span style={{ color: modeConfig.color, fontWeight: 700, display: 'block', marginBottom: '2px' }}>
                    Sample Probe Strategy:
                  </span>
                  "{modeConfig.sampleQuestions[0]}"
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
