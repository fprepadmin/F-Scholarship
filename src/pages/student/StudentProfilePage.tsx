import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  GraduationCap,
  Mail,
  Save,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import { updateUserFields } from '../../services/dataService';
import { formatShortDate } from '../../utils/analytics';

export const StudentProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [className, setClassName] = useState(user?.className || '');
  const [schoolName, setSchoolName] = useState(user?.schoolName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  if (!user) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await uploadImageToCloudinary(file, 'f-scholarship/avatars');
      setAvatarUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh đại diện.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    if (!fullName.trim() || !className.trim() || !schoolName.trim()) {
      setError('Vui lòng điền đầy đủ Họ tên, Lớp và Trường đang theo học.');
      return;
    }

    setSaving(true);
    try {
      await updateUserFields(user.uid, {
        fullName: fullName.trim(),
        className: className.trim(),
        schoolName: schoolName.trim(),
        avatarUrl: avatarUrl || undefined,
        lastActiveAt: new Date().toISOString(),
      });
      await refreshProfile();
      setSavedMsg('Đã cập nhật hồ sơ học sinh thành công.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu hồ sơ. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
          Hồ sơ <span className="italic text-[#FF6E00]">Học sinh</span>
        </h1>
        <p className="mt-1 text-sm text-[#526581]">
          Cập nhật thông tin cá nhân, lớp và trường THCS đang theo học.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-4 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-4 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="h-24 w-24 overflow-hidden rounded-3xl border border-[#DCE5F0] bg-[#F6F9FC] flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-[#7B8CA5]" />
              )}
            </div>
            <h2 className="mt-3 font-display text-lg font-extrabold text-[#0E1E36]">
              {user.fullName || 'Học sinh'}
            </h2>
            <p className="text-xs font-medium text-[#526581]">{user.email}</p>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3.5 py-2 text-xs font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:text-[#FF6E00]">
              <Camera className="h-3.5 w-3.5 text-[#FF6E00]" />
              {uploading ? 'Đang tải ảnh...' : 'Đổi ảnh đại diện'}
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#EEF3F8] pt-4 text-xs text-[#526581]">
            <div className="flex items-center justify-between">
              <span>Vai trò</span>
              <span className="rounded-md bg-[#EEF5FC] px-2 py-0.5 font-bold text-[#0057B8]">
                Học sinh
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Ngày tham gia</span>
              <span className="font-semibold text-[#0E1E36]">{formatShortDate(user.createdAt)}</span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-8 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs">
          <h2 className="font-display text-base font-extrabold text-[#0E1E36] mb-4">
            Chỉnh sửa thông tin cá nhân
          </h2>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {savedMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Email đăng nhập</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F1F5FA] py-2.5 pl-10 pr-4 text-sm text-[#526581]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                  Lớp <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                  <input
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                  Trường THCS <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
