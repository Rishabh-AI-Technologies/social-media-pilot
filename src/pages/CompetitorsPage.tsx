import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { BootstrapPayload } from '../types/pilot.ts';
import type { SocialPlatform } from '../services/platforms/capabilities.ts';
import { formatNumber, PlatformIcon } from '../components/PlatformBadge.tsx';

interface CompetitorsPageProps {
  data: BootstrapPayload;
  onAddCompetitor: (payload: {
    name: string;
    platform: SocialPlatform;
    handle: string;
    profileUrl: string;
    followersCount: number;
    postsPerWeek: number;
    avgEngagementRate: number;
    topFormat: string;
    topHashtags: string;
    notes: string;
  }) => Promise<void>;
  onDeleteCompetitor: (id: number) => Promise<void>;
}

export function CompetitorsPage({
  data,
  onAddCompetitor,
  onDeleteCompetitor,
}: CompetitorsPageProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [handle, setHandle] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [followersCount, setFollowersCount] = useState('25000');
  const [postsPerWeek, setPostsPerWeek] = useState('5');
  const [avgEngagementRate, setAvgEngagementRate] = useState('3.6');
  const [topFormat, setTopFormat] = useState('9:16 Reels');
  const [topHashtags, setTopHashtags] = useState('#ArtisanFood #MumbaiEats');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const comparisonData = useMemo(() => {
    const ownFollowers =
      data.accounts.reduce((s, a) => s + a.followersCount, 0) / Math.max(1, data.accounts.length);
    const totalImpr = data.analyticsSnapshots.reduce((s, r) => s + r.impressions, 0);
    const totalEng = data.analyticsSnapshots.reduce(
      (s, r) => s + r.likes + r.comments + r.shares + r.saves,
      0,
    );
    const ownEngRate = totalImpr > 0 ? Number(((totalEng / totalImpr) * 100).toFixed(2)) : 3.4;

    return [
      {
        name: `${data.workspace.brandName} (You)`,
        engagementRate: ownEngRate,
        postsPerWeek: Math.max(3, data.posts.length),
        followers: Math.round(ownFollowers),
      },
      ...data.competitors.map((c) => ({
        name: c.name,
        engagementRate: c.avgEngagementRate,
        postsPerWeek: c.postsPerWeek,
        followers: c.followersCount,
      })),
    ];
  }, [data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddCompetitor({
        name,
        platform,
        handle,
        profileUrl,
        followersCount: Number(followersCount) || 10000,
        postsPerWeek: Number(postsPerWeek) || 4,
        avgEngagementRate: Number(avgEngagementRate) || 3.0,
        topFormat,
        topHashtags,
        notes,
      });
      setShowAdd(false);
      setName('');
      setHandle('');
      setProfileUrl('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#19242D]">Competitor Intelligence</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Track public brand profiles and benchmark cadence, formats, and engagement. Private profiles are never scraped; estimated benchmarks are clearly labeled.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Competitor</span>
        </button>
      </div>

      {/* Benchmark Comparison Chart */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#19242D]">
              Engagement Rate & Weekly Cadence Comparison
            </h3>
            <p className="text-xs text-[#64748B]">
              Comparing your workspace averages against tracked public competitors (Estimated)
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="engagementRate" name="Engagement Rate (%)" fill="#18A66A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="postsPerWeek" name="Posts / Week" fill="#182638" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Competitor Watchlist Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.competitors.map((comp) => (
          <div key={comp.id} className="bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <PlatformIcon platform={comp.platform} size={16} />
                <div>
                  <h3 className="text-sm font-semibold text-[#19242D]">{comp.name}</h3>
                  <p className="text-xs text-[#64748B]">
                    {comp.handle} · {comp.isEstimated ? 'Estimated public benchmark' : 'Verified'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {comp.profileUrl && (
                  <a
                    href={comp.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-md text-[#64748B] hover:text-[#18A66A]"
                    title="Open public profile"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteCompetitor(comp.id)}
                  className="p-1.5 rounded-md text-[#64748B] hover:text-red-600"
                  title="Remove competitor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#E5EBE7] text-xs">
              <div>
                <p className="text-[#64748B]">Followers</p>
                <p className="font-semibold font-mono-num text-[#19242D] mt-0.5">
                  {formatNumber(comp.followersCount)}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Cadence</p>
                <p className="font-semibold font-mono-num text-[#19242D] mt-0.5">
                  {comp.postsPerWeek}/wk
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Avg Eng.</p>
                <p className="font-semibold font-mono-num text-[#18A66A] mt-0.5">
                  {comp.avgEngagementRate}%
                </p>
              </div>
            </div>

            <div className="text-xs space-y-1">
              <p className="text-[#19242D]">
                <strong className="text-[#64748B]">Top Format:</strong> {comp.topFormat}
              </p>
              {comp.topHashtags && (
                <p className="text-[#18A66A] font-mono-num">{comp.topHashtags}</p>
              )}
              {comp.notes && <p className="text-[#64748B]">{comp.notes}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Add Competitor Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5EBE7] rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#19242D]">Add Public Competitor Profile</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Brand Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                  >
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="x">X (Twitter)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Public Handle</label>
                  <input
                    type="text"
                    required
                    placeholder="@competitor"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Public Profile URL</label>
                  <input
                    type="url"
                    placeholder="https://instagram.com/..."
                    value={profileUrl}
                    onChange={(e) => setProfileUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Est. Followers</label>
                  <input
                    type="number"
                    value={followersCount}
                    onChange={(e) => setFollowersCount(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Posts / Week</label>
                  <input
                    type="number"
                    step="0.5"
                    value={postsPerWeek}
                    onChange={(e) => setPostsPerWeek(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Est. Eng. %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={avgEngagementRate}
                    onChange={(e) => setAvgEngagementRate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Top Content Format</label>
                  <input
                    type="text"
                    value={topFormat}
                    onChange={(e) => setTopFormat(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Frequent Hashtags</label>
                  <input
                    type="text"
                    value={topHashtags}
                    onChange={(e) => setTopHashtags(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Strategy Observations</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-3 py-2 text-xs font-medium text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
                >
                  {saving ? 'Adding...' : 'Save Competitor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
