import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { FptTricolorBar } from '../components/common/FptTricolorBar';
import { PrivacyPolicyContent } from '../components/common/PrivacyPolicyModal';
import { Footer } from '../components/layout/Footer';

interface LegalLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

const LegalLayout: React.FC<LegalLayoutProps> = ({
  eyebrow,
  title,
  subtitle,
  icon,
  children,
}) => {
  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#DCE5F0] bg-white/95 backdrop-blur">
        <FptTricolorBar />
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:text-[#FF6E00]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại nền tảng
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="overflow-hidden rounded-3xl border border-[#DCE5F0] bg-white shadow-sm">
          <div className="flex items-start gap-4 bg-[#0B172C] px-6 py-6 text-white sm:px-10">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-orange-gradient text-white shadow-md shadow-orange-950/30">
              {icon}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF9800]">
                {eyebrow}
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">{subtitle}</p>
            </div>
          </div>

          <div className="p-6 sm:p-10">{children}</div>
        </div>
      </main>

      <Footer compact />
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <LegalLayout
      eyebrow="QUY ĐỊNH SỬ DỤNG NỀN TẢNG F-SCHOLARSHIP"
      title="Điều khoản sử dụng"
      subtitle="Áp dụng cho toàn bộ học sinh và quản trị viên tham gia nền tảng F-Scholarship — Trường Phổ thông FPT Cần Thơ."
      icon={<FileText className="h-6 w-6" />}
    >
      <div className="space-y-6 text-sm leading-relaxed text-[#2B3D5B]">
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-orange-600" />
            1. Mục đích và phạm vi nền tảng
          </h2>
          <p>
            F-Scholarship là hệ thống ôn tập trực tuyến phục vụ học sinh chuẩn bị tham gia kì thi
            Đánh giá năng lực (ĐGNL) đầu vào &amp; Học bổng của Trường Phổ thông FPT Cần Thơ ở hai
            môn Toán và Ngữ Văn. Nội dung đề thi, ngân hàng câu hỏi và công cụ gợi ý bài làm được
            xây dựng nhằm hỗ trợ học tập, không thay thế thông báo tuyển sinh chính thức của Nhà
            trường.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UserCheck className="h-4 w-4 text-orange-600" />
            2. Trách nhiệm của người dùng
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Cung cấp thông tin cá nhân trung thực khi đăng ký (Họ và tên, Lớp, Trường THCS đang
              theo học) để hệ thống thống kê và tư vấn lộ trình ôn tập phù hợp.
            </li>
            <li>
              Không sao chép, phát tán trái phép ngân hàng câu hỏi, đề ôn tập thuộc bản quyền biên
              soạn của Trường Phổ thông FPT Cần Thơ vì mục đích thương mại.
            </li>
            <li>
              Sử dụng các công cụ hỗ trợ học tập một cách trung thực, văn minh; tuân thủ Nghị định
              147/2024/NĐ-CP và không gửi nội dung gây gián đoạn hoạt động hệ thống.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-orange-600" />
            3. Quyền quản trị và xử lý vi phạm
          </h2>
          <p>
            Ban quản trị F-Scholarship có quyền cập nhật đề ôn tập, điều chỉnh cấu trúc dạng bài
            theo tỉ lệ làm sai thực tế của học sinh, cũng như tạm khóa các tài khoản có dấu hiệu
            gian lận kỹ thuật, phá hoại dữ liệu hoặc vi phạm điều khoản sử dụng.
          </p>
        </section>
      </div>
    </LegalLayout>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <LegalLayout
      eyebrow="QUY ĐỊNH PHÁP LUẬT VIỆT NAM • NGHỊ ĐỊNH 13/2023/NĐ-CP"
      title="Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân"
      subtitle="Cam kết thu thập, xử lý và bảo vệ dữ liệu học sinh trên nền tảng F-Scholarship — Trường Phổ thông FPT Cần Thơ."
      icon={<Lock className="h-6 w-6" />}
    >
      <PrivacyPolicyContent />
    </LegalLayout>
  );
};
