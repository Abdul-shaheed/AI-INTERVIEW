import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Lock,
  LogOut,
  ArrowLeft,
  Database,
  Users,
  Search,
  RefreshCw,
  Download,
  Trash2,
  CheckCircle2,
  Award,
  Eye,
  EyeOff,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { adminEntryStore, UserEntryRecord } from './adminEntryStore';

interface AdminPageProps {
  onBackToLogin: () => void;
}

const ADMIN_SESSION_KEY = 'interva_admin_auth_v1';

// SHA-256 hex helper for admin credential verification
async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Admin credential hashes (overrideable via VITE_ADMIN_USERNAME & VITE_ADMIN_PASSWORD)
const ADMIN_CREDENTIALS = [
  {
    userHash: '84e7d5eb8a033174adb792cad25ef52baeda6de8d55b721830f9a15876a46fe7',
    passHash: 'a3fbbde1b2cf80a23196cedb1595d07148a027f6e44261ca2fb6b602a1da0050',
  },
  {
    // Default: admin / admin123
    userHash: '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918',
    passHash: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  },
];

export default function AdminPage({ onBackToLogin }: AdminPageProps) {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    if (typeof sessionStorage === 'undefined') return false;
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  });

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [entries, setEntries] = useState<UserEntryRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LOGGED_IN' | 'IN_INTERVIEW' | 'COMPLETED'>('ALL');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const loadEntries = () => {
    setEntries(adminEntryStore.getAllEntries());
  };

  useEffect(() => {
    if (isAdminAuthenticated) {
      loadEntries();
    }
  }, [isAdminAuthenticated]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsVerifying(true);

    try {
      const envUser = (import.meta as any).env?.VITE_ADMIN_USERNAME;
      const envPass = (import.meta as any).env?.VITE_ADMIN_PASSWORD;

      let valid = false;
      if (envUser && envPass) {
        valid = username.trim() === envUser && password === envPass;
      } else {
        const [uHash, pHash] = await Promise.all([
          sha256Hex(username.trim().toLowerCase()),
          sha256Hex(password),
        ]);
        valid = ADMIN_CREDENTIALS.some(
          (cred) => uHash === cred.userHash && pHash === cred.passHash
        );
      }

      if (!valid) {
        setAuthError('Invalid administrator credentials. Access denied.');
        return;
      }

      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      }
      setIsAdminAuthenticated(true);
      setPassword('');
      loadEntries();
    } catch {
      setAuthError('Unable to verify administrator credentials.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleAdminLogout = () => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
    setIsAdminAuthenticated(false);
    setEntries([]);
    setUsername('');
    setPassword('');
    setConfirmClearAll(false);
  };

  const handleDeleteEntry = (id: string) => {
    adminEntryStore.deleteEntry(id);
    loadEntries();
  };

  const handleClearAll = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 4000);
      return;
    }
    adminEntryStore.clearAllEntries();
    setConfirmClearAll(false);
    loadEntries();
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesQuery =
        !q ||
        entry.fullName.toLowerCase().includes(q) ||
        entry.usn.toLowerCase().includes(q) ||
        entry.collegeName.toLowerCase().includes(q) ||
        (entry.targetRole || '').toLowerCase().includes(q) ||
        (entry.company || '').toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || entry.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [entries, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = entries.length;
    const uniqueStudents = new Set(entries.map((e) => e.usn.toUpperCase())).size;
    const completed = entries.filter((e) => e.status === 'COMPLETED').length;
    const scored = entries.filter((e) => typeof e.score === 'number');
    const avgScore =
      scored.length > 0
        ? Math.round(scored.reduce((sum, e) => sum + (e.score || 0), 0) / scored.length)
        : 0;
    return { total, uniqueStudents, completed, avgScore };
  }, [entries]);

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  if (!isAdminAuthenticated) {
    return (
      <div style={styles.authContainer}>
        <div className="digital-grid" />
        <div className="aurora-bg" />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          style={styles.authCardOuter}
        >
          <div className="glass-card" style={styles.authCard}>
            <div style={styles.cardTopAccent} />

            <div style={styles.authHeader}>
              <div style={styles.adminIconCircle}>
                <Lock size={20} style={{ color: 'hsl(var(--accent-primary))' }} />
              </div>
              <div style={styles.restrictedBadge}>
                <ShieldCheck size={12} />
                <span>Restricted Admin Area</span>
              </div>
              <h1 style={styles.authTitle}>Admin Database Portal</h1>
              <p style={styles.authSubtitle}>
                Sign in with administrator credentials to view user entries.
              </p>
            </div>

            {authError && (
              <div style={styles.errorBox}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} style={styles.form}>
              <div style={styles.inputGroup}>
                <label htmlFor="admin-username" style={styles.label}>
                  Admin Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  placeholder="Enter admin username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={styles.input}
                  autoComplete="username"
                  required
                />
              </div>

              <div style={styles.inputGroup}>
                <label htmlFor="admin-password" style={styles.label}>
                  Admin Password
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ ...styles.input, paddingRight: '40px' }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeBtn}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="btn-premium btn-premium-primary"
                style={styles.unlockBtn}
              >
                {isVerifying ? 'Verifying...' : 'Unlock Admin Database'}
              </button>
            </form>

            <button
              type="button"
              onClick={onBackToLogin}
              style={styles.backLinkBtn}
            >
              <ArrowLeft size={14} /> Back to Student Login
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={styles.pageContainer}>
      <div className="digital-grid" />
      <div className="aurora-bg" />

      <div style={styles.inner}>
        {/* Top Admin Header */}
        <header style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={styles.headerIcon}>
              <Database size={20} style={{ color: 'hsl(var(--accent-primary))' }} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={styles.pageTitle}>Admin User Entry Database</h1>
                <span style={styles.adminOnlyPill}>
                  <ShieldCheck size={12} /> Admin Only
                </span>
              </div>
              <p style={styles.pageSubtitle}>
                Private registry of student logins and AI interview entries
              </p>
            </div>
          </div>

          <div style={styles.headerActions}>
            <button onClick={loadEntries} style={styles.secondaryBtn} title="Refresh entries">
              <RefreshCw size={14} /> Refresh
            </button>
            <button
              onClick={() => adminEntryStore.exportCSV()}
              style={styles.secondaryBtn}
              disabled={entries.length === 0}
              title="Export all entries as CSV"
            >
              <Download size={14} style={{ color: 'hsl(var(--accent-emerald))' }} /> Export CSV
            </button>
            <button
              onClick={handleClearAll}
              style={{
                ...styles.dangerBtn,
                background: confirmClearAll ? 'rgba(244, 63, 94, 0.25)' : 'rgba(244, 63, 94, 0.1)',
              }}
              disabled={entries.length === 0}
              title="Clear all recorded entries"
            >
              <Trash2 size={14} /> {confirmClearAll ? 'Click Again to Confirm' : 'Clear All'}
            </button>
            <button onClick={handleAdminLogout} style={styles.secondaryBtn}>
              <LogOut size={14} /> Lock &amp; Sign Out
            </button>
            <button onClick={onBackToLogin} style={styles.secondaryBtn}>
              <ArrowLeft size={14} /> Student Login
            </button>
          </div>
        </header>

        {/* Stats Row */}
        <section style={styles.statsGrid}>
          <div className="glass-panel" style={styles.statCard}>
            <div style={styles.statLabel}>
              <Users size={14} style={{ color: 'hsl(var(--accent-primary))' }} /> Total Entries
            </div>
            <div style={styles.statValue}>{stats.total}</div>
          </div>
          <div className="glass-panel" style={styles.statCard}>
            <div style={styles.statLabel}>
              <ShieldCheck size={14} style={{ color: 'hsl(var(--accent-secondary))' }} /> Unique Students (USN)
            </div>
            <div style={{ ...styles.statValue, color: 'hsl(var(--accent-secondary))' }}>
              {stats.uniqueStudents}
            </div>
          </div>
          <div className="glass-panel" style={styles.statCard}>
            <div style={styles.statLabel}>
              <CheckCircle2 size={14} style={{ color: 'hsl(var(--accent-emerald))' }} /> Completed Interviews
            </div>
            <div style={{ ...styles.statValue, color: 'hsl(var(--accent-emerald))' }}>
              {stats.completed}
            </div>
          </div>
          <div className="glass-panel" style={styles.statCard}>
            <div style={styles.statLabel}>
              <Award size={14} style={{ color: 'hsl(var(--accent-amber))' }} /> Average Score
            </div>
            <div style={{ ...styles.statValue, color: 'hsl(var(--accent-amber))' }}>
              {stats.avgScore > 0 ? `${stats.avgScore}%` : '—'}
            </div>
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section style={styles.toolbar}>
          <div style={styles.searchWrap}>
            <Search size={15} style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by student name, USN, college, role, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          <div style={styles.filterGroup}>
            {(['ALL', 'LOGGED_IN', 'IN_INTERVIEW', 'COMPLETED'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                style={{
                  ...styles.filterBtn,
                  ...(statusFilter === status ? styles.filterBtnActive : {}),
                }}
              >
                {status === 'ALL'
                  ? 'All'
                  : status === 'LOGGED_IN'
                  ? 'Logged In'
                  : status === 'IN_INTERVIEW'
                  ? 'In Interview'
                  : 'Completed'}
              </button>
            ))}
          </div>
        </section>

        {/* Entries Table */}
        <section className="glass-panel" style={styles.tableCard}>
          {filteredEntries.length === 0 ? (
            <div style={styles.emptyState}>
              <Database size={34} style={{ color: 'hsl(var(--text-muted))', opacity: 0.45, marginBottom: '10px' }} />
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'hsl(var(--text-bright))' }}>
                {entries.length === 0 ? 'No user entries recorded yet' : 'No matching entries found'}
              </div>
              <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                {entries.length === 0
                  ? 'User entries will appear here once students sign in on the Login page.'
                  : 'Try adjusting your search query or status filter.'}
              </p>
            </div>
          ) : (
            <div style={styles.tableScroll}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>#</th>
                    <th style={styles.th}>Student Name</th>
                    <th style={styles.th}>USN</th>
                    <th style={styles.th}>College Name</th>
                    <th style={styles.th}>Role / Track</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Score</th>
                    <th style={styles.th}>Entry Time</th>
                    <th style={{ ...styles.th, textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.map((entry, idx) => (
                    <tr key={entry.id} style={styles.tr}>
                      <td style={styles.tdMuted}>{idx + 1}</td>
                      <td style={styles.td}>
                        <div style={{ fontWeight: 600, color: 'hsl(var(--text-bright))' }}>{entry.fullName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{entry.email}</div>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.usnBadge}>{entry.usn}</span>
                      </td>
                      <td style={styles.td}>{entry.collegeName}</td>
                      <td style={styles.td}>
                        <div style={{ color: 'hsl(var(--text-bright))' }}>{entry.targetRole}</div>
                        {(entry.company || entry.interviewMode) && (
                          <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                            {[entry.company, entry.interviewMode].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </td>
                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.statusBadge,
                            ...(entry.status === 'COMPLETED'
                              ? styles.statusCompleted
                              : entry.status === 'IN_INTERVIEW'
                              ? styles.statusInterview
                              : styles.statusLoggedIn),
                          }}
                        >
                          {entry.status === 'COMPLETED'
                            ? 'Completed'
                            : entry.status === 'IN_INTERVIEW'
                            ? 'In Interview'
                            : 'Logged In'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {typeof entry.score === 'number' ? (
                          <span style={{ fontWeight: 700, color: 'hsl(var(--accent-emerald))' }}>
                            {entry.score}%
                          </span>
                        ) : (
                          <span style={{ color: 'hsl(var(--text-muted))' }}>—</span>
                        )}
                      </td>
                      <td style={styles.tdMuted}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Clock size={12} />
                          <span>{formatDate(entry.interviewTimestamp || entry.loginTimestamp)}</span>
                        </div>
                      </td>
                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          style={styles.deleteIconBtn}
                          title="Delete entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  authContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    position: 'relative',
    backgroundColor: 'hsl(var(--bg-main))',
  },
  authCardOuter: {
    width: '100%',
    maxWidth: '420px',
    padding: '1px',
    borderRadius: '22px',
    background: 'linear-gradient(145deg, rgba(139, 92, 246, 0.45), rgba(6, 182, 212, 0.25), rgba(255, 255, 255, 0.06))',
    boxShadow: '0 24px 60px -15px rgba(0, 0, 0, 0.85)',
    zIndex: 5,
  },
  authCard: {
    padding: '32px 28px 26px',
    borderRadius: '21px',
    background: 'rgba(12, 12, 20, 0.9)',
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
  authHeader: {
    textAlign: 'center',
    marginBottom: '22px',
  },
  adminIconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    margin: '0 auto 12px',
    background: 'rgba(139, 92, 246, 0.14)',
    border: '1px solid rgba(139, 92, 246, 0.32)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '4px 10px',
    borderRadius: '999px',
    background: 'rgba(139, 92, 246, 0.12)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    color: 'hsl(var(--accent-primary-hover))',
    fontSize: '0.75rem',
    fontWeight: 600,
    marginBottom: '10px',
  },
  authTitle: {
    fontSize: '1.55rem',
    fontWeight: 800,
    color: 'hsl(var(--text-bright))',
    marginBottom: '6px',
  },
  authSubtitle: {
    fontSize: '0.85rem',
    color: 'hsl(var(--text-muted))',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    borderRadius: '10px',
    background: 'rgba(244, 63, 94, 0.12)',
    border: '1px solid rgba(244, 63, 94, 0.35)',
    color: '#fda4af',
    fontSize: '0.82rem',
    marginBottom: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'hsl(var(--text-bright))',
  },
  input: {
    width: '100%',
    padding: '11px 14px',
    borderRadius: '11px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    background: 'rgba(255, 255, 255, 0.04)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.9rem',
    outline: 'none',
  },
  eyeBtn: {
    position: 'absolute',
    right: '10px',
    background: 'transparent',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px',
  },
  unlockBtn: {
    marginTop: '4px',
    padding: '12px 18px',
    borderRadius: '11px',
    fontSize: '0.92rem',
    fontWeight: 700,
    width: '100%',
    cursor: 'pointer',
  },
  backLinkBtn: {
    marginTop: '16px',
    width: '100%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    background: 'transparent',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.82rem',
    cursor: 'pointer',
  },
  pageContainer: {
    minHeight: '100vh',
    padding: '28px 24px 60px',
    position: 'relative',
    backgroundColor: 'hsl(var(--bg-main))',
  },
  inner: {
    maxWidth: '1200px',
    margin: '0 auto',
    position: 'relative',
    zIndex: 5,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '24px',
  },
  headerIcon: {
    width: '42px',
    height: '42px',
    borderRadius: '12px',
    background: 'rgba(139, 92, 246, 0.14)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: '1.5rem',
    fontWeight: 800,
    color: 'hsl(var(--text-bright))',
  },
  adminOnlyPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '999px',
    background: 'rgba(16, 185, 129, 0.12)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: 'hsl(var(--accent-emerald))',
    fontSize: '0.72rem',
    fontWeight: 600,
  },
  pageSubtitle: {
    fontSize: '0.85rem',
    color: 'hsl(var(--text-muted))',
    marginTop: '2px',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 13px',
    borderRadius: '10px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.09)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  dangerBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 13px',
    borderRadius: '10px',
    border: '1px solid rgba(244, 63, 94, 0.35)',
    color: '#fda4af',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '14px',
    marginBottom: '20px',
  },
  statCard: {
    padding: '16px 18px',
    borderRadius: '14px',
  },
  statLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
    marginBottom: '6px',
  },
  statValue: {
    fontSize: '1.65rem',
    fontWeight: 800,
    fontFamily: 'Outfit, sans-serif',
    color: 'hsl(var(--text-bright))',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  searchWrap: {
    position: 'relative',
    flex: '1 1 280px',
    maxWidth: '460px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'hsl(var(--text-muted))',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '9px 14px 9px 36px',
    borderRadius: '10px',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    background: 'rgba(15, 15, 22, 0.75)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.86rem',
    outline: 'none',
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap',
  },
  filterBtn: {
    padding: '7px 12px',
    borderRadius: '9px',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    background: 'rgba(255, 255, 255, 0.03)',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  filterBtnActive: {
    background: 'rgba(139, 92, 246, 0.18)',
    borderColor: 'rgba(139, 92, 246, 0.45)',
    color: 'hsl(var(--text-bright))',
  },
  tableCard: {
    borderRadius: '16px',
    overflow: 'hidden',
    padding: '4px',
  },
  tableScroll: {
    width: '100%',
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  th: {
    padding: '12px 14px',
    fontSize: '0.76rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'hsl(var(--text-muted))',
    borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
  },
  td: {
    padding: '12px 14px',
    fontSize: '0.86rem',
    color: 'hsl(var(--text-main))',
    verticalAlign: 'middle',
  },
  tdMuted: {
    padding: '12px 14px',
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
    verticalAlign: 'middle',
    whiteSpace: 'nowrap',
  },
  usnBadge: {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '6px',
    background: 'rgba(6, 182, 212, 0.1)',
    border: '1px solid rgba(6, 182, 212, 0.25)',
    color: 'hsl(var(--accent-secondary))',
    fontSize: '0.78rem',
    fontWeight: 700,
    fontFamily: 'Fira Code, monospace',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 9px',
    borderRadius: '999px',
    fontSize: '0.74rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  statusLoggedIn: {
    background: 'rgba(139, 92, 246, 0.14)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    color: '#c4b5fd',
  },
  statusInterview: {
    background: 'rgba(245, 158, 11, 0.14)',
    border: '1px solid rgba(245, 158, 11, 0.3)',
    color: '#fcd34d',
  },
  statusCompleted: {
    background: 'rgba(16, 185, 129, 0.14)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: '#6ee7b7',
  },
  deleteIconBtn: {
    padding: '6px 8px',
    borderRadius: '8px',
    border: '1px solid rgba(244, 63, 94, 0.25)',
    background: 'rgba(244, 63, 94, 0.08)',
    color: '#fda4af',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    padding: '56px 20px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
};
