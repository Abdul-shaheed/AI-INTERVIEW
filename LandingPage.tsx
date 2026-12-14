import React, { useEffect, useState, useRef } from 'react';
import HeroScene from './components/HeroScene';
import { useAuth } from './AuthContext';
import { LogIn, LogOut, User, Database, Sparkles, ShieldCheck } from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
  onEnterDashboard?: () => void;
  onNavigateLogin?: (mode?: 'signin' | 'signup') => void;
  onLogout?: () => void;
}

function TiltCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, hover: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setCoords({ x, y, hover: true });
  };

  const handleMouseLeave = () => {
    setCoords({ x: 0, y: 0, hover: false });
  };

  const rotateX = coords.hover ? -coords.y * 14 : 0;
  const rotateY = coords.hover ? coords.x * 14 : 0;
  const scale = coords.hover ? 1.02 : 1;
  const glowX = coords.hover ? (coords.x + 0.5) * 100 : 50;
  const glowY = coords.hover ? (coords.y + 0.5) * 100 : 50;

  return (
    <div
      ref={cardRef}
      className={`glass-card ${className || ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
        transition: coords.hover ? 'transform 0.05s linear' : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), background 0.3s',
        background: coords.hover 
          ? `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(139, 92, 246, 0.08) 0%, rgba(15, 15, 20, 0.45) 80%)`
          : 'rgba(15, 15, 20, 0.45)',
      }}
    >
      {children}
    </div>
  );
}

export default function LandingPage({ onStart, onEnterDashboard, onNavigateLogin, onLogout }: LandingPageProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const [stats, setStats] = useState({ interviews: 0, accuracy: 0, boost: 0 });

  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const stepTime = duration / steps;
    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      setStats({
        interviews: Math.floor((12840 / steps) * currentStep),
        accuracy: parseFloat(((98.2 / steps) * currentStep).toFixed(1)),
        boost: Math.floor((42 / steps) * currentStep),
      });
      if (currentStep >= steps) {
        setStats({ interviews: 12842, accuracy: 98.2, boost: 42 });
        clearInterval(interval);
      }
    }, stepTime);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={styles.container}>
      {/* Background digital grid and blobs */}
      <div className="digital-grid" />
      <div className="gradient-blob" style={{ top: '-10%', left: '5%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(139, 92, 246, 0.1) 0%, transparent 70%)' }} />
      <div className="gradient-blob" style={{ bottom: '5%', right: '10%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(6, 182, 212, 0.08) 0%, transparent 70%)' }} />
      
      {/* Navigation Header */}
      <header style={styles.header} className="glass-panel">
        <div style={styles.logo} data-cursor="glow">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'hsl(var(--accent-primary))' }}>
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
          <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Interva<span style={{ color: 'hsl(var(--accent-primary))' }}>.ai</span></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isAuthenticated && user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  padding: '5px 12px', 
                  borderRadius: '100px', 
                  background: 'rgba(139, 92, 246, 0.12)', 
                  border: '1px solid rgba(139, 92, 246, 0.25)',
                  fontSize: '0.85rem'
                }}
              >
                <div 
                  style={{ 
                    width: '24px', 
                    height: '24px', 
                    borderRadius: '50%', 
                    background: 'linear-gradient(135deg, hsl(var(--accent-primary)), hsl(var(--accent-secondary)))', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontSize: '0.72rem', 
                    fontWeight: 700, 
                    color: '#fff' 
                  }}
                >
                  {user.fullName.slice(0, 1).toUpperCase()}
                </div>
                <span style={{ color: 'hsl(var(--text-bright))', fontWeight: 600 }}>{user.fullName}</span>
                {user.studentId && (
                  <span style={{ color: 'hsl(var(--accent-secondary))', fontSize: '0.78rem', fontWeight: 600 }}>
                    • {user.studentId}
                  </span>
                )}
              </div>
              <button 
                className="btn-premium btn-premium-primary" 
                onClick={onEnterDashboard || onStart} 
                style={{ padding: '8px 18px', fontSize: '0.88rem' }}
              >
                Enter Dashboard
              </button>
              <button 
                className="btn-premium btn-premium-secondary" 
                onClick={async () => {
                  await logout();
                  onLogout?.();
                }} 
                style={{ padding: '8px 12px', fontSize: '0.85rem', color: 'hsl(var(--accent-rose))' }}
                title="Sign Out"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button 
                className="btn-premium btn-premium-secondary" 
                onClick={() => onNavigateLogin?.('signin')} 
                style={{ padding: '8px 16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <LogIn size={14} /> Sign In
              </button>
              <button 
                className="btn-premium btn-premium-primary" 
                onClick={onEnterDashboard || onStart} 
                style={{ padding: '8px 18px', fontSize: '0.88rem' }}
              >
                Enter Dashboard
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main style={styles.heroSection}>
        <div style={styles.heroLeft}>
          <div style={styles.badge} data-cursor="glow">
            <span style={styles.badgeDot} />
            Next-Gen Interview Intelligence
          </div>
          <h1 style={styles.title}>
            Your AI Recruiter.<br />
            <span style={styles.highlightText}>Grills you today.</span><br />
            Hires you tomorrow.
          </h1>
          <p style={styles.subtitle}>
            Experience placement-level and startup-level interview preparations with real-time filler word detection, resume-tailored deep dives, and conversational AI.
          </p>
          <div style={styles.ctaGroup}>
            <button className="btn-premium btn-premium-primary" onClick={onStart} style={{ padding: '16px 32px', fontSize: '1.05rem' }} data-cursor="pointer">
              Launch Simulator
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
            <a href="#features" className="btn-premium btn-premium-secondary" style={{ padding: '16px 28px' }} onClick={(e) => { e.preventDefault(); document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }); }}>
              Explore Features
            </a>
          </div>

          {/* Premium Animated Counters */}
          <div style={styles.statsContainer}>
            <div style={styles.statBox}>
              <div style={styles.statVal}>{stats.interviews.toLocaleString()}+</div>
              <div style={styles.statLabel}>Interviews Simulated</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statVal}>{stats.accuracy}%</div>
              <div style={styles.statLabel}>AI Scoring Accuracy</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statVal}>+{stats.boost}%</div>
              <div style={styles.statLabel}>Hiring Success Boost</div>
            </div>
          </div>
        </div>

        {/* Hero Right - 3D AI Interviewer Scene */}
        <div style={styles.heroRight} onClick={onStart} data-cursor="wave-morph">
          <HeroScene />
          <p style={styles.orbPrompt}>Click canvas to Start</p>
        </div>
      </main>

      {/* Features Grid */}
      <section id="features" style={styles.featuresSection}>
        <div style={styles.sectionHeader}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '12px' }}>AI Features That Recruiters Actually Love</h2>
          <p style={{ maxWidth: '600px', margin: '0 auto', fontSize: '1.1rem' }}>No basic forms. We built a native desktop simulation that evaluates you on exact startup and corporate criteria.</p>
        </div>
        <div style={styles.grid}>
          {/* Card 1 */}
          <TiltCard style={styles.card} data-cursor="expand">
            <div style={{ ...styles.iconWrapper, backgroundColor: 'rgba(139, 92, 246, 0.1)', color: 'hsl(var(--accent-primary))' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
            </div>
            <h3 style={styles.cardTitle}>AI Resume-Aware Interview</h3>
            <p style={styles.cardText}>Upload your PDF. The AI extracts skills, project details, and builds targeted algorithms or system questions matching real resume feedback loops.</p>
          </TiltCard>
          {/* Card 2 */}
          <TiltCard style={styles.card} data-cursor="expand">
            <div style={{ ...styles.iconWrapper, backgroundColor: 'rgba(6, 182, 212, 0.1)', color: 'hsl(var(--accent-secondary))' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>
            </div>
            <h3 style={styles.cardTitle}>Live Coaching Timeline</h3>
            <p style={styles.cardText}>Track filler word density, response pacing (WPM), speech coherence, and focus levels dynamically in real-time as you speak.</p>
          </TiltCard>
          {/* Card 3 */}
          <TiltCard style={styles.card} data-cursor="expand">
            <div style={{ ...styles.iconWrapper, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'hsl(var(--accent-emerald))' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </div>
            <h3 style={styles.cardTitle}>Interactive Feedback Loop</h3>
            <p style={styles.cardText}>Get a stamped transcript showing positive and weak points. Click any specific timestamp to jump directly back to that moment in the review.</p>
          </TiltCard>
          {/* Card 4 */}
          <TiltCard style={styles.card} data-cursor="expand">
            <div style={{ ...styles.iconWrapper, backgroundColor: 'rgba(244, 63, 94, 0.1)', color: 'hsl(var(--accent-rose))' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            </div>
            <h3 style={styles.cardTitle}>AI Recruiter Mode</h3>
            <p style={styles.cardText}>Experience time-constrained pressure rounds. AI evaluates eye contact, technical accuracy, and outputs a hiring score (Hire Probability).</p>
          </TiltCard>
        </div>
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>© 2026 Interva.ai. Designed for placement excellence and startup-level interview preparations.</p>
      </footer>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 40px',
    margin: '24px 40px 0',
    borderRadius: '16px',
    zIndex: 10,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  heroSection: {
    display: 'flex',
    flexDirection: 'row',
    flex: '1',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '60px 80px',
    maxWidth: '1300px',
    margin: '0 auto',
    width: '100%',
    zIndex: 5,
    gap: '60px',
  },
  heroLeft: {
    flex: '1.1',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 14px',
    borderRadius: '20px',
    background: 'rgba(139, 92, 246, 0.08)',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    color: 'hsl(var(--accent-primary-hover))',
    fontSize: '0.85rem',
    fontWeight: 600,
    marginBottom: '28px',
  },
  badgeDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'hsl(var(--accent-primary))',
    boxShadow: '0 0 10px hsl(var(--accent-primary))',
  },
  title: {
    fontSize: '3.75rem',
    lineHeight: '1.08',
    marginBottom: '24px',
    fontWeight: 900,
    letterSpacing: '-0.03em',
  },
  highlightText: {
    background: 'linear-gradient(90deg, #a855f7 0%, #06b6d4 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    fontSize: '1.15rem',
    lineHeight: '1.6',
    color: 'hsl(var(--text-muted))',
    marginBottom: '40px',
    maxWidth: '520px',
  },
  ctaGroup: {
    display: 'flex',
    gap: '16px',
    marginBottom: '60px',
  },
  statsContainer: {
    display: 'flex',
    gap: '40px',
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    paddingTop: '32px',
    width: '100%',
  },
  statBox: {
    display: 'flex',
    flexDirection: 'column',
  },
  statVal: {
    fontSize: '2rem',
    fontWeight: 800,
    color: 'hsl(var(--text-bright))',
    fontFamily: 'Outfit, sans-serif',
    letterSpacing: '-0.02em',
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginTop: '4px',
  },
  heroRight: {
    flex: '0.9',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    height: '450px',
  },
  orbPrompt: {
    fontSize: '0.75rem',
    color: 'hsl(var(--text-muted))',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    fontWeight: 600,
    marginTop: '16px',
    pointerEvents: 'none',
  },
  featuresSection: {
    padding: '100px 40px 120px',
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
    zIndex: 5,
  },
  sectionHeader: {
    textAlign: 'center',
    marginBottom: '64px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '30px',
  },
  card: {
    padding: '36px 30px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    textAlign: 'left',
  },
  iconWrapper: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '24px',
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    marginBottom: '12px',
  },
  cardText: {
    fontSize: '0.925rem',
    lineHeight: '1.6',
    color: 'hsl(var(--text-muted))',
  },
  footer: {
    padding: '40px',
    textAlign: 'center',
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    marginTop: 'auto',
    fontSize: '0.85rem',
    color: 'hsl(var(--text-muted))',
    zIndex: 5,
  },
};
