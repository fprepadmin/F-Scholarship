import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Feather,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FptTricolorBar } from '../components/common/FptTricolorBar';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

export const HomePage: React.FC = () => {
  const { user, logout } = useAuth();

  const roleHomePath = !user
    ? '/login'
    : user.role === 'admin'
    ? '/admin'
    : !user.onboardingCompleted
    ? '/onboarding'
    : '/student';

  return (
    <div className="min-h-screen bg-[#F6F9FC] text-[#0E1E36] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#DCE5F0] bg-white/95 backdrop-blur">
        <FptTricolorBar />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-2 text-[13.5px] font-semibold text-[#334766] whitespace-nowrap lg:flex xl:gap-3">
            <a href="#subjects" className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]">
              Hai môn thi
            </a>
            <a href="#features" className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]">
              Tính năng
            </a>
            <a href="#roadmap" className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]">
              Lộ trình
            </a>
            <Link to="/author" className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]">
              Tác giả
            </Link>
            <Link to="/terms" className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]">
              Điều khoản
            </Link>
            <Link
              to="/privacy"
              className="rounded-full px-3 py-1.5 transition hover:bg-[#FFF6EE] hover:text-[#FF6E00]"
            >
              Bảo mật
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
            <Link
              to="/author"
              className="rounded-full border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-bold text-[#334766] transition hover:border-[#FF6E00] hover:text-[#FF6E00] lg:hidden"
            >
              Tác giả
            </Link>
            {user ? (
              <>
                <Link
                  to={roleHomePath}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105 sm:px-5 sm:text-sm"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {user.role === 'admin' ? 'Vào trang Quản trị' : 'Vào trang Học sinh'}
                  </span>
                  <span className="sm:hidden">Bảng điều khiển</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="hidden rounded-full border border-[#DCE5F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#334766] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:inline-flex"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-[#DCE5F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:text-[#0057B8] sm:px-4 sm:text-sm"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/login?mode=register"
                  className="hidden items-center gap-1.5 rounded-full bg-brand-orange-gradient px-5 py-2 text-xs font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105 sm:inline-flex sm:text-sm"
                >
                  Đăng ký ngay
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#F6F9FC] to-[#EEF5FC]">
        {/* Subtle decorative logo-inspired curves */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#FF6E00]/8 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-[#0057B8]/8 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD6B3] bg-[#FFF6EE] px-3.5 py-1.5 text-xs font-bold text-[#D95B00]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF6E00]" />
              Trường THPT FPT Cần Thơ — Nền tảng ôn thi chính thức
            </div>

            <h1 className="font-display text-3xl font-extrabold text-[#0E1E36] sm:text-5xl sm:leading-[1.12]">
              Vững vàng chinh phục{' '}
              <span className="italic text-brand-orange-gradient">ĐGNL đầu vào</span> &{' '}
              <span className="italic text-brand-blue-gradient">Học bổng THPT FPT</span>
            </h1>

            {/* Signature FPT 3-pill accent bar echoing the official FPT Schools style */}
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-14 rounded-full bg-[#0057B8]" />
              <div className="h-1.5 w-14 rounded-full bg-[#FF6E00]" />
              <div className="h-1.5 w-10 rounded-full bg-[#00A859]" />
            </div>

            <p className="max-w-xl text-base leading-relaxed text-[#42546E]">
              <strong className="font-bold italic text-[#0E1E36]">F-Scholarship</strong> là hệ thống
              ôn tập trực tuyến dành cho học sinh THCS chuẩn bị cho kì thi{' '}
              <strong>ĐGNL đầu vào &amp; Học bổng</strong> Trường Phổ thông FPT Cần Thơ với hai môn{' '}
              <strong className="font-semibold text-[#D95B00]">Toán tư duy</strong> và{' '}
              <strong className="font-semibold text-[#0057B8]">Ngữ Văn</strong> — hỗ trợ luyện đề
              chuẩn cấu trúc và tự động đánh giá các dạng bài cần cải thiện.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to={user ? roleHomePath : '/login'}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange-gradient px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-200/80 transition hover:brightness-105 sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                {user ? 'Tiếp tục ôn tập ngay' : 'Bắt đầu ôn tập miễn phí'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#subjects"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DCE5F0] bg-white px-5 py-3.5 text-sm font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:text-[#0057B8] sm:w-auto"
              >
                <BookOpen className="h-4 w-4 text-[#0057B8]" />
                Khám phá cấu trúc ôn thi
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#DCE5F0] pt-6">
              <div>
                <p className="font-display text-2xl font-extrabold italic text-[#0E1E36]">2 Môn</p>
                <p className="text-xs font-medium text-[#526581]">Toán tư duy & Ngữ Văn</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold italic text-[#FF6E00]">Chuẩn đề</p>
                <p className="text-xs font-medium text-[#526581]">Ôn thi ĐGNL & Học bổng</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold italic text-[#0057B8]">Theo dõi</p>
                <p className="text-xs font-medium text-[#526581]">Nhận diện dạng hay sai</p>
              </div>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-xl shadow-[#0E1E36]/8 space-y-5">
              <div className="flex items-center justify-between border-b border-[#EEF3F8] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F6F9FC] border border-[#DCE5F0] p-1.5">
                    <img src="/logo-mark.png" alt="F-Scholarship" className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-extrabold text-[#0E1E36]">
                      Lộ trình ôn tập trọng tâm
                    </p>
                    <p className="text-xs text-[#526581]">Ôn thi ĐGNL đầu vào & Học bổng</p>
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200/70">
                  Trực tuyến
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-2xl border border-[#FFE1C7] bg-[#FFF8F2] p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-orange-gradient text-white">
                    <Calculator className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0E1E36]">Toán tư duy, Logic & Xác suất</p>
                    <p className="mt-0.5 text-[11px] text-[#526581]">
                      Dãy số quy luật, suy luận mệnh đề, đại số, tổ hợp và hình học phẳng.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blue-gradient text-white">
                    <Feather className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0E1E36]">Ngữ Văn, Đọc hiểu & Nghị luận</p>
                    <p className="mt-0.5 text-[11px] text-[#526581]">
                      Ngữ liệu mới, biện pháp tu từ và tư duy phản biện lập luận xã hội.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-navy-gradient text-white">
                    <Target className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0E1E36]">Đánh giá dạng bài còn yếu</p>
                    <p className="mt-0.5 text-[11px] text-[#526581]">
                      Thống kê tỷ lệ làm sai theo từng chuyên đề để tập trung cải thiện đúng chỗ.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-navy-gradient px-4 py-3 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF9800]" />
                  <span>Hỗ trợ đăng nhập Email &amp; Google</span>
                </div>
                <Link
                  to={user ? roleHomePath : '/login'}
                  className="shrink-0 text-xs font-bold text-[#FF9800] hover:text-[#FFB347]"
                >
                  Truy cập ngay
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Subjects Section */}
      <section id="subjects" className="border-t border-[#DCE5F0] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6E00]">
              <Award className="h-3.5 w-3.5" />
              Cấu trúc trọng tâm
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36] sm:text-3xl">
              Hai môn thi cốt lõi: <span className="italic text-[#FF6E00]">Toán</span> và{' '}
              <span className="italic text-[#0057B8]">Ngữ Văn</span>
            </h2>
            <p className="mt-2 text-sm text-[#526581]">
              Hệ thống chia nhỏ kiến thức thành từng dạng bài cụ thể giúp học sinh dễ ôn tập và khắc
              phục đúng lỗ hổng.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#FFE1C7] bg-gradient-to-br from-[#FFF9F4] to-white p-6 shadow-2xs">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-orange-gradient text-white shadow-sm shadow-orange-200">
                  <Calculator className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#0E1E36]">
                    Môn Toán học & Tư duy
                  </h3>
                  <p className="text-xs font-medium text-[#526581]">
                    Đánh giá năng lực suy luận logic và giải quyết vấn đề
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-2.5 text-sm text-[#2B3D5B]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                  Tư duy Logic, quy luật dãy số và suy luận mệnh đề
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                  Đại số, lập phương trình & biến đổi biểu thức
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                  Tổ hợp, bài toán đếm & xác suất ứng dụng thực tế
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                  Hình học phẳng, hệ thức lượng & tư duy không gian
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#CFE4FA] bg-gradient-to-br from-[#F4F9FF] to-white p-6 shadow-2xs">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blue-gradient text-white shadow-sm shadow-blue-200">
                  <Feather className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#0E1E36]">
                    Môn Ngữ Văn & Nghị luận
                  </h3>
                  <p className="text-xs font-medium text-[#526581]">
                    Đánh giá năng lực ngôn ngữ, cảm thụ và lập luận xã hội
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-2.5 text-sm text-[#2B3D5B]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0057B8]" />
                  Đọc hiểu văn bản ngoài sách giáo khoa & rút ra thông điệp
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0057B8]" />
                  Nhận diện và phân tích tác dụng biện pháp tu từ tinh tế
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0057B8]" />
                  Cấu trúc đoạn văn nghị luận xã hội & chọn dẫn chứng thuyết phục
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0057B8]" />
                  Phát hiện lỗi lập luận và rèn tư duy phản biện đa chiều
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="border-t border-[#DCE5F0] bg-[#F6F9FC] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0057B8]">
              Hệ sinh thái học tập thông minh
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36] sm:text-3xl">
              Thiết kế tối ưu cho Học sinh và Ban chuyên môn
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs transition hover:border-[#0057B8]/50">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#0057B8]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">
                Ôn tập theo dạng bài
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526581]">
                Luyện từng chuyên đề Toán và Ngữ Văn, kèm lời giải chi tiết và công cụ gợi ý khi làm bài.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs transition hover:border-[#FF6E00]/50">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">Luyện đề thi bấm giờ</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526581]">
                Luyện đề bấm giờ theo cấu trúc thi thật, xem đáp án và lời giải ngay sau từng câu.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs transition hover:border-rose-300">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Target className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">Định vị dạng bài còn yếu</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526581]">
                Biểu đồ thống kê tỷ lệ làm sai của từng học sinh và toàn hệ thống để đẩy mạnh ôn tập đúng trọng tâm.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs transition hover:border-[#0E1E36]/40">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF1F7] text-[#0E1E36]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0E1E36]">Quản trị học thuật tập trung</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526581]">
                Quản lý ngân hàng câu hỏi, đề ôn tập, học sinh tham gia và bật ưu tiên các chuyên đề khó.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Roadmap */}
      <section id="roadmap" className="border-t border-[#DCE5F0] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6E00]">
              Quy trình tham gia
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36] sm:text-3xl">
              3 bước bắt đầu ôn tập cùng <span className="italic">F-Scholarship</span>
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange-gradient font-display text-sm font-extrabold italic text-white">
                01
              </div>
              <h3 className="mt-4 flex items-center gap-2 font-display text-base font-bold text-[#0E1E36]">
                <UserCheck className="h-4 w-4 text-[#FF6E00]" />
                Đăng nhập & Điền hồ sơ
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#526581]">
                Đăng nhập nhanh bằng Email/Mật khẩu hoặc Google, cập nhật Họ tên, Lớp, Trường THCS đang theo học.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue-gradient font-display text-sm font-extrabold italic text-white">
                02
              </div>
              <h3 className="mt-4 flex items-center gap-2 font-display text-base font-bold text-[#0E1E36]">
                <Sparkles className="h-4 w-4 text-[#0057B8]" />
                Luyện tập & Luyện đề
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#526581]">
                Luyện từng dạng Toán & Ngữ Văn theo chuyên đề và thử sức với bộ đề ôn tập bấm giờ.
              </p>
            </div>

            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy-gradient font-display text-sm font-extrabold italic text-white">
                03
              </div>
              <h3 className="mt-4 flex items-center gap-2 font-display text-base font-bold text-[#0E1E36]">
                <TrendingUp className="h-4 w-4 text-[#0E1E36]" />
                Khắc phục điểm yếu
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#526581]">
                Xem báo cáo các dạng bài hay làm sai và tăng cường ôn luyện để đạt kết quả cao nhất.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
