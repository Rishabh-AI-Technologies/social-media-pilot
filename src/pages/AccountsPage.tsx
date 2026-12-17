import React, { useState } from 'react';
import { Check, ExternalLink, Plus, RefreshCw, ShieldCheck, Trash2, Unplug } from 'lucide-react';
import type { BootstrapPayload, SocialAccount } from '../types/pilot.ts';
import type { SocialPlatform } from '../services/platforms/capabilities.ts';
import { formatNumber, PlatformIcon, SafeImage } from '../components/PlatformBadge.tsx';

interface AccountsPageProps {
  data: BootstrapPayload;
  onConnectAccount: (payload: {
    platform: SocialPlatform;
    handle: string;
    displayName: string;
    followersCount: number;
  }) => Promise<void>;
  onUpdateAccount: (
    id: number,
    payload: {
      action?: 'reconnect' | 'disconnect';
      publishPermission?: boolean;
      inboxPermission?: boolean;
      analyticsPermission?: boolean;
    },
  ) => Promise<void>;
  onDeleteAccount: (id: number) => Promise<void>;
}

const PLATFORMS: SocialPlatform[] = ['instagram', 'facebook', 'whatsapp', 'linkedin', 'x'];

export function AccountsPage({
  data,
  onConnectAccount,
  onUpdateAccount,
  onDeleteAccount,
}: AccountsPageProps) {
  const [connectModalPlatform, setConnectModalPlatform] = useState<SocialPlatform | null>(null);
  const [handleInput, setHandleInput] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [followersInput, setFollowersInput] = useState('2500');
  const [submitting, setSubmitting] = useState(false);

  const handleOAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectModalPlatform) return;
    setSubmitting(true);
    try {
      await onConnectAccount({
        platform: connectModalPlatform,
        handle: handleInput.trim(),
        displayName: displayNameInput.trim(),
        followersCount: Number(followersInput) || 1000,
      });
      setConnectModalPlatform(null);
      setHandleInput('');
      setDisplayNameInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* OAuth Connection Bar */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#19242D]">Social Account Manager</h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Connect Instagram, Facebook Pages, WhatsApp Business, LinkedIn, and X via OAuth scopes. Passwords are never requested or stored.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((platform) => (
              <button
                key={platform}
                type="button"
                onClick={() => setConnectModalPlatform(platform)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E5EBE7] bg-white hover:bg-[#F6F8F7] text-xs font-medium text-[#19242D] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#18A66A]" />
                <span className="capitalize">{platform === 'x' ? 'X (Twitter)' : platform}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Connected Accounts Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.accounts.map((acc: SocialAccount) => {
          const cap = data.capabilities[acc.platform];
          const isExpired = acc.status === 'expired';
          const isDisconnected = acc.status === 'disconnected';
          return (
            <div
              key={acc.id}
              className="bg-white border border-[#E5EBE7] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={acc.avatarUrl}
                    alt={acc.displayName}
                    className="w-11 h-11 rounded-full object-cover border border-[#E5EBE7] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={acc.platform} size={14} />
                      <h3 className="text-sm font-semibold text-[#19242D] truncate">
                        {acc.displayName}
                      </h3>
                    </div>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">
                      {acc.handle} · {formatNumber(acc.followersCount)} followers
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-md whitespace-nowrap ${
                    isExpired
                      ? 'bg-amber-50 text-amber-700'
                      : isDisconnected
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-[#EAF7F0] text-[#18A66A]'
                  }`}
                >
                  {isExpired ? 'Token Expired' : isDisconnected ? 'Disconnected' : 'Connected'}
                </span>
              </div>

              {/* Granular Permissions */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E5EBE7] text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.publishPermission}
                    onChange={(e) =>
                      onUpdateAccount(acc.id, { publishPermission: e.target.checked })
                    }
                    className="accent-[#18A66A]"
                  />
                  <span className="text-[#19242D]">Publish</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.inboxPermission}
                    onChange={(e) =>
                      onUpdateAccount(acc.id, { inboxPermission: e.target.checked })
                    }
                    className="accent-[#18A66A]"
                  />
                  <span className="text-[#19242D]">Inbox</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.analyticsPermission}
                    onChange={(e) =>
                      onUpdateAccount(acc.id, { analyticsPermission: e.target.checked })
                    }
                    className="accent-[#18A66A]"
                  />
                  <span className="text-[#19242D]">Analytics</span>
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5EBE7] text-xs">
                <span className="text-[#64748B]">
                  {cap?.apiVersion} {acc.isDemoMode ? '· Demo Sandbox' : ''}
                </span>
                <div className="flex items-center gap-2">
                  {(isExpired || isDisconnected) ? (
                    <button
                      type="button"
                      onClick={() => onUpdateAccount(acc.id, { action: 'reconnect' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18A66A] text-white font-medium hover:bg-[#148E5A]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reconnect</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateAccount(acc.id, { action: 'disconnect' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EBE7] text-[#64748B] hover:text-[#19242D]"
                    >
                      <Unplug className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteAccount(acc.id)}
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50"
                    title="Remove account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Platform API Capability Registry */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-[#18A66A]" />
          <h3 className="text-base font-semibold text-[#19242D]">
            Official Platform API Capability Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5EBE7] text-[#64748B]">
                <th className="py-2.5 pr-4 font-medium">Platform</th>
                <th className="py-2.5 px-3 font-medium">API Version</th>
                <th className="py-2.5 px-3 font-medium">Publishing</th>
                <th className="py-2.5 px-3 font-medium">Analytics</th>
                <th className="py-2.5 px-3 font-medium">DMs / Chat</th>
                <th className="py-2.5 px-3 font-medium">Comments</th>
                <th className="py-2.5 pl-3 font-medium">Docs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBE7]">
              {PLATFORMS.map((p) => {
                const spec = data.capabilities[p];
                if (!spec) return null;
                return (
                  <tr key={p} className="hover:bg-[#F6F8F7]/70">
                    <td className="py-3 pr-4 font-medium text-[#19242D] flex items-center gap-2">
                      <PlatformIcon platform={p} size={14} />
                      <span>{spec.label}</span>
                    </td>
                    <td className="py-3 px-3 text-[#64748B] font-mono-num">{spec.apiVersion}</td>
                    <td className="py-3 px-3 text-[#19242D]">{spec.capabilities.publishing}</td>
                    <td className="py-3 px-3 text-[#19242D]">{spec.capabilities.analytics}</td>
                    <td className="py-3 px-3 text-[#19242D]">{spec.capabilities.directMessages}</td>
                    <td className="py-3 px-3 text-[#19242D]">{spec.capabilities.comments}</td>
                    <td className="py-3 pl-3">
                      <a
                        href={spec.officialDocsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#18A66A] hover:underline"
                      >
                        <span>API Docs</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* OAuth Authorization Modal */}
      {connectModalPlatform && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5EBE7] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <PlatformIcon platform={connectModalPlatform} size={18} />
              <div>
                <h3 className="text-base font-semibold text-[#19242D]">
                  Authorize {data.capabilities[connectModalPlatform]?.label}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {data.capabilities[connectModalPlatform]?.authMethod}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#EAF7F0] text-xs text-[#19242D] leading-relaxed">
              OAuth consent grants scoped publishing, insights, and inbox tokens only. Social Media Pilot never asks for your account password.
            </div>

            <form onSubmit={handleOAuthSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">
                  Account Handle or Phone Number
                </label>
                <input
                  type="text"
                  required
                  placeholder={connectModalPlatform === 'whatsapp' ? '+91 98201 55210' : '@yourbrand'}
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">
                  Display Name / Page Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Johnny's Pizzeria"
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#19242D] mb-1">
                  Current Followers / Contacts
                </label>
                <input
                  type="number"
                  min={0}
                  value={followersInput}
                  onChange={(e) => setFollowersInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg focus:outline-none focus:border-[#18A66A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConnectModalPlatform(null)}
                  className="px-4 py-2 text-xs font-medium text-[#64748B] hover:text-[#19242D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Authorizing...' : 'Grant OAuth Access'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
