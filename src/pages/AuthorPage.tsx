import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Code2,
  GraduationCap,
  Mail,
  Medal,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FptTricolorBar } from '../components/common/FptTricolorBar';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

const LEAD_ACHIEVEMENTS = [
  {
    rank: 'Giải Nhất',
    title: 'Cuộc thi KHKT Học sinh Trung học Cấp Thành phố 2025-2026',
    tone: 'text-[#D95B00] bg-[#FFF4EB] border-[#FFD6B3]',
    icon: <Trophy className="h-3.5 w-3.5 text-[#FF6E00]" />,
  },
  {
    rank: 'Quán Quân',
    title: 'Cuộc thi Sáng tạo khởi nghiệp Infinity 2026',
    tone: 'text-[#D95B00] bg-[#FFF4EB] border-[#FFD6B3]',
    icon: <Trophy className="h-3.5 w-3.5 text-[#FF6E00]" />,
  },
  {
    rank: 'Giải Nhì',
    title: 'Cuộc thi KHKT Học sinh Trung học Cấp Trường 2025-2026',
    tone: 'text-[#0057B8] bg-[#EEF5FC] border-[#CFE4FA]',
    icon: <Medal className="h-3.5 w-3.5 text-[#0057B8]" />,
  },
  {
    rank: 'Quý Quân',
    title: 'Cuộc thi STEMpetition cấp trường 2025-2026',
    tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: <Award className="h-3.5 w-3.5 text-emerald-600" />,
  },
];

const TEAM_MEMBERS: {
  name: string;
  initials: string;
  photo?: string;
  cohort: string;
  school: string;
  role: string;
  roleType: 'platform' | 'content';
  scholarship: string;
  description: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  avatarBg: string;
}[] = [
  {
    name: 'Vũ Đức Trí',
    initials: 'ĐT',
    photo: '/author-tri.jpg',
    cohort: 'Khóa 8 (2026-2029) • Lớp 10T5',
    school: 'Trường THPT FPT Cần Thơ',
    role: 'Xây dựng nền tảng',
    roleType: 'platform',
    scholarship: '10% học bổng Hành trình tỏa sáng',
    description:
      'Phối hợp phát triển giao diện, tối ưu trải nghiệm và các tính năng luyện tập trên hệ thống.',
    accentBg: 'bg-[#EEF5FC]',
    accentText: 'text-[#0057B8]',
    accentBorder: 'border-[#CFE4FA]',
    avatarBg: 'bg-brand-blue-gradient',
  },
  {
    name: 'Nguyễn Xuân Tùng',
    initials: 'XT',
    photo: '/author-tung.jpg',
    cohort: 'Khóa 8 (2026-2029) • Lớp 10T2',
    school: 'Trường THPT FPT Cần Thơ',
    role: 'Xây dựng nội dung, chuyên đề',
    roleType: 'content',
    scholarship: '30% Học bổng',
    description:
      'Tham gia biên soạn ngân hàng câu hỏi và hệ thống chuyên đề ôn tập Toán tư duy, Ngữ Văn.',
    accentBg: 'bg-[#FFF4EB]',
    accentText: 'text-[#D95B00]',
    accentBorder: 'border-[#FFD6B3]',
    avatarBg: 'bg-brand-orange-gradient',
  },
];

export const AuthorPage: React.FC = () => {
  const { user } = useAuth();
  const backPath = !user
    ? '/'
    : user.role === 'admin'
    ? '/admin'
    : !user.onboardingCompleted
    ? '/onboarding'
    : '/student';

  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#DCE5F0] bg-white/95 backdrop-blur">
        <FptTricolorBar />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/"
              className="rounded-full border border-[#DCE5F0] bg-white px-3.5 py-2 text-xs font-bold text-[#42546E] transition hover:border-[#0057B8] hover:text-[#0057B8] sm:px-4"
            >
              Trang chủ
            </Link>
            {user && (
              <Link
                to={backPath}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
              >
                <ArrowLeft className="h-4 w-4" />
                Về bảng điều khiển
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Page Heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5F0] bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0057B8] shadow-2xs">
              <Users className="h-3.5 w-3.5 text-[#FF6E00]" />
              Đội ngũ thực hiện dự án
            </span>
            <h1 className="font-display text-2xl font-extrabold text-[#0E1E36] sm:text-3xl">
              Tác giả F-Scholarship
            </h1>
            <p className="max-w-2xl text-sm text-[#526581]">
              Dự án ôn tập Toán tư duy &amp; Ngữ Văn do học sinh Trường THPT FPT Cần Thơ cùng xây
              dựng và phát triển nội dung.
            </p>
          </div>
        </div>

        {/* Row 1: Compact Lead Card */}
        <article className="rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-md shadow-[#0E1E36]/5 sm:p-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            {/* Compact Portrait matching bottom member frames */}
            <div className="h-48 w-36 shrink-0 self-center overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#EEF3F8] sm:h-44 sm:w-36 sm:self-start">
              <img
                src="/author-thong.jpg"
                alt="Trần Ngọc Minh Thông"
                className="h-full w-full object-cover object-[50%_22%]"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3.5">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD6B3] bg-[#FFF4EB] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#D95B00]">
                      Lead chính &amp; Chịu trách nhiệm nội dung
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#CFE4FA] bg-[#EEF5FC] px-2.5 py-0.5 text-[11px] font-bold text-[#0057B8]">
                      <Code2 className="h-3 w-3" />
                      Xây dựng nền tảng
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD6B3] bg-[#FFF4EB] px-2.5 py-0.5 text-[11px] font-bold text-[#D95B00]">
                      <BookOpen className="h-3 w-3" />
                      Xây dựng nội dung, chuyên đề
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-extrabold text-[#0E1E36] sm:text-2xl">
                    Trần Ngọc Minh Thông
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#526581]">
                    <GraduationCap className="h-4 w-4 shrink-0 text-[#0057B8]" />
                    <span>Học sinh Khóa 6 (2024-2027) • Lớp 12T3 — Trường THPT FPT Cần Thơ</span>
                  </p>
                </div>

                {/* Compact Contact Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 lg:justify-end">
                  <a
                    href="https://facebook.com/tran.ngoc.minh.thong/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-1.5 text-xs font-semibold text-[#0E1E36] transition hover:border-[#1877F2] hover:bg-white hover:text-[#1877F2]"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#1877F2]" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
                    </svg>
                    Facebook
                  </a>
                  <a
                    href="https://tiktok.com/@iamthongtran"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-1.5 text-xs font-semibold text-[#0E1E36] transition hover:border-[#0E1E36] hover:bg-white"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#0E1E36]" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3 0 .6.05.88.14V9.4a6.34 6.34 0 0 0-1-.08A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z" />
                    </svg>
                    TikTok
                  </a>
                  <a
                    href="mailto:thongtnmfct31178@gmail.com"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-1.5 text-xs font-semibold text-[#0E1E36] transition hover:border-[#FF6E00] hover:bg-white hover:text-[#FF6E00]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#FF6E00]" />
                    Email
                  </a>
                </div>
              </div>

              {/* Compact 2x2 Achievements Grid */}
              <div className="border-t border-[#EEF3F8] pt-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                  Thành tích nổi bật
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LEAD_ACHIEVEMENTS.map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-2.5 rounded-xl border border-[#EEF3F8] bg-[#F8FAFD] px-3 py-2"
                    >
                      <span className="mt-0.5 shrink-0">{item.icon}</span>
                      <div className="min-w-0 text-xs leading-snug">
                        <span
                          className={`mr-1.5 inline-block rounded border px-1.5 py-0 text-[10px] font-extrabold uppercase ${item.tone}`}
                        >
                          {item.rank}
                        </span>
                        <span className="font-semibold text-[#0E1E36]">{item.title}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Row 2: Two Member Cards Below */}
        <section className="space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#0E1E36]">
              Thành viên đồng hành
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#526581]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-2 w-2 rounded-full bg-[#0057B8]" />
                Xây dựng nền tảng: Minh Thông, Đức Trí
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-2 w-2 rounded-full bg-[#FF6E00]" />
                Nội dung, chuyên đề: Minh Thông, Xuân Tùng
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {TEAM_MEMBERS.map((member) => (
              <article
                key={member.name}
                className="flex flex-col gap-5 rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-md shadow-[#0E1E36]/5 transition hover:border-[#BFD3EA] sm:flex-row sm:items-center sm:p-6"
              >
                <div className="h-48 w-36 shrink-0 self-center overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#EEF3F8] sm:h-44 sm:w-36 sm:self-auto">
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div
                      className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-white ${member.avatarBg}`}
                    >
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-white/15 font-display text-2xl font-extrabold tracking-tight">
                        {member.initials}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">
                        FPT Schools
                      </span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${member.accentBg} ${member.accentText} ${member.accentBorder}`}
                    >
                      {member.roleType === 'platform' ? (
                        <Code2 className="h-3 w-3" />
                      ) : (
                        <BookOpen className="h-3 w-3" />
                      )}
                      {member.role}
                    </span>
                    <h3 className="mt-2 font-display text-lg font-extrabold text-[#0E1E36]">
                      {member.name}
                    </h3>
                  </div>

                  <p className="flex items-start gap-1.5 text-xs font-semibold text-[#526581]">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#0057B8]" />
                    <span>
                      {member.cohort} — {member.school}
                    </span>
                  </p>

                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#FFD6B3] bg-[#FFF4EB] px-3 py-1.5 text-xs font-bold text-[#D95B00]">
                    <Award className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                    <span>{member.scholarship}</span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#526581]">{member.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {!user && (
          <div className="flex justify-center pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange-gradient px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
            >
              <Sparkles className="h-4 w-4" />
              Trải nghiệm nền tảng ngay
            </Link>
          </div>
        )}
      </main>

      <Footer compact />
    </div>
  );
};
