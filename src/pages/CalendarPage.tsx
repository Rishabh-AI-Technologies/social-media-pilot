import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BootstrapPayload, ContentPost, NavSection } from '../types/pilot.ts';
import { PlatformIcon } from '../components/PlatformBadge.tsx';

interface CalendarPageProps {
  data: BootstrapPayload;
  onUpdatePost: (
    id: number,
    payload: {
      status?: string;
      scheduledAt?: string | null;
      action?: 'publish_now' | 'approve' | 'retry';
    },
  ) => Promise<void>;
  onDeletePost: (id: number) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function CalendarPage({
  data,
  onUpdatePost,
  onDeletePost,
  onNavigate,
}: CalendarPageProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'queue'>('month');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [draggedPostId, setDraggedPostId] = useState<number | null>(null);
  const [editingPost, setEditingPost] = useState<ContentPost | null>(null);
  const [rescheduleInput, setRescheduleInput] = useState('');

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  const monthDays = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: '', dayNum: 0, inMonth: false });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(year, month, d);
      cells.push({
        dateStr: dt.toISOString().slice(0, 10),
        dayNum: d,
        inMonth: true,
      });
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const arr: Array<{ dateStr: string; label: string }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today.getTime() + i * 86400000);
      arr.push({
        dateStr: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      });
    }
    return arr;
  }, []);

  const filteredPosts = useMemo(() => {
    return data.posts.filter((p) => {
      if (statusFilter === 'all') return true;
      return p.status === statusFilter;
    });
  }, [data.posts, statusFilter]);

  const getPostDateStr = (p: ContentPost): string => {
    const raw = p.scheduledAt || p.publishedAt || p.createdAt;
    return raw ? new Date(raw).toISOString().slice(0, 10) : '';
  };

  const handleDropOnDay = async (dateStr: string) => {
    if (!draggedPostId || !dateStr) return;
    const iso = new Date(`${dateStr}T18:00:00`).toISOString();
    await onUpdatePost(draggedPostId, { scheduledAt: iso, status: 'scheduled' });
    setDraggedPostId(null);
  };

  const openReschedule = (post: ContentPost) => {
    setEditingPost(post);
    const base = post.scheduledAt ? new Date(post.scheduledAt) : new Date(Date.now() + 86400000);
    setRescheduleInput(base.toISOString().slice(0, 16));
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost || !rescheduleInput) return;
    await onUpdatePost(editingPost.id, {
      scheduledAt: new Date(rescheduleInput).toISOString(),
      status: 'scheduled',
    });
    setEditingPost(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & View Controls */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#19242D]">Content Calendar & Smart Scheduler</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Drag posts across dates to reschedule · Timezone: {data.workspace.timezone} · Recommended peak window: 6:30 PM – 8:30 PM
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] border border-[#E5EBE7] rounded-lg">
            {(
              [
                ['month', 'Month'],
                ['week', '7-Day Week'],
                ['queue', 'Publishing Queue'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  viewMode === id
                    ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]'
                    : 'text-[#64748B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Drafts</option>
            <option value="approved">Approved</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="failed">Failed</option>
          </select>

          <button
            type="button"
            onClick={() => onNavigate('content')}
            className="px-3.5 py-1.5 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
          >
            + Schedule Post
          </button>
        </div>
      </div>

      {/* Best Time Strip */}
      <div className="bg-[#EAF7F0] border border-[#C6E8D5] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#19242D]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#18A66A]" />
          <span>
            <strong>Best Time Guidance:</strong> Instagram Reels perform best Thu–Sun at 7:00 PM · LinkedIn at Tue–Thu 9:30 AM · WhatsApp VIP updates Fri 5:00 PM.
          </span>
        </div>
      </div>

      {viewMode === 'month' && (
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#19242D]">
              {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <span className="text-xs text-[#64748B]">Drag any post card onto a date to reschedule</span>
          </div>
          <div className="grid grid-cols-7 gap-px bg-[#E5EBE7] border border-[#E5EBE7] rounded-lg overflow-hidden">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="bg-[#F6F8F7] py-2 text-center text-[11px] font-semibold text-[#64748B]">
                {d}
              </div>
            ))}
            {monthDays.map((cell, idx) => {
              const dayPosts = cell.dateStr
                ? filteredPosts.filter((p) => getPostDateStr(p) === cell.dateStr)
                : [];
              return (
                <div
                  key={idx}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDay(cell.dateStr)}
                  className={`min-h-[108px] p-2 bg-white flex flex-col gap-1.5 ${
                    !cell.inMonth ? 'bg-[#F6F8F7]/60' : ''
                  }`}
                >
                  {cell.inMonth && (
                    <span className="text-[11px] font-mono-num text-[#64748B]">{cell.dayNum}</span>
                  )}
                  {dayPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      draggable
                      onDragStart={() => setDraggedPostId(post.id)}
                      onClick={() => openReschedule(post)}
                      className={`w-full text-left p-1.5 rounded-md border text-[11px] truncate ${
                        post.status === 'published'
                          ? 'bg-[#EAF7F0] border-[#BCE3CD] text-[#19242D]'
                          : post.status === 'failed'
                            ? 'bg-red-50 border-red-200 text-red-700'
                            : 'bg-[#F6F8F7] border-[#E5EBE7] text-[#19242D]'
                      }`}
                    >
                      {post.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const dayPosts = filteredPosts.filter((p) => getPostDateStr(p) === day.dateStr);
            return (
              <div
                key={day.dateStr}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnDay(day.dateStr)}
                className="bg-white border border-[#E5EBE7] rounded-xl p-3 min-h-[240px] space-y-2"
              >
                <p className="text-xs font-semibold text-[#19242D] pb-2 border-b border-[#E5EBE7]">
                  {day.label}
                </p>
                {dayPosts.length === 0 ? (
                  <p className="text-[11px] text-[#94A3B8] pt-4 text-center">No posts</p>
                ) : (
                  dayPosts.map((post) => (
                    <div
                      key={post.id}
                      draggable
                      onDragStart={() => setDraggedPostId(post.id)}
                      onClick={() => openReschedule(post)}
                      className="p-2 rounded-lg bg-[#F6F8F7] border border-[#E5EBE7] cursor-pointer space-y-1"
                    >
                      <p className="text-xs font-medium text-[#19242D] line-clamp-2">{post.title}</p>
                      <p className="text-[10px] text-[#64748B] capitalize">{post.status}</p>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'queue' && (
        <div className="bg-white border border-[#E5EBE7] rounded-xl divide-y divide-[#E5EBE7]">
          {filteredPosts.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              No posts match this filter. Create a post in Content Studio to populate your queue.
            </div>
          ) : (
            filteredPosts.map((post) => {
              const postVariants = data.variants.filter((v) => v.postId === post.id);
              return (
                <div key={post.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-[#19242D]">{post.title}</h3>
                      <span className="text-xs text-[#64748B]">
                        · {post.contentType} · {post.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] line-clamp-2">{post.caption}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {postVariants.map((v) => (
                        <div key={v.id} className="flex items-center gap-1.5 text-[11px] text-[#19242D]">
                          <PlatformIcon platform={v.platform} size={12} />
                          <span className="capitalize">{v.platform}: {v.status}</span>
                          {v.lastError && (
                            <span className="text-red-600 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> {v.lastError}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openReschedule(post)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Reschedule</span>
                    </button>
                    {post.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => onUpdatePost(post.id, { action: 'approve' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#18A66A] text-xs font-medium text-[#18A66A]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {post.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => onUpdatePost(post.id, { action: 'retry' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                    {post.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => onUpdatePost(post.id, { action: 'publish_now' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeletePost(post.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50"
                      title="Delete post"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Reschedule Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5EBE7] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[#18A66A]" />
              <h3 className="text-base font-semibold text-[#19242D]">Reschedule & Manage Post</h3>
            </div>
            <p className="text-xs font-medium text-[#19242D]">{editingPost.title}</p>
            <p className="text-xs text-[#64748B] line-clamp-3">{editingPost.caption}</p>

            <form onSubmit={handleConfirmReschedule} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">
                  New Scheduled Date & Time ({data.workspace.timezone})
                </label>
                <input
                  type="datetime-local"
                  value={rescheduleInput}
                  onChange={(e) => setRescheduleInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdatePost(editingPost.id, { action: 'publish_now' });
                    setEditingPost(null);
                  }}
                  className="text-xs font-medium text-[#18A66A] hover:underline"
                >
                  Publish Immediately
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="px-3 py-2 text-xs font-medium text-[#64748B]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
                  >
                    Save Schedule
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
