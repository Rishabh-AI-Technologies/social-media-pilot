import type { SocialPlatform, PlatformCapabilitySpec } from '../services/platforms/capabilities.ts';

export type NavSection =
  | 'dashboard'
  | 'accounts'
  | 'content'
  | 'video'
  | 'calendar'
  | 'inbox'
  | 'growth'
  | 'competitors'
  | 'analytics'
  | 'monetization'
  | 'settings';

export interface WorkspaceUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  avatarUrl: string;
}

export interface Workspace {
  id: number;
  ownerId: number;
  name: string;
  brandName: string;
  brandVoice: string;
  timezone: string;
  defaultLanguage: string;
  notificationsEnabled: boolean;
  autoPublishConsent: boolean;
}

export interface SocialAccount {
  id: number;
  workspaceId: number;
  platform: SocialPlatform;
  handle: string;
  displayName: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  status: 'connected' | 'expired' | 'disconnected';
  publishPermission: boolean;
  inboxPermission: boolean;
  analyticsPermission: boolean;
  isDemoMode: boolean;
  tokenExpiresAt: string | null;
  lastSyncedAt: string;
}

export interface MediaAsset {
  id: number;
  workspaceId: number;
  title: string;
  type: 'image' | 'video' | 'template';
  aspectRatio: string;
  mimeType: string;
  url: string;
  tags: string;
  width: number;
  height: number;
  durationSec: number;
  createdAt: string;
}

export interface ContentPost {
  id: number;
  workspaceId: number;
  title: string;
  topic: string;
  contentType: string;
  tone: string;
  language: string;
  caption: string;
  hashtags: string;
  cta: string;
  mediaAssetId: number | null;
  mediaUrl: string;
  status: 'draft' | 'approved' | 'scheduled' | 'published' | 'failed';
  scheduledAt: string | null;
  publishedAt: string | null;
  timezone: string;
  isRecurring: boolean;
  recurrenceRule: string;
  createdAt: string;
}

export interface PlatformVariant {
  id: number;
  postId: number;
  accountId: number;
  platform: SocialPlatform;
  caption: string;
  hashtags: string;
  status: 'draft' | 'queued' | 'published' | 'failed';
  retryCount: number;
  lastError: string;
  externalPostUrl: string;
  publishedAt: string | null;
}

export interface AnalyticsSnapshot {
  id: number;
  workspaceId: number;
  accountId: number;
  date: string;
  followers: number;
  newFollowers: number;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  videoViews: number;
  watchTimeMin: number;
  profileVisits: number;
  linkClicks: number;
  isEstimated: boolean;
}

export interface Competitor {
  id: number;
  workspaceId: number;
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
  isEstimated: boolean;
}

export interface TrendItem {
  id: number;
  workspaceId: number;
  topic: string;
  platform: string;
  region: string;
  category: string;
  risingKeywords: string;
  hashtags: string;
  freshness: string;
  sourceLabel: string;
  isSaved: boolean;
}

export interface AudioTrack {
  id: number;
  workspaceId: number;
  title: string;
  artist: string;
  platform: string;
  region: string;
  genre: string;
  mood: string;
  bpm: number;
  durationSec: number;
  licenseType: string;
  usageNotes: string;
  popularityScore: number;
  isSaved: boolean;
}

export interface Conversation {
  id: number;
  workspaceId: number;
  accountId: number;
  platform: SocialPlatform;
  channelType: 'dm' | 'comment' | 'mention' | 'whatsapp';
  contactName: string;
  contactHandle: string;
  postContext: string;
  labels: string;
  priority: 'normal' | 'high' | 'urgent';
  classification: 'enquiry' | 'complaint' | 'sales_opportunity' | 'feedback' | 'general';
  unreadCount: number;
  status: 'open' | 'starred' | 'done' | 'handover';
  notes: string;
  messagingWindowOpen: boolean;
  lastMessageAt: string;
}

export interface InboxMessage {
  id: number;
  conversationId: number;
  senderType: 'customer' | 'agent' | 'ai_draft';
  senderName: string;
  body: string;
  translatedBody: string;
  isApproved: boolean;
  createdAt: string;
}

export interface BrandDeal {
  id: number;
  workspaceId: number;
  brandName: string;
  contactEmail: string;
  platform: SocialPlatform;
  stage:
    | 'new_opportunity'
    | 'contacted'
    | 'negotiation'
    | 'approved'
    | 'in_progress'
    | 'completed'
    | 'paid';
  dealValue: number;
  currency: string;
  deliverables: string;
  dueDate: string;
  notes: string;
}

export interface AffiliateLink {
  id: number;
  workspaceId: number;
  campaignName: string;
  productName: string;
  destinationUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  shortCode: string;
  clicks: number;
  conversions: number;
  commissionRate: number;
  earnings: number;
}

export interface RevenueRecord {
  id: number;
  workspaceId: number;
  type: 'income' | 'expense';
  source: string;
  title: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'estimated';
  recordDate: string;
  dealId: number | null;
}

export interface GrowthRecommendation {
  id: number;
  workspaceId: number;
  platform: string;
  category: string;
  actionTitle: string;
  whyRecommended: string;
  expectedObjective: string;
  successMetric: string;
  status: 'active' | 'applied' | 'dismissed';
}

export interface AppNotification {
  id: number;
  workspaceId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface BootstrapPayload {
  user: WorkspaceUser;
  workspace: Workspace;
  capabilities: Record<SocialPlatform, PlatformCapabilitySpec>;
  accounts: SocialAccount[];
  mediaAssets: MediaAsset[];
  posts: ContentPost[];
  variants: PlatformVariant[];
  analyticsSnapshots: AnalyticsSnapshot[];
  competitors: Competitor[];
  trends: TrendItem[];
  audioTracks: AudioTrack[];
  conversations: Conversation[];
  messages: InboxMessage[];
  brandDeals: BrandDeal[];
  affiliateLinks: AffiliateLink[];
  revenueRecords: RevenueRecord[];
  growthRecommendations: GrowthRecommendation[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}
