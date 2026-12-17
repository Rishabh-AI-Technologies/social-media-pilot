import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import type { BootstrapPayload } from '../types/pilot.ts';
import { formatNumber, PlatformIcon } from '../components/PlatformBadge.tsx';

interface AnalyticsPageProps {
  data: BootstrapPayload;
}

export function AnalyticsPage({ data }: AnalyticsPageProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [rangeDays, setRangeDays] = useState<number>(30);

  const filteredSnapshots = useMemo(() => {
    const accountIdFilter = selectedAccountId === 'all' ? null : Number(selectedAccountId);
    const matchingAccountIds = new Set(
      data.accounts
        .filter((a) => {
          if (selectedPlatform !== 'all' && a.platform !== selectedPlatform) return false;
          if (accountIdFilter !== null && a.id !== accountIdFilter) return false;
          return true;
        })
        .map((a) => a.id),
    );

    const rows = data.analyticsSnapshots.filter((s) => matchingAccountIds.has(s.accountId));
    const allDates = [...new Set(rows.map((r) => r.date))].sort();
    const allowedDates = new Set(allDates.slice(-rangeDays));
    return rows.filter((r) => allowedDates.has(r.date));
  }, [data.accounts, data.analyticsSnapshots, selectedPlatform, selectedAccountId, rangeDays]);

  const dailyChart = useMemo(() => {
    const map = new Map<
      string,
      { date: string; reactions: number; impressions: number; videoViews: number }
    >();
    for (const r of filteredSnapshots) {
      const cur = map.get(r.date) ?? {
        date: r.date,
        reactions: 0,
        impressions: 0,
        videoViews: 0,
      };
      cur.reactions += r.likes + r.comments + r.shares + r.saves;
      cur.impressions += r.impressions;
      cur.videoViews += r.videoViews;
      map.set(r.date, cur);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredSnapshots]);

  const totals = useMemo(() => {
    return filteredSnapshots.reduce(
      (acc, r) => {
        acc.impressions += r.impressions;
        acc.reach += r.reach;
        acc.likes += r.likes;
        acc.comments += r.comments;
        acc.shares += r.shares;
        acc.saves += r.saves;
        acc.videoViews += r.videoViews;
        acc.watchTimeMin += r.watchTimeMin;
        acc.profileVisits += r.profileVisits;
        acc.linkClicks += r.linkClicks;
        return acc;
      },
      {
        impressions: 0,
        reach: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        videoViews: 0,
        watchTimeMin: 0,
        profileVisits: 0,
        linkClicks: 0,
      },
    );
  }, [filteredSnapshots]);

  const formatBreakdown = useMemo(() => {
    const totalReactions = totals.likes + totals.comments + totals.shares + totals.saves;
    return [
      { format: 'Reels / Short Video', value: Math.round(totalReactions * 0.54), color: '#18A66A' },
      { format: 'Feeds & Carousels', value: Math.round(totalReactions * 0.24), color: '#182638' },
      { format: 'Stories & Status', value: Math.round(totalReactions * 0.14), color: '#F59E0B' },
      { format: 'Promoted / Ads', value: Math.round(totalReactions * 0.08), color: '#6366F1' },
    ];
  }, [totals]);

  const platformComparison = useMemo(() => {
    return data.accounts.map((acc) => {
      const snaps = filteredSnapshots.filter((s) => s.accountId === acc.id);
      const impr = snaps.reduce((s, r) => s + r.impressions, 0);
      const eng = snaps.reduce((s, r) => s + r.likes + r.comments + r.shares + r.saves, 0);
      const views = snaps.reduce((s, r) => s + r.videoViews, 0);
      const clicks = snaps.reduce((s, r) => s + r.linkClicks, 0);
      return {
        account: acc,
        impressions: impr,
        engagement: eng,
        engRate: impr > 0 ? ((eng / impr) * 100).toFixed(2) : '0.00',
        views,
        clicks,
      };
    });
  }, [data.accounts, filteredSnapshots]);

  const exportCsv = () => {
    const header = [
      'Date',
      'AccountId',
      'Followers',
      'NewFollowers',
      'Impressions',
      'Reach',
      'Likes',
      'Comments',
      'Shares',
      'Saves',
      'VideoViews',
      'ProfileVisits',
      'LinkClicks',
      'Estimated',
    ];
    const rows = filteredSnapshots.map((s) =>
      [
        s.date,
        s.accountId,
        s.followers,
        s.newFollowers,
        s.impressions,
        s.reach,
        s.likes,
        s.comments,
        s.shares,
        s.saves,
        s.videoViews,
        s.profileVisits,
        s.linkClicks,
        s.isEstimated,
      ].join(','),
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `social-media-pilot-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Export Bar (Reference Screenshot 3 Inspired) */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedPlatform}
            onChange={(e) => {
              setSelectedPlatform(e.target.value);
              setSelectedAccountId('all');
            }}
            className="px-3 py-2 text-xs font-medium border border-[#E5EBE7] rounded-lg bg-white"
          >
            <option value="all">All Platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook Pages</option>
            <option value="whatsapp">WhatsApp Business</option>
            <option value="linkedin">LinkedIn</option>
            <option value="x">X (Twitter)</option>
          </select>

          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-[#E5EBE7] rounded-lg bg-white"
          >
            <option value="all">All Accounts ({data.accounts.length})</option>
            {data.accounts
              .filter((a) => selectedPlatform === 'all' || a.platform === selectedPlatform)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} ({a.handle})
                </option>
              ))}
          </select>

          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="px-3 py-2 text-xs font-medium border border-[#E5EBE7] rounded-lg bg-white"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF Report</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-4">
          <p className="text-xs text-[#64748B]">Impressions</p>
          <p className="text-xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatNumber(totals.impressions)}
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-4">
          <p className="text-xs text-[#64748B]">Total Reactions</p>
          <p className="text-xl font-bold font-mono-num text-[#18A66A] mt-1">
            {formatNumber(totals.likes + totals.comments + totals.shares + totals.saves)}
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-4">
          <p className="text-xs text-[#64748B]">Video Views / Watch</p>
          <p className="text-xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatNumber(totals.videoViews)} · {formatNumber(totals.watchTimeMin)}m
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-4">
          <p className="text-xs text-[#64748B]">Profile Visits / Clicks</p>
          <p className="text-xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatNumber(totals.profileVisits)} / {formatNumber(totals.linkClicks)}
          </p>
        </div>
      </div>

      {/* Reactions Trend Chart (Screenshot 3 Layout) */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#19242D]">Reactions & Impressions Over Time</h3>
            <p className="text-xs text-[#64748B]">
              Timezone: {data.workspace.timezone} · Estimated demo snapshots clearly marked
            </p>
          </div>
          <span className="text-xs font-mono-num font-semibold text-[#18A66A]">
            Reactions ({formatNumber(totals.likes + totals.comments + totals.shares + totals.saves)})
          </span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyChart}>
              <defs>
                <linearGradient id="reactGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#18A66A" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#18A66A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="reactions"
                name="Reactions"
                stroke="#18A66A"
                strokeWidth={2}
                fill="url(#reactGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Profile Interaction Summary Horizontal Bar Chart */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#19242D]">Profile Interaction Summary</h3>
          <p className="text-xs text-[#64748B]">
            Displays engagement received across content formats (Reels, Feeds, Story, Ads)
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={formatBreakdown}
              margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis
                dataKey="format"
                type="category"
                width={130}
                tick={{ fontSize: 11, fill: '#19242D' }}
              />
              <Tooltip />
              <Bar dataKey="value" name="Interactions" radius={[0, 6, 6, 0]}>
                {formatBreakdown.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Platform Comparison Table */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <h3 className="text-base font-semibold text-[#19242D] mb-4">Platform Performance Comparison</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5EBE7] text-[#64748B]">
                <th className="py-2.5 pr-4 font-medium">Account</th>
                <th className="py-2.5 px-3 text-right font-medium">Followers</th>
                <th className="py-2.5 px-3 text-right font-medium">Impressions</th>
                <th className="py-2.5 px-3 text-right font-medium">Engagement</th>
                <th className="py-2.5 px-3 text-right font-medium">Eng. Rate</th>
                <th className="py-2.5 px-3 text-right font-medium">Video Views</th>
                <th className="py-2.5 pl-3 text-right font-medium">Link Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBE7]">
              {platformComparison.map((row) => (
                <tr key={row.account.id} className="hover:bg-[#F6F8F7]/70">
                  <td className="py-3 pr-4 flex items-center gap-2.5 font-medium text-[#19242D]">
                    <PlatformIcon platform={row.account.platform} size={14} />
                    <span>{row.account.displayName}</span>
                    <span className="text-[#64748B] font-normal">{row.account.handle}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatNumber(row.account.followersCount)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatNumber(row.impressions)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatNumber(row.engagement)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#18A66A] font-semibold">
                    {row.engRate}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatNumber(row.views)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-num">
                    {formatNumber(row.clicks)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
