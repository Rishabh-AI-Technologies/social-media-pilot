import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  PenSquare,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import type { BootstrapPayload } from '../types/pilot.ts';
import { formatNumber, PlatformIcon } from '../components/PlatformBadge.tsx';

interface GrowthTrendsPageProps {
  data: BootstrapPayload;
  onRefreshGrowth: () => Promise<void>;
  onUpdateRecommendation: (id: number, status: 'applied' | 'dismissed') => Promise<void>;
  onSearchTrends: (payload: { niche: string; region: string; platform: string }) => Promise<void>;
  onToggleSaveTrend: (id: number, isSaved: boolean) => Promise<void>;
  onUseTrendInStudio: (topic: string) => void;
}

const COMMUNITY_CREATORS = [
  {
    name: 'Chef Riya Kulkarni',
    handle: '@riyacooks_in',
    platform: 'instagram',
    niche: 'Artisan Baking & Sourdough',
    url: 'https://instagram.com',
  },
  {
    name: 'Mumbai Food Dispatch',
    handle: '@mumbaifooddispatch',
    platform: 'instagram',
    niche: 'Local Dining Discovery',
    url: 'https://instagram.com',
  },
  {
    name: 'Hospitality Founders India',
    handle: 'hospitality-founders-in',
    platform: 'linkedin',
    niche: 'F&B Operations & Growth',
    url: 'https://linkedin.com',
  },
];

export function GrowthTrendsPage({
  data,
  onRefreshGrowth,
  onUpdateRecommendation,
  onSearchTrends,
  onToggleSaveTrend,
  onUseTrendInStudio,
}: GrowthTrendsPageProps) {
  const [niche, setNiche] = useState(data.workspace.brandName);
  const [region, setRegion] = useState('India');
  const [platform, setPlatform] = useState('instagram');
  const [trendLoading, setTrendLoading] = useState(false);
  const [growthLoading, setGrowthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const followerTrend = useMemo(() => {
    const byDate = new Map<string, { date: string; newFollowers: number; visits: number }>();
    for (const s of data.analyticsSnapshots) {
      const cur = byDate.get(s.date) ?? { date: s.date, newFollowers: 0, visits: 0 };
      cur.newFollowers += s.newFollowers;
      cur.visits += s.profileVisits;
      byDate.set(s.date, cur);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [data.analyticsSnapshots]);

  const handleRefreshGrowth = async () => {
    setGrowthLoading(true);
    setErrorMsg('');
    try {
      await onRefreshGrowth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Growth Intelligence refresh failed.');
    } finally {
      setGrowthLoading(false);
    }
  };

  const handleTrendSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrendLoading(true);
    setErrorMsg('');
    try {
      await onSearchTrends({ niche, region, platform });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Trend search failed.');
    } finally {
      setTrendLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* AI Growth Intelligence Engine */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#18A66A]" />
              <h2 className="text-lg font-semibold text-[#19242D]">Growth Intelligence Engine</h2>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Actionable recommendations grounded in your historical account metrics, content mix, and competitor watchlist.
            </p>
          </div>
          <button
            type="button"
            disabled={growthLoading}
            onClick={handleRefreshGrowth}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${growthLoading ? 'animate-spin' : ''}`} />
            <span>{growthLoading ? 'Analyzing Account Data...' : 'Run Daily AI Analysis'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.growthRecommendations.map((rec) => (
            <div
              key={rec.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                rec.status === 'applied'
                  ? 'bg-[#EAF7F0]/40 border-[#BCE3CD]'
                  : 'bg-[#F6F8F7]/60 border-[#E5EBE7]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="capitalize font-semibold text-[#19242D]">{rec.platform}</span>
                  <span>{rec.category}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#19242D] leading-snug">
                  {rec.actionTitle}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  <strong className="text-[#19242D]">Why:</strong> {rec.whyRecommended}
                </p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  <strong className="text-[#19242D]">Objective:</strong> {rec.expectedObjective}
                </p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  <strong className="text-[#19242D]">Measure:</strong> {rec.successMetric}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E5EBE7] text-xs">
                {rec.status === 'active' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateRecommendation(rec.id, 'applied')}
                      className="inline-flex items-center gap-1 font-medium text-[#18A66A] hover:underline"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Applied</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRecommendation(rec.id, 'dismissed')}
                      className="text-[#64748B] hover:text-[#19242D]"
                    >
                      Dismiss
                    </button>
                  </>
                ) : (
                  <span className="text-[#18A66A] font-medium capitalize">{rec.status}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Trend & Hashtag Explorer */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#19242D]">Trend & Hashtag Explorer</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Discover rising niche keywords and balanced hashtag clusters without spam or viral guarantees.
            </p>
          </div>

          <form onSubmit={handleTrendSearch} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Niche or industry..."
              className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg"
            />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
            >
              <option value="India">India</option>
              <option value="Global">Global</option>
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
            </select>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
            >
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="linkedin">LinkedIn</option>
              <option value="x">X (Twitter)</option>
            </select>
            <button
              type="submit"
              disabled={trendLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#182638] text-white text-xs font-medium hover:bg-[#233752] disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{trendLoading ? 'Researching...' : 'Discover Trends'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.trends.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-xl border border-[#E5EBE7] bg-white space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={t.platform} size={14} />
                  <h4 className="text-sm font-semibold text-[#19242D]">{t.topic}</h4>
                </div>
                <span className="text-[11px] text-[#18A66A] font-medium whitespace-nowrap">
                  {t.freshness}
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                {t.category} · {t.region} · Source: {t.sourceLabel}
              </p>
              <p className="text-xs text-[#19242D]">
                <strong className="text-[#64748B]">Rising Keywords:</strong> {t.risingKeywords}
              </p>
              <p className="text-xs font-mono-num text-[#18A66A]">{t.hashtags}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#E5EBE7] text-xs">
                <button
                  type="button"
                  onClick={() => onToggleSaveTrend(t.id, !t.isSaved)}
                  className={`inline-flex items-center gap-1 font-medium ${
                    t.isSaved ? 'text-[#18A66A]' : 'text-[#64748B]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{t.isSaved ? 'Saved' : 'Save Trend'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseTrendInStudio(`${t.topic} — ${t.risingKeywords}`)}
                  className="inline-flex items-center gap-1 font-medium text-[#19242D] hover:text-[#18A66A]"
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  <span>Draft Post</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Follower Growth & Manual Community Engagement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5EBE7] rounded-xl p-5">
          <h3 className="text-base font-semibold text-[#19242D]">New Followers & Profile Visits</h3>
          <p className="text-xs text-[#64748B] mb-4">
            Daily follower acquisition and profile conversion flow
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={followerTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="newFollowers"
                  name="New Followers"
                  stroke="#18A66A"
                  fill="#EAF7F0"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name="Profile Visits"
                  stroke="#182638"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#18A66A]" />
            <h3 className="text-base font-semibold text-[#19242D]">Manual Community Discovery</h3>
          </div>
          <p className="text-xs text-[#64748B]">
            Genuine relationship building without automated follow/unfollow bots. Open public profiles directly to engage authentically.
          </p>

          <div className="divide-y divide-[#E5EBE7]">
            {COMMUNITY_CREATORS.map((creator, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlatformIcon platform={creator.platform} size={14} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#19242D] truncate">{creator.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {creator.handle} · {creator.niche}
                    </p>
                  </div>
                </div>
                <a
                  href={creator.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#18A66A] hover:bg-[#EAF7F0] shrink-0"
                >
                  <span>Visit</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5EBE7] text-xs text-[#64748B]">
            Total Workspace Audience:{' '}
            <strong className="text-[#19242D] font-mono-num">
              {formatNumber(data.accounts.reduce((s, a) => s + a.followersCount, 0))}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
