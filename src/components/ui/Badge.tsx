import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'danger' | 'success';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className = '',
}) => {
  const variants = {
    default: 'bg-white/8 border-white/12 text-zinc-200',
    danger: 'bg-[#0A84FF]/15 border-[#0A84FF]/35 text-[#64B5FF]',
    success: 'bg-[#30D158]/15 border-[#30D158]/30 text-[#6EE792]',
  };

  return (
    <span
      className={`inline-flex items-center font-mono text-[10px] font-medium tracking-wide uppercase select-none px-2 py-0.5 rounded-md border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
