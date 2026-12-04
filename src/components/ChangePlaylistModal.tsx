import React, { useState, useEffect, useRef } from 'react';
import { Link2, Download, RefreshCw, CalendarClock, UploadCloud, X, Globe, FileUp } from 'lucide-react';
import { GlassInput } from './ui/GlassInput';
import { CorsToggle } from './ui/CorsToggle';

interface ChangePlaylistModalProps {
  currentUrl: string;
  currentEpgUrl: string;
  isLoading: boolean;
  useCorsProxy: boolean;
  setUseCorsProxy: (val: boolean) => void;
  corsProxyUrl: string;
  setCorsProxyUrl: (val: string) => void;
  onSubmit: (url: string, epgUrl?: string, file?: File) => void;
  onClose: () => void;
}

export const ChangePlaylistModal: React.FC<ChangePlaylistModalProps> = ({
  currentUrl,
  currentEpgUrl,
  isLoading,
  useCorsProxy,
  setUseCorsProxy,
  corsProxyUrl,
  setCorsProxyUrl,
  onSubmit,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'url' | 'file'>('url');
  const [urlInput, setUrlInput] = useState(currentUrl === 'local-file' ? '' : currentUrl);
  const [epgInput, setEpgInput] = useState(currentEpgUrl || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEpgInput(currentEpgUrl || '');
  }, [currentEpgUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'url') {
      if (urlInput.trim()) {
        onSubmit(urlInput.trim(), epgInput.trim() || undefined);
      }
    } else if (selectedFile) {
      onSubmit('local-file', epgInput.trim() || undefined, selectedFile);
    }
  };

  const validateFile = (file: File) => {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.m3u') || lower.endsWith('.m3u8') || lower.endsWith('.txt')) {
      setSelectedFile(file);
      setFileError(null);
    } else {
      setFileError('Unsupported file format. Please select a .m3u, .m3u8, or .txt file.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateFile(e.target.files[0]);
    }
  };

  const isSubmitDisabled = activeTab === 'url' ? !urlInput.trim() : !selectedFile;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-playlist-title"
    >
      <div
        className="mac-popover rounded-2xl max-w-lg w-full p-5 sm:p-6 animate-mac-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5 mb-4">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#0A84FF]" />
            <h3 id="change-playlist-title" className="text-sm font-semibold text-white">
              Change Playlist Source
            </h3>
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

        {/* Segmented Control */}
        <div className="mac-recess p-1 rounded-full grid grid-cols-2 gap-1 mb-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('url');
              setFileError(null);
            }}
            className={`py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'url' ? 'bg-white/14 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Remote URL
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'file' ? 'bg-white/14 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileUp className="h-3.5 w-3.5" />
            Local File
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {activeTab === 'url' ? (
            <>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-300">
                  Playlist URL
                </label>
                <GlassInput
                  icon={Link2}
                  type="url"
                  required
                  placeholder="https://example.com/playlist.m3u"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  disabled={isLoading}
                />
              </div>

              <CorsToggle checked={useCorsProxy} onChange={setUseCorsProxy} />

              {useCorsProxy && (
                <div className="space-y-1.5 p-3 mac-recess rounded-xl text-left">
                  <label className="font-mono text-[10px] font-medium text-zinc-400 uppercase tracking-wider block">
                    Custom Proxy Server URL
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://corsproxy.io/?"
                    className="w-full mac-input rounded-lg px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500"
                    value={corsProxyUrl}
                    onChange={(e) => setCorsProxyUrl(e.target.value)}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="w-full mac-recess rounded-xl py-7 px-4 flex flex-col items-center justify-center border border-dashed border-white/15 hover:border-[#0A84FF] transition-colors cursor-pointer text-center"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".m3u,.m3u8,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <UploadCloud
                  className={`h-6 w-6 mb-2 ${selectedFile ? 'text-[#0A84FF]' : 'text-zinc-400'}`}
                />
                <span className="text-xs font-medium text-zinc-100">
                  {selectedFile ? selectedFile.name : 'Select or drop local M3U file'}
                </span>
                <span className="font-mono text-[11px] text-zinc-500 mt-1 tabular-nums">
                  {selectedFile
                    ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : '.m3u · .m3u8 · .txt'}
                </span>
              </div>
              {fileError && (
                <p className="text-xs font-medium text-[#FF6961]" role="alert">
                  {fileError}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-300">
              XMLTV EPG URL <span className="text-zinc-500">(optional)</span>
            </label>
            <GlassInput
              icon={CalendarClock}
              type="url"
              placeholder="https://example.com/epg.xml"
              value={epgInput}
              onChange={(e) => setEpgInput(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="mac-control text-zinc-200 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            {isLoading ? (
              <button
                type="button"
                disabled
                className="mac-control text-zinc-200 rounded-lg px-5 py-2 text-xs font-medium flex items-center gap-2 cursor-wait"
              >
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#0A84FF]" />
                Loading...
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="mac-btn-primary disabled:bg-white/8 disabled:border-white/8 disabled:text-zinc-500 disabled:cursor-not-allowed text-white rounded-lg px-5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Load Playlist
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
