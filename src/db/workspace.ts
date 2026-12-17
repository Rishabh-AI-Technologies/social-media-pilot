import { eq } from 'drizzle-orm';
import { db } from './index.ts';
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
  users,
  workspaces,
} from './schema.ts';

export async function ensureUserAndWorkspace(
  uid: string,
  email: string,
  name: string,
  avatarUrl: string,
) {
  try {
    const [user] = await db
      .insert(users)
      .values({ uid, email, name, avatarUrl })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, name: name || email.split('@')[0], avatarUrl },
      })
      .returning();

    const existingWorkspaces = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.ownerId, user.id));

    if (existingWorkspaces.length > 0) {
      return { user, workspace: existingWorkspaces[0], isNew: false };
    }

    const [workspace] = await db
      .insert(workspaces)
      .values({
        ownerId: user.id,
        name: `${user.name || 'Creator'}'s Pilot HQ`,
        brandName: "Johnny's Pizzeria",
        brandVoice:
          'Warm, energetic, appetizing, and community-first with clear weekend offers and authentic behind-the-scenes stories.',
        timezone: 'Asia/Kolkata',
        defaultLanguage: 'English',
      })
      .returning();

    await seedInitialDemoWorkspace(workspace.id, user.id);
    return { user, workspace, isNew: true };
  } catch (error) {
    console.error('Database user/workspace bootstrap failed:', error);
    throw new Error('Failed to load workspace data. Please try again.', { cause: error });
  }
}

export async function seedInitialDemoWorkspace(workspaceId: number, userId: number) {
  const now = new Date();
  const in14Days = new Date(now.getTime() + 14 * 86400000);
  const in2Days = new Date(now.getTime() + 2 * 86400000);

  const insertedAccounts = await db
    .insert(socialAccounts)
    .values([
      {
        workspaceId,
        platform: 'instagram',
        handle: '@johnnys_pizzeria',
        displayName: "Johnny's Pizzeria",
        avatarUrl: '/src/assets/images/brand_promo_dish_1797526642330.jpg',
        followersCount: 48200,
        followingCount: 640,
        status: 'connected',
        publishPermission: true,
        inboxPermission: true,
        analyticsPermission: true,
        isDemoMode: true,
        tokenExpiresAt: in14Days,
      },
      {
        workspaceId,
        platform: 'facebook',
        handle: 'johnnyspizzeria.page',
        displayName: "Johnny's Pizzeria Official",
        avatarUrl: '/src/assets/images/brand_promo_dish_1797526642330.jpg',
        followersCount: 31450,
        followingCount: 120,
        status: 'connected',
        publishPermission: true,
        inboxPermission: true,
        analyticsPermission: true,
        isDemoMode: true,
        tokenExpiresAt: in14Days,
      },
      {
        workspaceId,
        platform: 'whatsapp',
        handle: '+91 98201 44510',
        displayName: "Johnny's VIP Orders",
        avatarUrl: '/src/assets/images/brand_product_coffee_1797526639745.jpg',
        followersCount: 12840,
        followingCount: 0,
        status: 'connected',
        publishPermission: true,
        inboxPermission: true,
        analyticsPermission: true,
        isDemoMode: true,
        tokenExpiresAt: in14Days,
      },
      {
        workspaceId,
        platform: 'linkedin',
        handle: 'johnnys-artisanal-kitchen',
        displayName: "Johnny's Hospitality Group",
        avatarUrl: '/src/assets/images/brand_lifestyle_studio_1797526641957.jpg',
        followersCount: 9420,
        followingCount: 310,
        status: 'connected',
        publishPermission: true,
        inboxPermission: false,
        analyticsPermission: true,
        isDemoMode: true,
        tokenExpiresAt: in14Days,
      },
      {
        workspaceId,
        platform: 'x',
        handle: '@johnnys_bakes',
        displayName: "Johnny's Pizzeria",
        avatarUrl: '/src/assets/images/avatar_creator_profile_1797526643084.jpg',
        followersCount: 16380,
        followingCount: 412,
        status: 'expired',
        publishPermission: false,
        inboxPermission: false,
        analyticsPermission: true,
        isDemoMode: true,
        tokenExpiresAt: in2Days,
      },
    ])
    .returning();

  const insertedMedia = await db
    .insert(mediaAssets)
    .values([
      {
        workspaceId,
        title: 'Wood-Fired Burrata Sourdough Special',
        type: 'image',
        aspectRatio: '4:3',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/brand_promo_dish_1797526642330.jpg',
        tags: 'food,weekend-offer,featured',
        width: 1200,
        height: 900,
      },
      {
        workspaceId,
        title: 'Artisan Pour-Over Roast Pairing',
        type: 'image',
        aspectRatio: '1:1',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/brand_product_coffee_1797526639745.jpg',
        tags: 'beverage,product,carousel',
        width: 1080,
        height: 1080,
      },
      {
        workspaceId,
        title: 'Creator Studio Behind The Scenes',
        type: 'image',
        aspectRatio: '16:9',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/brand_lifestyle_studio_1797526641957.jpg',
        tags: 'bts,linkedin,storytelling',
        width: 1600,
        height: 900,
      },
    ])
    .returning();

  // Seed 14 days of realistic historical analytics snapshots (labeled clearly as demo baseline)
  const snapshotRows = [];
  for (let d = 13; d >= 0; d--) {
    const dateObj = new Date(now.getTime() - d * 86400000);
    const dateStr = dateObj.toISOString().slice(0, 10);
    for (const acc of insertedAccounts) {
      const baseMult =
        acc.platform === 'instagram'
          ? 1.0
          : acc.platform === 'facebook'
            ? 0.68
            : acc.platform === 'whatsapp'
              ? 0.42
              : acc.platform === 'x'
                ? 0.35
                : 0.25;
      const wave = 0.82 + ((14 - d) % 5) * 0.09;
      snapshotRows.push({
        workspaceId,
        accountId: acc.id,
        date: dateStr,
        followers: acc.followersCount - d * Math.round(28 * baseMult),
        newFollowers: Math.round((24 + (14 - d) * 2) * baseMult * wave),
        impressions: Math.round(14500 * baseMult * wave),
        reach: Math.round(10800 * baseMult * wave),
        likes: Math.round(620 * baseMult * wave),
        comments: Math.round(58 * baseMult * wave),
        shares: Math.round(92 * baseMult * wave),
        saves: Math.round(115 * baseMult * wave),
        videoViews: Math.round(8900 * baseMult * wave),
        watchTimeMin: Math.round(410 * baseMult * wave),
        profileVisits: Math.round(310 * baseMult * wave),
        linkClicks: Math.round(145 * baseMult * wave),
        isEstimated: true,
      });
    }
  }
  await db.insert(analyticsSnapshots).values(snapshotRows);

  const tomorrow = new Date(now.getTime() + 86400000);
  tomorrow.setHours(18, 30, 0, 0);
  const yesterday = new Date(now.getTime() - 86400000);
  const plus3Days = new Date(now.getTime() + 3 * 86400000);
  plus3Days.setHours(11, 0, 0, 0);

  const insertedPosts = await db
    .insert(contentPosts)
    .values([
      {
        workspaceId,
        title: 'Weekend Wood-Fired BOGO Offer',
        topic: 'Weekend Buy 1 Get 1 artisan sourdough pizza offer',
        contentType: 'promotional',
        tone: 'energetic',
        language: 'English',
        caption:
          'Weekend slices just got twice as good. Order any wood-fired burrata sourdough pizza this Friday–Sunday and unlock your second classic pie on us.',
        hashtags: '#ArtisanPizza #WeekendSpecial #WoodFired #SourdoughCrust',
        cta: 'Reserve your table or order via link in bio',
        mediaAssetId: insertedMedia[0].id,
        mediaUrl: insertedMedia[0].url,
        status: 'published',
        publishedAt: yesterday,
        timezone: 'Asia/Kolkata',
      },
      {
        workspaceId,
        title: 'Morning Pour-Over & Crust Pairing Reel',
        topic: 'Single-origin espresso and sourdough brunch pairing',
        contentType: 'product_ad',
        tone: 'warm',
        language: 'English',
        caption:
          'Crafted slow from first pour to final bake. Pair our single-origin pour-over roast with warm rosemary focaccia every morning 8–11 AM.',
        hashtags: '#SpecialtyCoffee #BrunchPairing #MorningRitual #CafeVibes',
        cta: 'Tap to preview our morning menu',
        mediaAssetId: insertedMedia[1].id,
        mediaUrl: insertedMedia[1].url,
        status: 'scheduled',
        scheduledAt: tomorrow,
        timezone: 'Asia/Kolkata',
      },
      {
        workspaceId,
        title: 'How Our Kitchen Scaled Creator Collaborations',
        topic: 'Behind the scenes scaling local creator partnerships',
        contentType: 'educational',
        tone: 'professional',
        language: 'English',
        caption:
          'Three operational shifts that helped our culinary team double repeat weekend bookings through local food creator tastings and WhatsApp VIP drops.',
        hashtags: '#HospitalityGrowth #CreatorMarketing #LocalBrand #BehindTheScenes',
        cta: 'Read the 3 takeaways below',
        mediaAssetId: insertedMedia[2].id,
        mediaUrl: insertedMedia[2].url,
        status: 'draft',
        scheduledAt: plus3Days,
        timezone: 'Asia/Kolkata',
      },
    ])
    .returning();

  await db.insert(platformPostVariants).values([
    {
      postId: insertedPosts[0].id,
      accountId: insertedAccounts[0].id,
      platform: 'instagram',
      caption: insertedPosts[0].caption,
      hashtags: insertedPosts[0].hashtags,
      status: 'published',
      publishedAt: yesterday,
    },
    {
      postId: insertedPosts[0].id,
      accountId: insertedAccounts[1].id,
      platform: 'facebook',
      caption: insertedPosts[0].caption,
      hashtags: insertedPosts[0].hashtags,
      status: 'published',
      publishedAt: yesterday,
    },
    {
      postId: insertedPosts[1].id,
      accountId: insertedAccounts[0].id,
      platform: 'instagram',
      caption: insertedPosts[1].caption,
      hashtags: insertedPosts[1].hashtags,
      status: 'queued',
    },
    {
      postId: insertedPosts[1].id,
      accountId: insertedAccounts[2].id,
      platform: 'whatsapp',
      caption: 'Morning VIP Alert: Single-origin pour-over + warm focaccia combo now open 8-11 AM.',
      hashtags: '',
      status: 'queued',
    },
  ]);

  const insertedConvos = await db
    .insert(conversations)
    .values([
      {
        workspaceId,
        accountId: insertedAccounts[0].id,
        platform: 'instagram',
        channelType: 'comment',
        contactName: 'Christopher Lewis',
        contactHandle: '@chris_lewis_eats',
        postContext: 'Weekend Wood-Fired BOGO Offer',
        labels: 'Product,Festive,Positive Feedback',
        priority: 'high',
        classification: 'enquiry',
        unreadCount: 1,
        status: 'open',
        notes: 'Interested in booking a group table of 8 this Saturday.',
        messagingWindowOpen: true,
      },
      {
        workspaceId,
        accountId: insertedAccounts[2].id,
        platform: 'whatsapp',
        channelType: 'whatsapp',
        contactName: 'Ananya Sharma',
        contactHandle: '+91 98112 30944',
        postContext: 'WhatsApp VIP Order Desk',
        labels: 'VIP Order,Gluten-Free',
        priority: 'urgent',
        classification: 'sales_opportunity',
        unreadCount: 2,
        status: 'starred',
        notes: 'Corporate catering enquiry for 40 boxes.',
        messagingWindowOpen: true,
      },
      {
        workspaceId,
        accountId: insertedAccounts[3].id,
        platform: 'linkedin',
        channelType: 'dm',
        contactName: 'Benjamin Scott',
        contactHandle: 'benjamin-scott-media',
        postContext: 'Hospitality Partnership Outreach',
        labels: 'Partnership Opportunity',
        priority: 'normal',
        classification: 'sales_opportunity',
        unreadCount: 1,
        status: 'open',
        notes: 'Co-branded tasting series proposal.',
        messagingWindowOpen: false,
      },
    ])
    .returning();

  await db.insert(messages).values([
    {
      conversationId: insertedConvos[0].id,
      senderType: 'customer',
      senderName: 'Christopher Lewis',
      body: 'Hi! Until when is this Buy 1 Get 1 weekend sourdough offer valid?',
    },
    {
      conversationId: insertedConvos[1].id,
      senderType: 'customer',
      senderName: 'Ananya Sharma',
      body: 'Hello team, can you deliver 40 artisan lunch boxes to Bandra Kurla Complex tomorrow by 12:30 PM?',
    },
    {
      conversationId: insertedConvos[2].id,
      senderType: 'customer',
      senderName: 'Benjamin Scott',
      body: 'That sounds great! Let us collaborate on a creator workshop series next month.',
    },
  ]);

  await db.insert(competitors).values([
    {
      workspaceId,
      name: 'Napoli Stone Oven',
      platform: 'instagram',
      handle: '@napolistoneoven',
      profileUrl: 'https://instagram.com/napolistoneoven',
      followersCount: 62400,
      postsPerWeek: 6.5,
      avgEngagementRate: 4.1,
      topFormat: '9:16 Reels (15–22s)',
      topHashtags: '#WoodFiredPizza #ArtisanFood #MumbaiEats',
      notes: 'Strong chef POV hooks in the first 2 seconds.',
      isEstimated: true,
    },
    {
      workspaceId,
      name: 'Roast & Hearth Co.',
      platform: 'linkedin',
      handle: 'roast-and-hearth',
      profileUrl: 'https://linkedin.com/company/roast-and-hearth',
      followersCount: 14800,
      postsPerWeek: 3.0,
      avgEngagementRate: 2.9,
      topFormat: 'Carousel Playbooks',
      topHashtags: '#FoodBusiness #Hospitality #RetailGrowth',
      notes: 'Consistent founder storytelling every Tuesday.',
      isEstimated: true,
    },
  ]);

  await db.insert(trendItems).values([
    {
      workspaceId,
      topic: '72-Hour Cold Fermented Dough Craft Reels',
      platform: 'instagram',
      region: 'India',
      category: 'Culinary & Craft',
      risingKeywords: 'sourdough hydration, wood fired crust, slow fermentation',
      hashtags: '#SlowFermentation #SourdoughCraft #MumbaiFoodies #ArtisanKitchen',
      freshness: 'Rising This Week',
      sourceLabel: 'Industry Trend Signal',
      isSaved: true,
    },
    {
      workspaceId,
      topic: 'WhatsApp VIP Flash Drops for Local Loyalists',
      platform: 'whatsapp',
      region: 'India',
      category: 'Retention Marketing',
      risingKeywords: 'vip menu drop, early access ordering, direct community',
      hashtags: '#WhatsAppMarketing #VIPClub #LocalEats',
      freshness: 'Steady Growth',
      sourceLabel: 'Channel Benchmark',
      isSaved: false,
    },
  ]);

  await db.insert(audioTracks).values([
    {
      workspaceId,
      title: 'Sunlit Espresso Groove',
      artist: 'Studio Atlas',
      platform: 'instagram',
      region: 'India',
      genre: 'Acoustic Chill',
      mood: 'Warm & Inviting',
      bpm: 108,
      durationSec: 30,
      licenseType: 'Royalty-Free Commercial',
      usageNotes: 'Cleared for organic reels and paid social ads.',
      popularityScore: 91,
      isSaved: true,
    },
    {
      workspaceId,
      title: 'Velocity Launch Pulse',
      artist: 'Kinetix Audio',
      platform: 'facebook',
      region: 'Global',
      genre: 'Modern Upbeat Electronic',
      mood: 'Energetic',
      bpm: 124,
      durationSec: 25,
      licenseType: 'Meta Sound Collection Licensed',
      usageNotes: 'Permitted for Facebook & Instagram business accounts.',
      popularityScore: 87,
      isSaved: false,
    },
    {
      workspaceId,
      title: 'Minimalist Horizon',
      artist: 'Nora Vane',
      platform: 'linkedin',
      region: 'Global',
      genre: 'Corporate Ambient',
      mood: 'Inspiring & Clean',
      bpm: 96,
      durationSec: 45,
      licenseType: 'Creative Commons Commercial (CC-BY)',
      usageNotes: 'Include artist credit in description when exporting.',
      popularityScore: 79,
      isSaved: false,
    },
  ]);

  const insertedDeals = await db
    .insert(brandDeals)
    .values([
      {
        workspaceId,
        brandName: 'Olitalia Extra Virgin Olive Oil',
        contactEmail: 'partnerships@olitalia-demo.example',
        platform: 'instagram',
        stage: 'in_progress',
        dealValue: 45000,
        currency: 'INR',
        deliverables: '2 Instagram Reels + 3 Story frames with swipe link',
        dueDate: new Date(now.getTime() + 7 * 86400000).toISOString().slice(0, 10),
        notes: 'Draft script approved by brand team.',
      },
      {
        workspaceId,
        brandName: 'Blue Tokai Roasters',
        contactEmail: 'creators@bluetokai-demo.example',
        platform: 'whatsapp',
        stage: 'negotiation',
        dealValue: 28000,
        currency: 'INR',
        deliverables: 'Morning pairing Reel + WhatsApp VIP promo blast',
        dueDate: new Date(now.getTime() + 12 * 86400000).toISOString().slice(0, 10),
        notes: 'Confirming affiliate commission tier.',
      },
    ])
    .returning();

  await db.insert(affiliateLinks).values([
    {
      workspaceId,
      campaignName: 'Artisan Coffee Gear Q4',
      productName: 'Origin Matte Pour-Over Kit',
      destinationUrl: 'https://example.com/origin-kit',
      utmSource: 'instagram',
      utmMedium: 'reel_bio',
      utmCampaign: 'morning_ritual_q4',
      shortCode: 'smp-origin-q4',
      clicks: 1284,
      conversions: 64,
      commissionRate: 15,
      earnings: 19200,
    },
  ]);

  await db.insert(revenueRecords).values([
    {
      workspaceId,
      type: 'income',
      source: 'sponsorship',
      title: 'Olitalia Culinary Integration (50% Deposit)',
      amount: 22500,
      status: 'paid',
      recordDate: new Date(now.getTime() - 4 * 86400000).toISOString().slice(0, 10),
      dealId: insertedDeals[0].id,
    },
    {
      workspaceId,
      type: 'income',
      source: 'affiliate',
      title: 'Origin Pour-Over Affiliate Payout',
      amount: 19200,
      status: 'paid',
      recordDate: new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 10),
    },
    {
      workspaceId,
      type: 'expense',
      source: 'production_cost',
      title: 'Studio Lighting & Props',
      amount: 4800,
      status: 'paid',
      recordDate: new Date(now.getTime() - 5 * 86400000).toISOString().slice(0, 10),
    },
  ]);

  await db.insert(growthRecommendations).values([
    {
      workspaceId,
      platform: 'instagram',
      category: 'Content Format',
      actionTitle: 'Publish 3 short 9:16 process Reels per week instead of static single images',
      whyRecommended:
        'Your last 14 days of Instagram snapshots show Reels driving 3.4x higher reach and 2.1x higher saves per impression.',
      expectedObjective: 'Lift weekly profile visits and non-follower discovery.',
      successMetric: 'Track Reels save rate (> 2.5%) and weekly follower conversion rate.',
      status: 'active',
    },
    {
      workspaceId,
      platform: 'whatsapp',
      category: 'Audience Conversion',
      actionTitle: 'Add a Friday 5:00 PM WhatsApp VIP menu broadcast for repeat diners',
      whyRecommended:
        'High-intent enquiries on WhatsApp convert fastest before weekend dinner peaks.',
      expectedObjective: 'Turn social followers into direct, zero-commission orders.',
      successMetric: 'Measure UTM click-through rate and confirmed weekend bookings.',
      status: 'active',
    },
    {
      workspaceId,
      platform: 'x',
      category: 'Account Health',
      actionTitle: 'Reconnect expired X (Twitter) OAuth token to resume scheduled threads',
      whyRecommended:
        'Your @johnnys_bakes X connection token is expired, pausing automated publishing and insights.',
      expectedObjective: 'Restore cross-platform distribution and unified analytics.',
      successMetric: 'Account status returns to Connected with active publish permissions.',
      status: 'active',
    },
  ]);

  await db.insert(notifications).values([
    {
      workspaceId,
      type: 'token_expiry',
      title: 'X (Twitter) connection requires reconnection',
      message: 'Token for @johnnys_bakes expired. Reconnect in Accounts to resume publishing.',
      isRead: false,
    },
    {
      workspaceId,
      type: 'inbox',
      title: 'Urgent WhatsApp enquiry from Ananya Sharma',
      message: '40-box corporate catering request for tomorrow 12:30 PM.',
      isRead: false,
    },
    {
      workspaceId,
      type: 'publish',
      title: 'Weekend Wood-Fired BOGO Offer published',
      message: 'Successfully delivered to Instagram and Facebook Pages.',
      isRead: true,
    },
  ]);

  await db.insert(auditLogs).values([
    {
      workspaceId,
      userId,
      action: 'WORKSPACE_INITIALIZED',
      entityType: 'workspace',
      entityId: String(workspaceId),
      details: 'Created workspace with baseline platform capability registry and starter demo dataset.',
    },
  ]);
}
