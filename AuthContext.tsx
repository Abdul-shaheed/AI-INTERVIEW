import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService, DirectStudentDTO, UserRecord } from './authService';

interface AuthContextType {
  user: UserRecord | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  directStudentEntry: (dto: DirectStudentDTO) => Promise<UserRecord>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserRecord>) => Promise<UserRecord>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const initialUser = await authService.init();
        if (mounted) {
          setUser(initialUser);
        }
      } catch (err) {
        console.warn('[AuthContext] Init error:', err);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const directStudentEntry = useCallback(async (dto: DirectStudentDTO) => {
    setIsLoading(true);
    try {
      const u = await authService.directStudentEntry(dto);
      setUser(u);
      return u;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.logout();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (updates: Partial<UserRecord>) => {
    const updated = await authService.updateProfile(updates);
    setUser(updated);
    return updated;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        directStudentEntry,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
