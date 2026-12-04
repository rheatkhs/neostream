import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface CorsToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visual size variant */
  size?: 'sm' | 'md';
}

export const CorsToggle: React.FC<CorsToggleProps> = ({
  checked,
  onChange,
  size = 'sm',
}) => {
  const padding = size === 'md' ? 'p-3.5' : 'p-3';
  const titleSize = size === 'md' ? 'text-xs sm:text-sm' : 'text-xs';
  const descSize = size === 'md' ? 'text-xs' : 'text-[11px]';

  return (
    <label
      className={`flex items-center justify-between rounded-xl border transition-colors ${padding} text-left cursor-pointer select-none ${
        checked
          ? 'bg-[#0A84FF]/10 border-[#0A84FF]/40'
          : 'mac-recess hover:border-white/15'
      }`}
    >
      <div className="flex items-start gap-2.5 pr-4">
        <ShieldCheck
          className={`h-4 w-4 shrink-0 mt-0.5 transition-colors ${
            checked ? 'text-[#0A84FF]' : 'text-zinc-400'
          }`}
        />
        <div className="flex flex-col">
          <span className={`${titleSize} font-medium text-zinc-100`}>Route via CORS Proxy</span>
          <span className={`${descSize} text-zinc-400 leading-relaxed mt-0.5`}>
            Bypass browser cross-origin blocks through corsproxy.io.
          </span>
        </div>
      </div>

      <span className="relative inline-flex items-center shrink-0">
        <input
          type="checkbox"
          className="sr-only peer"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="w-10.5 h-6 rounded-full bg-zinc-700/80 border border-white/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0A84FF] peer-checked:bg-[#30D158] peer-checked:border-[#30D158] transition-colors relative block">
          <span
            className={`absolute top-[2px] left-[2px] h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
              checked ? 'translate-x-4.5' : 'translate-x-0'
            }`}
          />
        </span>
      </span>
    </label>
  );
};
