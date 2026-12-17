import React, { useState } from 'react';
import { Download, RotateCcw, Save } from 'lucide-react';
import type { BootstrapPayload } from '../types/pilot.ts';

interface SettingsPageProps {
  data: BootstrapPayload;
  onUpdateWorkspace: (payload: {
    name: string;
    brandName: string;
    brandVoice: string;
    timezone: string;
    defaultLanguage: string;
    notificationsEnabled: boolean;
    autoPublishConsent: boolean;
  }) => Promise<void>;
  onExportWorkspace: () => Promise<void>;
  onResetDemo: () => Promise<void>;
}

export function SettingsPage({
  data,
  onUpdateWorkspace,
  onExportWorkspace,
  onResetDemo,
}: SettingsPageProps) {
  const [name, setName] = useState(data.workspace.name);
  const [brandName, setBrandName] = useState(data.workspace.brandName);
  const [brandVoice, setBrandVoice] = useState(data.workspace.brandVoice);
  const [timezone, setTimezone] = useState(data.workspace.timezone);
  const [defaultLanguage, setDefaultLanguage] = useState(data.workspace.defaultLanguage);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    data.workspace.notificationsEnabled,
  );
  const [autoPublishConsent, setAutoPublishConsent] = useState(data.workspace.autoPublishConsent);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateWorkspace({
        name,
        brandName,
        brandVoice,
        timezone,
        defaultLanguage,
        notificationsEnabled,
        autoPublishConsent,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-6 max-w-3xl">
        <h2 className="text-lg font-semibold text-[#19242D]">Workspace & Brand Settings</h2>
        <p className="text-xs text-[#64748B] mt-0.5 mb-5">
          Configure your default brand voice, timezone, publishing consent, and data portability controls.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">
                Workspace Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">
                Brand Display Name
              </label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#19242D] mb-1">
              AI Brand Voice Guidelines
            </label>
            <textarea
              rows={3}
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">
                Default Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="Europe/Paris">Europe/Paris</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#19242D] mb-1">
                Default Content Language
              </label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Marathi">Marathi</option>
                <option value="Spanish">Spanish</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E5EBE7]">
            <label className="flex items-center gap-2.5 text-xs text-[#19242D] cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="accent-[#18A66A]"
              />
              <span>Enable pre-publishing reminders and token expiration alerts</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#19242D] cursor-pointer">
              <input
                type="checkbox"
                checked={autoPublishConsent}
                onChange={(e) => setAutoPublishConsent(e.target.checked)}
                className="accent-[#18A66A]"
              />
              <span>
                Allow scheduled automation workflows without manual per-post re-confirmation
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E5EBE7]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportWorkspace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Data (JSON)</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#64748B] hover:text-[#19242D]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Baseline</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A] disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Security Audit Log */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-6 max-w-3xl">
        <h3 className="text-base font-semibold text-[#19242D] mb-3">Recent Security Audit Log</h3>
        <div className="divide-y divide-[#E5EBE7] text-xs">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-[#19242D]">{log.action}</p>
                <p className="text-[#64748B]">{log.details}</p>
              </div>
              <span className="text-[#64748B] font-mono-num shrink-0">
                {new Date(log.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
