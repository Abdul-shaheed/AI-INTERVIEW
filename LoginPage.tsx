import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  GraduationCap,
  Building2,
  ArrowRight,
  Sparkles,
  Check,
  AlertCircle,
  FileText,
  Briefcase,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { UserRecord } from './authService';

interface LoginPageProps {
  onSuccess: (user?: UserRecord) => void;
  onBack?: () => void;
  initialMode?: 'quick' | 'signin' | 'signup';
  onDirectStartInterview?: (customConfig?: any) => void;
  onNavigateHome?: () => void;
  onNavigateAdmin?: () => void;
}

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Explore Interva.ai',
    desc: 'Experience the interactive 3D AI Recruiter studio.',
    icon: Compass,
    accent: 'hsl(var(--accent-primary))',
    bg: 'rgba(139, 92, 246, 0.14)',
    border: 'rgba(139, 92, 246, 0.3)',
  },
  {
    step: '02',
    title: 'Dashboard & Resume',
    desc: 'Insert your resume to extract skills & calibrate metrics.',
    icon: FileText,
    accent: 'hsl(var(--accent-secondary))',
    bg: 'rgba(6, 182, 212, 0.14)',
    border: 'rgba(6, 182, 212, 0.3)',
  },
  {
    step: '03',
    title: 'Select Interview Role',
    desc: 'Pick your target role and launch your live AI mock round.',
    icon: Briefcase,
    accent: 'hsl(var(--accent-emerald))',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.3)',
  },
];

export default function LoginPage({ onSuccess, onNavigateAdmin }: LoginPageProps) {
  const { directStudentEntry } = useAuth();

  const [fullName, setFullName] = useState('');
  const [usn, setUsn] = useState('');
  const [collegeName, setCollegeName] = useState('');

  const [focusedField, setFocusedField] = useState<'name' | 'usn' | 'college' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!usn.trim()) {
      setErrorMessage('Please enter your USN.');
      return;
    }
    if (!collegeName.trim()) {
      setErrorMessage('Please enter your college name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const studentUser = await directStudentEntry({
        fullName: fullName.trim(),
        studentId: usn.trim().toUpperCase(),
        collegeName: collegeName.trim(),
      });

      setSuccessMessage(`Welcome, ${studentUser.fullName}! Entering Interva.ai...`);
      setTimeout(() => {
        onSuccess(studentUser);
      }, 450);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to sign in. Please verify your details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page-container" style={styles.container}>
      {/* Ambient Grid & Floating Orbs */}
      <div className="digital-grid" />
      <div className="aurora-bg" />
      <div
        className="gradient-blob"
        style={{
          top: '-18%',
          left: '8%',
          width: '620px',
          height: '620px',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.22) 0%, transparent 70%)',
        }}
      />
      <div
        className="gradient-blob"
        style={{
          bottom: '-18%',
          right: '6%',
          width: '580px',
          height: '580px',
          background: 'radial-gradient(circle, rgba(6, 182, 212, 0.16) 0%, transparent 70%)',
        }}
      />

      {/* Minimal Elegant Header */}
      <header style={styles.header}>
        <div style={styles.brand}>
          <div style={styles.brandIcon}>
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: '#fff' }}
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
          </div>
          <div>
            <span style={styles.brandName}>
              Interva<span style={{ color: 'hsl(var(--accent-primary))' }}>.ai</span>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={styles.headerPill}>
            <span style={styles.liveDot} className="animate-pulse" />
            <span>AI Interview Readiness Studio</span>
          </div>
          {onNavigateAdmin && (
            <button
              type="button"
              onClick={onNavigateAdmin}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.28)',
                color: 'hsl(var(--accent-primary-hover))',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              data-cursor="pointer"
              title="Admin Database Portal"
            >
              <ShieldCheck size={12} />
              <span>Admin</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Split Showcase */}
      <main style={styles.main}>
        <div className="login-split-grid">
          {/* Left Hero Showcase */}
          <motion.section
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            style={styles.heroColumn}
          >
            <div style={styles.welcomeBadge}>
              <Sparkles size={12} style={{ color: 'hsl(var(--accent-secondary))' }} />
              <span>Next-Generation Placement Preparation</span>
            </div>

            <h1 style={styles.heroTitle}>
              Step into your <br />
              <span style={styles.heroGradient}>AI Interview Studio.</span>
            </h1>

            <p style={styles.heroSubtitle}>
              A calm, intelligent space built to transform how students prepare for top tech placements—from resume calibration to real-time AI mock interviews.
            </p>

            {/* 3-Step Journey Preview */}
            <div style={styles.journeyList}>
              {JOURNEY_STEPS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + index * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    style={styles.journeyCard}
                  >
                    <div
                      style={{
                        ...styles.journeyIconWrap,
                        background: item.bg,
                        border: `1px solid ${item.border}`,
                        color: item.accent,
                      }}
                    >
                      <Icon size={15} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: item.accent, letterSpacing: '0.08em' }}>
                          STEP {item.step}
                        </span>
                        <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'hsl(var(--text-bright))' }}>
                          {item.title}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginTop: '1px', lineHeight: 1.35 }}>
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>

          {/* Right Luminous Login Card */}
          <motion.section
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            style={styles.cardOuterGlow}
          >
            <div className="glass-card" style={styles.authCard}>
              {/* Top Luminous Accent Strip */}
              <div style={styles.cardTopAccent} />

              <div style={styles.cardHeader}>
                <div style={styles.cardBadge}>
                  <ShieldCheck size={12} style={{ color: 'hsl(var(--accent-primary))' }} />
                  <span>Student Portal Login</span>
                </div>
                <h2 style={styles.cardTitle}>Welcome Back</h2>
                <p style={styles.cardSubtitle}>
                  Enter your Name, USN, and College Name to enter the platform.
                </p>
              </div>

              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={styles.alertError}
                >
                  <AlertCircle size={14} style={{ flexShrink: 0 }} />
                  <span>{errorMessage}</span>
                </motion.div>
              )}

              {successMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={styles.alertSuccess}
                >
                  <Check size={14} style={{ flexShrink: 0 }} />
                  <span>{successMessage}</span>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} style={styles.form}>
                {/* Field 1: Name */}
                <div style={styles.inputGroup}>
                  <label htmlFor="login-name" style={styles.label}>
                    Full Name
                  </label>
                  <div style={styles.inputWrapper}>
                    <User
                      size={15}
                      style={{
                        ...styles.inputIcon,
                        color: focusedField === 'name' ? 'hsl(var(--accent-primary))' : 'hsl(var(--text-muted))',
                      }}
                    />
                    <input
                      id="login-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onFocus={() => setFocusedField('name')}
                      onBlur={() => setFocusedField(null)}
                      style={{
                        ...styles.input,
                        borderColor:
                          focusedField === 'name' ? 'rgba(139, 92, 246, 0.7)' : 'rgba(255, 255, 255, 0.09)',
                        boxShadow:
                          focusedField === 'name' ? '0 0 0 3px rgba(139, 92, 246, 0.16)' : 'none',
                      }}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                {/* Field 2: USN */}
                <div style={styles.inputGroup}>
                  <label htmlFor="login-usn" style={styles.label}>
                    USN
                  </label>
                  <div style={styles.inputWrapper}>
                    <GraduationCap
                      size={15}
                      style={{
                        ...styles.inputIcon,
                        color: focusedField === 'usn' ? 'hsl(var(--accent-secondary))' : 'hsl(var(--text-muted))',
                      }}
                    />
                    <input
                      id="login-usn"
                      type="text"
                      placeholder="e.g. 1MS21CS045"
                      value={usn}
                      onChange={(e) => setUsn(e.target.value.toUpperCase())}
                      onFocus={() => setFocusedField('usn')}
                      onBlur={() => setFocusedField(null)}
                      style={{
                        ...styles.input,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        borderColor:
                          focusedField === 'usn' ? 'rgba(6, 182, 212, 0.7)' : 'rgba(255, 255, 255, 0.09)',
                        boxShadow:
                          focusedField === 'usn' ? '0 0 0 3px rgba(6, 182, 212, 0.15)' : 'none',
                      }}
                      required
                    />
                  </div>
                </div>

                {/* Field 3: College Name */}
                <div style={styles.inputGroup}>
                  <label htmlFor="login-college" style={styles.label}>
                    College Name
                  </label>
                  <div style={styles.inputWrapper}>
                    <Building2
                      size={15}
                      style={{
                        ...styles.inputIcon,
                        color: focusedField === 'college' ? 'hsl(var(--accent-primary))' : 'hsl(var(--text-muted))',
                      }}
                    />
                    <input
                      id="login-college"
                      type="text"
                      placeholder="Enter your college name"
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      onFocus={() => setFocusedField('college')}
                      onBlur={() => setFocusedField(null)}
                      style={{
                        ...styles.input,
                        borderColor:
                          focusedField === 'college' ? 'rgba(139, 92, 246, 0.7)' : 'rgba(255, 255, 255, 0.09)',
                        boxShadow:
                          focusedField === 'college' ? '0 0 0 3px rgba(139, 92, 246, 0.16)' : 'none',
                      }}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-premium btn-premium-primary"
                  style={styles.submitBtn}
                  data-cursor="pointer"
                >
                  {isSubmitting ? (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <span style={styles.btnSpinner} /> Entering Interva.ai...
                    </span>
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      Login &amp; Enter Website <ArrowRight size={15} />
                    </span>
                  )}
                </button>
              </form>

              <p style={styles.cardFooterNote}>
                Your profile personalizes the resume dashboard and AI interview rounds.
              </p>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    height: '100vh',
    maxHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'hsl(var(--bg-main))',
    color: 'hsl(var(--text-main))',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 32px',
    flexShrink: 0,
    zIndex: 10,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  brandIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '9px',
    background: 'linear-gradient(135deg, hsl(var(--accent-primary)), hsl(var(--accent-secondary)))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 18px rgba(139, 92, 246, 0.4)',
  },
  brandName: {
    fontSize: '1.15rem',
    fontWeight: 800,
    fontFamily: 'Outfit, sans-serif',
    letterSpacing: '-0.03em',
    color: 'hsl(var(--text-bright))',
  },
  headerPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '5px 12px',
    borderRadius: '999px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(12px)',
    fontSize: '0.76rem',
    fontWeight: 500,
    color: 'hsl(var(--text-main))',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'hsl(var(--accent-emerald))',
    boxShadow: '0 0 10px hsl(var(--accent-emerald))',
  },
  main: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '8px 28px 18px',
    zIndex: 5,
  },
  heroColumn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  welcomeBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 10px',
    borderRadius: '999px',
    background: 'rgba(139, 92, 246, 0.1)',
    border: '1px solid rgba(139, 92, 246, 0.25)',
    color: 'hsl(var(--accent-primary-hover))',
    fontSize: '0.75rem',
    fontWeight: 600,
    marginBottom: '12px',
  },
  heroTitle: {
    fontSize: 'clamp(1.75rem, 2.7vw, 2.45rem)',
    fontWeight: 800,
    lineHeight: 1.1,
    letterSpacing: '-0.035em',
    color: 'hsl(var(--text-bright))',
    marginBottom: '10px',
  },
  heroGradient: {
    background: 'linear-gradient(100deg, #a855f7 0%, #38bdf8 55%, #10b981 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroSubtitle: {
    fontSize: '0.88rem',
    lineHeight: 1.5,
    color: 'hsl(var(--text-muted))',
    maxWidth: '420px',
    marginBottom: '18px',
  },
  journeyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    width: '100%',
    maxWidth: '430px',
  },
  journeyCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '12px',
    background: 'rgba(16, 16, 26, 0.55)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    backdropFilter: 'blur(18px)',
  },
  journeyIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '9px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardOuterGlow: {
    position: 'relative',
    width: '100%',
    padding: '1px',
    borderRadius: '21px',
    background: 'linear-gradient(145deg, rgba(139, 92, 246, 0.45), rgba(6, 182, 212, 0.28), rgba(255, 255, 255, 0.06))',
    boxShadow: '0 24px 60px -15px rgba(0, 0, 0, 0.85), 0 0 50px rgba(139, 92, 246, 0.16)',
  },
  authCard: {
    width: '100%',
    padding: '24px 26px 20px',
    borderRadius: '20px',
    background: 'rgba(12, 12, 20, 0.86)',
    backdropFilter: 'blur(36px)',
    WebkitBackdropFilter: 'blur(36px)',
    border: 'none',
    position: 'relative',
    overflow: 'hidden',
  },
  cardTopAccent: {
    position: 'absolute',
    top: 0,
    left: '15%',
    right: '15%',
    height: '2px',
    background: 'linear-gradient(90deg, transparent, #8b5cf6, #06b6d4, transparent)',
  },
  cardHeader: {
    marginBottom: '16px',
  },
  cardBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '4px 9px',
    borderRadius: '999px',
    background: 'rgba(139, 92, 246, 0.12)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    color: 'hsl(var(--accent-primary-hover))',
    fontSize: '0.74rem',
    fontWeight: 600,
    marginBottom: '8px',
  },
  cardTitle: {
    fontSize: '1.55rem',
    fontWeight: 800,
    letterSpacing: '-0.03em',
    color: 'hsl(var(--text-bright))',
    marginBottom: '4px',
  },
  cardSubtitle: {
    fontSize: '0.84rem',
    color: 'hsl(var(--text-muted))',
    lineHeight: 1.4,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'hsl(var(--text-bright))',
    letterSpacing: '0.01em',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    pointerEvents: 'none',
    transition: 'color 0.2s ease',
    zIndex: 2,
  },
  input: {
    width: '100%',
    padding: '10px 12px 10px 36px',
    borderRadius: '11px',
    border: '1px solid rgba(255, 255, 255, 0.09)',
    background: 'rgba(255, 255, 255, 0.035)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.88rem',
    outline: 'none',
    transition: 'all 0.25s ease',
  },
  submitBtn: {
    marginTop: '4px',
    padding: '11px 18px',
    borderRadius: '11px',
    fontSize: '0.9rem',
    fontWeight: 700,
    width: '100%',
    cursor: 'pointer',
    background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 55%, #06b6d4 100%)',
    boxShadow: '0 10px 30px rgba(139, 92, 246, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
  },
  btnSpinner: {
    width: '14px',
    height: '14px',
    borderRadius: '50%',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    borderTopColor: '#fff',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
  cardFooterNote: {
    marginTop: '12px',
    textAlign: 'center',
    fontSize: '0.76rem',
    color: 'hsl(var(--text-muted))',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 11px',
    borderRadius: '10px',
    background: 'rgba(244, 63, 94, 0.12)',
    border: '1px solid rgba(244, 63, 94, 0.35)',
    color: '#fda4af',
    fontSize: '0.8rem',
    marginBottom: '12px',
  },
  alertSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 11px',
    borderRadius: '10px',
    background: 'rgba(16, 185, 129, 0.12)',
    border: '1px solid rgba(16, 185, 129, 0.35)',
    color: '#6ee7b7',
    fontSize: '0.8rem',
    marginBottom: '12px',
  },
};
