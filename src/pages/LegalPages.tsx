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
import { Footer } from '../components/layout/Footer';

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

const LegalLayout: React.FC<LegalLayoutProps> = ({ title, subtitle, icon, children }) => {
  return (
    <div className="min-h-screen bg-[#F6F9FC] flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[#DCE5F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1E36] transition hover:border-[#FF6E00] hover:text-[#FF6E00]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại nền tảng
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-8 flex items-start gap-4 border-b border-[#EEF3F8] pb-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
              {icon}
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#0E1E36] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-[#526581]">{subtitle}</p>
            </div>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-[#2B3D5B]">{children}</div>
        </div>
      </main>

      <Footer compact />
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <LegalLayout
      title="Điều khoản sử dụng"
      subtitle="Áp dụng cho toàn bộ học sinh và quản trị viên tham gia nền tảng F-Scholarship — Trường THPT FPT Cần Thơ."
      icon={<FileText className="h-6 w-6" />}
    >
      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CheckCircle2 className="h-4 w-4 text-orange-600" />
          1. Mục đích và phạm vi nền tảng
        </h2>
        <p>
          F-Scholarship là hệ thống ôn tập trực tuyến phục vụ học sinh chuẩn bị tham gia kì thi
          Đánh giá năng lực (ĐGNL) đầu vào & Học bổng của Trường THPT FPT Cần Thơ ở hai môn
          Toán và Ngữ Văn. Nội dung đề thi, ngân hàng câu hỏi và công cụ gợi ý bài làm được xây dựng
          nhằm hỗ trợ học tập, không thay thế thông báo tuyển sinh chính thức của Nhà trường.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <UserCheck className="h-4 w-4 text-orange-600" />
          2. Trách nhiệm của người dùng
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Cung cấp thông tin cá nhân trung thực khi đăng ký (Họ và tên, Lớp, Trường THCS đang theo
            học) để hệ thống thống kê và tư vấn lộ trình ôn tập phù hợp.
          </li>
          <li>
            Không sao chép, phát tán trái phép ngân hàng câu hỏi, đề ôn tập thuộc bản quyền biên
            soạn của Trường THPT FPT Cần Thơ vì mục đích thương mại.
          </li>
          <li>
            Sử dụng các công cụ hỗ trợ học tập một cách trung thực, văn minh; không gửi nội dung vi
            phạm pháp luật hoặc gây gián đoạn hoạt động hệ thống.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-orange-600" />
          3. Quyền quản trị và xử lý vi phạm
        </h2>
        <p>
          Ban quản trị F-Scholarship có quyền cập nhật đề ôn tập, điều chỉnh cấu trúc dạng bài theo
          tỉ lệ làm sai thực tế của học sinh, cũng như tạm khóa các tài khoản có dấu hiệu gian lận
          kỹ thuật, phá hoại dữ liệu hoặc vi phạm điều khoản sử dụng.
        </p>
      </section>
    </LegalLayout>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <LegalLayout
      title="Cam kết bảo mật thông tin"
      subtitle="Chính sách thu thập, lưu trữ và bảo vệ dữ liệu học sinh trên nền tảng F-Scholarship."
      icon={<Lock className="h-6 w-6" />}
    >
      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-orange-600" />
          1. Dữ liệu chúng tôi thu thập
        </h2>
        <p>
          Hệ thống chỉ thu thập các thông tin tối thiểu cần thiết cho quá trình ôn tập: địa chỉ
          email đăng nhập (Email/Mật khẩu hoặc Google Sign-In), Họ và tên, Lớp, Trường THCS và lịch
          sử kết quả làm bài luyện tập / luyện đề.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Lock className="h-4 w-4 text-orange-600" />
          2. Mục đích sử dụng và bảo vệ dữ liệu
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Phân tích các dạng bài, chủ đề học sinh còn yếu để cá nhân hóa lộ trình ôn luyện và hỗ
            trợ giáo viên cải thiện chất lượng ngân hàng câu hỏi.
          </li>
          <li>
            Dữ liệu được lưu trữ và phân quyền bảo mật nghiêm ngặt trên hạ tầng điện toán đám mây;
            hình ảnh học liệu được lưu trữ an toàn phục vụ riêng cho mục đích học tập.
          </li>
          <li>
            Tuyệt đối không chia sẻ, mua bán hay tiết lộ thông tin cá nhân của học sinh cho bên thứ
            ba ngoài phạm vi phục vụ giáo dục của Trường THPT FPT Cần Thơ.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CheckCircle2 className="h-4 w-4 text-orange-600" />
          3. Quyền của học sinh và phụ huynh
        </h2>
        <p>
          Học sinh và phụ huynh có quyền yêu cầu cập nhật, chỉnh sửa thông tin hồ sơ hoặc đề nghị
          xóa tài khoản cùng toàn bộ lịch sử ôn tập thông qua bộ phận Tuyển sinh Trường THPT FPT
          Cần Thơ.
        </p>
      </section>
    </LegalLayout>
  );
};
