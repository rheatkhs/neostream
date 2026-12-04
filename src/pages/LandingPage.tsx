import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Link2,
  ArrowRight,
  RefreshCw,
  UploadCloud,
  X,
  Globe,
  FileUp,
  Cpu,
  Database,
  SlidersHorizontal,
  CalendarClock,
  Play,
  Keyboard,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { CorsToggle } from '../components/ui/CorsToggle';
import { GlassInput } from '../components/ui/GlassInput';
import { CorsErrorModal } from '../components/CorsErrorModal';
import { Footer } from '../components/layout/Footer';
import { useProxy } from '../hooks/useProxy';
import { usePlaylist } from '../hooks/usePlaylist';
import { useEpg } from '../hooks/useEpg';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const proxy = useProxy();
  const epg = useEpg({
    applyProxy: proxy.applyProxy,
    proxyDeps: [proxy.useCorsProxy, proxy.corsProxyUrl],
  });
  const playlist = usePlaylist({
    applyProxy: proxy.applyProxy,
    onEpgDiscovered: epg.fetchEpg,
  });

  const [activeTab, setActiveTab] = useState<'url' | 'file'>('url');
  const [urlInput, setUrlInput] = useState('');
  const [epgInput, setEpgInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'url') {
      if (urlInput.trim()) {
        const ok = await playlist.fetchPlaylist(urlInput.trim());
        if (ok) {
          if (epgInput.trim()) {
            epg.fetchEpg(epgInput.trim());
          }
          navigate('/player');
        }
      }
    } else if (selectedFile) {
      const ok = await playlist.loadLocalPlaylist(selectedFile);
      if (ok) {
        if (epgInput.trim()) {
          epg.fetchEpg(epgInput.trim());
        }
        navigate('/player');
      }
    }
  };

  const handleCorsRetry = async () => {
    if (!playlist.corsError) return;
    const failedUrl = playlist.corsError.url;
    proxy.setUseCorsProxy(true);
    playlist.setCorsError(null);
    const ok = await playlist.fetchPlaylist(failedUrl, true, true);
    if (ok) {
      if (epgInput.trim()) {
        epg.fetchEpg(epgInput.trim());
      }
      navigate('/player');
    }
  };

  const validateAndSetFile = (file: File) => {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.m3u') || lower.endsWith('.m3u8') || lower.endsWith('.txt')) {
      setSelectedFile(file);
      setFileError(null);
    } else {
      setFileError('Unsupported file format. Please select a .m3u, .m3u8, or .txt playlist.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const isSubmitDisabled = activeTab === 'url' ? !urlInput.trim() : !selectedFile;

  const specs = [
    {
      icon: Cpu,
      title: 'Off-thread M3U & XMLTV parsing',
      desc: 'Inline Web Worker keeps channel browsing responsive across large playlists.',
    },
    {
      icon: CalendarClock,
      title: 'Integrated XMLTV program guide',
      desc: 'Auto-discovers embedded EPG feeds with live progress and upcoming schedules.',
    },
    {
      icon: SlidersHorizontal,
      title: 'Playback & picture controls',
      desc: 'Adaptive quality levels, audio tracks, subtitles, color tuning, and native PiP.',
    },
    {
      icon: Database,
      title: 'Local IndexedDB persistence',
      desc: '1-hour playlist cache, Favorites, and Recently Watched stored strictly in-browser.',
    },
  ];

  return (
    <div className="w-full h-full mac-canvas text-zinc-100 overflow-y-auto custom-scrollbar flex flex-col">
      {/* Top Toolbar */}
      <header className="w-full border-b border-white/8 bg-[#141519]/75 backdrop-blur-xl px-4 sm:px-8 lg:px-12 h-14 flex items-center justify-between shrink-0">
        <Logo size="md" />
        <span className="font-mono text-xs text-zinc-400">v1.0.0</span>
      </header>

      {/* Main Full-Width Split */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-12 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-center">
          {/* Left Column: Typography + Clean Hairline Spec Index */}
          <section className="lg:col-span-6 space-y-8">
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white">
                Live IPTV in your browser.
              </h1>
              <p className="text-zinc-400 text-sm sm:text-base leading-relaxed max-w-[50ch]">
                Connect an M3U playlist URL or local file with optional XMLTV schedules. Fast, private, and completely client-side.
              </p>
            </div>

            <div className="border-t border-white/8 divide-y divide-white/8">
              {specs.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="py-3.5 flex items-start gap-3.5">
                  <Icon className="h-4 w-4 text-[#0A84FF] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-medium text-zinc-100">{title}</h2>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Translucent macOS Connection Sheet */}
          <section className="lg:col-span-6">
            <div className="mac-surface rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-white/8 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">Connect Playlist</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">Load a remote M3U URL or local playlist file</p>
                </div>
              </div>

              {/* Segmented Control */}
              <div
                className="mac-recess p-1 rounded-full grid grid-cols-2 gap-1"
                role="tablist"
                aria-label="Playlist source mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'url'}
                  onClick={() => {
                    setActiveTab('url');
                    setFileError(null);
                  }}
                  className={`py-2 px-3 text-xs font-medium rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                    activeTab === 'url'
                      ? 'bg-white/14 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Remote URL
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'file'}
                  onClick={() => setActiveTab('file')}
                  className={`py-2 px-3 text-xs font-medium rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                    activeTab === 'file'
                      ? 'bg-white/14 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <FileUp className="h-3.5 w-3.5" />
                  Local File
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {activeTab === 'url' ? (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="landing-m3u-url" className="block text-xs font-medium text-zinc-300">
                        M3U / M3U8 Playlist URL
                      </label>
                      <GlassInput
                        id="landing-m3u-url"
                        icon={Link2}
                        inputSize="lg"
                        type="url"
                        required
                        placeholder="https://example.com/playlist.m3u"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        disabled={playlist.isLoading}
                      />
                    </div>

                    <CorsToggle
                      checked={proxy.useCorsProxy}
                      onChange={proxy.setUseCorsProxy}
                      size="md"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-300">
                      Local Playlist File
                    </label>
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      className={`w-full rounded-xl py-8 px-5 flex flex-col items-center justify-center border border-dashed transition-colors cursor-pointer text-center ${
                        isDragging
                          ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                          : selectedFile
                          ? 'border-[#0A84FF]/50 bg-white/5'
                          : 'mac-recess hover:border-white/25'
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept=".m3u,.m3u8,.txt"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                      <UploadCloud
                        className={`h-6 w-6 mb-2 ${
                          selectedFile ? 'text-[#0A84FF]' : 'text-zinc-400'
                        }`}
                      />
                      {selectedFile ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-sm font-medium text-white break-all">
                              {selectedFile.name}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFile(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              className="p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white"
                              aria-label="Clear selected file"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="font-mono text-xs text-zinc-400 tabular-nums">
                            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium text-zinc-200">
                            Drop M3U file here or click to browse
                          </span>
                          <span className="font-mono text-xs text-zinc-500 mt-1">
                            .m3u · .m3u8 · .txt
                          </span>
                        </>
                      )}
                    </div>
                    {fileError && (
                      <p className="text-xs font-medium text-[#FF6961]" role="alert">
                        {fileError}
                      </p>
                    )}
                  </div>
                )}

                {/* Optional EPG URL */}
                <div className="space-y-1.5">
                  <label htmlFor="landing-epg-url" className="block text-xs font-medium text-zinc-300">
                    XMLTV EPG Feed URL <span className="text-zinc-500">(optional)</span>
                  </label>
                  <GlassInput
                    id="landing-epg-url"
                    icon={CalendarClock}
                    inputSize="lg"
                    type="url"
                    placeholder="https://example.com/epg.xml"
                    value={epgInput}
                    onChange={(e) => setEpgInput(e.target.value)}
                    disabled={playlist.isLoading}
                  />
                </div>

                {/* Primary CTA */}
                <div className="pt-1">
                  {playlist.isLoading ? (
                    <button
                      type="button"
                      disabled
                      className="w-full mac-control text-zinc-200 rounded-lg py-3 px-5 text-sm font-medium flex items-center justify-center gap-2 cursor-wait"
                    >
                      <RefreshCw className="h-4 w-4 animate-spin text-[#0A84FF]" />
                      Parsing Playlist Channels...
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitDisabled}
                      className="w-full mac-btn-primary disabled:bg-white/8 disabled:border-white/8 disabled:text-zinc-500 disabled:cursor-not-allowed text-white rounded-lg py-3 px-5 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Connect &amp; Watch</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>

              <div className="border-t border-white/8 pt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <Keyboard className="h-3.5 w-3.5" />
                  Player shortcuts
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Space Play · F Fullscreen · M Mute · ↑↓ Vol · ←→ Picture
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Full-Width Footer */}
      <div className="w-full px-4 sm:px-8 lg:px-12 pb-6">
        <Footer />
      </div>

      {/* CORS Recovery Modal */}
      {playlist.corsError && (
        <CorsErrorModal
          url={playlist.corsError.url}
          useCorsProxy={proxy.useCorsProxy}
          onEnableProxy={handleCorsRetry}
          onClose={() => playlist.setCorsError(null)}
        />
      )}
    </div>
  );
};
