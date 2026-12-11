import React from 'react';

interface FptTricolorBarProps {
  heightClass?: string;
  className?: string;
}

/**
 * Official 3-segment FPT Schools visual accent bar (Blue, Orange, Green).
 */
export const FptTricolorBar: React.FC<FptTricolorBarProps> = ({
  heightClass = 'h-[3px]',
  className = '',
}) => {
  return (
    <div className={`grid w-full grid-cols-3 ${heightClass} ${className}`} aria-hidden="true">
      <div className="bg-[#0057B8]" />
      <div className="bg-[#FF6E00]" />
      <div className="bg-[#00A859]" />
    </div>
  );
};
