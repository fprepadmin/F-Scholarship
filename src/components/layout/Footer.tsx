import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  FileText,
  LogIn,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { FptTricolorBar } from '../common/FptTricolorBar';
import { PrivacyPolicyModal } from '../common/PrivacyPolicyModal';

interface FooterProps {
  compact?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ compact = false }) => {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <footer className="mt-auto bg-gradient-to-br from-[#F2F7FC] via-white to-[#FFF7F0]">
        <FptTricolorBar heightClass="h-[3px]" />

        <div className={`mx-auto max-w-6xl px-4 sm:px-6 ${compact ? 'py-7' : 'py-11'}`}>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* Column 1: Brand Identity + FPT Lockup */}
            <div className="md:col-span-5 space-y-4">
              <div className="flex flex-wrap items-center gap-3.5">
                <Link to="/" className="shrink-0">
                  <BrandLogo />
                </Link>
                <div className="h-7 w-px bg-[#DCE5F0] hidden sm:block" />
                <img
                  src="/fpt-cantho-lockup.png"
                  alt="FPT Schools — Phổ thông FPT Cần Thơ"
                  className="h-8 w-auto shrink-0 object-contain sm:h-9"
                />
              </div>

              <p className="max-w-md text-xs leading-relaxed text-[#42546E]">
                Nền tảng ôn tập &amp; thi thử trực tuyến chính thức hai môn Toán tư duy và Ngữ Văn
                phục vụ kì thi ĐGNL đầu vào &amp; Học bổng của{' '}
                <strong className="font-semibold text-[#0E1E36]">
                  Trường Phổ thông FPT Cần Thơ (FPT Schools)
                </strong>
                .
              </p>

              {/* Signature FPT 3-pill accent bar matching reference design */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2 w-5 rounded-full bg-[#0057B8]" />
                  <span className="h-2 w-5 rounded-full bg-[#FF6E00]" />
                  <span className="h-2 w-5 rounded-full bg-[#00A859]" />
                </div>
                <span className="text-[11px] font-semibold text-[#526581]">
                  Trải nghiệm để trưởng thành • FPT Mindset
                </span>
              </div>
            </div>

            {/* Column 2: Quick Navigation */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1E36]">
                Điều hướng nhanh
              </p>
              <ul className="space-y-2.5 text-xs font-semibold text-[#334766]">
                <li>
                  <Link
                    to="/"
                    className="group inline-flex items-center gap-2.5 transition hover:text-[#FF6E00]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF5FC] text-[#0057B8]">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <span>Trang chủ F-Scholarship</span>
                    <ChevronRight className="h-3 w-3 text-[#94A8C0] transition group-hover:translate-x-0.5 group-hover:text-[#FF6E00]" />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="group inline-flex items-center gap-2.5 transition hover:text-[#FF6E00]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF4EB] text-[#FF6E00]">
                      <LogIn className="h-3.5 w-3.5" />
                    </span>
                    <span>Cổng Đăng nhập &amp; Ôn thi</span>
                    <ChevronRight className="h-3 w-3 text-[#94A8C0] transition group-hover:translate-x-0.5 group-hover:text-[#FF6E00]" />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/author"
                    className="group inline-flex items-center gap-2.5 transition hover:text-[#FF6E00]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <span>Đội ngũ Tác giả dự án</span>
                    <ChevronRight className="h-3 w-3 text-[#94A8C0] transition group-hover:translate-x-0.5 group-hover:text-[#FF6E00]" />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="group inline-flex items-center gap-2.5 transition hover:text-[#FF6E00]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF3F8] text-[#0E1E36]">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    <span>Điều khoản sử dụng</span>
                    <ChevronRight className="h-3 w-3 text-[#94A8C0] transition group-hover:translate-x-0.5 group-hover:text-[#FF6E00]" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Official Contact & Compliance */}
            <div className="md:col-span-4 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1E36]">
                Thông tin liên hệ
              </p>
              <div className="space-y-2.5 text-xs text-[#42546E]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6E00]" />
                  <span className="leading-relaxed">
                    Khuôn viên ĐH FPT Cần Thơ, Số 600 Nguyễn Văn Cừ (nối dài), P. An Bình, Q. Ninh
                    Kiều, TP. Cần Thơ
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#0057B8]" />
                  <a
                    href="tel:02927309339"
                    className="font-bold text-[#0E1E36] transition hover:text-[#FF6E00]"
                  >
                    0292 7309 339
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#FF6E00]" />
                  <a
                    href="mailto:phothongfpt.cantho@fe.edu.vn"
                    className="break-all font-semibold text-[#0057B8] transition hover:text-[#FF6E00]"
                  >
                    phothongfpt.cantho@fe.edu.vn
                  </a>
                </div>
                <div className="mt-1 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Hệ thống ôn thi trực tuyến minh bạch</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal Copyright Bar */}
          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#DCE5F0] pt-5 text-[11px] text-[#526581] sm:flex-row">
            <span>
              © 2026 F-Scholarship — Trường Phổ thông FPT Cần Thơ (FPT Schools). All rights reserved.
            </span>

            <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="inline-flex items-center gap-1.5 text-emerald-700 transition hover:text-emerald-800 hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Chính sách Bảo vệ Dữ liệu Cá nhân (Nghị định 13/2023/NĐ-CP)</span>
              </button>
              <Link to="/privacy" className="hover:text-[#0057B8]">
                Trang chính sách
              </Link>
              <Link to="/author" className="hover:text-[#FF6E00]">
                Tác giả dự án
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <PrivacyPolicyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
};
