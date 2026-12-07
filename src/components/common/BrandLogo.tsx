import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  if (compact) {
    return (
      <div className={`flex shrink-0 items-center select-none ${className}`}>
        <img
          src="/logo-mark.png"
          alt="F-Scholarship"
          className="h-9 w-9 object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`flex shrink-0 items-center select-none ${className}`}>
      <img
        src="/logo-horizontal.png"
        alt="F-Scholarship — Ôn thi Học bổng & ĐGNL đầu vào THPT FPT Cần Thơ"
        className="h-8 w-auto shrink-0 object-contain sm:h-10 md:h-11"
      />
    </div>
  );
};
