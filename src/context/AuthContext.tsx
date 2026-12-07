import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { ADMIN_EMAILS, auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  getUserProfile,
  updateUserFields,
  upsertUserProfile,
} from '../services/dataService';
import type { UserProfile, UserRole } from '../types';

interface OnboardingInput {
  fullName: string;
  className: string;
  schoolName: string;
  avatarUrl?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  firebaseNotice: string | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  completeOnboarding: (input: OnboardingInput) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu. Vui lòng sử dụng tối thiểu 6 ký tự.';
    case 'auth/invalid-email':
      return 'Địa chỉ email không đúng định dạng.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập này hiện chưa được kích hoạt trên hệ thống.';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được cấp phép đăng nhập.';
    case 'auth/popup-closed-by-user':
      return 'Cửa sổ đăng nhập Google đã bị đóng trước khi hoàn tất.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đang chặn cửa sổ bật lên Google. Vui lòng cho phép popup và thử lại.';
    case 'permission-denied':
      return 'Tài khoản chưa được cấp quyền truy cập thao tác này. Vui lòng liên hệ quản trị viên.';
    default:
      return err instanceof Error ? err.message : 'Không thể kết nối máy chủ xác thực. Vui lòng thử lại.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [firebaseNotice, setFirebaseNotice] = useState<string | null>(null);

  const ensureUserProfile = async (fbUser: FirebaseUser): Promise<UserProfile> => {
    const existing = await getUserProfile(fbUser.uid);
    const now = new Date().toISOString();
    if (existing) {
      await updateUserFields(fbUser.uid, { lastActiveAt: now }).catch(() => undefined);
      return { ...existing, lastActiveAt: now };
    }

    const emailLower = (fbUser.email || '').toLowerCase();
    const wantsAdmin = ADMIN_EMAILS.includes(emailLower);

    const buildProfile = (role: UserRole): UserProfile => ({
      uid: fbUser.uid,
      email: fbUser.email || '',
      fullName: fbUser.displayName || '',
      className: '',
      schoolName: role === 'admin' ? 'Trường THPT FPT Cần Thơ' : '',
      role,
      avatarUrl: fbUser.photoURL || undefined,
      onboardingCompleted: role === 'admin',
      isActive: true,
      createdAt: now,
      lastActiveAt: now,
    });

    if (wantsAdmin) {
      const adminProfile = buildProfile('admin');
      try {
        await upsertUserProfile(adminProfile);
        return adminProfile;
      } catch {
        const studentFallback = buildProfile('student');
        await upsertUserProfile(studentFallback);
        setFirebaseNotice(
          'Tài khoản đã được tạo với vai trò Học sinh. Vui lòng liên hệ Ban quản trị nếu cần cấp quyền Quản trị viên.'
        );
        return studentFallback;
      }
    }

    const studentProfile = buildProfile('student');
    await upsertUserProfile(studentProfile);
    return studentProfile;
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const fbAuth = auth;
    const unsub = onAuthStateChanged(fbAuth, async (fbUser) => {
      try {
        if (fbUser) {
          const profile = await ensureUserProfile(fbUser);
          if (!profile.isActive) {
            await signOut(fbAuth);
            setUser(null);
            setFirebaseNotice('Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.');
          } else {
            setUser(profile);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        setFirebaseNotice(translateAuthError(err));
        setUser(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error('Vui lòng nhập đầy đủ email và mật khẩu.');
    }
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Hệ thống xác thực chưa sẵn sàng.');
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const profile = await ensureUserProfile(cred.user);
      if (!profile.isActive) {
        await signOut(auth);
        throw new Error('Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.');
      }
      setUser(profile);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const registerWithEmail = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error('Vui lòng nhập đầy đủ email và mật khẩu.');
    }
    if (password.length < 6) {
      throw new Error('Mật khẩu phải có tối thiểu 6 ký tự.');
    }
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Hệ thống xác thực chưa sẵn sàng.');
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      const profile = await ensureUserProfile(cred.user);
      setUser(profile);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Hệ thống đăng nhập Google chưa sẵn sàng.');
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(cred.user);
      if (!profile.isActive) {
        await signOut(auth);
        throw new Error('Tài khoản của bạn đang bị tạm khóa.');
      }
      setUser(profile);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const completeOnboarding = async (input: OnboardingInput) => {
    if (!user) return;
    const now = new Date().toISOString();
    try {
      const updated = await updateUserFields(user.uid, {
        fullName: input.fullName.trim(),
        className: input.className.trim(),
        schoolName: input.schoolName.trim(),
        avatarUrl: input.avatarUrl || user.avatarUrl,
        onboardingCompleted: true,
        acceptedTermsAt: now,
        lastActiveAt: now,
      });
      if (updated) {
        setUser(updated);
      }
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const refreshProfile = async () => {
    if (!user) return;
    const fresh = await getUserProfile(user.uid);
    if (fresh) setUser(fresh);
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setFirebaseNotice(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseNotice,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        completeOnboarding,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}
