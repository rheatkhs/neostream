import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md';
}

export const Logo: React.FC<LogoProps> = ({ size = 'sm' }) => {
  const boxSize = size === 'md' ? 'h-9 w-9' : 'h-7 w-7';
  const textSize = size === 'md' ? 'text-base' : 'text-sm';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} rounded-lg bg-[#1F2228] border border-white/12 flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="#F4F4F5" strokeWidth="1.75" />
          <polygon points="10,9 16,12 10,15" fill="#0A84FF" />
        </svg>
      </div>
      <span className={`${textSize} font-semibold tracking-tight text-white hidden sm:inline`}>
        Neostream
      </span>
    </div>
  );
};
