import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Video } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type { BootstrapPayload, BrandDeal, NavSection } from './types/pilot.ts';
import type { SocialPlatform } from './services/platforms/capabilities.ts';
import { AppShell } from './components/AppShell.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { AccountsPage } from './pages/AccountsPage.tsx';
import { ContentStudioPage } from './pages/ContentStudioPage.tsx';
import { VideoStudioPage } from './pages/VideoStudioPage.tsx';
import { CalendarPage } from './pages/CalendarPage.tsx';
import { InboxPage } from './pages/InboxPage.tsx';
import { GrowthTrendsPage } from './pages/GrowthTrendsPage.tsx';
import { CompetitorsPage } from './pages/CompetitorsPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { MonetizationPage } from './pages/MonetizationPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SafeImage } from './components/PlatformBadge.tsx';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [studioTopicHandoff, setStudioTopicHandoff] = useState('');
  const [toast, setToast] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadWorkspace = useCallback(async () => {
    setLoadingData(true);
    setDataError('');
    try {
      const res = await authFetch('/api/bootstrap');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to load workspace');
      }
      const payload = (await res.json()) as BootstrapPayload;
      setData(payload);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Unable to connect to workspace');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (u) {
        void loadWorkspace();
      } else {
        setData(null);
      }
    });
    return () => unsub();
  }, [loadWorkspace]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const apiCall = async <T,>(url: string, method: string, body?: unknown): Promise<T> => {
    const res = await authFetch(url, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json as T;
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFFFF]">
        <div className="w-8 h-8 rounded-full border-2 border-[#18A66A] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Clean SaaS Sign-In Entry Screen when unauthenticated
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#19242D] flex flex-col">
        <header className="h-16 px-6 border-b border-[#E5EBE7] flex items-center justify-between gap-8 max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#18A66A] flex items-center justify-center font-bold text-white text-sm">
              SP
            </div>
            <span className="font-semibold text-base tracking-tight">Social Media Pilot</span>
          </div>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="px-4 py-2 rounded-lg bg-[#18A66A] hover:bg-[#148E5A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium text-[#18A66A]">
              Instagram · Facebook · WhatsApp · LinkedIn · X
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#19242D] leading-[1.12] [text-wrap:balance]">
              Manage, create, and grow every social channel in one place.
            </h1>
            <p className="text-base text-[#64748B] leading-relaxed max-w-xl">
              Generate platform-tailored copy, transform photos into animated Reels, manage comments and WhatsApp enquiries from one unified inbox, and track sponsorships and analytics in real time.
            </p>

            {authError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#18A66A] hover:bg-[#148E5A] text-white text-sm font-semibold transition-colors"
              >
                <span>Launch Workspace with Google</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#64748B]">
                Secured by Firebase Auth & Cloud SQL
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E5EBE7] text-xs">
              <div>
                <Sparkles className="w-4 h-4 text-[#18A66A] mb-1.5" />
                <p className="font-semibold text-[#19242D]">AI Content Studio</p>
                <p className="text-[#64748B] mt-0.5">Captions, hooks & brand voice</p>
              </div>
              <div>
                <Video className="w-4 h-4 text-[#18A66A] mb-1.5" />
                <p className="font-semibold text-[#19242D]">Photo-to-Video</p>
                <p className="text-[#64748B] mt-0.5">9:16 Reels with WebM export</p>
              </div>
              <div>
                <ShieldCheck className="w-4 h-4 text-[#18A66A] mb-1.5" />
                <p className="font-semibold text-[#19242D]">OAuth Scopes</p>
                <p className="text-[#64748B] mt-0.5">Zero password storage</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5EBE7] bg-[#F6F8F7]">
              <SafeImage
                src="/src/assets/images/brand_lifestyle_studio_1797526641957.jpg"
                alt="Social Media Pilot creator workspace"
                className="w-full h-[380px] object-cover"
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (loadingData && !data) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex">
        <div className="hidden lg:block w-60 bg-[#182638]" />
        <div className="flex-1 p-8 space-y-6">
          <div className="h-10 w-64 bg-white border border-[#E5EBE7] rounded-lg animate-pulse" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white border border-[#E5EBE7] rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-80 bg-white border border-[#E5EBE7] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (dataError && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8F7] p-6">
        <div className="bg-white border border-[#E5EBE7] rounded-xl max-w-md w-full p-6 text-center space-y-4">
          <h2 className="text-base font-semibold text-[#19242D]">Unable to Load Workspace</h2>
          <p className="text-xs text-[#64748B]">{dataError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => loadWorkspace()}
              className="px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={() => logOut()}
              className="px-4 py-2 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#64748B]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const unreadInboxCount = data.conversations.reduce((s, c) => s + c.unreadCount, 0);

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onNavigate={setActiveSection}
        user={data.user}
        workspace={data.workspace}
        notifications={data.notifications}
        unreadInboxCount={unreadInboxCount}
        onMarkNotificationsRead={async () => {
          await apiCall('/api/notifications/read-all', 'POST');
          await loadWorkspace();
        }}
        onSignOut={() => logOut()}
      >
        {activeSection === 'dashboard' && (
          <DashboardPage
            data={data}
            onNavigate={setActiveSection}
            onApplyRecommendation={async (id) => {
              await apiCall(`/api/growth/${id}`, 'PATCH', { status: 'applied' });
              showToast('Recommendation marked as applied.');
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'accounts' && (
          <AccountsPage
            data={data}
            onConnectAccount={async (payload) => {
              await apiCall('/api/accounts', 'POST', payload);
              showToast(`Connected ${payload.platform} account.`);
              await loadWorkspace();
            }}
            onUpdateAccount={async (id, payload) => {
              await apiCall(`/api/accounts/${id}`, 'PATCH', payload);
              showToast('Account permissions updated.');
              await loadWorkspace();
            }}
            onDeleteAccount={async (id) => {
              await apiCall(`/api/accounts/${id}`, 'DELETE');
              showToast('Account removed.');
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'content' && (
          <ContentStudioPage
            data={data}
            initialTopic={studioTopicHandoff}
            onGenerateAI={(payload) => apiCall('/api/ai/content', 'POST', payload)}
            onSavePost={async (payload) => {
              await apiCall('/api/posts', 'POST', payload);
              showToast(`Post saved as ${payload.status}.`);
              await loadWorkspace();
            }}
            onSaveMediaAsset={async (payload) => {
              const res = await apiCall<{ asset: BootstrapPayload['mediaAssets'][number] }>(
                '/api/media',
                'POST',
                payload,
              );
              showToast('Saved asset to Media Library.');
              await loadWorkspace();
              return res.asset;
            }}
            onDeleteMediaAsset={async (id) => {
              await apiCall(`/api/media/${id}`, 'DELETE');
              showToast('Media asset deleted.');
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'video' && (
          <VideoStudioPage
            data={data}
            onGenerateVideoScript={(payload) => apiCall('/api/ai/video-script', 'POST', payload)}
            onToggleSaveAudio={async (id, isSaved) => {
              await apiCall(`/api/audio/${id}`, 'PATCH', { isSaved });
              showToast(isSaved ? 'Audio track bookmarked.' : 'Removed from saved audio.');
              await loadWorkspace();
            }}
            onSaveMediaAsset={async (payload) => {
              const res = await apiCall<{ asset: BootstrapPayload['mediaAssets'][number] }>(
                '/api/media',
                'POST',
                payload,
              );
              showToast('Video saved to Asset Library.');
              await loadWorkspace();
              return res.asset;
            }}
          />
        )}

        {activeSection === 'calendar' && (
          <CalendarPage
            data={data}
            onUpdatePost={async (id, payload) => {
              await apiCall(`/api/posts/${id}`, 'PATCH', payload);
              showToast('Schedule updated.');
              await loadWorkspace();
            }}
            onDeletePost={async (id) => {
              await apiCall(`/api/posts/${id}`, 'DELETE');
              showToast('Post removed from calendar.');
              await loadWorkspace();
            }}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'inbox' && (
          <InboxPage
            data={data}
            onAiAssist={(id, payload) => apiCall(`/api/inbox/${id}/ai-assist`, 'POST', payload)}
            onSendReply={async (id, body) => {
              await apiCall(`/api/inbox/${id}/reply`, 'POST', { body });
              showToast('Approved reply sent.');
              await loadWorkspace();
            }}
            onUpdateConversation={async (id, payload) => {
              await apiCall(`/api/inbox/${id}`, 'PATCH', payload);
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'growth' && (
          <GrowthTrendsPage
            data={data}
            onRefreshGrowth={async () => {
              await apiCall('/api/ai/growth-refresh', 'POST');
              showToast('Growth Intelligence refreshed from account performance.');
              await loadWorkspace();
            }}
            onUpdateRecommendation={async (id, status) => {
              await apiCall(`/api/growth/${id}`, 'PATCH', { status });
              showToast(`Recommendation ${status}.`);
              await loadWorkspace();
            }}
            onSearchTrends={async (payload) => {
              await apiCall('/api/ai/trends', 'POST', payload);
              showToast('Discovered new trending topics & hashtags.');
              await loadWorkspace();
            }}
            onToggleSaveTrend={async (id, isSaved) => {
              await apiCall(`/api/trends/${id}`, 'PATCH', { isSaved });
              await loadWorkspace();
            }}
            onUseTrendInStudio={(topic) => {
              setStudioTopicHandoff(topic);
              setActiveSection('content');
            }}
          />
        )}

        {activeSection === 'competitors' && (
          <CompetitorsPage
            data={data}
            onAddCompetitor={async (payload) => {
              await apiCall('/api/competitors', 'POST', payload);
              showToast('Competitor added to watchlist.');
              await loadWorkspace();
            }}
            onDeleteCompetitor={async (id) => {
              await apiCall(`/api/competitors/${id}`, 'DELETE');
              showToast('Competitor removed.');
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'analytics' && <AnalyticsPage data={data} />}

        {activeSection === 'monetization' && (
          <MonetizationPage
            data={data}
            onCreateDeal={async (payload) => {
              await apiCall('/api/monetization/deals', 'POST', payload);
              showToast('Brand opportunity added.');
              await loadWorkspace();
            }}
            onAdvanceDealStage={async (id, nextStage: BrandDeal['stage']) => {
              await apiCall(`/api/monetization/deals/${id}`, 'PATCH', { stage: nextStage });
              showToast('Deal stage updated.');
              await loadWorkspace();
            }}
            onCreateAffiliate={async (payload) => {
              await apiCall('/api/monetization/affiliates', 'POST', payload);
              showToast('Affiliate UTM link created.');
              await loadWorkspace();
            }}
            onCreateRevenueRecord={async (payload) => {
              await apiCall('/api/monetization/revenue', 'POST', payload);
              showToast('Financial record saved.');
              await loadWorkspace();
            }}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsPage
            data={data}
            onUpdateWorkspace={async (payload) => {
              await apiCall('/api/workspace', 'PATCH', payload);
              showToast('Workspace settings saved.');
              await loadWorkspace();
            }}
            onExportWorkspace={async () => {
              const exported = await apiCall<unknown>('/api/workspace/export', 'GET');
              const blob = new Blob([JSON.stringify(exported, null, 2)], {
                type: 'application/json',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `social-media-pilot-export-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              showToast('Workspace archive downloaded.');
            }}
            onResetDemo={async () => {
              await apiCall('/api/workspace/reset-demo', 'POST');
              showToast('Demo baseline restored.');
              await loadWorkspace();
            }}
          />
        )}
      </AppShell>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#182638] text-white text-xs font-medium shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-[#18A66A]" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
