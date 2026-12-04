import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface GlassInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  icon?: LucideIcon;
  /** Visual sizing variant */
  inputSize?: 'sm' | 'md' | 'lg';
}

export const GlassInput: React.FC<GlassInputProps> = ({
  icon: Icon,
  inputSize = 'md',
  className = '',
  ...props
}) => {
  const sizeMap = {
    sm: { input: 'py-2 text-xs pl-9 pr-3.5', icon: 'h-3.5 w-3.5', pl: 'pl-3' },
    md: { input: 'py-2.5 text-sm pl-10 pr-4', icon: 'h-4 w-4', pl: 'pl-3.5' },
    lg: { input: 'py-3 text-sm pl-10 pr-4', icon: 'h-4 w-4', pl: 'pl-3.5' },
  };
  const sizes = sizeMap[inputSize];

  return (
    <div className="relative group text-left">
      {Icon && (
        <div
          className={`absolute inset-y-0 left-0 ${sizes.pl} flex items-center pointer-events-none text-zinc-400 group-focus-within:text-[#0A84FF] transition-colors`}
        >
          <Icon className={sizes.icon} />
        </div>
      )}
      <input
        className={`w-full mac-input rounded-lg ${sizes.input} text-zinc-100 placeholder-zinc-500 font-normal ${className}`}
        {...props}
      />
    </div>
  );
};
