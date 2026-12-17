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
import { ArrowUpRight, CheckCircle2, Clock, MessageSquare, Sparkles } from 'lucide-react';
import type { BootstrapPayload, NavSection } from '../types/pilot.ts';
import { formatNumber, PlatformIcon } from '../components/PlatformBadge.tsx';

interface DashboardPageProps {
  data: BootstrapPayload;
  onNavigate: (section: NavSection) => void;
  onApplyRecommendation: (id: number) => void;
}

type DateFilter = 'today' | '7d' | '30d' | '90d' | 'custom';

export function DashboardPage({
  data,
  onNavigate,
  onApplyRecommendation,
}: DashboardPageProps) {
  const [dateFilter, setDateFilter] = useState<DateFilter>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const connectedAccounts = useMemo(
    () => data.accounts.filter((a) => a.status === 'connected'),
    [data.accounts],
  );

  const hasEstimatedData = useMemo(
    () =>
      data.accounts.some((a) => a.isDemoMode) ||
      data.analyticsSnapshots.some((s) => s.isEstimated),
    [data.accounts, data.analyticsSnapshots],
  );

  const filteredSnapshots = useMemo(() => {
    const all = data.analyticsSnapshots;
    if (all.length === 0) return [];
    const dates = [...new Set(all.map((s) => s.date))].sort();
    const latestDate = dates[dates.length - 1];
    if (dateFilter === 'today') {
      return all.filter((s) => s.date === latestDate);
    }
    if (dateFilter === '7d') {
      const allowed = new Set(dates.slice(-7));
      return all.filter((s) => allowed.has(s.date));
    }
    if (dateFilter === 'custom' && customStart && customEnd) {
      return all.filter((s) => s.date >= customStart && s.date <= customEnd);
    }
    return all;
  }, [data.analyticsSnapshots, dateFilter, customStart, customEnd]);

  const kpis = useMemo(() => {
    const totalFollowers = data.accounts.reduce((s, a) => s + a.followersCount, 0);
    const newFollowers = filteredSnapshots.reduce((s, r) => s + r.newFollowers, 0);
    const growthPct = totalFollowers > 0 ? ((newFollowers / totalFollowers) * 100).toFixed(2) : '0.00';
    const impressions = filteredSnapshots.reduce((s, r) => s + r.impressions, 0);
    const reach = filteredSnapshots.reduce((s, r) => s + r.reach, 0);
    const likes = filteredSnapshots.reduce((s, r) => s + r.likes, 0);
    const comments = filteredSnapshots.reduce((s, r) => s + r.comments, 0);
    const shares = filteredSnapshots.reduce((s, r) => s + r.shares, 0);
    const saves = filteredSnapshots.reduce((s, r) => s + r.saves, 0);
    const videoViews = filteredSnapshots.reduce((s, r) => s + r.videoViews, 0);
    const watchTimeMin = filteredSnapshots.reduce((s, r) => s + r.watchTimeMin, 0);
    const engagementRate =
      impressions > 0 ? (((likes + comments + shares + saves) / impressions) * 100).toFixed(2) : '0.00';

    return {
      totalFollowers,
      newFollowers,
      growthPct,
      impressions,
      reach,
      likes,
      comments,
      shares,
      saves,
      videoViews,
      watchTimeMin,
      engagementRate,
    };
  }, [data.accounts, filteredSnapshots]);

  const chartSeries = useMemo(() => {
    const byDate = new Map<string, { date: string; impressions: number; engagement: number }>();
    for (const row of filteredSnapshots) {
      const current = byDate.get(row.date) ?? { date: row.date, impressions: 0, engagement: 0 };
      current.impressions += row.impressions;
      current.engagement += row.likes + row.comments + row.shares + row.saves;
      byDate.set(row.date, current);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredSnapshots]);

  const scheduledPosts = data.posts.filter((p) => p.status === 'scheduled');
  const publishedPosts = data.posts.filter((p) => p.status === 'published');
  const pendingMessages = data.conversations.reduce((s, c) => s + c.unreadCount, 0);
  const activeRecommendations = data.growthRecommendations.filter((r) => r.status === 'active');

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div>
          <h2 className="text-lg font-semibold text-[#19242D]">Command Center</h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            {connectedAccounts.length} of {data.accounts.length} accounts active
            <span className="mx-2" aria-hidden="true">·</span>
            {hasEstimatedData ? 'Demo & estimated baseline metrics labeled' : 'Live connected metrics'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] border border-[#E5EBE7] rounded-lg">
            {(
              [
                ['today', 'Today'],
                ['7d', 'Last 7 Days'],
                ['30d', 'Last 30 Days'],
                ['90d', 'Last 90 Days'],
                ['custom', 'Custom'],
              ] as Array<[DateFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDateFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  dateFilter === key
                    ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                    : 'text-[#64748B] hover:text-[#19242D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {dateFilter === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 border border-[#E5EBE7] rounded-lg bg-white"
              />
              <span className="text-[#64748B]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 border border-[#E5EBE7] rounded-lg bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Total Followers</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono-num text-[#19242D]">
              {formatNumber(kpis.totalFollowers)}
            </span>
            <span className="text-xs font-medium text-[#18A66A] font-mono-num">
              +{formatNumber(kpis.newFollowers)} ({kpis.growthPct}%)
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-2">
            Across {data.accounts.length} social channels
          </p>
        </div>

        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Impressions & Reach</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono-num text-[#19242D]">
              {formatNumber(kpis.impressions)}
            </span>
            <span className="text-xs font-mono-num text-[#64748B]">
              {formatNumber(kpis.reach)} reach
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-2">
            Engagement rate: <strong className="text-[#19242D] font-mono-num">{kpis.engagementRate}%</strong>
          </p>
        </div>

        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Interactions & Video</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono-num text-[#19242D]">
              {formatNumber(kpis.likes + kpis.comments + kpis.shares + kpis.saves)}
            </span>
            <span className="text-xs font-mono-num text-[#64748B]">
              {formatNumber(kpis.videoViews)} views
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-2 font-mono-num">
            {formatNumber(kpis.likes)} likes · {formatNumber(kpis.saves)} saves · {formatNumber(kpis.watchTimeMin)}m watch
          </p>
        </div>

        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Publishing & Inbox Queue</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono-num text-[#19242D]">
              {scheduledPosts.length} Scheduled
            </span>
            <span className="text-xs font-medium text-[#18A66A] font-mono-num">
              {publishedPosts.length} Published
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-2">
            {pendingMessages} unread inbox messages
          </p>
        </div>
      </div>

      {/* Main Chart + Growth Intelligence Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#19242D]">Reach & Engagement Trend</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Daily impressions and total interactions across connected channels
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#18A66A] hover:underline whitespace-nowrap"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-72 w-full">
            {chartSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#64748B]">
                No analytics snapshots available for this date range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="imprGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#18A66A" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#18A66A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5EBE7',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    name="Impressions"
                    stroke="#18A66A"
                    strokeWidth={2}
                    fill="url(#imprGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="engagement"
                    name="Interactions"
                    stroke="#182638"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Growth Intelligence Card */}
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#18A66A]" />
              <h3 className="text-base font-semibold text-[#19242D]">Growth Intelligence</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('growth')}
              className="text-xs font-medium text-[#18A66A] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {activeRecommendations.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B]">
                All current growth actions completed. Refresh insights in Growth & Trends.
              </div>
            ) : (
              activeRecommendations.slice(0, 3).map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-lg bg-[#F6F8F7] border border-[#E5EBE7] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="capitalize font-medium text-[#19242D]">{rec.platform}</span>
                    <span>{rec.category}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#19242D] leading-snug">
                    {rec.actionTitle}
                  </p>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    {rec.whyRecommended}
                  </p>
                  <button
                    type="button"
                    onClick={() => onApplyRecommendation(rec.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18A66A] hover:underline"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Applied</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Connected Channels + Top Content & Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#19242D]">Connected Channels</h3>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-xs font-medium text-[#18A66A] hover:underline"
            >
              Manage Accounts
            </button>
          </div>
          <div className="divide-y divide-[#E5EBE7]">
            {data.accounts.map((acc) => (
              <div key={acc.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformIcon platform={acc.platform} size={16} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#19242D] truncate">{acc.displayName}</p>
                    <p className="text-xs text-[#64748B] truncate">
                      {acc.handle} · {acc.status === 'connected' ? 'Connected' : acc.status === 'expired' ? 'Token Expired' : 'Disconnected'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold font-mono-num text-[#19242D]">
                    {formatNumber(acc.followersCount)}
                  </p>
                  <p className="text-[11px] text-[#64748B]">followers</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#19242D]">Recent & Scheduled Content</h3>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#18A66A] hover:underline"
            >
              Open Calendar
            </button>
          </div>
          <div className="divide-y divide-[#E5EBE7]">
            {data.posts.slice(0, 4).map((post) => (
              <div key={post.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#19242D] truncate">{post.title}</p>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">{post.caption}</p>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    {post.contentType} · {post.status === 'published' ? 'Published' : post.status === 'scheduled' ? 'Scheduled' : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] shrink-0">
                  {post.status === 'scheduled' ? (
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5 text-[#18A66A]" />
                  )}
                  <span className="capitalize">{post.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
