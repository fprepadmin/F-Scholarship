import React, { useEffect } from 'react';
import { Check, Lock, Mail, MapPin, Shield, X } from 'lucide-react';
import { FptTricolorBar } from './FptTricolorBar';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SectionHeading: React.FC<{ number: string; title: string }> = ({ number, title }) => (
  <h3 className="flex items-center gap-2.5 text-sm font-extrabold uppercase tracking-wide text-[#0E1E36] sm:text-[15px]">
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0057B8] text-xs font-extrabold text-white">
      {number}
    </span>
    <span>{title}</span>
  </h3>
);

/**
 * Shared legal & personal data protection content compliant with Decree 13/2023/NĐ-CP & 147/2024/NĐ-CP.
 */
export const PrivacyPolicyContent: React.FC = () => {
  return (
    <div className="space-y-6 text-[13.5px] leading-relaxed text-[#2B3D5B] sm:text-sm">
      {/* Legal compliance notice box */}
      <div className="rounded-2xl border border-[#FFD6B3] bg-[#FFF8F0] p-4 sm:p-5">
        <p className="flex items-center gap-2 text-sm font-extrabold text-[#B44B00]">
          <Lock className="h-4 w-4 shrink-0 text-[#D95B00]" />
          Cam Kết Tuân Thủ Pháp Luật Việt Nam
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#42546E] sm:text-[13px]">
          Hệ thống Nền tảng Ôn thi Trực tuyến <strong>F-Scholarship</strong> của{' '}
          <strong>Trường Phổ thông FPT Cần Thơ (FPT Schools)</strong> tuân thủ nghiêm ngặt{' '}
          <strong>Nghị định số 13/2023/NĐ-CP</strong> của Chính phủ về Bảo vệ Dữ liệu Cá nhân và{' '}
          <strong>Nghị định số 147/2024/NĐ-CP</strong> về quản lý, cung cấp và sử dụng dịch vụ
          Internet, thông tin trên mạng.
        </p>
      </div>

      {/* Section 1 */}
      <section className="space-y-3">
        <SectionHeading number="1" title="Loại dữ liệu cá nhân thu thập khi đăng nhập Google" />
        <p className="text-[#42546E]">
          Khi người dùng chủ động lựa chọn xác thực thông qua{' '}
          <strong className="text-[#0E1E36]">Google Identity Services (OAuth 2.0)</strong> hoặc đăng
          ký bằng Email để tham gia ôn tập và thi thử, hệ thống chỉ tiếp nhận các thông tin cơ bản
          theo sự cho phép của người dùng:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-[#2B3D5B]">
          <li>
            <strong>Họ và tên hiển thị:</strong> Dùng để định danh học sinh, lập hồ sơ ôn tập và
            hiển thị tên trên bảng kết quả cá nhân.
          </li>
          <li>
            <strong>Địa chỉ Email:</strong> Dùng làm khóa nhận diện duy nhất (unique student
            identifier) cho tài khoản học tập.
          </li>
          <li>
            <strong>Ảnh đại diện (Avatar) &amp; Mã định danh Google (Google Sub ID):</strong> Hỗ trợ
            nhận diện phiên đăng nhập bảo mật.
          </li>
          <li>
            <strong>Thông tin học tập tự nguyện:</strong> Lớp, Trường THCS đang theo học, lịch sử
            luyện tập chuyên đề Toán tư duy, Ngữ Văn và kết quả thi thử.
          </li>
        </ul>
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs font-semibold text-emerald-800 sm:text-[13px]">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Hệ thống tuyệt đối <strong>KHÔNG</strong> truy cập vào mật khẩu Google, danh bạ, hộp thư
            Gmail, Google Drive hay bất kỳ dữ liệu riêng tư nào khác của người dùng.
          </span>
        </div>
      </section>

      {/* Section 2 */}
      <section className="space-y-2.5">
        <SectionHeading number="2" title="Mục đích xử lý dữ liệu" />
        <p className="text-[#42546E]">
          Dữ liệu được xử lý nhằm các mục đích chính đáng và duy nhất sau:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-[#2B3D5B]">
          <li>
            <strong>Xác thực tính duy nhất của tài khoản học sinh:</strong> Đảm bảo mỗi học sinh có
            một hồ sơ ôn tập và bài thi thử chuẩn xác, chống gian lận kỹ thuật hoặc giả mạo kết
            quả.
          </li>
          <li>
            <strong>Cá nhân hóa lộ trình &amp; Chấm bài chuyên sâu:</strong> Lưu lịch sử làm bài,
            thống kê dạng bài còn yếu, hỗ trợ chấm bài tự luận Ngữ Văn theo barem và giúp giáo viên
            nâng cao chất lượng đề ôn.
          </li>
          <li>
            <strong>Bảo đảm môi trường học đường an toàn, văn minh:</strong> Tuân thủ Nghị định
            147/2024/NĐ-CP về an toàn thông tin và trách nhiệm khi tham gia nền tảng giáo dục trực
            tuyến.
          </li>
        </ul>
      </section>

      {/* Section 3 */}
      <section className="space-y-2.5">
        <SectionHeading number="3" title="Bảo mật Email & Không chia sẻ cho bên thứ ba" />
        <p className="text-[#42546E]">Ban Tổ Chức &amp; Đội ngũ vận hành cam kết:</p>
        <ul className="list-disc space-y-1.5 pl-5 text-[#2B3D5B]">
          <li>
            <strong>Ẩn danh và che mờ email:</strong> Địa chỉ email của người dùng được mã hóa bảo
            mật, che mờ khi hiển thị công khai (VD: <code>h***h@gmail.com</code>), ngăn chặn triệt
            để hành vi cào quét (scraping) email từ bên ngoài.
          </li>
          <li>
            <strong>Không thương mại hóa:</strong> Tuyệt đối không bán, cho thuê, trao đổi hay cung
            cấp dữ liệu cá nhân cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc thương mại.
          </li>
        </ul>
      </section>

      {/* Section 4 */}
      <section className="space-y-2.5">
        <SectionHeading number="4" title="Quyền của chủ thể dữ liệu (Điều 9 - Nghị định 13/2023/NĐ-CP)" />
        <p className="text-[#42546E]">Học sinh và phụ huynh có toàn quyền:</p>
        <ul className="list-disc space-y-1.5 pl-5 text-[#2B3D5B]">
          <li>
            Yêu cầu truy cập, chỉnh sửa thông tin hồ sơ học sinh hoặc hủy/xóa toàn bộ lịch sử làm
            bài, dữ liệu liên quan đến tài khoản của mình.
          </li>
          <li>Rút lại sự đồng ý hoặc yêu cầu ngừng xử lý dữ liệu cá nhân bất kỳ lúc nào.</li>
        </ul>
      </section>

      {/* Data Controller Card */}
      <div className="rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-4 space-y-2 sm:p-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E1E36]">
          Thông tin liên hệ đơn vị kiểm soát và xử lý dữ liệu:
        </p>
        <p className="text-sm font-extrabold text-[#0E1E36]">
          TRƯỜNG PHỔ THÔNG FPT CẦN THƠ (FPT SCHOOLS)
        </p>
        <div className="space-y-1.5 text-xs text-[#42546E] sm:text-[13px]">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6E00]" />
            <span>
              Khuôn viên ĐH FPT Cần Thơ, Số 600 Nguyễn Văn Cừ (nối dài), P. An Bình, Q. Ninh Kiều,
              TP. Cần Thơ
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#0057B8]" />
            <span>
              Email hỗ trợ &amp; xử lý dữ liệu:{' '}
              <a
                href="mailto:phothongfpt.cantho@fe.edu.vn"
                className="font-bold text-[#0E1E36] hover:text-[#FF6E00]"
              >
                phothongfpt.cantho@fe.edu.vn
              </a>
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081326]/70 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#1E3354] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <FptTricolorBar heightClass="h-1" />

        {/* Dark Navy Modal Header */}
        <div className="flex items-center justify-between gap-4 bg-[#0B172C] px-5 py-4 text-white sm:px-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-orange-gradient text-white shadow-md shadow-orange-950/30">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF9800]">
                QUY ĐỊNH PHÁP LUẬT VIỆT NAM • NGHỊ ĐỊNH 13/2023/NĐ-CP
              </p>
              <h2
                id="privacy-modal-title"
                className="font-display text-base font-extrabold text-white sm:text-lg"
              >
                Chính sách Bảo mật &amp; Bảo vệ Dữ liệu Cá nhân
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chính sách bảo mật"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <PrivacyPolicyContent />
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end border-t border-[#E6EDF6] bg-[#F8FAFD] px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0E1E36] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition hover:bg-[#1A3358]"
          >
            ĐÃ HIỂU &amp; ĐÓNG LẠI
          </button>
        </div>
      </div>
    </div>
  );
};
