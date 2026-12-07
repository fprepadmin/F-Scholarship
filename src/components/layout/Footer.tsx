import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface FooterProps {
  compact?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ compact = false }) => {
  return (
    <footer className="mt-auto border-t border-[#DCE5F0] bg-white">
      <div
        className={`mx-auto max-w-6xl px-4 sm:px-6 ${
          compact ? 'py-6' : 'py-10'
        }`}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Logos & Platform Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/" className="shrink-0">
                <BrandLogo />
              </Link>
              <div className="h-8 w-px bg-[#DCE5F0] hidden sm:block" />
              <img
                src="/logo-fpt-schools.png"
                alt="FPT Schools — Trường THPT FPT Cần Thơ"
                className="h-10 w-auto shrink-0 object-contain sm:h-11"
              />
            </div>

            <p className="max-w-md text-xs leading-relaxed text-[#526581]">
              Nền tảng ôn tập trực tuyến hai môn Toán và Ngữ Văn cho kì thi ĐGNL đầu vào &amp; Học
              bổng Trường THPT FPT Cần Thơ.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-[#334766]">
              <Link to="/terms" className="inline-flex items-center gap-1.5 hover:text-[#FF6E00]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0057B8]" />
                Điều khoản sử dụng
              </Link>
              <Link to="/privacy" className="inline-flex items-center gap-1.5 hover:text-[#0057B8]">
                <Lock className="h-3.5 w-3.5 text-[#0057B8]" />
                Cam kết bảo mật
              </Link>
            </div>
          </div>

          {/* School Contact Directory */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EDF6] pb-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1E36]">
                  Trường THPT FPT Cần Thơ | FPT Schools
                </p>
                <span className="text-[11px] font-semibold text-[#7B8CA5]">
                  Cổng thông tin liên hệ chính thức
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#FFD6B3] bg-[#FFF4EB] text-[#FF6E00]">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                      Địa chỉ cơ sở
                    </p>
                    <p className="mt-0.5 font-medium leading-relaxed text-[#0E1E36]">
                      Số 600, đường Nguyễn Văn Cừ, Phường An Bình, Thành phố Cần Thơ
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 border-t border-[#E6EDF6] pt-3.5 sm:grid-cols-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]">
                      <Phone className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                        Hotline tuyển sinh
                      </p>
                      <a
                        href="tel:02927309339"
                        className="mt-0.5 inline-block font-bold text-[#0E1E36] transition hover:text-[#FF6E00]"
                      >
                        0292 7309 339
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DCE5F0] bg-white text-[#0E1E36]">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                        Email hỗ trợ
                      </p>
                      <a
                        href="mailto:phothongfpt.cantho@fe.edu.vn"
                        className="mt-0.5 inline-block break-all text-xs font-bold text-[#0057B8] transition hover:text-[#FF6E00] sm:whitespace-nowrap"
                      >
                        phothongfpt.cantho@fe.edu.vn
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-[#EEF3F8] pt-4 text-[11px] text-[#526581] sm:flex-row">
          <span>© 2026 F-Scholarship — Trường THPT FPT Cần Thơ | FPT Schools.</span>

          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <Link
              to="/author"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-1 text-[11px] font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:bg-[#FFF8F2] hover:text-[#FF6E00]"
            >
              <User className="h-3 w-3 text-[#FF6E00]" />
              <span>Tác giả dự án</span>
              <ChevronRight className="h-3 w-3" />
            </Link>

            <Link to="/" className="hover:text-[#FF6E00]">
              Trang chủ
            </Link>
            <Link to="/login" className="hover:text-[#0057B8]">
              Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
