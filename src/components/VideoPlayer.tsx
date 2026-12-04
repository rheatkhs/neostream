import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RefreshCw,
  AlertCircle,
  Tv,
  Radio,
  SlidersHorizontal,
  PictureInPicture2,
  Minimize2,
  Maximize2,
  Languages,
  Captions,
  Sun,
  Contrast,
  Palette,
  Monitor,
  CalendarClock,
  Signal,
} from 'lucide-react';
import type { IPTVChannel } from '../utils/m3uParser';
import { getChannelPrograms, getCurrentProgram, getNextProgram } from '../utils/epgParser';
import type { EPGMap } from '../utils/epgParser';
import { buildProxiedUrl } from '../hooks/useProxy';

interface QualityLevel {
  index: number;
  height: number;
  bitrate: number;
}

interface AudioTrackInfo {
  index: number;
  name: string;
  lang: string;
}

interface SubtitleTrackInfo {
  index: number;
  name: string;
  lang: string;
}

interface VideoPlayerProps {
  channel: IPTVChannel | null;
  useCorsProxy: boolean;
  corsProxyUrl: string;
  epgData?: EPGMap;
  isMiniPlayer: boolean;
  setIsMiniPlayer: (val: boolean) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  useCorsProxy,
  corsProxyUrl,
  epgData = {},
  isMiniPlayer,
  setIsMiniPlayer,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    const saved = localStorage.getItem('neostream_volume');
    return saved !== null ? parseFloat(saved) : 0.8;
  });
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const saved = localStorage.getItem('neostream_muted');
    return saved === 'true';
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<string>('contain');
  const [brightness, setBrightness] = useState<number>(1);
  const [contrast, setContrast] = useState<number>(1);
  const [saturation, setSaturation] = useState<number>(1);
  const [logoError, setLogoError] = useState(false);

  const [qualityLevels, setQualityLevels] = useState<QualityLevel[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<AudioTrackInfo[]>([]);
  const [currentAudioTrack, setCurrentAudioTrack] = useState<number>(0);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrackInfo[]>([]);
  const [currentSubtitleTrack, setCurrentSubtitleTrack] = useState<number>(-1);

  useEffect(() => {
    setLogoError(false);
  }, [channel]);

  const controlsTimeoutRef = useRef<number | null>(null);
  const nativeCleanupRef = useRef<(() => void) | null>(null);

  const programs = channel ? getChannelPrograms(epgData, channel) : undefined;
  const currentProg = programs ? getCurrentProgram(programs) : null;
  const nextProg = programs ? getNextProgram(programs) : null;

  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      window.clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    controlsTimeoutRef.current = window.setTimeout(() => {
      if (isPlaying && !isSettingsOpen) {
        setShowControls(false);
      }
    }, 3500);
  }, [isPlaying, isSettingsOpen]);

  const loadStream = useCallback(
    (url: string) => {
      const video = videoRef.current;
      if (!video) return;

      setIsLoading(true);
      setErrorMsg(null);
      setIsPlaying(false);
      setQualityLevels([]);
      setCurrentQuality(-1);
      setAudioTracks([]);
      setCurrentAudioTrack(0);
      setSubtitleTracks([]);
      setCurrentSubtitleTrack(-1);

      if (nativeCleanupRef.current) {
        nativeCleanupRef.current();
        nativeCleanupRef.current = null;
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      const finalUrl = buildProxiedUrl(url, corsProxyUrl, useCorsProxy);

      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          manifestLoadingTimeOut: 12000,
          manifestLoadingMaxRetry: 4,
        });

        hlsRef.current = hls;
        hls.loadSource(finalUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          setIsLoading(false);

          const levels: QualityLevel[] = (data.levels || hls.levels || [])
            .map((lvl: any, i: number) => ({
              index: i,
              height: lvl.height || 0,
              bitrate: lvl.bitrate || 0,
            }))
            .filter((l: QualityLevel) => l.height > 0);
          setQualityLevels(levels);
          setCurrentQuality(-1);

          const aTracks: AudioTrackInfo[] = (data.audioTracks || hls.audioTracks || []).map(
            (t: any, i: number) => ({
              index: i,
              name: t.name || t.lang || `Track ${i + 1}`,
              lang: t.lang || '',
            })
          );
          setAudioTracks(aTracks);
          setCurrentAudioTrack(hls.audioTrack >= 0 ? hls.audioTrack : 0);

          const sTracks: SubtitleTrackInfo[] = (
            data.subtitleTracks ||
            hls.subtitleTracks ||
            []
          ).map((t: any, i: number) => ({
            index: i,
            name: t.name || t.lang || `Subtitle ${i + 1}`,
            lang: t.lang || '',
          }));
          setSubtitleTracks(sTracks);
          setCurrentSubtitleTrack(-1);

          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {
              setIsPlaying(false);
            });
        });

        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          setCurrentQuality(data.level);
        });

        hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_event, data) => {
          setCurrentAudioTrack(data.id);
        });

        hls.on(Hls.Events.SUBTITLE_TRACK_SWITCH, (_event, data) => {
          setCurrentSubtitleTrack(data.id);
        });

        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            setIsLoading(false);
            console.warn('Fatal HLS error:', data);
            setErrorMsg('Failed to load stream (CORS or format issues)');
            hls.destroy();
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        const onLoadedMetadata = () => {
          setIsLoading(false);
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        };
        const onError = () => {
          setIsLoading(false);
          setErrorMsg('Format not supported by browser native player');
        };

        video.addEventListener('loadedmetadata', onLoadedMetadata);
        video.addEventListener('error', onError);
        nativeCleanupRef.current = () => {
          video.removeEventListener('loadedmetadata', onLoadedMetadata);
          video.removeEventListener('error', onError);
        };
        video.src = finalUrl;
      } else {
        setIsLoading(false);
        setErrorMsg('HLS streaming is not supported in this browser.');
      }
    },
    [useCorsProxy, corsProxyUrl]
  );

  useEffect(() => {
    if (channel?.url) {
      loadStream(channel.url);
    } else {
      if (videoRef.current) {
        videoRef.current.src = '';
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      setErrorMsg(null);
      setIsLoading(false);
      setIsPlaying(false);
    }
    return () => {
      if (nativeCleanupRef.current) {
        nativeCleanupRef.current();
        nativeCleanupRef.current = null;
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, loadStream]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  const updateVolume = useCallback((newVol: number) => {
    const v = Math.min(1, Math.max(0, newVol));
    setVolume(v);
    localStorage.setItem('neostream_volume', String(v));
    if (v > 0) {
      setIsMuted(false);
      localStorage.setItem('neostream_muted', 'false');
    } else {
      setIsMuted(true);
      localStorage.setItem('neostream_muted', 'true');
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !channel) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    resetControlsTimeout();
  }, [channel, isPlaying, resetControlsTimeout]);

  const toggleMute = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    localStorage.setItem('neostream_muted', String(newMuted));
    resetControlsTimeout();
  }, [isMuted, resetControlsTimeout]);

  const toggleFullscreen = useCallback(() => {
    const container = document.getElementById('neostream-player-wrapper');
    if (!container) return;

    if (!document.fullscreenElement) {
      container
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch((err) => console.error('Error entering fullscreen:', err));
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch((err) => console.error('Error exiting fullscreen:', err));
    }
    resetControlsTimeout();
  }, [resetControlsTimeout]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'arrowup':
          e.preventDefault();
          updateVolume(volume + 0.05);
          break;
        case 'arrowdown':
          e.preventDefault();
          updateVolume(volume - 0.05);
          break;
        case 'arrowleft':
          e.preventDefault();
          setBrightness((b) => Math.max(0.5, Math.min(1.5, b - 0.05)));
          setContrast((c) => Math.max(0.5, Math.min(1.5, c - 0.05)));
          break;
        case 'arrowright':
          e.preventDefault();
          setBrightness((b) => Math.max(0.5, Math.min(1.5, b + 0.05)));
          setContrast((c) => Math.max(0.5, Math.min(1.5, c + 0.05)));
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [volume, togglePlay, toggleMute, toggleFullscreen, updateVolume]);

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) window.clearTimeout(controlsTimeoutRef.current);
    };
  }, [resetControlsTimeout]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value);
    updateVolume(value);
    resetControlsTimeout();
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleTogglePip = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      } else {
        alert('Picture-in-Picture is not supported or enabled in this browser.');
      }
    } catch (error) {
      console.error('Error toggling native Picture-in-Picture:', error);
    }
    resetControlsTimeout();
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const calculateProgress = (start: Date, stop: Date) => {
    const now = Date.now();
    const startMs = start.getTime();
    const stopMs = stop.getTime();
    if (stopMs === startMs) return 0;
    const percentage = ((now - startMs) / (stopMs - startMs)) * 100;
    return Math.min(100, Math.max(0, percentage));
  };

  return (
    <div
      id="neostream-player-wrapper"
      className="relative w-full h-full bg-black text-white flex items-center justify-center select-none"
      onMouseMove={resetControlsTimeout}
      onClick={togglePlay}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full transition-all duration-200"
        style={{
          objectFit: aspectRatio as any,
          filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`,
        }}
        playsInline
      />

      {/* Buffering Spinner */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-20">
          <div className="mac-hud px-4 py-2.5 rounded-xl flex items-center gap-2.5">
            <RefreshCw className="w-4 h-4 text-[#0A84FF] animate-spin" />
            <span className="text-xs font-medium text-zinc-100">Buffering stream...</span>
          </div>
        </div>
      )}

      {/* Playback Error Overlay */}
      {errorMsg && (
        <div
          className="absolute inset-0 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mac-popover rounded-2xl max-w-md w-full p-6 flex flex-col items-center animate-mac-sheet">
            <div className="w-10 h-10 rounded-xl bg-[#FF453A]/15 border border-[#FF453A]/30 flex items-center justify-center mb-3.5">
              <AlertCircle className="h-5 w-5 text-[#FF6961]" />
            </div>
            <h3 className="text-white font-semibold text-sm">Stream Unavailable / Blocked</h3>
            <p className="text-zinc-400 text-xs mt-2 leading-relaxed max-w-xs">
              This channel is offline or blocked by browser CORS policies. Try toggling the CORS proxy in Source settings.
            </p>
            <div className="flex flex-col gap-2 w-full mt-5">
              <button
                type="button"
                onClick={() => channel && loadStream(channel.url)}
                className="w-full mac-btn-primary text-white font-medium text-xs py-2.5 rounded-lg cursor-pointer flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Stream
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Floating HUD */}
      {channel && showControls && (
        <div
          className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex justify-between items-start gap-2 pointer-events-none z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mac-hud p-2.5 sm:p-3.5 rounded-xl flex items-start gap-3 max-w-[82%] sm:max-w-[58%] pointer-events-auto">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-black/45 rounded-lg overflow-hidden flex items-center justify-center border border-white/10 shrink-0 mt-0.5">
              {channel.logo && !logoError ? (
                <img
                  src={channel.logo}
                  alt=""
                  className="w-full h-full object-contain p-1"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <Tv className="w-4 h-4 text-zinc-400" />
              )}
            </div>
            <div className="min-w-0 text-left">
              <h2 className="text-xs sm:text-sm font-semibold text-white truncate">
                {channel.name}
              </h2>

              {currentProg ? (
                <div className="mt-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-medium text-[#64B5FF] uppercase bg-[#0A84FF]/15 border border-[#0A84FF]/30 px-1.5 py-0.5 rounded">
                      On Air
                    </span>
                    <span className="text-xs font-medium text-zinc-100 truncate block max-w-[160px] sm:max-w-[280px]">
                      {currentProg.title}
                    </span>
                  </div>
                  {currentProg.desc && (
                    <p className="text-[11px] text-zinc-400 line-clamp-1 sm:line-clamp-2 max-w-[200px] sm:max-w-[340px] leading-relaxed">
                      {currentProg.desc}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-3 text-[10px] text-zinc-400 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3 text-[#0A84FF]" />
                      {formatTime(currentProg.start)} – {formatTime(currentProg.stop)}
                    </span>
                    <span className="hidden sm:inline">
                      {Math.round(calculateProgress(currentProg.start, currentProg.stop))}%
                    </span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-1 overflow-hidden">
                    <div
                      className="bg-[#0A84FF] h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${calculateProgress(currentProg.start, currentProg.stop)}%`,
                      }}
                    />
                  </div>
                  {nextProg && (
                    <div className="text-[11px] text-zinc-400 pt-1.5 border-t border-white/10 hidden sm:block">
                      <span className="text-zinc-200 font-medium">Up Next:</span> {nextProg.title}{' '}
                      <span className="font-mono tabular-nums">({formatTime(nextProg.start)})</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-mono text-[11px] text-zinc-400 truncate mt-0.5">
                  {channel.group || 'Live Stream'}
                </p>
              )}
            </div>
          </div>

          <div className="mac-hud px-2.5 py-1 rounded-lg font-mono text-[10px] font-medium tracking-wider text-zinc-100 shrink-0 select-none flex items-center gap-1.5 pointer-events-auto">
            <Signal className="h-3 w-3 text-[#FF453A]" />
            LIVE
          </div>
        </div>
      )}

      {/* Calibration & Stream Track Popover */}
      {channel && showControls && isSettingsOpen && (
        <div
          className="absolute bottom-18 left-3 right-3 sm:left-auto sm:right-4 sm:w-80 mac-popover p-4 rounded-xl z-20 flex flex-col gap-3.5 select-none pointer-events-auto max-h-[65vh] overflow-y-auto custom-scrollbar animate-mac-sheet"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#0A84FF]" />
              Video &amp; Stream Controls
            </h4>
            <button
              type="button"
              onClick={() => {
                setAspectRatio('contain');
                setBrightness(1);
                setContrast(1);
                setSaturation(1);
                if (hlsRef.current) {
                  hlsRef.current.currentLevel = -1;
                  if (hlsRef.current.audioTracks.length > 0) hlsRef.current.audioTrack = 0;
                  hlsRef.current.subtitleTrack = -1;
                  hlsRef.current.subtitleDisplay = false;
                }
                setCurrentQuality(-1);
                setCurrentAudioTrack(0);
                setCurrentSubtitleTrack(-1);
              }}
              className="font-mono text-[10px] font-medium text-[#64B5FF] hover:text-white bg-[#0A84FF]/15 border border-[#0A84FF]/30 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* Aspect Ratio */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Monitor className="h-3 w-3" />
              Aspect Ratio
            </label>
            <div className="mac-recess p-1 rounded-lg grid grid-cols-3 gap-1">
              {(['contain', 'fill', 'cover'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAspectRatio(mode)}
                  className={`text-[11px] font-medium py-1 rounded-md transition-colors cursor-pointer ${
                    aspectRatio === mode
                      ? 'bg-[#0A84FF] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {mode === 'contain' ? 'Fit' : mode === 'fill' ? 'Fill' : 'Zoom'}
                </button>
              ))}
            </div>
          </div>

          {/* Color Sliders */}
          <div className="flex flex-col gap-2.5 text-left">
            {[
              { label: 'Brightness', icon: Sun, val: brightness, setter: setBrightness },
              { label: 'Contrast', icon: Contrast, val: contrast, setter: setContrast },
              { label: 'Saturation', icon: Palette, val: saturation, setter: setSaturation },
            ].map(({ label, icon: SliderIcon, val, setter }) => (
              <div key={label} className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium">
                    <SliderIcon className="h-3 w-3 text-[#0A84FF]" />
                    {label}
                  </span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    {Math.round(val * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.5"
                  step="0.05"
                  value={val}
                  onChange={(e) => setter(parseFloat(e.target.value))}
                  className="w-full accent-[#0A84FF] h-1.5 bg-white/12 rounded-full appearance-none cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Quality Selector */}
          {qualityLevels.length > 1 && (
            <div className="flex flex-col gap-1.5 text-left border-t border-white/10 pt-3">
              <label className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Signal className="h-3 w-3" />
                Stream Quality
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (hlsRef.current) hlsRef.current.currentLevel = -1;
                    setCurrentQuality(-1);
                  }}
                  className={`font-mono text-[11px] py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    currentQuality === -1
                      ? 'bg-[#0A84FF] border-[#0A84FF] text-white font-medium'
                      : 'bg-white/6 border-white/8 text-zinc-300 hover:text-white'
                  }`}
                >
                  Auto
                </button>
                {[...qualityLevels]
                  .sort((a, b) => b.height - a.height)
                  .map((level) => (
                    <button
                      key={level.index}
                      type="button"
                      onClick={() => {
                        if (hlsRef.current) hlsRef.current.currentLevel = level.index;
                        setCurrentQuality(level.index);
                      }}
                      className={`font-mono text-[11px] tabular-nums py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        currentQuality === level.index
                          ? 'bg-[#0A84FF] border-[#0A84FF] text-white font-medium'
                          : 'bg-white/6 border-white/8 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {level.height}p
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Audio Track Selector */}
          {audioTracks.length > 1 && (
            <div className="flex flex-col gap-1.5 text-left border-t border-white/10 pt-3">
              <label className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Languages className="h-3 w-3" />
                Audio Track
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {audioTracks.map((track) => (
                  <button
                    key={track.index}
                    type="button"
                    onClick={() => {
                      if (hlsRef.current) hlsRef.current.audioTrack = track.index;
                      setCurrentAudioTrack(track.index);
                    }}
                    className={`text-[11px] font-medium py-1.5 px-2 rounded-lg border transition-colors cursor-pointer truncate ${
                      currentAudioTrack === track.index
                        ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                        : 'bg-white/6 border-white/8 text-zinc-300 hover:text-white'
                    }`}
                    title={track.lang ? `${track.name} (${track.lang})` : track.name}
                  >
                    {track.lang ? `${track.name} (${track.lang.toUpperCase()})` : track.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subtitle Track Selector */}
          {subtitleTracks.length > 0 && (
            <div className="flex flex-col gap-1.5 text-left border-t border-white/10 pt-3">
              <label className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Captions className="h-3 w-3" />
                Subtitles
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (hlsRef.current) {
                      hlsRef.current.subtitleTrack = -1;
                      hlsRef.current.subtitleDisplay = false;
                    }
                    setCurrentSubtitleTrack(-1);
                  }}
                  className={`text-[11px] font-medium py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    currentSubtitleTrack === -1
                      ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                      : 'bg-white/6 border-white/8 text-zinc-300 hover:text-white'
                  }`}
                >
                  Off
                </button>
                {subtitleTracks.map((track) => (
                  <button
                    key={track.index}
                    type="button"
                    onClick={() => {
                      if (hlsRef.current) {
                        hlsRef.current.subtitleTrack = track.index;
                        hlsRef.current.subtitleDisplay = true;
                      }
                      setCurrentSubtitleTrack(track.index);
                    }}
                    className={`text-[11px] font-medium py-1.5 px-2 rounded-lg border transition-colors cursor-pointer truncate ${
                      currentSubtitleTrack === track.index
                        ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                        : 'bg-white/6 border-white/8 text-zinc-300 hover:text-white'
                    }`}
                    title={track.lang ? `${track.name} (${track.lang})` : track.name}
                  >
                    {track.lang ? `${track.name} (${track.lang.toUpperCase()})` : track.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Floating HUD Bar */}
      {channel && (
        <div
          className={`absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 mac-hud px-3 py-2 sm:px-4 sm:py-2 rounded-xl flex items-center justify-between gap-2.5 sm:gap-4 transition-opacity duration-200 z-10 pointer-events-auto ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="mac-btn-primary text-white p-2 rounded-lg cursor-pointer"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => loadStream(channel.url)}
              className="mac-control text-zinc-200 hover:text-white p-2 rounded-lg cursor-pointer"
              title="Reload Stream"
              aria-label="Reload Stream"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 mac-recess px-2.5 py-1.5 rounded-lg">
            <button
              type="button"
              onClick={toggleMute}
              className="text-zinc-200 hover:text-white transition-colors cursor-pointer"
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Volume"
              className="hidden sm:block w-18 sm:w-22 accent-[#0A84FF] h-1 bg-white/15 rounded-full appearance-none cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className={`border p-2 rounded-lg transition-colors cursor-pointer ${
                isSettingsOpen
                  ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                  : 'mac-control text-zinc-200 hover:text-white'
              }`}
              title="Monitor Calibration & Tracks"
              aria-label="Monitor Calibration & Tracks"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePip}
              className="mac-control text-zinc-200 hover:text-white p-2 rounded-lg cursor-pointer"
              title="Browser Picture-in-Picture"
              aria-label="Browser Picture-in-Picture"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMiniPlayer(!isMiniPlayer)}
              className={`border p-2 rounded-lg transition-colors cursor-pointer ${
                isMiniPlayer
                  ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                  : 'mac-control text-zinc-200 hover:text-white'
              }`}
              title={isMiniPlayer ? 'Restore Viewport' : 'Floating Mini Player'}
              aria-label={isMiniPlayer ? 'Restore Viewport' : 'Floating Mini Player'}
            >
              {isMiniPlayer ? (
                <Maximize2 className="h-4 w-4" />
              ) : (
                <Minimize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="mac-control text-zinc-200 hover:text-white p-2 rounded-lg cursor-pointer"
              title="Fullscreen (F)"
              aria-label="Fullscreen"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Standby Screen */}
      {!channel && (
        <div className="absolute inset-0 text-center p-6 flex flex-col items-center justify-center max-w-md mx-auto z-10">
          <div className="w-12 h-12 rounded-xl mac-control flex items-center justify-center mb-4">
            <Radio className="w-5 h-5 text-[#0A84FF]" />
          </div>
          <h2 className="text-base font-semibold text-white">Ready to Stream</h2>
          <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed">
            Playlist loaded. Choose a channel from the sidebar to begin playback.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5 w-full border-t border-white/10 pt-5 select-none">
            {[
              ['SPACE', 'Play / Pause'],
              ['F', 'Fullscreen'],
              ['M', 'Mute'],
            ].map(([key, label]) => (
              <div key={key} className="flex flex-col items-center gap-1.5">
                <span className="mac-control px-2.5 py-1 rounded-md text-[11px] font-mono text-zinc-200">
                  {key}
                </span>
                <span className="text-[11px] text-zinc-500">{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
