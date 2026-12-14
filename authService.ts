// Authentication Service for AI Interview Simulator
// Manages the active student session and logs entries to the admin-only entry store.

import {
  adminEntryStore,
  purgeLegacyDatabases,
  UserProfile,
  generateEntryId,
} from './adminEntryStore';

export type UserRecord = UserProfile;

export interface DirectStudentDTO {
  fullName: string;
  studentId: string;
  collegeName: string;
  department?: string;
  semester?: string;
  targetRole?: string;
  email?: string;
}

const ACTIVE_USER_KEY = 'interva_active_student_session_v1';

export class AuthService {
  private currentUser: UserRecord | null = null;
  private isInitialized: boolean = false;

  public async init(): Promise<UserRecord | null> {
    purgeLegacyDatabases();

    if (this.isInitialized && this.currentUser) {
      return this.currentUser;
    }

    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(ACTIVE_USER_KEY);
        if (raw) {
          this.currentUser = JSON.parse(raw) as UserRecord;
        }
      } catch {
        this.currentUser = null;
      }
    }

    this.isInitialized = true;
    return this.currentUser;
  }

  public getCurrentUser(): UserRecord | null {
    return this.currentUser;
  }

  public async directStudentEntry(dto: DirectStudentDTO): Promise<UserRecord> {
    const fullName = dto.fullName.trim();
    const studentId = dto.studentId.trim().toUpperCase();
    const collegeName = dto.collegeName.trim();
    const department = dto.department?.trim() || 'Computer Science & Engineering';
    const semester = dto.semester?.trim() || 'Current Semester';
    const targetRole = dto.targetRole?.trim() || 'Software Engineer';

    const cleanId = studentId.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'student';
    const email = dto.email?.trim().toLowerCase() || `${cleanId}@student.ai`;

    if (!fullName || fullName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (!studentId) {
      throw new Error('Please enter your USN.');
    }
    if (!collegeName) {
      throw new Error('Please enter your College Name.');
    }

    const now = new Date().toISOString();
    const activeUser: UserRecord = {
      id: generateEntryId('stu'),
      email,
      fullName,
      targetRole,
      studentId,
      collegeName,
      department,
      semester,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(fullName)}`,
      createdAt: now,
      lastLoginAt: now,
    };

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(activeUser));
    }

    this.currentUser = activeUser;
    adminEntryStore.recordLoginEntry(activeUser);

    return activeUser;
  }

  public async logout(): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
    this.currentUser = null;
  }

  public async updateProfile(updates: Partial<UserRecord>): Promise<UserRecord> {
    if (!this.currentUser) {
      throw new Error('User is not authenticated');
    }
    const updated: UserRecord = { ...this.currentUser, ...updates, id: this.currentUser.id };
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(updated));
    }
    this.currentUser = updated;
    return updated;
  }
}

export const authService = new AuthService();
