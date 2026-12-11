import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  ClipboardList,
  KeyRound,
  Mail,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FptTricolorBar } from '../components/common/FptTricolorBar';
import { PrivacyPolicyModal } from '../components/common/PrivacyPolicyModal';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    firebaseNotice,
  } = useAuth();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'register'>(
    searchParams.get('mode') === 'register' ? 'register' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Mật khẩu xác nhận không khớp.');
        return;
      }
      if (!acceptedLegal) {
        setError('Vui lòng đồng ý với Điều khoản sử dụng và Cam kết bảo mật để tiếp tục.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    if (mode === 'register' && !acceptedLegal) {
      setError('Vui lòng đồng ý với Điều khoản sử dụng và Cam kết bảo mật để tiếp tục.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F9FC] via-white to-[#FFF4EB]/50 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#DCE5F0] bg-white/95 backdrop-blur">
        <FptTricolorBar />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#334766] sm:gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-full border border-[#DCE5F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:text-[#FF6E00] sm:gap-1.5 sm:px-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trang chủ
            </Link>
            <Link
              to="/author"
              className="rounded-full border border-[#DCE5F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:text-[#FF6E00] sm:px-4"
            >
              Tác giả
            </Link>
            <Link to="/terms" className="hidden text-xs font-bold hover:text-[#FF6E00] transition md:inline">
              Điều khoản
            </Link>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="hidden items-center gap-1 text-xs font-bold text-[#334766] hover:text-[#FF6E00] transition md:inline-flex"
            >
              Cam kết bảo mật
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 py-6 sm:gap-10 sm:px-6 sm:py-8 lg:grid-cols-12 lg:py-12">
        {/* Left Hero Column (below form on mobile so users can sign in immediately) */}
        <section className="order-2 space-y-5 lg:order-1 lg:col-span-7 lg:space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD6B3] bg-[#FFF6EE] px-3.5 py-1.5 text-xs font-bold text-[#D95B00]">
            <Award className="h-3.5 w-3.5 text-[#FF6E00]" />
            Nền tảng chính thức ôn thi ĐGNL & Học bổng THPT FPT Cần Thơ
          </div>

          <h1 className="font-display text-3xl font-extrabold text-[#0E1E36] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Chinh phục kì thi{' '}
            <span className="italic text-brand-orange-gradient">ĐGNL đầu vào</span> và{' '}
            <span className="italic text-brand-blue-gradient">Học bổng THPT FPT</span>
          </h1>

          <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 rounded-full bg-brand-orange-gradient" />
            <div className="h-1.5 w-8 rounded-full bg-brand-blue-gradient" />
          </div>

          <p className="max-w-xl text-base leading-relaxed text-[#42546E]">
            Hệ thống ôn luyện tập trung hai môn{' '}
            <strong className="font-semibold text-[#D95B00]">Toán tư duy</strong> và{' '}
            <strong className="font-semibold text-[#0057B8]">Ngữ Văn</strong> theo cấu trúc đề thi
            ĐGNL & Học bổng, giúp học sinh nắm chắc từng dạng bài và cải thiện điểm yếu.
          </p>

          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">
                Ôn tập theo từng dạng bài
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526581]">
                Ngân hàng câu hỏi Toán và Ngữ Văn phân loại theo từng chuyên đề, có gợi ý khi làm bài.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#0057B8]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">
                Luyện đề thi bấm giờ
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526581]">
                Bộ đề chuẩn cấu trúc kì thi ĐGNL đầu vào & Học bổng, chấm điểm và giải thích chi tiết.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">
                Phát hiện dạng bài còn yếu
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526581]">
                Thống kê chi tiết tỷ lệ làm sai theo từng chủ đề để ưu tiên ôn tập trọng tâm.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF1F7] text-[#0E1E36]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">
                An toàn & Bảo mật dữ liệu
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526581]">
                Thông tin cá nhân và lịch sử ôn tập của học sinh được bảo vệ an toàn tuyệt đối.
              </p>
            </div>
          </div>
        </section>

        {/* Right Auth Card (shown first on mobile) */}
        <section className="order-1 lg:order-2 lg:col-span-5">
          <div className="rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-xl shadow-[#0E1E36]/8 sm:p-8">
            <div className="mb-6 flex rounded-xl bg-[#F1F5FA] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                  mode === 'login'
                    ? 'bg-white text-[#0E1E36] shadow-xs'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                  mode === 'register'
                    ? 'bg-white text-[#0E1E36] shadow-xs'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                Đăng ký tài khoản
              </button>
            </div>

            {(error || firebaseNotice) && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error || firebaseNotice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                  Địa chỉ Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hocsinh@gmail.com"
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none transition focus:border-[#FF6E00] focus:bg-white focus:ring-2 focus:ring-[#FF6E00]/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                  Mật khẩu
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none transition focus:border-[#FF6E00] focus:bg-white focus:ring-2 focus:ring-[#FF6E00]/15"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                      Xác nhận mật khẩu
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2.5 pl-10 pr-4 text-sm text-[#0E1E36] outline-none transition focus:border-[#FF6E00] focus:bg-white focus:ring-2 focus:ring-[#FF6E00]/15"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] p-3 text-xs text-[#42546E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedLegal}
                      onChange={(e) => setAcceptedLegal(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#C5D1E0] text-[#FF6E00] focus:ring-[#FF6E00]"
                    />
                    <span>
                      Tôi đã đọc và đồng ý với{' '}
                      <Link to="/terms" className="font-bold text-[#FF6E00] hover:underline">
                        Điều khoản sử dụng
                      </Link>{' '}
                      và{' '}
                      <Link to="/privacy" className="font-bold text-[#0057B8] hover:underline">
                        Cam kết bảo mật
                      </Link>{' '}
                      của F-Scholarship.
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange-gradient px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105 disabled:opacity-60"
              >
                {mode === 'login' ? 'Đăng nhập vào F-Scholarship' : 'Tạo tài khoản học sinh'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#DCE5F0]" />
              <span className="text-xs font-medium text-[#7B8CA5]">hoặc tiếp tục với</span>
              <div className="h-px flex-1 bg-[#DCE5F0]" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-sm font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:bg-[#F6F9FC] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
                />
              </svg>
              Đăng nhập bằng Google
            </button>

            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-white px-3 py-1 text-[11px] font-extrabold text-emerald-800 leading-snug">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Tuân thủ Nghị định 13/2023/NĐ-CP (Bảo vệ dữ liệu cá nhân)</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-[#334766]">
                Bằng việc đăng nhập Google hoặc Email, bạn đồng ý cung cấp{' '}
                <strong className="font-semibold text-[#0E1E36]">Họ tên và Email</strong> cho Ban
                Tổ Chức (<strong className="font-semibold text-[#0E1E36]">Trường Phổ thông FPT Cần Thơ</strong>)
                nhằm mục đích duy nhất: xác thực <strong className="font-semibold text-[#0E1E36]">01 tài khoản học sinh duy nhất</strong> phục vụ ôn tập &amp; thi thử, chống gian lận và ghi nhận kết quả học tập minh bạch. Email của bạn được bảo mật tuyệt đối, che mờ khi hiển thị và không chia sẻ cho bên thứ ba.
              </p>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="inline-flex items-center gap-1 text-left text-xs font-extrabold text-[#0057B8] transition hover:text-[#FF6E00] hover:underline"
              >
                <span>Xem chi tiết Chính sách Bảo vệ Dữ liệu Cá nhân &amp; Quyền lợi →</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer compact />
      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />
    </div>
  );
};
