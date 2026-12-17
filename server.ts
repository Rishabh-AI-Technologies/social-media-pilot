import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  affiliateLinks,
  analyticsSnapshots,
  audioTracks,
  auditLogs,
  brandDeals,
  competitors,
  contentPosts,
  conversations,
  growthRecommendations,
  mediaAssets,
  messages,
  notifications,
  platformPostVariants,
  revenueRecords,
  socialAccounts,
  trendItems,
  workspaces,
} from './src/db/schema.ts';
import { ensureUserAndWorkspace, seedInitialDemoWorkspace } from './src/db/workspace.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  generateGrowthIntelligence,
  generateInboxAssistance,
  generateSocialContent,
  generateTrendAndHashtags,
  generateVideoScriptPack,
} from './src/services/ai.ts';
import {
  PLATFORM_CAPABILITY_REGISTRY,
  validatePostForPlatform,
  type SocialPlatform,
} from './src/services/platforms/capabilities.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));

async function resolveWorkspace(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? 'creator@example.com';
  const name = (req.user!.name as string | undefined) ?? email.split('@')[0];
  const picture = (req.user!.picture as string | undefined) ?? '';
  return ensureUserAndWorkspace(uid, email, name, picture);
}

async function logAudit(
  workspaceId: number,
  userId: number,
  action: string,
  entityType: string,
  entityId: string | number,
  details: string,
) {
  try {
    await db.insert(auditLogs).values({
      workspaceId,
      userId,
      action,
      entityType,
      entityId: String(entityId),
      details,
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'social-media-pilot' });
});

app.get('/api/capabilities', (_req: Request, res: Response) => {
  res.json({ platforms: PLATFORM_CAPABILITY_REGISTRY });
});

// Bootstrap full workspace payload
app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);

    const [
      accounts,
      assets,
      posts,
      variants,
      snapshots,
      competitorRows,
      trends,
      tracks,
      convoRows,
      deals,
      affiliates,
      revenues,
      recommendations,
      notifs,
      audits,
    ] = await Promise.all([
      db.select().from(socialAccounts).where(eq(socialAccounts.workspaceId, workspace.id)).orderBy(socialAccounts.id),
      db.select().from(mediaAssets).where(eq(mediaAssets.workspaceId, workspace.id)).orderBy(desc(mediaAssets.id)),
      db.select().from(contentPosts).where(eq(contentPosts.workspaceId, workspace.id)).orderBy(desc(contentPosts.id)),
      db
        .select({
          id: platformPostVariants.id,
          postId: platformPostVariants.postId,
          accountId: platformPostVariants.accountId,
          platform: platformPostVariants.platform,
          caption: platformPostVariants.caption,
          hashtags: platformPostVariants.hashtags,
          status: platformPostVariants.status,
          retryCount: platformPostVariants.retryCount,
          lastError: platformPostVariants.lastError,
          externalPostUrl: platformPostVariants.externalPostUrl,
          publishedAt: platformPostVariants.publishedAt,
        })
        .from(platformPostVariants)
        .innerJoin(contentPosts, eq(platformPostVariants.postId, contentPosts.id))
        .where(eq(contentPosts.workspaceId, workspace.id)),
      db
        .select()
        .from(analyticsSnapshots)
        .where(eq(analyticsSnapshots.workspaceId, workspace.id))
        .orderBy(analyticsSnapshots.date),
      db.select().from(competitors).where(eq(competitors.workspaceId, workspace.id)).orderBy(desc(competitors.id)),
      db.select().from(trendItems).where(eq(trendItems.workspaceId, workspace.id)).orderBy(desc(trendItems.id)),
      db.select().from(audioTracks).where(eq(audioTracks.workspaceId, workspace.id)).orderBy(desc(audioTracks.popularityScore)),
      db
        .select()
        .from(conversations)
        .where(eq(conversations.workspaceId, workspace.id))
        .orderBy(desc(conversations.lastMessageAt)),
      db.select().from(brandDeals).where(eq(brandDeals.workspaceId, workspace.id)).orderBy(desc(brandDeals.id)),
      db.select().from(affiliateLinks).where(eq(affiliateLinks.workspaceId, workspace.id)).orderBy(desc(affiliateLinks.id)),
      db.select().from(revenueRecords).where(eq(revenueRecords.workspaceId, workspace.id)).orderBy(desc(revenueRecords.recordDate)),
      db
        .select()
        .from(growthRecommendations)
        .where(eq(growthRecommendations.workspaceId, workspace.id))
        .orderBy(desc(growthRecommendations.id)),
      db.select().from(notifications).where(eq(notifications.workspaceId, workspace.id)).orderBy(desc(notifications.id)),
      db.select().from(auditLogs).where(eq(auditLogs.workspaceId, workspace.id)).orderBy(desc(auditLogs.id)).limit(25),
    ]);

    const convoIds = convoRows.map((c) => c.id);
    const msgRows =
      convoIds.length > 0
        ? await db.select().from(messages).where(inArray(messages.conversationId, convoIds)).orderBy(messages.id)
        : [];

    res.json({
      user,
      workspace,
      capabilities: PLATFORM_CAPABILITY_REGISTRY,
      accounts,
      mediaAssets: assets,
      posts,
      variants,
      analyticsSnapshots: snapshots,
      competitors: competitorRows,
      trends,
      audioTracks: tracks,
      conversations: convoRows,
      messages: msgRows,
      brandDeals: deals,
      affiliateLinks: affiliates,
      revenueRecords: revenues,
      growthRecommendations: recommendations,
      notifications: notifs,
      auditLogs: audits,
    });
  } catch (error) {
    console.error('Bootstrap failed:', error);
    res.status(500).json({ error: 'Failed to load workspace data.' });
  }
});

// Workspace settings update
app.patch('/api/workspace', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const { name, brandName, brandVoice, timezone, defaultLanguage, notificationsEnabled, autoPublishConsent } =
      req.body ?? {};
    const [updated] = await db
      .update(workspaces)
      .set({
        ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
        ...(typeof brandName === 'string' && brandName.trim() ? { brandName: brandName.trim() } : {}),
        ...(typeof brandVoice === 'string' ? { brandVoice } : {}),
        ...(typeof timezone === 'string' ? { timezone } : {}),
        ...(typeof defaultLanguage === 'string' ? { defaultLanguage } : {}),
        ...(typeof notificationsEnabled === 'boolean' ? { notificationsEnabled } : {}),
        ...(typeof autoPublishConsent === 'boolean' ? { autoPublishConsent } : {}),
        updatedAt: new Date(),
      })
      .where(eq(workspaces.id, workspace.id))
      .returning();
    await logAudit(workspace.id, user.id, 'WORKSPACE_UPDATED', 'workspace', workspace.id, 'Updated workspace preferences.');
    res.json({ workspace: updated });
  } catch (error) {
    console.error('Update workspace error:', error);
    res.status(500).json({ error: 'Failed to update workspace settings.' });
  }
});

// Export workspace data (GDPR / data portability)
app.get('/api/workspace/export', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const [accounts, posts, deals, revenues] = await Promise.all([
      db.select().from(socialAccounts).where(eq(socialAccounts.workspaceId, workspace.id)),
      db.select().from(contentPosts).where(eq(contentPosts.workspaceId, workspace.id)),
      db.select().from(brandDeals).where(eq(brandDeals.workspaceId, workspace.id)),
      db.select().from(revenueRecords).where(eq(revenueRecords.workspaceId, workspace.id)),
    ]);
    await logAudit(workspace.id, user.id, 'DATA_EXPORTED', 'workspace', workspace.id, 'Exported workspace JSON archive.');
    res.json({ exportedAt: new Date().toISOString(), workspace, accounts, posts, deals, revenues });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export workspace data.' });
  }
});

// Reset demo workspace data
app.post('/api/workspace/reset-demo', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    await Promise.all([
      db.delete(socialAccounts).where(eq(socialAccounts.workspaceId, workspace.id)),
      db.delete(mediaAssets).where(eq(mediaAssets.workspaceId, workspace.id)),
      db.delete(contentPosts).where(eq(contentPosts.workspaceId, workspace.id)),
      db.delete(competitors).where(eq(competitors.workspaceId, workspace.id)),
      db.delete(trendItems).where(eq(trendItems.workspaceId, workspace.id)),
      db.delete(audioTracks).where(eq(audioTracks.workspaceId, workspace.id)),
      db.delete(brandDeals).where(eq(brandDeals.workspaceId, workspace.id)),
      db.delete(affiliateLinks).where(eq(affiliateLinks.workspaceId, workspace.id)),
      db.delete(revenueRecords).where(eq(revenueRecords.workspaceId, workspace.id)),
      db.delete(growthRecommendations).where(eq(growthRecommendations.workspaceId, workspace.id)),
      db.delete(notifications).where(eq(notifications.workspaceId, workspace.id)),
    ]);
    await seedInitialDemoWorkspace(workspace.id, user.id);
    res.json({ ok: true });
  } catch (error) {
    console.error('Reset demo error:', error);
    res.status(500).json({ error: 'Failed to reset demo workspace.' });
  }
});

// Social Accounts CRUD + OAuth Connection Simulation (No password inputs ever)
app.post('/api/accounts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const { platform, handle, displayName, followersCount, isDemoMode } = req.body ?? {};
    const validPlatforms: SocialPlatform[] = ['instagram', 'facebook', 'whatsapp', 'linkedin', 'x'];
    if (!validPlatforms.includes(platform)) {
      res.status(400).json({ error: 'Unsupported social platform.' });
      return;
    }
    if (!handle || !displayName) {
      res.status(400).json({ error: 'Handle and display name are required.' });
      return;
    }

    const tokenExpiresAt = new Date(Date.now() + 60 * 86400000);
    const [account] = await db
      .insert(socialAccounts)
      .values({
        workspaceId: workspace.id,
        platform,
        handle: String(handle).trim(),
        displayName: String(displayName).trim(),
        avatarUrl: '/src/assets/images/avatar_creator_profile_1797526643084.jpg',
        followersCount: Number(followersCount) || 1250,
        followingCount: 180,
        status: 'connected',
        publishPermission: true,
        inboxPermission: platform !== 'linkedin',
        analyticsPermission: true,
        isDemoMode: Boolean(isDemoMode ?? true),
        tokenExpiresAt,
      })
      .returning();

    await logAudit(workspace.id, user.id, 'ACCOUNT_CONNECTED', 'social_account', account.id, `Connected ${platform} (${handle})`);
    res.status(201).json({ account });
  } catch (error) {
    console.error('Connect account error:', error);
    res.status(500).json({ error: 'Failed to connect account.' });
  }
});

app.patch('/api/accounts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    const { action, publishPermission, inboxPermission, analyticsPermission } = req.body ?? {};

    const existing = await db
      .select()
      .from(socialAccounts)
      .where(and(eq(socialAccounts.id, id), eq(socialAccounts.workspaceId, workspace.id)));
    if (existing.length === 0) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const updates: Record<string, unknown> = { lastSyncedAt: new Date() };
    if (action === 'reconnect') {
      updates.status = 'connected';
      updates.publishPermission = true;
      updates.tokenExpiresAt = new Date(Date.now() + 60 * 86400000);
    } else if (action === 'disconnect') {
      updates.status = 'disconnected';
      updates.publishPermission = false;
    }
    if (typeof publishPermission === 'boolean') updates.publishPermission = publishPermission;
    if (typeof inboxPermission === 'boolean') updates.inboxPermission = inboxPermission;
    if (typeof analyticsPermission === 'boolean') updates.analyticsPermission = analyticsPermission;

    const [updated] = await db
      .update(socialAccounts)
      .set(updates)
      .where(and(eq(socialAccounts.id, id), eq(socialAccounts.workspaceId, workspace.id)))
      .returning();

    await logAudit(
      workspace.id,
      user.id,
      `ACCOUNT_${String(action || 'UPDATED').toUpperCase()}`,
      'social_account',
      id,
      `Updated ${updated.platform} (${updated.handle})`,
    );
    res.json({ account: updated });
  } catch (error) {
    console.error('Update account error:', error);
    res.status(500).json({ error: 'Failed to update account.' });
  }
});

app.delete('/api/accounts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    await db
      .delete(socialAccounts)
      .where(and(eq(socialAccounts.id, id), eq(socialAccounts.workspaceId, workspace.id)));
    await logAudit(workspace.id, user.id, 'ACCOUNT_REMOVED', 'social_account', id, 'Removed social account from workspace.');
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to remove account.' });
  }
});

// Media Assets Library (Images, Brand Templates, Photo-to-Video Exports)
app.post('/api/media', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { title, type, aspectRatio, mimeType, url, tags, width, height, durationSec } = req.body ?? {};
    if (!title || !url) {
      res.status(400).json({ error: 'Title and media URL/data are required.' });
      return;
    }
    const [asset] = await db
      .insert(mediaAssets)
      .values({
        workspaceId: workspace.id,
        title: String(title).trim(),
        type: type || 'image',
        aspectRatio: aspectRatio || '1:1',
        mimeType: mimeType || 'image/png',
        url: String(url),
        tags: String(tags || ''),
        width: Number(width) || 1080,
        height: Number(height) || 1080,
        durationSec: Number(durationSec) || 0,
      })
      .returning();
    res.status(201).json({ asset });
  } catch (error) {
    console.error('Create media asset error:', error);
    res.status(500).json({ error: 'Failed to save media asset.' });
  }
});

app.delete('/api/media/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    await db.delete(mediaAssets).where(and(eq(mediaAssets.id, id), eq(mediaAssets.workspaceId, workspace.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete media asset error:', error);
    res.status(500).json({ error: 'Failed to delete media asset.' });
  }
});

// Gemini AI Routes
app.post('/api/ai/content', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { topic, contentType, tone, language, actionMode, existingText } = req.body ?? {};
    if (!topic && !existingText) {
      res.status(400).json({ error: 'Please provide a topic or text to refine.' });
      return;
    }
    const result = await generateSocialContent({
      topic: String(topic || 'Brand update'),
      brandName: workspace.brandName,
      brandVoice: workspace.brandVoice,
      contentType: String(contentType || 'promotional'),
      tone: String(tone || 'engaging'),
      language: String(language || workspace.defaultLanguage),
      actionMode,
      existingText,
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('AI content error:', error);
    const msg = error instanceof Error ? error.message : 'AI content generation failed.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/video-script', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { topic, template, slideCount, aspectRatio } = req.body ?? {};
    if (!topic) {
      res.status(400).json({ error: 'Please provide a video topic.' });
      return;
    }
    const result = await generateVideoScriptPack({
      topic: String(topic),
      template: String(template || 'Product promotion'),
      brandName: workspace.brandName,
      slideCount: Math.max(1, Math.min(8, Number(slideCount) || 3)),
      aspectRatio: String(aspectRatio || '9:16'),
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('AI video script error:', error);
    const msg = error instanceof Error ? error.message : 'AI video script generation failed.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/trends', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { niche, region, platform } = req.body ?? {};
    const result = await generateTrendAndHashtags({
      niche: String(niche || workspace.brandName),
      region: String(region || 'India'),
      platform: String(platform || 'instagram'),
    });

    if (Array.isArray(result.trends) && result.trends.length > 0) {
      const inserted = await db
        .insert(trendItems)
        .values(
          result.trends.map((t) => ({
            workspaceId: workspace.id,
            topic: t.topic,
            platform: String(platform || 'instagram'),
            region: String(region || 'India'),
            category: t.category,
            risingKeywords: t.risingKeywords.join(', '),
            hashtags: [...t.nicheHashtags, ...t.broadHashtags, ...t.locationHashtags].join(' '),
            freshness: t.freshness,
            sourceLabel: 'Gemini Trend Intelligence',
            isSaved: false,
          })),
        )
        .returning();
      res.json({ trends: inserted, details: result.trends });
      return;
    }
    res.json({ trends: [], details: [] });
  } catch (error: unknown) {
    console.error('AI trends error:', error);
    const msg = error instanceof Error ? error.message : 'Trend research failed.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/growth-refresh', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const [accounts, snapshots, posts, competitorRows] = await Promise.all([
      db.select().from(socialAccounts).where(eq(socialAccounts.workspaceId, workspace.id)),
      db.select().from(analyticsSnapshots).where(eq(analyticsSnapshots.workspaceId, workspace.id)),
      db.select().from(contentPosts).where(eq(contentPosts.workspaceId, workspace.id)),
      db.select().from(competitors).where(eq(competitors.workspaceId, workspace.id)),
    ]);

    const accountSummaries = accounts.map((acc) => {
      const accSnaps = snapshots.filter((s) => s.accountId === acc.id);
      const totalImpr = accSnaps.reduce((sum, s) => sum + s.impressions, 0);
      const totalEng = accSnaps.reduce((sum, s) => sum + s.likes + s.comments + s.shares + s.saves, 0);
      return {
        platform: acc.platform,
        handle: acc.handle,
        followers: acc.followersCount,
        impressions: totalImpr,
        engagementRate: totalImpr > 0 ? Number(((totalEng / totalImpr) * 100).toFixed(2)) : 0,
      };
    });

    const aiRes = await generateGrowthIntelligence({
      brandName: workspace.brandName,
      accountSummaries,
      topPostTopics: posts.slice(0, 5).map((p) => p.title),
      competitorNotes: competitorRows.map((c) => `${c.name} (${c.platform}): ${c.topFormat}, ${c.notes}`),
    });

    const created = await db
      .insert(growthRecommendations)
      .values(
        aiRes.recommendations.map((rec) => ({
          workspaceId: workspace.id,
          platform: rec.platform.toLowerCase(),
          category: rec.category,
          actionTitle: rec.actionTitle,
          whyRecommended: rec.whyRecommended,
          expectedObjective: rec.expectedObjective,
          successMetric: rec.successMetric,
          status: 'active',
        })),
      )
      .returning();

    res.json({ recommendations: created });
  } catch (error: unknown) {
    console.error('Growth intelligence error:', error);
    const msg = error instanceof Error ? error.message : 'Growth Intelligence analysis failed.';
    res.status(500).json({ error: msg });
  }
});

// Content Posts & Smart Scheduler (with per-platform variants & validation)
app.post('/api/posts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const {
      title,
      topic,
      contentType,
      tone,
      language,
      caption,
      hashtags,
      cta,
      mediaAssetId,
      mediaUrl,
      status,
      scheduledAt,
      timezone,
      isRecurring,
      recurrenceRule,
      targetAccountIds,
      variantCaptions,
    } = req.body ?? {};

    if (!title || !caption) {
      res.status(400).json({ error: 'Post title and caption are required.' });
      return;
    }

    const accountIds: number[] = Array.isArray(targetAccountIds) ? targetAccountIds.map(Number) : [];
    const targetAccounts =
      accountIds.length > 0
        ? await db
            .select()
            .from(socialAccounts)
            .where(and(eq(socialAccounts.workspaceId, workspace.id), inArray(socialAccounts.id, accountIds)))
        : [];

    for (const acc of targetAccounts) {
      const cap = variantCaptions?.[acc.platform] ?? caption;
      const check = validatePostForPlatform(acc.platform as SocialPlatform, String(cap));
      if (!check.valid) {
        res.status(400).json({ error: check.warnings[0] || 'Validation failed for target platform.' });
        return;
      }
    }

    const requestedStatus = status || (scheduledAt ? 'scheduled' : 'draft');
    const publishedNow = requestedStatus === 'published';

    const [post] = await db
      .insert(contentPosts)
      .values({
        workspaceId: workspace.id,
        title: String(title).trim(),
        topic: String(topic || ''),
        contentType: String(contentType || 'promotional'),
        tone: String(tone || 'engaging'),
        language: String(language || workspace.defaultLanguage),
        caption: String(caption),
        hashtags: String(hashtags || ''),
        cta: String(cta || ''),
        mediaAssetId: mediaAssetId ? Number(mediaAssetId) : null,
        mediaUrl: String(mediaUrl || ''),
        status: requestedStatus,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        publishedAt: publishedNow ? new Date() : null,
        timezone: String(timezone || workspace.timezone),
        isRecurring: Boolean(isRecurring),
        recurrenceRule: String(recurrenceRule || ''),
      })
      .returning();

    let createdVariants: Array<typeof platformPostVariants.$inferSelect> = [];
    if (targetAccounts.length > 0) {
      createdVariants = await db
        .insert(platformPostVariants)
        .values(
          targetAccounts.map((acc) => {
            const isExpiredOrBlocked = acc.status !== 'connected' || !acc.publishPermission;
            return {
              postId: post.id,
              accountId: acc.id,
              platform: acc.platform,
              caption: String(variantCaptions?.[acc.platform] ?? caption),
              hashtags: String(hashtags || ''),
              status:
                requestedStatus === 'published'
                  ? isExpiredOrBlocked
                    ? 'failed'
                    : 'published'
                  : requestedStatus === 'scheduled'
                    ? 'queued'
                    : 'draft',
              lastError:
                requestedStatus === 'published' && isExpiredOrBlocked
                  ? `${acc.platform} account is ${acc.status} or lacks publishing permission.`
                  : '',
              publishedAt: publishedNow && !isExpiredOrBlocked ? new Date() : null,
            };
          }),
        )
        .returning();
    }

    if (publishedNow || requestedStatus === 'scheduled') {
      await db.insert(notifications).values({
        workspaceId: workspace.id,
        type: 'publish',
        title: publishedNow ? `Published: ${post.title}` : `Scheduled: ${post.title}`,
        message: `Queued across ${targetAccounts.length || 1} channel(s).`,
        isRead: false,
      });
    }

    await logAudit(workspace.id, user.id, 'POST_SAVED', 'content_post', post.id, `Saved post "${post.title}" as ${requestedStatus}`);
    res.status(201).json({ post, variants: createdVariants });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to save post.' });
  }
});

app.patch('/api/posts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    const { status, scheduledAt, title, caption, hashtags, action } = req.body ?? {};

    const existing = await db
      .select()
      .from(contentPosts)
      .where(and(eq(contentPosts.id, id), eq(contentPosts.workspaceId, workspace.id)));
    if (existing.length === 0) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof title === 'string') updates.title = title;
    if (typeof caption === 'string') updates.caption = caption;
    if (typeof hashtags === 'string') updates.hashtags = hashtags;
    if (scheduledAt !== undefined) updates.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;

    let nextStatus = status;
    if (action === 'publish_now') nextStatus = 'published';
    if (action === 'approve') nextStatus = 'approved';
    if (action === 'retry') nextStatus = 'scheduled';
    if (nextStatus) {
      updates.status = nextStatus;
      if (nextStatus === 'published') updates.publishedAt = new Date();
    }

    const [updated] = await db
      .update(contentPosts)
      .set(updates)
      .where(and(eq(contentPosts.id, id), eq(contentPosts.workspaceId, workspace.id)))
      .returning();

    if (nextStatus === 'published' || nextStatus === 'scheduled') {
      await db
        .update(platformPostVariants)
        .set({
          status: nextStatus === 'published' ? 'published' : 'queued',
          publishedAt: nextStatus === 'published' ? new Date() : null,
          lastError: '',
        })
        .where(eq(platformPostVariants.postId, id));
    }

    await logAudit(workspace.id, user.id, 'POST_UPDATED', 'content_post', id, `Updated post "${updated.title}"`);
    res.json({ post: updated });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ error: 'Failed to update post.' });
  }
});

app.delete('/api/posts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    await db.delete(contentPosts).where(and(eq(contentPosts.id, id), eq(contentPosts.workspaceId, workspace.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});

// Unified Inbox + AI Reply Assistant
app.post('/api/inbox/:id/ai-assist', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    const { tone, translateTo } = req.body ?? {};
    const convos = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.workspaceId, workspace.id)));
    if (convos.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const convo = convos[0];
    const history = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, convo.id))
      .orderBy(messages.id);

    const latestCustomer = [...history].reverse().find((m) => m.senderType === 'customer') ?? history[history.length - 1];
    const assist = await generateInboxAssistance({
      platform: convo.platform,
      contactName: convo.contactName,
      messageHistory: history.map((m) => `${m.senderName}: ${m.body}`),
      latestMessage: latestCustomer?.body || convo.postContext,
      tone: String(tone || 'Friendly & Helpful'),
      brandVoice: workspace.brandVoice,
      translateTo: translateTo ? String(translateTo) : undefined,
    });

    await db
      .update(conversations)
      .set({
        classification: assist.classification,
        priority: assist.priority,
      })
      .where(eq(conversations.id, convo.id));

    res.json(assist);
  } catch (error: unknown) {
    console.error('Inbox AI assist error:', error);
    const msg = error instanceof Error ? error.message : 'AI reply assistance failed.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/inbox/:id/reply', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { user, workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    const { body } = req.body ?? {};
    if (!body || !String(body).trim()) {
      res.status(400).json({ error: 'Reply body cannot be empty.' });
      return;
    }
    const convos = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.workspaceId, workspace.id)));
    if (convos.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const [msg] = await db
      .insert(messages)
      .values({
        conversationId: id,
        senderType: 'agent',
        senderName: user.name || workspace.brandName,
        body: String(body).trim(),
        isApproved: true,
      })
      .returning();

    await db
      .update(conversations)
      .set({ unreadCount: 0, lastMessageAt: new Date() })
      .where(eq(conversations.id, id));

    res.status(201).json({ message: msg });
  } catch (error) {
    console.error('Send reply error:', error);
    res.status(500).json({ error: 'Failed to send reply.' });
  }
});

app.patch('/api/inbox/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const id = Number(req.params.id);
    const { status, labels, notes, priority, unreadCount } = req.body ?? {};
    const [updated] = await db
      .update(conversations)
      .set({
        ...(typeof status === 'string' ? { status } : {}),
        ...(typeof labels === 'string' ? { labels } : {}),
        ...(typeof notes === 'string' ? { notes } : {}),
        ...(typeof priority === 'string' ? { priority } : {}),
        ...(typeof unreadCount === 'number' ? { unreadCount } : {}),
      })
      .where(and(eq(conversations.id, id), eq(conversations.workspaceId, workspace.id)))
      .returning();
    res.json({ conversation: updated });
  } catch (error) {
    console.error('Update conversation error:', error);
    res.status(500).json({ error: 'Failed to update conversation.' });
  }
});

// Competitors CRUD
app.post('/api/competitors', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { name, platform, handle, profileUrl, followersCount, postsPerWeek, avgEngagementRate, topFormat, topHashtags, notes } =
      req.body ?? {};
    if (!name || !platform || !handle) {
      res.status(400).json({ error: 'Competitor name, platform, and handle are required.' });
      return;
    }
    const [competitor] = await db
      .insert(competitors)
      .values({
        workspaceId: workspace.id,
        name: String(name).trim(),
        platform: String(platform),
        handle: String(handle).trim(),
        profileUrl: String(profileUrl || ''),
        followersCount: Number(followersCount) || 10000,
        postsPerWeek: Number(postsPerWeek) || 4,
        avgEngagementRate: Number(avgEngagementRate) || 3.0,
        topFormat: String(topFormat || 'Reels / Short Video'),
        topHashtags: String(topHashtags || ''),
        notes: String(notes || ''),
        isEstimated: true,
      })
      .returning();
    res.status(201).json({ competitor });
  } catch (error) {
    console.error('Add competitor error:', error);
    res.status(500).json({ error: 'Failed to add competitor.' });
  }
});

app.delete('/api/competitors/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    await db
      .delete(competitors)
      .where(and(eq(competitors.id, Number(req.params.id)), eq(competitors.workspaceId, workspace.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete competitor error:', error);
    res.status(500).json({ error: 'Failed to delete competitor.' });
  }
});

// Trend & Audio Save Toggles
app.patch('/api/trends/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { isSaved } = req.body ?? {};
    const [trend] = await db
      .update(trendItems)
      .set({ isSaved: Boolean(isSaved) })
      .where(and(eq(trendItems.id, Number(req.params.id)), eq(trendItems.workspaceId, workspace.id)))
      .returning();
    res.json({ trend });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update trend item.' });
  }
});

app.patch('/api/audio/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { isSaved } = req.body ?? {};
    const [track] = await db
      .update(audioTracks)
      .set({ isSaved: Boolean(isSaved) })
      .where(and(eq(audioTracks.id, Number(req.params.id)), eq(audioTracks.workspaceId, workspace.id)))
      .returning();
    res.json({ track });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update audio track.' });
  }
});

// Growth Recommendation Status Update
app.patch('/api/growth/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { status } = req.body ?? {};
    const [recommendation] = await db
      .update(growthRecommendations)
      .set({ status: String(status || 'applied') })
      .where(
        and(eq(growthRecommendations.id, Number(req.params.id)), eq(growthRecommendations.workspaceId, workspace.id)),
      )
      .returning();
    res.json({ recommendation });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update recommendation.' });
  }
});

// Monetization: Brand Deals CRM, Affiliate UTM Links, Revenue Ledger
app.post('/api/monetization/deals', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { brandName, contactEmail, platform, stage, dealValue, currency, deliverables, dueDate, notes } =
      req.body ?? {};
    if (!brandName) {
      res.status(400).json({ error: 'Brand name is required.' });
      return;
    }
    const [deal] = await db
      .insert(brandDeals)
      .values({
        workspaceId: workspace.id,
        brandName: String(brandName).trim(),
        contactEmail: String(contactEmail || ''),
        platform: String(platform || 'instagram'),
        stage: String(stage || 'new_opportunity'),
        dealValue: Number(dealValue) || 0,
        currency: String(currency || 'INR'),
        deliverables: String(deliverables || ''),
        dueDate: String(dueDate || ''),
        notes: String(notes || ''),
      })
      .returning();
    res.status(201).json({ deal });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create brand collaboration.' });
  }
});

app.patch('/api/monetization/deals/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { stage, dealValue, notes } = req.body ?? {};
    const [deal] = await db
      .update(brandDeals)
      .set({
        ...(typeof stage === 'string' ? { stage } : {}),
        ...(typeof dealValue === 'number' ? { dealValue } : {}),
        ...(typeof notes === 'string' ? { notes } : {}),
      })
      .where(and(eq(brandDeals.id, Number(req.params.id)), eq(brandDeals.workspaceId, workspace.id)))
      .returning();
    res.json({ deal });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update brand deal.' });
  }
});

app.post('/api/monetization/affiliates', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { campaignName, productName, destinationUrl, utmSource, utmMedium, utmCampaign, commissionRate } =
      req.body ?? {};
    if (!campaignName || !destinationUrl) {
      res.status(400).json({ error: 'Campaign name and destination URL are required.' });
      return;
    }
    const shortCode = `smp-${Math.random().toString(36).slice(2, 7)}`;
    const [link] = await db
      .insert(affiliateLinks)
      .values({
        workspaceId: workspace.id,
        campaignName: String(campaignName).trim(),
        productName: String(productName || campaignName).trim(),
        destinationUrl: String(destinationUrl).trim(),
        utmSource: String(utmSource || 'instagram'),
        utmMedium: String(utmMedium || 'social'),
        utmCampaign: String(utmCampaign || 'campaign'),
        shortCode,
        clicks: 0,
        conversions: 0,
        commissionRate: Number(commissionRate) || 10,
        earnings: 0,
      })
      .returning();
    res.status(201).json({ link });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create affiliate UTM link.' });
  }
});

app.post('/api/monetization/revenue', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    const { type, source, title, amount, status, recordDate } = req.body ?? {};
    if (!title || amount === undefined) {
      res.status(400).json({ error: 'Title and amount are required.' });
      return;
    }
    const [record] = await db
      .insert(revenueRecords)
      .values({
        workspaceId: workspace.id,
        type: String(type || 'income'),
        source: String(source || 'sponsorship'),
        title: String(title).trim(),
        amount: Number(amount) || 0,
        status: String(status || 'paid'),
        recordDate: String(recordDate || new Date().toISOString().slice(0, 10)),
      })
      .returning();
    res.status(201).json({ record });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save revenue record.' });
  }
});

// Mark notifications read
app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { workspace } = await resolveWorkspace(req);
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.workspaceId, workspace.id));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Social Media Pilot server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
