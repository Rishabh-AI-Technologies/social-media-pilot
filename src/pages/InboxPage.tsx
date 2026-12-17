import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Search,
  Send,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import type { BootstrapPayload, Conversation } from '../types/pilot.ts';
import { PlatformIcon } from '../components/PlatformBadge.tsx';

interface InboxPageProps {
  data: BootstrapPayload;
  onAiAssist: (
    conversationId: number,
    payload: { tone: string; translateTo?: string },
  ) => Promise<{
    classification: string;
    priority: string;
    summary: string;
    suggestedReplies: Array<{ tone: string; reply: string }>;
    followUpAction: string;
    translatedText: string;
  }>;
  onSendReply: (conversationId: number, body: string) => Promise<void>;
  onUpdateConversation: (
    conversationId: number,
    payload: { status?: string; notes?: string; labels?: string },
  ) => Promise<void>;
}

const QUICK_TEMPLATES = [
  'Thank you for reaching out! Our weekend Buy 1 Get 1 sourdough offer runs Friday through Sunday.',
  'We would love to help with your order. Please share your preferred delivery time and address.',
  'Thanks for the collaboration note! Our partnerships team will review and follow up today.',
];

export function InboxPage({
  data,
  onAiAssist,
  onSendReply,
  onUpdateConversation,
}: InboxPageProps) {
  const [selectedId, setSelectedId] = useState<number>(data.conversations[0]?.id ?? 0);
  const [tab, setTab] = useState<'inbox' | 'unread' | 'starred' | 'done'>('inbox');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [replyDraft, setReplyDraft] = useState('');
  const [replyTone, setReplyTone] = useState('Friendly & Helpful');
  const [translateTo, setTranslateTo] = useState('');
  const [assistResult, setAssistResult] = useState<{
    classification: string;
    priority: string;
    summary: string;
    suggestedReplies: Array<{ tone: string; reply: string }>;
    followUpAction: string;
    translatedText: string;
  } | null>(null);
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  const filteredConvos = useMemo(() => {
    return data.conversations.filter((c) => {
      if (platformFilter !== 'all' && c.platform !== platformFilter) return false;
      if (tab === 'unread' && c.unreadCount === 0) return false;
      if (tab === 'starred' && c.status !== 'starred') return false;
      if (tab === 'done' && c.status !== 'done') return false;
      if (tab === 'inbox' && c.status === 'done') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.contactName.toLowerCase().includes(q) ||
          c.contactHandle.toLowerCase().includes(q) ||
          c.labels.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.conversations, platformFilter, tab, searchQuery]);

  const activeConvo: Conversation | undefined =
    data.conversations.find((c) => c.id === selectedId) ?? filteredConvos[0];

  const threadMessages = useMemo(() => {
    if (!activeConvo) return [];
    return data.messages.filter((m) => m.conversationId === activeConvo.id);
  }, [data.messages, activeConvo]);

  const activeCapability = activeConvo ? data.capabilities[activeConvo.platform] : undefined;
  const isManualOnlyChannel =
    activeConvo?.platform === 'linkedin' && activeConvo?.channelType === 'dm';

  const handleRunAssist = async () => {
    if (!activeConvo) return;
    setAssistLoading(true);
    setAssistError('');
    try {
      const res = await onAiAssist(activeConvo.id, {
        tone: replyTone,
        translateTo: translateTo || undefined,
      });
      setAssistResult(res);
      if (res.suggestedReplies?.[0]) {
        setReplyDraft(res.suggestedReplies[0].reply);
      }
    } catch (err: unknown) {
      setAssistError(err instanceof Error ? err.message : 'AI assistant failed.');
    } finally {
      setAssistLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvo || !replyDraft.trim()) return;
    await onSendReply(activeConvo.id, replyDraft.trim());
    setReplyDraft('');
  };

  return (
    <div className="bg-white border border-[#E5EBE7] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
      {/* Left Channel & Filter Rail */}
      <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E5EBE7] p-4 space-y-4 bg-[#F6F8F7]/40">
        <div>
          <h2 className="text-sm font-semibold text-[#19242D]">Unified Inbox</h2>
          <p className="text-[11px] text-[#64748B] mt-0.5">
            Comments, DMs & WhatsApp support
          </p>
        </div>

        <div className="space-y-1">
          {(
            [
              ['all', 'All Channels'],
              ['instagram', 'Instagram'],
              ['facebook', 'Facebook Messenger'],
              ['whatsapp', 'WhatsApp Business'],
              ['linkedin', 'LinkedIn'],
              ['x', 'X (Twitter)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPlatformFilter(id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                platformFilter === id
                  ? 'bg-[#EAF7F0] text-[#18A66A]'
                  : 'text-[#19242D] hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-[#E5EBE7]">
          <p className="text-[11px] font-semibold text-[#64748B] mb-2">Quick-Reply Templates</p>
          <div className="space-y-1.5">
            {QUICK_TEMPLATES.map((tpl, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setReplyDraft(tpl)}
                className="w-full text-left p-2 rounded-lg bg-white border border-[#E5EBE7] text-[11px] text-[#64748B] hover:text-[#19242D] line-clamp-2"
              >
                {tpl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Center Conversation List */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5EBE7] flex flex-col">
        <div className="p-3 border-b border-[#E5EBE7] space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search contacts or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E5EBE7] rounded-lg"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] rounded-lg border border-[#E5EBE7]">
            {(['inbox', 'unread', 'starred', 'done'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`flex-1 py-1 rounded-md text-[11px] font-medium capitalize ${
                  tab === t ? 'bg-white text-[#19242D] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E5EBE7]">
          {filteredConvos.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#64748B]">No conversations in this view.</p>
          ) : (
            filteredConvos.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  setAssistResult(null);
                  setNotesDraft(c.notes);
                }}
                className={`w-full text-left p-3.5 space-y-1.5 transition-colors ${
                  activeConvo?.id === c.id ? 'bg-[#EAF7F0]/60' : 'hover:bg-[#F6F8F7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlatformIcon platform={c.platform} size={13} />
                    <span className="text-xs font-semibold text-[#19242D] truncate">
                      {c.contactName}
                    </span>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="text-[11px] font-mono-num font-semibold text-[#18A66A]">
                      {c.unreadCount} new
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#64748B] truncate">{c.postContext}</p>
                <p className="text-[11px] text-[#64748B]">
                  {c.classification.replace('_', ' ')} · Priority: {c.priority}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Thread & AI Reply Assistant */}
      <div className="lg:col-span-5 flex flex-col">
        {!activeConvo ? (
          <div className="flex-1 flex items-center justify-center text-xs text-[#64748B] p-8">
            Select a conversation to inspect messages and draft an approved reply.
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-[#E5EBE7] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={activeConvo.platform} size={14} />
                  <h3 className="text-sm font-semibold text-[#19242D]">
                    {activeConvo.contactName}
                  </h3>
                  <span className="text-xs text-[#64748B]">{activeConvo.contactHandle}</span>
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {activeConvo.channelType.toUpperCase()} · {activeConvo.classification.replace('_', ' ')} ·{' '}
                  {activeConvo.messagingWindowOpen ? 'Messaging window open' : 'Outside 24h API window'}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConversation(activeConvo.id, {
                      status: activeConvo.status === 'starred' ? 'open' : 'starred',
                    })
                  }
                  className={`p-1.5 rounded-lg border border-[#E5EBE7] ${
                    activeConvo.status === 'starred' ? 'text-amber-500 bg-amber-50' : 'text-[#64748B]'
                  }`}
                  title="Star conversation"
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConversation(activeConvo.id, { status: 'handover' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EBE7] text-[11px] font-medium text-[#19242D] hover:bg-[#F6F8F7]"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Handover</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConversation(activeConvo.id, { status: 'done' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF7F0] text-[11px] font-medium text-[#18A66A]"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              </div>
            </div>

            {isManualOnlyChannel && (
              <div className="mx-4 mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Manual Inbox Mode ({activeCapability?.label}):</strong> LinkedIn personal DMs do not support automated API sending. Draft your reply below, copy it, and respond on LinkedIn directly.
                </div>
              </div>
            )}

            {/* Message History */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#F6F8F7]/40">
              {threadMessages.map((msg) => {
                const isAgent = msg.senderType === 'agent';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isAgent
                          ? 'bg-[#182638] text-white'
                          : 'bg-white border border-[#E5EBE7] text-[#19242D]'
                      }`}
                    >
                      <p className="font-semibold text-[11px] opacity-75 mb-0.5">
                        {msg.senderName}
                      </p>
                      <p>{msg.body}</p>
                    </div>
                  </div>
                );
              })}

              {assistResult && (
                <div className="p-3.5 rounded-xl bg-[#EAF7F0] border border-[#BCE3CD] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#19242D]">AI Thread Summary & Triage</span>
                    <span className="text-[11px] font-medium text-[#18A66A]">
                      {assistResult.classification} · {assistResult.priority}
                    </span>
                  </div>
                  <p className="text-[#19242D]">{assistResult.summary}</p>
                  {assistResult.translatedText && (
                    <p className="text-[#64748B]">
                      <strong>Translation:</strong> {assistResult.translatedText}
                    </p>
                  )}
                  <p className="text-[#64748B]">
                    <strong>Follow-up:</strong> {assistResult.followUpAction}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {assistResult.suggestedReplies.map((sr, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setReplyDraft(sr.reply)}
                        className="px-2.5 py-1 rounded-md bg-white border border-[#18A66A]/40 text-[11px] font-medium text-[#19242D] hover:bg-white/80"
                      >
                        Use {sr.tone}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* AI Assist + Reply Composer */}
            <form onSubmit={handleSend} className="p-4 border-t border-[#E5EBE7] space-y-3 bg-white">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={replyTone}
                  onChange={(e) => setReplyTone(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option>Friendly & Helpful</option>
                  <option>Professional & Concise</option>
                  <option>Sales & Conversion</option>
                  <option>Empathetic Support</option>
                </select>
                <select
                  value={translateTo}
                  onChange={(e) => setTranslateTo(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="">Auto-detect language</option>
                  <option value="English">Translate to English</option>
                  <option value="Hindi">Translate to Hindi</option>
                  <option value="Spanish">Translate to Spanish</option>
                </select>
                <button
                  type="button"
                  disabled={assistLoading}
                  onClick={handleRunAssist}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF7F0] text-[#18A66A] text-xs font-medium hover:bg-[#D5EFE0] disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{assistLoading ? 'Analyzing...' : 'AI Suggest & Classify'}</span>
                </button>
              </div>

              {assistError && <p className="text-xs text-red-600">{assistError}</p>}

              <textarea
                rows={3}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Write or approve an AI-suggested reply..."
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
              />

              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  placeholder="Internal team note..."
                  value={notesDraft || activeConvo.notes}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  onBlur={() =>
                    onUpdateConversation(activeConvo.id, { notes: notesDraft })
                  }
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#E5EBE7] rounded-lg bg-[#F6F8F7]"
                />
                <button
                  type="submit"
                  disabled={!replyDraft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isManualOnlyChannel ? 'Save & Copy Reply' : 'Approve & Send'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
