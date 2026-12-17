import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Layers,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import type { BootstrapPayload, MediaAsset } from '../types/pilot.ts';
import type { SocialPlatform } from '../services/platforms/capabilities.ts';
import { PlatformIcon, SafeImage } from '../components/PlatformBadge.tsx';

interface ContentStudioPageProps {
  data: BootstrapPayload;
  initialTopic?: string;
  onGenerateAI: (payload: {
    topic: string;
    contentType: string;
    tone: string;
    language: string;
    actionMode?: 'generate' | 'shorten' | 'expand' | 'grammar' | 'rephrase';
    existingText?: string;
  }) => Promise<{
    variations: Array<{
      style: string;
      caption: string;
      cta: string;
      hashtags: string[];
      emojis: string[];
    }>;
    platformVariants: Record<SocialPlatform, string>;
    originalityNotes: string;
    calendarSuggestion: string;
  }>;
  onSavePost: (payload: {
    title: string;
    topic: string;
    contentType: string;
    tone: string;
    language: string;
    caption: string;
    hashtags: string;
    cta: string;
    mediaAssetId?: number | null;
    mediaUrl?: string;
    status: 'draft' | 'approved' | 'scheduled' | 'published';
    scheduledAt?: string;
    targetAccountIds: number[];
    variantCaptions: Record<string, string>;
  }) => Promise<void>;
  onSaveMediaAsset: (payload: {
    title: string;
    type: 'image' | 'template';
    aspectRatio: string;
    mimeType: string;
    url: string;
    tags: string;
    width: number;
    height: number;
  }) => Promise<MediaAsset>;
  onDeleteMediaAsset: (id: number) => Promise<void>;
}

const CONTENT_TYPES = [
  'Promotional',
  'Educational',
  'Informative',
  'Motivational',
  'Story Ideas',
  'Carousel Post',
  'Product Advertisement',
  'Marketing Campaign',
  'Festival & Seasonal',
];

const TONES = ['Engaging', 'Professional', 'Warm & Friendly', 'Bold & Direct', 'Storytelling'];
const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Spanish', 'French'];

const ASPECT_PRESETS: Record<string, { label: string; w: number; h: number }> = {
  '1:1': { label: 'Square 1:1 (IG / LI / FB)', w: 720, h: 720 },
  '4:5': { label: 'Portrait 4:5 (IG Feed)', w: 720, h: 900 },
  '9:16': { label: 'Vertical 9:16 (Stories / Reels)', w: 540, h: 960 },
  '16:9': { label: 'Landscape 16:9 (X / LinkedIn)', w: 960, h: 540 },
};

export function ContentStudioPage({
  data,
  initialTopic = '',
  onGenerateAI,
  onSavePost,
  onSaveMediaAsset,
  onDeleteMediaAsset,
}: ContentStudioPageProps) {
  const [studioTab, setStudioTab] = useState<'composer' | 'image_studio' | 'library'>('composer');

  // Composer state
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>(() =>
    data.accounts.filter((a) => a.status === 'connected').map((a) => a.id),
  );
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState(initialTopic);
  const [contentType, setContentType] = useState('Promotional');
  const [tone, setTone] = useState('Engaging');
  const [language, setLanguage] = useState(data.workspace.defaultLanguage || 'English');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [cta, setCta] = useState('');
  const [selectedMediaId, setSelectedMediaId] = useState<number | null>(data.mediaAssets[0]?.id ?? null);
  const [selectedMediaUrl, setSelectedMediaUrl] = useState<string>(data.mediaAssets[0]?.url ?? '');
  const [scheduledAt, setScheduledAt] = useState('');
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);

  // AI Pilot output state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [variations, setVariations] = useState<
    Array<{ style: string; caption: string; cta: string; hashtags: string[]; emojis: string[] }>
  >([]);
  const [variantCaptions, setVariantCaptions] = useState<Record<SocialPlatform, string>>({
    instagram: '',
    facebook: '',
    whatsapp: '',
    linkedin: '',
    x: '',
  });
  const [originalityNotes, setOriginalityNotes] = useState('');
  const [calendarSuggestion, setCalendarSuggestion] = useState('');
  const [previewPlatform, setPreviewPlatform] = useState<SocialPlatform>('instagram');
  const [savingPost, setSavingPost] = useState(false);

  // Image Studio Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgSourceUrl, setImgSourceUrl] = useState<string>(data.mediaAssets[0]?.url ?? '');
  const [imgAspect, setImgAspect] = useState<string>('1:1');
  const [imgHeadline, setImgHeadline] = useState('Weekend Sourdough Special');
  const [imgSubline, setImgSubline] = useState('Buy 1 Get 1 · Fri–Sun');
  const [imgBgMode, setImgBgMode] = useState<'photo' | 'remove_bg_dark' | 'remove_bg_green'>('photo');
  const [imgTitleSave, setImgTitleSave] = useState('Promotional Brand Banner');

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const toggleAccount = (id: number) => {
    setSelectedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const runAI = async (mode: 'generate' | 'shorten' | 'expand' | 'grammar' | 'rephrase') => {
    setAiError('');
    setAiLoading(true);
    try {
      const res = await onGenerateAI({
        topic: topic || title || `${data.workspace.brandName} update`,
        contentType,
        tone,
        language,
        actionMode: mode,
        existingText: mode === 'generate' ? undefined : caption,
      });
      setVariations(res.variations || []);
      setVariantCaptions(res.platformVariants);
      setOriginalityNotes(res.originalityNotes || '');
      setCalendarSuggestion(res.calendarSuggestion || '');
      if (res.variations?.[0]) {
        const first = res.variations[0];
        setCaption(first.caption);
        setHashtags(first.hashtags.join(' '));
        setCta(first.cta);
        if (!title.trim()) {
          setTitle((topic || `${contentType} Campaign`).slice(0, 60));
        }
      }
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleUploadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const saved = await onSaveMediaAsset({
        title: file.name.replace(/\.[^.]+$/, ''),
        type: 'image',
        aspectRatio: '1:1',
        mimeType: file.type || 'image/png',
        url: dataUrl,
        tags: 'uploaded',
        width: 1080,
        height: 1080,
      });
      setSelectedMediaId(saved.id);
      setSelectedMediaUrl(saved.url);
      setImgSourceUrl(saved.url);
    };
    reader.readAsDataURL(file);
  };

  // Render Image Studio Canvas whenever controls change
  useEffect(() => {
    if (studioTab !== 'image_studio') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const preset = ASPECT_PRESETS[imgAspect] ?? ASPECT_PRESETS['1:1'];
    canvas.width = preset.w;
    canvas.height = preset.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawOverlay = () => {
      const grad = ctx.createLinearGradient(0, preset.h * 0.45, 0, preset.h);
      grad.addColorStop(0, 'rgba(24, 38, 56, 0.05)');
      grad.addColorStop(1, 'rgba(24, 38, 56, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, preset.w, preset.h);

      // Brand wordmark
      ctx.fillStyle = '#18A66A';
      ctx.fillRect(36, 36, 10, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(data.workspace.brandName, 56, 57);

      // Headline & Subline
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(imgHeadline.slice(0, 34), 36, preset.h - 92);
      ctx.fillStyle = '#EAF7F0';
      ctx.font = '500 22px "DM Sans", sans-serif';
      ctx.fillText(imgSubline.slice(0, 48), 36, preset.h - 50);
    };

    if (imgBgMode === 'remove_bg_dark') {
      ctx.fillStyle = '#182638';
      ctx.fillRect(0, 0, preset.w, preset.h);
    } else if (imgBgMode === 'remove_bg_green') {
      ctx.fillStyle = '#EAF7F0';
      ctx.fillRect(0, 0, preset.w, preset.h);
    }

    if (imgSourceUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (imgBgMode === 'photo') {
          const scale = Math.max(preset.w / img.width, preset.h / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (preset.w - dw) / 2, (preset.h - dh) / 2, dw, dh);
        } else {
          // Framed cutout look on replaced solid backdrop
          const pad = 70;
          const availW = preset.w - pad * 2;
          const availH = preset.h - pad * 2.6;
          const scale = Math.min(availW / img.width, availH / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect((preset.w - dw) / 2, pad + 20, dw, dh, 20);
          ctx.clip();
          ctx.drawImage(img, (preset.w - dw) / 2, pad + 20, dw, dh);
          ctx.restore();
        }
        drawOverlay();
      };
      img.onerror = () => {
        ctx.fillStyle = '#182638';
        ctx.fillRect(0, 0, preset.w, preset.h);
        drawOverlay();
      };
      img.src = imgSourceUrl;
    } else {
      ctx.fillStyle = '#182638';
      ctx.fillRect(0, 0, preset.w, preset.h);
      drawOverlay();
    }
  }, [studioTab, imgSourceUrl, imgAspect, imgHeadline, imgSubline, imgBgMode, data.workspace.brandName]);

  const exportCanvasToLibrary = async (downloadToo: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const preset = ASPECT_PRESETS[imgAspect] ?? ASPECT_PRESETS['1:1'];
    const saved = await onSaveMediaAsset({
      title: imgTitleSave.trim() || imgHeadline || 'Brand Banner',
      type: 'template',
      aspectRatio: imgAspect,
      mimeType: 'image/png',
      url: dataUrl,
      tags: 'image-studio,template',
      width: preset.w,
      height: preset.h,
    });
    setSelectedMediaId(saved.id);
    setSelectedMediaUrl(saved.url);
    if (downloadToo) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${(imgTitleSave || 'banner').toLowerCase().replace(/\s+/g, '-')}.png`;
      a.click();
    }
  };

  const handleSave = async (status: 'draft' | 'approved' | 'scheduled' | 'published') => {
    if (status === 'published' && !approvalConfirmed && !data.workspace.autoPublishConsent) {
      setAiError('Please check the explicit publishing approval confirmation box before publishing.');
      return;
    }
    setAiError('');
    setSavingPost(true);
    try {
      await onSavePost({
        title: title.trim() || topic.trim() || 'Untitled Post',
        topic: topic.trim(),
        contentType,
        tone,
        language,
        caption,
        hashtags,
        cta,
        mediaAssetId: selectedMediaId,
        mediaUrl: selectedMediaUrl,
        status,
        scheduledAt: status === 'scheduled' ? scheduledAt || new Date(Date.now() + 86400000).toISOString() : undefined,
        targetAccountIds: selectedAccountIds,
        variantCaptions,
      });
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to save post.');
    } finally {
      setSavingPost(false);
    }
  };

  const activePreviewCaption = variantCaptions[previewPlatform] || caption;
  const previewMaxLen = data.capabilities[previewPlatform]?.maxCaptionLength ?? 2200;

  return (
    <div className="space-y-5">
      {/* Studio Mode Switcher */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#19242D]">Content & Image Studio</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Draft multi-platform posts with Gemini AI, design resized graphics, and save brand templates.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] border border-[#E5EBE7] rounded-lg">
          <button
            type="button"
            onClick={() => setStudioTab('composer')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              studioTab === 'composer'
                ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                : 'text-[#64748B] hover:text-[#19242D]'
            }`}
          >
            AI Post Composer
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('image_studio')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              studioTab === 'image_studio'
                ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                : 'text-[#64748B] hover:text-[#19242D]'
            }`}
          >
            Image & Banner Studio
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('library')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              studioTab === 'library'
                ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                : 'text-[#64748B] hover:text-[#19242D]'
            }`}
          >
            Asset Library ({data.mediaAssets.length})
          </button>
        </div>
      </div>

      {studioTab === 'composer' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Column: Account Selector */}
          <div className="xl:col-span-3 bg-white border border-[#E5EBE7] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#19242D]">Target Accounts</h3>
              <button
                type="button"
                onClick={() =>
                  setSelectedAccountIds(
                    selectedAccountIds.length === data.accounts.length
                      ? []
                      : data.accounts.map((a) => a.id),
                  )
                }
                className="text-xs font-medium text-[#18A66A] hover:underline"
              >
                {selectedAccountIds.length === data.accounts.length ? 'Clear' : 'Select All'}
              </button>
            </div>
            <div className="space-y-2">
              {data.accounts.map((acc) => {
                const checked = selectedAccountIds.includes(acc.id);
                return (
                  <label
                    key={acc.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      checked ? 'border-[#18A66A] bg-[#EAF7F0]/50' : 'border-[#E5EBE7] hover:bg-[#F6F8F7]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAccount(acc.id)}
                      className="accent-[#18A66A]"
                    />
                    <PlatformIcon platform={acc.platform} size={14} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#19242D] truncate">{acc.displayName}</p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {acc.handle} {acc.status !== 'connected' ? `· ${acc.status}` : ''}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Center Column: Media + AI Pilot + Caption Editor */}
          <div className="xl:col-span-5 space-y-4">
            {/* Media Picker */}
            <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#19242D]">Post Media</h3>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18A66A] cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadImage(f);
                    }}
                  />
                </label>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {data.mediaAssets.slice(0, 6).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      setSelectedMediaId(asset.id);
                      setSelectedMediaUrl(asset.url);
                    }}
                    className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedMediaId === asset.id ? 'border-[#18A66A]' : 'border-[#E5EBE7]'
                    }`}
                  >
                    <SafeImage src={asset.url} alt={asset.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* AI Content Creation Studio Box */}
            <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#18A66A]" />
                  <h3 className="text-sm font-semibold text-[#19242D]">AI Pilot Copywriter</h3>
                </div>
                <span className="text-[11px] text-[#64748B]">Brand: {data.workspace.brandName}</span>
              </div>

              <input
                type="text"
                placeholder="Campaign title (e.g., Weekend Sourdough BOGO)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
              />

              <textarea
                rows={2}
                placeholder="Describe your product, offer, festival greeting, or topic..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
              />

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {CONTENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => runAI('generate')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A66A] hover:bg-[#148E5A] text-white text-xs font-medium disabled:opacity-60"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{aiLoading ? 'Generating...' : 'Generate Variants'}</span>
                </button>
                {(['rephrase', 'shorten', 'expand', 'grammar'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={aiLoading || !caption.trim()}
                    onClick={() => runAI(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7] disabled:opacity-40 capitalize"
                  >
                    {m}
                  </button>
                ))}
              </div>

              {aiError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              {variations.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E5EBE7]">
                  <p className="text-xs font-medium text-[#64748B]">AI Variations (click to apply):</p>
                  <div className="grid grid-cols-1 gap-2">
                    {variations.map((v, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setCaption(v.caption);
                          setHashtags(v.hashtags.join(' '));
                          setCta(v.cta);
                        }}
                        className="text-left p-2.5 rounded-lg bg-[#F6F8F7] hover:bg-[#EAF7F0] border border-[#E5EBE7] transition-colors"
                      >
                        <p className="text-[11px] font-semibold text-[#18A66A]">{v.style}</p>
                        <p className="text-xs text-[#19242D] line-clamp-2 mt-0.5">{v.caption}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">
                  Master Caption
                </label>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write or refine your caption..."
                  className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Hashtags (#ArtisanPizza #Local)"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Call to action (CTA)"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>

              {(originalityNotes || calendarSuggestion) && (
                <div className="p-3 rounded-lg bg-[#F6F8F7] border border-[#E5EBE7] text-xs text-[#64748B] space-y-1">
                  {originalityNotes && <p><strong className="text-[#19242D]">Originality:</strong> {originalityNotes}</p>}
                  {calendarSuggestion && <p><strong className="text-[#19242D]">Best Slot:</strong> {calendarSuggestion}</p>}
                </div>
              )}

              {/* Schedule & Explicit Approval Controls */}
              <div className="pt-3 border-t border-[#E5EBE7] space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#64748B]" />
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                  <span className="text-[11px] text-[#64748B]">{data.workspace.timezone}</span>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#19242D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approvalConfirmed}
                    onChange={(e) => setApprovalConfirmed(e.target.checked)}
                    className="accent-[#18A66A]"
                  />
                  <span>I approve this content for external platform publishing</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingPost || !caption.trim()}
                    onClick={() => handleSave('draft')}
                    className="px-3.5 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7] disabled:opacity-50"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={savingPost || !caption.trim()}
                    onClick={() => handleSave('scheduled')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#182638] text-white text-xs font-medium hover:bg-[#22364F] disabled:opacity-50"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule Post</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingPost || !caption.trim()}
                    onClick={() => handleSave('published')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish Now</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Platform Variant Preview */}
          <div className="xl:col-span-4 bg-white border border-[#E5EBE7] rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#19242D]">Platform Variant Preview</h3>
              <span className="text-xs font-mono-num text-[#64748B]">
                {activePreviewCaption.length}/{previewMaxLen}
              </span>
            </div>

            <div className="flex flex-wrap gap-1 p-1 bg-[#F6F8F7] rounded-lg border border-[#E5EBE7]">
              {(['instagram', 'facebook', 'whatsapp', 'linkedin', 'x'] as SocialPlatform[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreviewPlatform(p)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize ${
                    previewPlatform === p
                      ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {p === 'x' ? 'X' : p}
                </button>
              ))}
            </div>

            {/* Platform Variant Override Editor */}
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1 capitalize">
                Customize {previewPlatform} copy
              </label>
              <textarea
                rows={3}
                value={variantCaptions[previewPlatform] || caption}
                onChange={(e) =>
                  setVariantCaptions((prev) => ({ ...prev, [previewPlatform]: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
            </div>

            {/* Mock Post Card */}
            <div className="border border-[#E5EBE7] rounded-xl overflow-hidden bg-white">
              <div className="p-3 flex items-center gap-2.5 border-b border-[#E5EBE7]">
                <PlatformIcon platform={previewPlatform} size={15} />
                <div>
                  <p className="text-xs font-semibold text-[#19242D]">{data.workspace.brandName}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {previewPlatform === 'whatsapp' ? 'WhatsApp Broadcast Template' : 'Feed Preview'}
                  </p>
                </div>
              </div>
              {selectedMediaUrl && (
                <div className="aspect-4/3 bg-[#F6F8F7] overflow-hidden">
                  <SafeImage
                    src={selectedMediaUrl}
                    alt="Post preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-3.5 space-y-2 text-xs">
                <p className="text-[#19242D] whitespace-pre-wrap leading-relaxed">
                  {activePreviewCaption || 'Your generated or drafted caption will appear here.'}
                </p>
                {cta && <p className="font-medium text-[#18A66A]">{cta}</p>}
                {hashtags && previewPlatform !== 'whatsapp' && (
                  <p className="text-[#64748B]">{hashtags}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {studioTab === 'image_studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#18A66A]" />
              <h3 className="text-base font-semibold text-[#19242D]">AI Image & Brand Template Designer</h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">
                Base Image (from Library or Upload)
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {data.mediaAssets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setImgSourceUrl(a.url)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      imgSourceUrl === a.url ? 'border-[#18A66A]' : 'border-[#E5EBE7]'
                    }`}
                  >
                    <SafeImage src={a.url} alt={a.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">Platform Size</label>
                <select
                  value={imgAspect}
                  onChange={(e) => setImgAspect(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  {Object.entries(ASPECT_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">Background Mode</label>
                <select
                  value={imgBgMode}
                  onChange={(e) =>
                    setImgBgMode(e.target.value as 'photo' | 'remove_bg_dark' | 'remove_bg_green')
                  }
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="photo">Original Photo Full-Bleed</option>
                  <option value="remove_bg_dark">Replace Backdrop (Dark Navy)</option>
                  <option value="remove_bg_green">Replace Backdrop (Soft Green)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">Banner Headline</label>
              <input
                type="text"
                value={imgHeadline}
                onChange={(e) => setImgHeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">Sub-headline / Offer</label>
              <input
                type="text"
                value={imgSubline}
                onChange={(e) => setImgSubline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">Template Name</label>
              <input
                type="text"
                value={imgTitleSave}
                onChange={(e) => setImgTitleSave(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => exportCanvasToLibrary(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Save Template & Use in Post</span>
              </button>
              <button
                type="button"
                onClick={() => exportCanvasToLibrary(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-col items-center justify-center">
            <p className="text-xs text-[#64748B] mb-3">
              Live {imgAspect} Canvas Preview ({ASPECT_PRESETS[imgAspect]?.label})
            </p>
            <div className="max-h-[520px] overflow-hidden rounded-lg border border-[#E5EBE7] bg-[#F6F8F7] flex items-center justify-center">
              <canvas ref={canvasRef} className="max-w-full max-h-[500px] w-auto h-auto object-contain" />
            </div>
          </div>
        </div>
      )}

      {studioTab === 'library' && (
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#18A66A]" />
              <h3 className="text-base font-semibold text-[#19242D]">Workspace Asset Library</h3>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium cursor-pointer hover:bg-[#148E5A]">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Asset</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadImage(f);
                }}
              />
            </label>
          </div>

          {data.mediaAssets.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748B]">
              No assets saved yet. Upload an image or export from Image Studio.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {data.mediaAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="border border-[#E5EBE7] rounded-xl overflow-hidden bg-white flex flex-col"
                >
                  <div className="aspect-square bg-[#F6F8F7] overflow-hidden">
                    <SafeImage
                      src={asset.url}
                      alt={asset.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#19242D] truncate">{asset.title}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {asset.type} · {asset.aspectRatio}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMediaAsset(asset.id)}
                      className="p-1.5 rounded-md text-[#64748B] hover:text-red-600 hover:bg-red-50"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
