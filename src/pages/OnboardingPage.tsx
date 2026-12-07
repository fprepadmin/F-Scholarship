import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Camera,
  GraduationCap,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { uploadImageToCloudinary } from '../lib/cloudinary';

export const OnboardingPage: React.FC = () => {
  const { user, completeOnboarding, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [className, setClassName] = useState(user?.className || '');
  const [schoolName, setSchoolName] = useState(user?.schoolName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [accepted, setAccepted] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const result = await uploadImageToCloudinary(file, 'f-scholarship/avatars');
      setAvatarUrl(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh đại diện.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !className.trim() || !schoolName.trim()) {
      setError('Vui lòng điền đầy đủ Họ và tên, Lớp và Trường đang theo học.');
      return;
    }
    if (!accepted) {
      setError('Bạn cần đồng ý với Điều khoản sử dụng và Cam kết bảo mật để bắt đầu.');
      return;
    }

    setSaving(true);
    try {
      await completeOnboarding({ fullName, className, schoolName, avatarUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu thông tin học sinh.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      <header className="border-b border-[#DCE5F0] bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] px-3 py-1.5 text-xs font-semibold text-[#42546E] transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-10">
        <div className="w-full rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-lg shadow-[#0E1E36]/6 sm:p-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4EB] px-3 py-1 text-xs font-bold text-[#D95B00] border border-[#FFD6B3]">
              <GraduationCap className="h-3.5 w-3.5 text-[#FF6E00]" />
              Hoàn thiện hồ sơ học sinh
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
              Chào mừng bạn đến với <span className="italic text-[#FF6E00]">F-Scholarship</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Vui lòng cung cấp thông tin cơ bản để hệ thống cá nhân hóa lộ trình ôn thi ĐGNL và Học
              bổng Trường THPT FPT Cần Thơ.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4 pb-2">
              <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Ảnh đại diện" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                  <Camera className="h-3.5 w-3.5 text-orange-600" />
                  {uploading ? 'Đang tải ảnh...' : 'Tải ảnh đại diện (tùy chọn)'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <p className="mt-1 text-[11px] text-slate-400">
                  Định dạng PNG, JPG, dung lượng tối đa 5MB.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Họ và tên <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Hoàng Gia Bảo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Lớp <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Ví dụ: 9A1"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Trường đang theo học <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Ví dụ: THCS Đoàn Thị Điểm - Cần Thơ"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <span>
                Tôi cam kết thông tin khai báo là chính xác và đồng ý với{' '}
                <Link to="/terms" className="font-semibold text-orange-600 hover:underline">
                  Điều khoản sử dụng
                </Link>{' '}
                cũng như{' '}
                <Link to="/privacy" className="font-semibold text-orange-600 hover:underline">
                  Cam kết bảo mật
                </Link>{' '}
                của Trường THPT FPT Cần Thơ.
              </span>
            </label>

            <button
              type="submit"
              disabled={saving || uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange-gradient px-4 py-3 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {saving ? 'Đang lưu hồ sơ...' : 'Hoàn tất và bắt đầu ôn tập'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
