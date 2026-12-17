import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  Film,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AudioTrack, BootstrapPayload, MediaAsset } from '../types/pilot.ts';
import { PlatformIcon, SafeImage } from '../components/PlatformBadge.tsx';

interface VideoStudioPageProps {
  data: BootstrapPayload;
  onGenerateVideoScript: (payload: {
    topic: string;
    template: string;
    slideCount: number;
    aspectRatio: string;
  }) => Promise<{
    hook: string;
    voiceoverScript: string;
    slideOverlays: string[];
    subtitles: string[];
    caption: string;
    hashtags: string[];
  }>;
  onToggleSaveAudio: (id: number, isSaved: boolean) => Promise<void>;
  onSaveMediaAsset: (payload: {
    title: string;
    type: 'video' | 'image';
    aspectRatio: string;
    mimeType: string;
    url: string;
    tags: string;
    width: number;
    height: number;
    durationSec: number;
  }) => Promise<MediaAsset>;
}

const VIDEO_TEMPLATES = [
  'Product promotion',
  'Business advertisement',
  'Photo slideshow',
  'Travel video',
  'Motivational video',
  'Educational video',
  'Before-and-after',
  'Promotional reels',
  'Festival greetings',
  'News and informational videos',
];

const ASPECT_MAP: Record<string, { label: string; w: number; h: number }> = {
  '9:16': { label: 'Vertical 9:16 (IG Reels / Shorts)', w: 540, h: 960 },
  '1:1': { label: 'Square 1:1 (Feed Video)', w: 720, h: 720 },
  '16:9': { label: 'Landscape 16:9 (LinkedIn / X)', w: 960, h: 540 },
};

export function VideoStudioPage({
  data,
  onGenerateVideoScript,
  onToggleSaveAudio,
  onSaveMediaAsset,
}: VideoStudioPageProps) {
  const [activeTab, setActiveTab] = useState<'studio' | 'audio'>('studio');

  // Slides & Video Studio state
  const [slides, setSlides] = useState<string[]>(() =>
    data.mediaAssets.slice(0, 3).map((m) => m.url),
  );
  const [topic, setTopic] = useState('Weekend Wood-Fired Pizza & Craft Roast Combo');
  const [template, setTemplate] = useState('Promotional reels');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [transitionStyle, setTransitionStyle] = useState<'crossfade' | 'pan_zoom'>('pan_zoom');
  const [secPerSlide, setSecPerSlide] = useState(3);
  const [showLogo, setShowLogo] = useState(true);

  const [hookText, setHookText] = useState('Wait until you see this crust...');
  const [voiceoverScript, setVoiceoverScript] = useState(
    'Fresh out of the wood-fired oven every weekend. Order one sourdough pie and enjoy a second classic on us.',
  );
  const [slideOverlays, setSlideOverlays] = useState<string[]>([
    '72-Hour Cold Fermented',
    'Paired with Single-Origin Roast',
    'Order Now · Link in Bio',
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Playback & Export state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<HTMLImageElement[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  // Audio Discovery state
  const [audioPlatform, setAudioPlatform] = useState('all');
  const [audioRegion, setAudioRegion] = useState('all');
  const [audioGenre, setAudioGenre] = useState('all');
  const [playingAudioId, setPlayingAudioId] = useState<number | null>(null);

  const totalDurationSec = Math.max(3, slides.length * secPerSlide);

  // Preload slide images for crisp 30fps canvas rendering
  useEffect(() => {
    let active = true;
    Promise.all(
      slides.map(
        (src) =>
          new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(img);
            img.src = src;
          }),
      ),
    ).then((imgs) => {
      if (active) loadedImagesRef.current = imgs;
    });
    return () => {
      active = false;
    };
  }, [slides]);

  const drawFrameAt = (elapsedSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spec = ASPECT_MAP[aspectRatio] ?? ASPECT_MAP['9:16'];
    if (canvas.width !== spec.w || canvas.height !== spec.h) {
      canvas.width = spec.w;
      canvas.height = spec.h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#182638';
    ctx.fillRect(0, 0, spec.w, spec.h);

    const imgs = loadedImagesRef.current;
    if (imgs.length > 0) {
      const idx = Math.min(imgs.length - 1, Math.floor(elapsedSec / secPerSlide));
      const nextIdx = (idx + 1) % imgs.length;
      const localT = (elapsedSec % secPerSlide) / secPerSlide;

      const drawZoomImg = (img: HTMLImageElement, alpha: number, zoomBoost: number) => {
        if (!img.complete || img.naturalWidth === 0) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        const baseScale = Math.max(spec.w / img.naturalWidth, spec.h / img.naturalHeight);
        const scale = baseScale * (transitionStyle === 'pan_zoom' ? 1 + zoomBoost * 0.1 : 1);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const panX = transitionStyle === 'pan_zoom' ? -zoomBoost * 18 : 0;
        ctx.drawImage(img, (spec.w - dw) / 2 + panX, (spec.h - dh) / 2, dw, dh);
        ctx.restore();
      };

      const fadeWindow = localT > 0.8 ? (localT - 0.8) / 0.2 : 0;
      drawZoomImg(imgs[idx], 1 - fadeWindow, localT);
      if (fadeWindow > 0 && imgs[nextIdx]) {
        drawZoomImg(imgs[nextIdx], fadeWindow, 0);
      }

      // Scrim for text contrast
      const scrim = ctx.createLinearGradient(0, spec.h * 0.55, 0, spec.h);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, 'rgba(15,23,42,0.85)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, spec.w, spec.h);

      // Brand watermark
      if (showLogo) {
        ctx.fillStyle = 'rgba(24,38,56,0.82)';
        ctx.beginPath();
        ctx.roundRect(24, 24, 190, 36, 8);
        ctx.fill();
        ctx.fillStyle = '#18A66A';
        ctx.beginPath();
        ctx.arc(44, 42, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(data.workspace.brandName.slice(0, 18), 58, 47);
      }

      // Hook in first 2 seconds, otherwise slide overlay + subtitle
      const activeText =
        elapsedSec < 2.2
          ? hookText
          : slideOverlays[idx] || template;

      ctx.fillStyle = '#18A66A';
      ctx.beginPath();
      ctx.roundRect(24, spec.h - 120, Math.min(spec.w - 48, 420), 44, 10);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(activeText.slice(0, 34), 38, spec.h - 92);

      ctx.fillStyle = '#EAF7F0';
      ctx.font = '500 13px "DM Sans", sans-serif';
      ctx.fillText(voiceoverScript.slice(0, 56), 24, spec.h - 46);
    }
  };

  useEffect(() => {
    drawFrameAt(progress * totalDurationSec);
  });

  useEffect(() => {
    if (!isPlaying) return;
    let start = performance.now() - progress * totalDurationSec * 1000;
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = ((now - start) / 1000) % totalDurationSec;
      setProgress(elapsed / totalDurationSec);
      drawFrameAt(elapsed);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, totalDurationSec, aspectRatio, transitionStyle, hookText, voiceoverScript, slideOverlays]);

  const handleGeneratePack = async () => {
    setAiError('');
    setAiLoading(true);
    try {
      const pack = await onGenerateVideoScript({
        topic,
        template,
        slideCount: Math.max(1, slides.length),
        aspectRatio,
      });
      setHookText(pack.hook);
      setVoiceoverScript(pack.voiceoverScript);
      setSlideOverlays(pack.slideOverlays);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate video script.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleUploadSlide = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url) setSlides((prev) => [...prev, url]);
    };
    reader.readAsDataURL(file);
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setAiError('Video recording is not supported in this browser.');
      return;
    }
    setIsPlaying(false);
    setIsExporting(true);
    setAiError('');
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });
      recorder.start();

      const steps = totalDurationSec * 20;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * totalDurationSec;
        drawFrameAt(t);
        setProgress(t / totalDurationSec);
        await new Promise((r) => setTimeout(r, 50));
      }
      recorder.stop();
      const blob = await done;
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) || 'reel'}.webm`;
      a.click();

      const thumbDataUrl = canvas.toDataURL('image/png');
      const spec = ASPECT_MAP[aspectRatio] ?? ASPECT_MAP['9:16'];
      await onSaveMediaAsset({
        title: `${topic.slice(0, 40)} (Video Reel)`,
        type: 'video',
        aspectRatio,
        mimeType: 'video/webm',
        url: thumbDataUrl,
        tags: `video,${template.toLowerCase()}`,
        width: spec.w,
        height: spec.h,
        durationSec: totalDurationSec,
      });
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const previewVoiceover = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(voiceoverScript);
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    }
  };

  const previewAudioBeat = (track: AudioTrack) => {
    if (playingAudioId === track.id) {
      setPlayingAudioId(null);
      return;
    }
    setPlayingAudioId(track.id);
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(track.bpm > 115 ? 329.63 : 261.63, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
      setTimeout(() => setPlayingAudioId(null), 1250);
    } catch {
      setPlayingAudioId(null);
    }
  };

  const filteredAudio = data.audioTracks.filter((t) => {
    if (audioPlatform !== 'all' && t.platform !== audioPlatform) return false;
    if (audioRegion !== 'all' && t.region !== audioRegion) return false;
    if (audioGenre !== 'all' && t.genre !== audioGenre) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header & Mode Switch */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#19242D]">AI Video Studio & Audio Discovery</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Turn photos into animated Reels & product videos with AI hooks, voiceover scripts, and licensed audio.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] border border-[#E5EBE7] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              activeTab === 'studio'
                ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                : 'text-[#64748B] hover:text-[#19242D]'
            }`}
          >
            Photo-to-Video Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              activeTab === 'audio'
                ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                : 'text-[#64748B] hover:text-[#19242D]'
            }`}
          >
            Licensed Audio Explorer ({data.audioTracks.length})
          </button>
        </div>
      </div>

      {activeTab === 'studio' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Controls */}
          <div className="xl:col-span-7 bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[#18A66A]" />
                <h3 className="text-sm font-semibold text-[#19242D]">1. Photos & Video Configuration</h3>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7] cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#18A66A]" />
                <span>Add Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadSlide(f);
                  }}
                />
              </label>
            </div>

            {/* Selected Slides Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {slides.map((src, i) => (
                <div
                  key={i}
                  className="relative w-20 h-20 rounded-lg overflow-hidden border border-[#E5EBE7] shrink-0"
                >
                  <SafeImage src={src} alt={`Slide ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setSlides((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center"
                    title="Remove slide"
                  >
                    ×
                  </button>
                </div>
              ))}
              {data.mediaAssets
                .filter((a) => a.type === 'image' && !slides.includes(a.url))
                .slice(0, 3)
                .map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSlides((prev) => [...prev, asset.url])}
                    className="w-20 h-20 rounded-lg border border-dashed border-[#CBD5E1] flex flex-col items-center justify-center text-[11px] text-[#64748B] hover:border-[#18A66A] shrink-0"
                  >
                    <Plus className="w-4 h-4 mb-0.5" />
                    <span>Add Asset</span>
                  </button>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">Video Template</label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {VIDEO_TEMPLATES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">Format</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {Object.entries(ASPECT_MAP).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">Motion & Transitions</label>
                <select
                  value={transitionStyle}
                  onChange={(e) => setTransitionStyle(e.target.value as 'crossfade' | 'pan_zoom')}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="pan_zoom">Ken Burns Pan & Zoom</option>
                  <option value="crossfade">Smooth Crossfade</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5EBE7] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#19242D]">2. AI Hook, Subtitles & Voiceover</span>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGeneratePack}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiLoading ? 'Generating...' : 'Generate AI Script'}</span>
                </button>
              </div>

              {aiError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Video subject or offer..."
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#19242D] mb-1">
                    Opening Hook (0–2s)
                  </label>
                  <input
                    type="text"
                    value={hookText}
                    onChange={(e) => setHookText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#19242D] mb-1">
                    Seconds Per Photo ({secPerSlide}s)
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={6}
                    value={secPerSlide}
                    onChange={(e) => setSecPerSlide(Number(e.target.value))}
                    className="w-full accent-[#18A66A]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#19242D]">Voiceover & Subtitle Script</label>
                  <button
                    type="button"
                    onClick={previewVoiceover}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#18A66A] hover:underline"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Preview Voiceover</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={voiceoverScript}
                  onChange={(e) => setVoiceoverScript(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#19242D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLogo}
                  onChange={(e) => setShowLogo(e.target.checked)}
                  className="accent-[#18A66A]"
                />
                <span>Include brand logo watermark ({data.workspace.brandName})</span>
              </label>
            </div>
          </div>

          {/* Right Preview & Export */}
          <div className="xl:col-span-5 bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-col items-center justify-between space-y-4">
            <div className="w-full flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#19242D]">Video Preview ({aspectRatio})</h3>
              <span className="text-xs font-mono-num text-[#64748B]">{totalDurationSec}s total</span>
            </div>

            <div className="w-full flex justify-center bg-[#F6F8F7] border border-[#E5EBE7] rounded-xl p-3">
              <canvas
                ref={canvasRef}
                className="max-h-[420px] max-w-full rounded-lg object-contain bg-[#182638]"
              />
            </div>

            <div className="w-full space-y-3">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={progress}
                onChange={(e) => {
                  setIsPlaying(false);
                  setProgress(Number(e.target.value));
                }}
                className="w-full accent-[#18A66A]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play Preview'}</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting || slides.length === 0}
                  onClick={handleExportVideo}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? 'Rendering WebM...' : 'Export & Download Video'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#18A66A]" />
                <h3 className="text-base font-semibold text-[#19242D]">
                  Licensed Audio & Sound Discovery
                </h3>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                Cleared commercial tracks only. Copyrighted audio is never attached automatically; add native platform audio in-app where required.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={audioPlatform}
                onChange={(e) => setAudioPlatform(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="all">All Platforms</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="linkedin">LinkedIn</option>
              </select>
              <select
                value={audioRegion}
                onChange={(e) => setAudioRegion(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="all">All Regions</option>
                <option value="India">India</option>
                <option value="Global">Global</option>
              </select>
              <select
                value={audioGenre}
                onChange={(e) => setAudioGenre(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="all">All Genres</option>
                {[...new Set(data.audioTracks.map((t) => t.genre))].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-[#E5EBE7]">
            {filteredAudio.map((track) => (
              <div key={track.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => previewAudioBeat(track)}
                    className="w-9 h-9 rounded-full bg-[#EAF7F0] text-[#18A66A] flex items-center justify-center shrink-0 hover:bg-[#18A66A] hover:text-white transition-colors"
                    title="Preview audio tone"
                  >
                    {playingAudioId === track.id ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={track.platform} size={13} />
                      <p className="text-sm font-semibold text-[#19242D] truncate">{track.title}</p>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {track.artist} · {track.genre} · {track.mood} · {track.bpm} BPM · {track.durationSec}s
                    </p>
                    <p className="text-[11px] text-[#18A66A] mt-0.5">
                      {track.licenseType} — {track.usageNotes}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-xs font-mono-num font-semibold text-[#19242D]">
                      Score {track.popularityScore}/100
                    </p>
                    <p className="text-[11px] text-[#64748B]">{track.region}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSaveAudio(track.id, !track.isSaved)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      track.isSaved
                        ? 'bg-[#EAF7F0] border-[#18A66A] text-[#18A66A]'
                        : 'border-[#E5EBE7] text-[#64748B] hover:text-[#19242D]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{track.isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
