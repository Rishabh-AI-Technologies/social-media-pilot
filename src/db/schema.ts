import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const workspaces = pgTable('workspaces', {
  id: serial('id').primaryKey(),
  ownerId: integer('owner_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull().default('Primary Workspace'),
  brandName: text('brand_name').notNull().default("Johnny's Pizzeria"),
  brandVoice: text('brand_voice')
    .notNull()
    .default('Warm, energetic, appetizing, and community-first with clear calls to action.'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  defaultLanguage: text('default_language').notNull().default('English'),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  autoPublishConsent: boolean('auto_publish_consent').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const socialAccounts = pgTable('social_accounts', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(), // instagram | facebook | whatsapp | linkedin | x
  handle: text('handle').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url').notNull().default(''),
  followersCount: integer('followers_count').notNull().default(0),
  followingCount: integer('following_count').notNull().default(0),
  status: text('status').notNull().default('connected'), // connected | expired | disconnected
  publishPermission: boolean('publish_permission').notNull().default(true),
  inboxPermission: boolean('inbox_permission').notNull().default(true),
  analyticsPermission: boolean('analytics_permission').notNull().default(true),
  isDemoMode: boolean('is_demo_mode').notNull().default(false),
  tokenExpiresAt: timestamp('token_expires_at'),
  lastSyncedAt: timestamp('last_synced_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  type: text('type').notNull().default('image'), // image | video | template
  aspectRatio: text('aspect_ratio').notNull().default('1:1'),
  mimeType: text('mime_type').notNull().default('image/png'),
  url: text('url').notNull(),
  tags: text('tags').notNull().default(''),
  width: integer('width').notNull().default(1080),
  height: integer('height').notNull().default(1080),
  durationSec: integer('duration_sec').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contentPosts = pgTable('content_posts', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  topic: text('topic').notNull().default(''),
  contentType: text('content_type').notNull().default('promotional'),
  tone: text('tone').notNull().default('engaging'),
  language: text('language').notNull().default('English'),
  caption: text('caption').notNull(),
  hashtags: text('hashtags').notNull().default(''),
  cta: text('cta').notNull().default(''),
  mediaAssetId: integer('media_asset_id').references(() => mediaAssets.id, {
    onDelete: 'set null',
  }),
  mediaUrl: text('media_url').notNull().default(''),
  status: text('status').notNull().default('draft'), // draft | approved | scheduled | published | failed
  scheduledAt: timestamp('scheduled_at'),
  publishedAt: timestamp('published_at'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  isRecurring: boolean('is_recurring').notNull().default(false),
  recurrenceRule: text('recurrence_rule').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const platformPostVariants = pgTable('platform_post_variants', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => contentPosts.id, { onDelete: 'cascade' })
    .notNull(),
  accountId: integer('account_id')
    .references(() => socialAccounts.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(),
  caption: text('caption').notNull(),
  hashtags: text('hashtags').notNull().default(''),
  status: text('status').notNull().default('draft'), // draft | queued | published | failed
  retryCount: integer('retry_count').notNull().default(0),
  lastError: text('last_error').notNull().default(''),
  externalPostUrl: text('external_post_url').notNull().default(''),
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const analyticsSnapshots = pgTable('analytics_snapshots', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  accountId: integer('account_id')
    .references(() => socialAccounts.id, { onDelete: 'cascade' })
    .notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  followers: integer('followers').notNull().default(0),
  newFollowers: integer('new_followers').notNull().default(0),
  impressions: integer('impressions').notNull().default(0),
  reach: integer('reach').notNull().default(0),
  likes: integer('likes').notNull().default(0),
  comments: integer('comments').notNull().default(0),
  shares: integer('shares').notNull().default(0),
  saves: integer('saves').notNull().default(0),
  videoViews: integer('video_views').notNull().default(0),
  watchTimeMin: integer('watch_time_min').notNull().default(0),
  profileVisits: integer('profile_visits').notNull().default(0),
  linkClicks: integer('link_clicks').notNull().default(0),
  isEstimated: boolean('is_estimated').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const competitors = pgTable('competitors', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  platform: text('platform').notNull(),
  handle: text('handle').notNull(),
  profileUrl: text('profile_url').notNull().default(''),
  followersCount: integer('followers_count').notNull().default(0),
  postsPerWeek: doublePrecision('posts_per_week').notNull().default(4),
  avgEngagementRate: doublePrecision('avg_engagement_rate').notNull().default(3.2),
  topFormat: text('top_format').notNull().default('Reels / Short Video'),
  topHashtags: text('top_hashtags').notNull().default(''),
  notes: text('notes').notNull().default(''),
  isEstimated: boolean('is_estimated').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const trendItems = pgTable('trend_items', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  topic: text('topic').notNull(),
  platform: text('platform').notNull(),
  region: text('region').notNull().default('India'),
  category: text('category').notNull().default('Marketing'),
  risingKeywords: text('rising_keywords').notNull().default(''),
  hashtags: text('hashtags').notNull().default(''),
  freshness: text('freshness').notNull().default('Rising Today'),
  sourceLabel: text('source_label').notNull().default('AI Trend Signal'),
  isSaved: boolean('is_saved').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const audioTracks = pgTable('audio_tracks', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  platform: text('platform').notNull(),
  region: text('region').notNull().default('India'),
  genre: text('genre').notNull().default('Upbeat Pop'),
  mood: text('mood').notNull().default('Energetic'),
  bpm: integer('bpm').notNull().default(118),
  durationSec: integer('duration_sec').notNull().default(30),
  licenseType: text('license_type').notNull().default('Royalty-Free Commercial'),
  usageNotes: text('usage_notes').notNull().default('Cleared for business reels & ads.'),
  popularityScore: integer('popularity_score').notNull().default(85),
  isSaved: boolean('is_saved').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  accountId: integer('account_id')
    .references(() => socialAccounts.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(),
  channelType: text('channel_type').notNull().default('comment'), // dm | comment | mention | whatsapp
  contactName: text('contact_name').notNull(),
  contactHandle: text('contact_handle').notNull(),
  postContext: text('post_context').notNull().default(''),
  labels: text('labels').notNull().default(''),
  priority: text('priority').notNull().default('normal'), // normal | high | urgent
  classification: text('classification').notNull().default('enquiry'), // enquiry | complaint | sales_opportunity | feedback | general
  unreadCount: integer('unread_count').notNull().default(1),
  status: text('status').notNull().default('open'), // open | starred | done | handover
  notes: text('notes').notNull().default(''),
  messagingWindowOpen: boolean('messaging_window_open').notNull().default(true),
  lastMessageAt: timestamp('last_message_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .references(() => conversations.id, { onDelete: 'cascade' })
    .notNull(),
  senderType: text('sender_type').notNull().default('customer'), // customer | agent | ai_draft
  senderName: text('sender_name').notNull(),
  body: text('body').notNull(),
  translatedBody: text('translated_body').notNull().default(''),
  isApproved: boolean('is_approved').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const brandDeals = pgTable('brand_deals', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  brandName: text('brand_name').notNull(),
  contactEmail: text('contact_email').notNull().default(''),
  platform: text('platform').notNull().default('instagram'),
  stage: text('stage').notNull().default('new_opportunity'),
  dealValue: doublePrecision('deal_value').notNull().default(0),
  currency: text('currency').notNull().default('INR'),
  deliverables: text('deliverables').notNull().default(''),
  dueDate: text('due_date').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const affiliateLinks = pgTable('affiliate_links', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  campaignName: text('campaign_name').notNull(),
  productName: text('product_name').notNull(),
  destinationUrl: text('destination_url').notNull(),
  utmSource: text('utm_source').notNull().default('instagram'),
  utmMedium: text('utm_medium').notNull().default('social'),
  utmCampaign: text('utm_campaign').notNull().default('launch'),
  shortCode: text('short_code').notNull(),
  clicks: integer('clicks').notNull().default(0),
  conversions: integer('conversions').notNull().default(0),
  commissionRate: doublePrecision('commission_rate').notNull().default(12),
  earnings: doublePrecision('earnings').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const revenueRecords = pgTable('revenue_records', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  type: text('type').notNull().default('income'), // income | expense
  source: text('source').notNull().default('sponsorship'),
  title: text('title').notNull(),
  amount: doublePrecision('amount').notNull().default(0),
  status: text('status').notNull().default('paid'), // paid | unpaid | estimated
  recordDate: text('record_date').notNull(),
  dealId: integer('deal_id').references(() => brandDeals.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const growthRecommendations = pgTable('growth_recommendations', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(),
  category: text('category').notNull().default('Content Format'),
  actionTitle: text('action_title').notNull(),
  whyRecommended: text('why_recommended').notNull(),
  expectedObjective: text('expected_objective').notNull(),
  successMetric: text('success_metric').notNull(),
  status: text('status').notNull().default('active'), // active | applied | dismissed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  type: text('type').notNull().default('publish'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull().default(''),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
