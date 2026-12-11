import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  FileJson,
  FolderKanban,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Target,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { FptTricolorBar } from '../common/FptTricolorBar';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Tổng quan ôn tập', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/student/practice', label: 'Luyện tập theo dạng', icon: <Sparkles className="h-4 w-4" /> },
  { to: '/student/exams', label: 'Kì thi & Luyện đề', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/student/weaknesses', label: 'Phân tích & Điểm yếu', icon: <Target className="h-4 w-4" /> },
  { to: '/student/history', label: 'Lịch sử làm bài', icon: <History className="h-4 w-4" /> },
  { to: '/student/profile', label: 'Hồ sơ học sinh', icon: <UserCircle className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Phân tích hệ thống', icon: <BarChart3 className="h-4 w-4" /> },
  { to: '/admin/ai-traffic', label: 'Lưu lượng AI', icon: <Activity className="h-4 w-4" /> },
  { to: '/admin/topics', label: 'Dạng / Chủ đề', icon: <FolderKanban className="h-4 w-4" /> },
  { to: '/admin/questions', label: 'Ngân hàng Câu hỏi', icon: <HelpCircle className="h-4 w-4" /> },
  { to: '/admin/exams', label: 'Quản lý Đề & Kì thi', icon: <BookOpenCheck className="h-4 w-4" /> },
  { to: '/admin/exams/import-json', label: 'Nhập đề JSON', icon: <FileJson className="h-4 w-4" /> },
  { to: '/admin/users', label: 'Quản lý Người dùng', icon: <Users className="h-4 w-4" /> },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, firebaseNotice } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;

  const renderNavLinks = (onSelect?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/student' || item.to === '/admin' || item.to === '/admin/exams'}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-gradient-to-r from-[#FFF4EB] to-[#FFF9F4] text-[#D95B00] border border-[#FFD6B3] shadow-2xs'
                : 'text-[#42546E] hover:bg-[#F6F9FC] hover:text-[#0E1E36]'
            }`
          }
        >
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DCE5F0] bg-white">
        <FptTricolorBar />
        <div className="flex h-16 items-center px-5 border-b border-[#EEF3F8]">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          <div>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
              {isAdmin ? 'Quản trị hệ thống' : 'Không gian học sinh'}
            </p>
            {renderNavLinks()}
          </div>

          <div className="rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] p-3 text-[11px] text-[#42546E]">
            <div className="flex items-center gap-1.5 font-bold text-[#0E1E36]">
              <Shield className="h-3.5 w-3.5 text-[#0057B8]" />
              Hệ thống ôn tập trực tuyến
            </div>
            <p className="mt-0.5 text-[#526581]">
              Trường THPT FPT Cần Thơ
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 border border-slate-200/70">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-xs font-bold text-orange-700 overflow-hidden">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
              ) : (
                (user.fullName || user.email).slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {user.fullName || user.email}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {isAdmin ? 'Quản trị viên' : `${user.className} • ${user.schoolName}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>

          <div className="flex items-center justify-center gap-2.5 pt-1 text-[11px] text-slate-400">
            <Link to="/terms" className="hover:text-orange-600">
              Điều khoản
            </Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-orange-600">
              Bảo mật
            </Link>
            <span>•</span>
            <Link to="/author" className="hover:text-orange-600">
              Tác giả
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link to="/">
          <BrandLogo />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Mở menu"
          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-[84vw] max-w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{renderNavLinks(() => setMobileOpen(false))}</div>
            <div className="border-t border-slate-100 p-4 space-y-3">
              <div className="text-xs">
                <p className="font-bold text-slate-900">{user.fullName || user.email}</p>
                <p className="text-slate-500">
                  {isAdmin ? 'Quản trị viên' : `${user.className} - ${user.schoolName}`}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
              <div className="flex items-center justify-center gap-2.5 text-[11px] text-slate-400">
                <Link to="/terms" onClick={() => setMobileOpen(false)} className="hover:text-orange-600">
                  Điều khoản
                </Link>
                <span>•</span>
                <Link to="/privacy" onClick={() => setMobileOpen(false)} className="hover:text-orange-600">
                  Bảo mật
                </Link>
                <span>•</span>
                <Link to="/author" onClick={() => setMobileOpen(false)} className="hover:text-orange-600">
                  Tác giả
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5">
          {firebaseNotice && (
            <div className="rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] px-4 py-3 text-xs font-medium text-[#0E1E36]">
              {firebaseNotice}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
