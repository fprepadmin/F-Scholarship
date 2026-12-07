import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ScrollToTop } from './components/common/ScrollToTop';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { AuthorPage } from './pages/AuthorPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { AdminAITrafficPage } from './pages/admin/AdminAITrafficPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminExamEditorPage } from './pages/admin/AdminExamEditorPage';
import { AdminExamJsonImportPage } from './pages/admin/AdminExamJsonImportPage';
import { AdminExamsPage } from './pages/admin/AdminExamsPage';
import { AdminQuestionEditorPage } from './pages/admin/AdminQuestionEditorPage';
import { AdminQuestionsPage } from './pages/admin/AdminQuestionsPage';
import { AdminTopicEditorPage } from './pages/admin/AdminTopicEditorPage';
import { AdminTopicsPage } from './pages/admin/AdminTopicsPage';
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { ExamsPage } from './pages/student/ExamsPage';
import { PracticePage } from './pages/student/PracticePage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentHistoryPage } from './pages/student/StudentHistoryPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { WeaknessPage } from './pages/student/WeaknessPage';

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F9FC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
          <p className="text-xs font-semibold text-[#526581]">Đang khởi tạo F-Scholarship...</p>
        </div>
      </div>
    );
  }

  const roleHome = !user
    ? '/login'
    : user.role === 'admin'
    ? '/admin'
    : !user.onboardingCompleted
    ? '/onboarding'
    : '/student';

  return (
    <Routes>
      {/* Trang công khai */}
      <Route path="/" element={<HomePage />} />
      <Route path="/author" element={<AuthorPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />

      {/* Trang đăng nhập / đăng ký */}
      <Route
        path="/login"
        element={!user ? <AuthPage /> : <Navigate to={roleHome} replace />}
      />
      <Route path="/auth" element={<Navigate to="/login" replace />} />

      {/* Hoàn thiện thông tin học sinh */}
      <Route
        path="/onboarding"
        element={
          user && user.role === 'student' && !user.onboardingCompleted ? (
            <OnboardingPage />
          ) : (
            <Navigate to={roleHome} replace />
          )
        }
      />

      {/* Trang của Role Học sinh */}
      <Route
        path="/student/*"
        element={
          user && user.role === 'student' && user.onboardingCompleted ? (
            <AppShell>
              <Routes>
                <Route index element={<StudentDashboard />} />
                <Route path="practice" element={<PracticePage />} />
                <Route path="exams" element={<ExamsPage />} />
                <Route path="weaknesses" element={<WeaknessPage />} />
                <Route path="history" element={<StudentHistoryPage />} />
                <Route path="profile" element={<StudentProfilePage />} />
                <Route path="*" element={<Navigate to="/student" replace />} />
              </Routes>
            </AppShell>
          ) : (
            <Navigate to={roleHome} replace />
          )
        }
      />

      {/* Trang của Role Admin */}
      <Route
        path="/admin/*"
        element={
          user && user.role === 'admin' ? (
            <AppShell>
              <Routes>
                <Route index element={<AdminAnalyticsPage />} />
                <Route path="topics" element={<AdminTopicsPage />} />
                <Route path="topics/new" element={<AdminTopicEditorPage />} />
                <Route path="topics/:topicId/edit" element={<AdminTopicEditorPage />} />
                <Route path="questions" element={<AdminQuestionsPage />} />
                <Route path="questions/new" element={<AdminQuestionEditorPage />} />
                <Route path="questions/:questionId/edit" element={<AdminQuestionEditorPage />} />
                <Route path="exams" element={<AdminExamsPage />} />
                <Route path="exams/new" element={<AdminExamEditorPage />} />
                <Route path="exams/:examId/edit" element={<AdminExamEditorPage />} />
                <Route path="exams/import-json" element={<AdminExamJsonImportPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="users/:uid" element={<AdminUserDetailPage />} />
                <Route path="ai-traffic" element={<AdminAITrafficPage />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </AppShell>
          ) : (
            <Navigate to={roleHome} replace />
          )
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
