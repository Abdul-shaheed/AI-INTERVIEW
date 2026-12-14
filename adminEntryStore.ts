// Clean Admin-Only User Entry Store
// Replaces all legacy SQLite/IndexedDB databases with a zero-seed store visible only on the Admin page.

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  targetRole: string;
  studentId: string;
  collegeName: string;
  department?: string;
  semester?: string;
  avatar?: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface UserEntryRecord {
  id: string;
  userId: string;
  fullName: string;
  usn: string;
  collegeName: string;
  email: string;
  targetRole: string;
  interviewMode?: string;
  company?: string;
  difficulty?: string;
  status: 'LOGGED_IN' | 'IN_INTERVIEW' | 'COMPLETED';
  score?: number;
  duration?: string;
  loginTimestamp: string;
  interviewTimestamp?: string;
}

const ENTRIES_STORAGE_KEY = 'interva_admin_user_entries_v1';
const LEGACY_PURGE_FLAG = 'interva_legacy_db_purged_v1';

const LEGACY_LOCALSTORAGE_KEYS = [
  'interva_localdb_users_fallback',
  'interva_localdb_sessions_fallback',
  'interva_localdb_interviews_fallback',
  'interva_localdb_logins_fallback',
  'interva_localdb_entries_fallback',
  'ai_interview_active_session_token',
];

export function generateEntryId(prefix: string = 'entry'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

// One-time cleanup of all previous IndexedDB/localStorage database artifacts
export function purgeLegacyDatabases(): void {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(LEGACY_PURGE_FLAG)) return;
    LEGACY_LOCALSTORAGE_KEYS.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    });
    if (window.indexedDB && typeof window.indexedDB.deleteDatabase === 'function') {
      try {
        window.indexedDB.deleteDatabase('IntervaAI_LocalDB');
      } catch {
        // ignore
      }
    }
    localStorage.setItem(LEGACY_PURGE_FLAG, '1');
  } catch {
    // ignore
  }
}

function readEntries(): UserEntryRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeEntries(entries: UserEntryRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
  } catch (err) {
    console.warn('[AdminEntryStore] Failed to write entries:', err);
  }
}

export const adminEntryStore = {
  recordLoginEntry(user: UserProfile): UserEntryRecord {
    const entry: UserEntryRecord = {
      id: generateEntryId('entry'),
      userId: user.id,
      fullName: user.fullName,
      usn: user.studentId,
      collegeName: user.collegeName,
      email: user.email,
      targetRole: user.targetRole || 'Software Engineer',
      status: 'LOGGED_IN',
      loginTimestamp: new Date().toISOString(),
    };
    const current = readEntries();
    writeEntries([entry, ...current]);
    return entry;
  },

  recordInterviewStart(
    user: UserProfile | null,
    details: {
      targetRole: string;
      interviewMode: string;
      company: string;
      difficulty: string;
    }
  ): UserEntryRecord {
    const current = readEntries();
    const now = new Date().toISOString();

    // Update the user's latest LOGGED_IN entry if present, otherwise insert a new entry
    const latestIdx = user
      ? current.findIndex((e) => e.userId === user.id && e.status === 'LOGGED_IN')
      : -1;

    if (latestIdx !== -1) {
      const updated: UserEntryRecord = {
        ...current[latestIdx],
        targetRole: details.targetRole,
        interviewMode: details.interviewMode,
        company: details.company,
        difficulty: details.difficulty,
        status: 'IN_INTERVIEW',
        interviewTimestamp: now,
      };
      const next = [...current];
      next[latestIdx] = updated;
      writeEntries(next);
      return updated;
    }

    const entry: UserEntryRecord = {
      id: generateEntryId('entry'),
      userId: user?.id || 'guest_student',
      fullName: user?.fullName || 'Student Candidate',
      usn: user?.studentId || 'N/A',
      collegeName: user?.collegeName || 'N/A',
      email: user?.email || 'student@interva.ai',
      targetRole: details.targetRole,
      interviewMode: details.interviewMode,
      company: details.company,
      difficulty: details.difficulty,
      status: 'IN_INTERVIEW',
      loginTimestamp: user?.lastLoginAt || now,
      interviewTimestamp: now,
    };
    writeEntries([entry, ...current]);
    return entry;
  },

  recordInterviewComplete(entryId: string, score: number, duration: string): void {
    const current = readEntries();
    const next = current.map((e) =>
      e.id === entryId
        ? { ...e, status: 'COMPLETED' as const, score, duration: duration || '8 mins' }
        : e
    );
    writeEntries(next);
  },

  getAllEntries(): UserEntryRecord[] {
    return readEntries().sort(
      (a, b) => new Date(b.loginTimestamp).getTime() - new Date(a.loginTimestamp).getTime()
    );
  },

  deleteEntry(id: string): void {
    const current = readEntries();
    writeEntries(current.filter((e) => e.id !== id));
  },

  clearAllEntries(): void {
    writeEntries([]);
  },

  exportCSV(): void {
    if (typeof window === 'undefined') return;
    const entries = this.getAllEntries();
    let csv =
      'Entry ID,Full Name,USN,College Name,Email,Target Role,Interview Mode,Company,Difficulty,Status,Score,Duration,Login Timestamp,Interview Timestamp\n';
    entries.forEach((e) => {
      const scoreVal = typeof e.score === 'number' ? e.score : 'N/A';
      const esc = (v?: string) => `"${(v || 'N/A').replace(/"/g, '""')}"`;
      csv += `${esc(e.id)},${esc(e.fullName)},${esc(e.usn)},${esc(e.collegeName)},${esc(e.email)},${esc(e.targetRole)},${esc(e.interviewMode)},${esc(e.company)},${esc(e.difficulty)},${esc(e.status)},${scoreVal},${esc(e.duration)},${esc(e.loginTimestamp)},${esc(e.interviewTimestamp)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `admin_user_entries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
