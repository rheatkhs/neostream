import React, { useEffect } from 'react';
import { AlertTriangle, X, RefreshCw, ShieldCheck } from 'lucide-react';

interface CorsErrorModalProps {
  url: string;
  useCorsProxy: boolean;
  onEnableProxy: () => void;
  onClose: () => void;
}

export const CorsErrorModal: React.FC<CorsErrorModalProps> = ({
  url,
  useCorsProxy,
  onEnableProxy,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cors-error-title"
    >
      <div
        className="mac-popover rounded-2xl max-w-md w-full p-5 sm:p-6 animate-mac-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5 mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#FFD60A]/15 border border-[#FFD60A]/30 text-[#FFD60A] p-2 rounded-lg shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="cors-error-title" className="font-semibold text-white text-sm">
                Cross-Origin Request Blocked
              </h3>
              <p className="font-mono text-[11px] text-zinc-400">
                Missing Access-Control-Allow-Origin header
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mac-control text-zinc-400 hover:text-white p-1.5 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="text-xs text-zinc-300 space-y-3 leading-relaxed mac-recess p-4 rounded-xl">
          <p>
            The remote playlist server blocked direct browser access. Enable the integrated CORS proxy to fetch and stream this feed through a relay.
          </p>
          <div className="font-mono text-[11px] text-zinc-100 truncate bg-black/40 border border-white/8 px-2.5 py-1.5 rounded-md">
            {url}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {!useCorsProxy && (
            <button
              type="button"
              onClick={onEnableProxy}
              className="w-full mac-btn-primary text-white font-medium text-xs py-2.5 rounded-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="h-4 w-4" />
              Enable CORS Proxy &amp; Retry
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full mac-control text-zinc-200 font-medium text-xs py-2.5 rounded-lg cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
