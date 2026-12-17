export type SocialPlatform = 'instagram' | 'facebook' | 'whatsapp' | 'linkedin' | 'x';

export type CapabilityLevel =
  | 'Available'
  | 'Available after approval'
  | 'Available with limitations'
  | 'Manual only'
  | 'Not supported';

export interface PlatformCapabilitySpec {
  platform: SocialPlatform;
  label: string;
  apiVersion: string;
  authMethod: string;
  maxCaptionLength: number;
  supportedAspectRatios: string[];
  capabilities: {
    publishing: CapabilityLevel;
    scheduling: CapabilityLevel;
    analytics: CapabilityLevel;
    comments: CapabilityLevel;
    directMessages: CapabilityLevel;
    trendingAudio: CapabilityLevel;
  };
  notes: string;
  officialDocsUrl: string;
}

export const PLATFORM_CAPABILITY_REGISTRY: Record<SocialPlatform, PlatformCapabilitySpec> = {
  instagram: {
    platform: 'instagram',
    label: 'Instagram Business',
    apiVersion: 'Meta Graph API v21.0',
    authMethod: 'OAuth 2.0 (Meta Business Login)',
    maxCaptionLength: 2200,
    supportedAspectRatios: ['1:1', '4:5', '9:16', '16:9'],
    capabilities: {
      publishing: 'Available',
      scheduling: 'Available',
      analytics: 'Available',
      comments: 'Available',
      directMessages: 'Available with limitations',
      trendingAudio: 'Manual only',
    },
    notes: 'Direct publishing requires an Instagram Business or Creator account linked to a Facebook Page. DMs follow the 24-hour customer service window.',
    officialDocsUrl: 'https://developers.facebook.com/docs/instagram-platform',
  },
  facebook: {
    platform: 'facebook',
    label: 'Facebook Pages',
    apiVersion: 'Meta Graph API v21.0',
    authMethod: 'OAuth 2.0 (Pages Manage Permissions)',
    maxCaptionLength: 63206,
    supportedAspectRatios: ['1:1', '4:5', '16:9', '9:16'],
    capabilities: {
      publishing: 'Available',
      scheduling: 'Available',
      analytics: 'Available',
      comments: 'Available',
      directMessages: 'Available with limitations',
      trendingAudio: 'Available after approval',
    },
    notes: 'Supports Page posts, Reels, and Page Insights. Messenger replies require active 24h messaging window or approved message tags.',
    officialDocsUrl: 'https://developers.facebook.com/docs/pages-api',
  },
  whatsapp: {
    platform: 'whatsapp',
    label: 'WhatsApp Business',
    apiVersion: 'WhatsApp Cloud API v21.0',
    authMethod: 'OAuth 2.0 (Meta WABA System Token)',
    maxCaptionLength: 4096,
    supportedAspectRatios: ['1:1', '16:9', '9:16'],
    capabilities: {
      publishing: 'Available after approval',
      scheduling: 'Available after approval',
      analytics: 'Available with limitations',
      comments: 'Not supported',
      directMessages: 'Available',
      trendingAudio: 'Not supported',
    },
    notes: 'Replaces TikTok for regional compliance. Business-initiated broadcasts require Meta-approved message templates; customer-initiated chats allow free-form replies within 24 hours.',
    officialDocsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
  },
  linkedin: {
    platform: 'linkedin',
    label: 'LinkedIn',
    apiVersion: 'LinkedIn Marketing API 2025.01',
    authMethod: 'OAuth 2.0 (w_member_social / w_organization_social)',
    maxCaptionLength: 3000,
    supportedAspectRatios: ['1:1', '4:5', '16:9'],
    capabilities: {
      publishing: 'Available',
      scheduling: 'Available',
      analytics: 'Available with limitations',
      comments: 'Available with limitations',
      directMessages: 'Manual only',
      trendingAudio: 'Manual only',
    },
    notes: 'Organization Pages provide full post analytics and comment threads. Personal profile analytics and DMs are manual-only per LinkedIn API policy.',
    officialDocsUrl: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  },
  x: {
    platform: 'x',
    label: 'X (Twitter)',
    apiVersion: 'X API v2',
    authMethod: 'OAuth 2.0 PKCE',
    maxCaptionLength: 280,
    supportedAspectRatios: ['16:9', '1:1', '9:16'],
    capabilities: {
      publishing: 'Available with limitations',
      scheduling: 'Available with limitations',
      analytics: 'Available after approval',
      comments: 'Available with limitations',
      directMessages: 'Available after approval',
      trendingAudio: 'Not supported',
    },
    notes: 'Posting, media upload, and mention/DM endpoints depend on your X Developer API tier (Free, Basic, or Pro).',
    officialDocsUrl: 'https://developer.x.com/en/docs/x-api',
  },
};

export function validatePostForPlatform(
  platform: SocialPlatform,
  caption: string,
  aspectRatio?: string,
): { valid: boolean; warnings: string[] } {
  const spec = PLATFORM_CAPABILITY_REGISTRY[platform];
  const warnings: string[] = [];

  if (!caption.trim()) {
    warnings.push(`${spec.label}: Caption cannot be empty.`);
  }
  if (caption.length > spec.maxCaptionLength) {
    warnings.push(
      `${spec.label}: Caption exceeds ${spec.maxCaptionLength} characters (${caption.length} chars).`,
    );
  }
  if (aspectRatio && !spec.supportedAspectRatios.includes(aspectRatio)) {
    warnings.push(
      `${spec.label}: Recommended aspect ratios are ${spec.supportedAspectRatios.join(', ')}.`,
    );
  }
  if (platform === 'whatsapp') {
    warnings.push(
      'WhatsApp Business: Outbound broadcasts require a pre-approved Meta template unless replying inside a 24h customer window.',
    );
  }

  const hasHardError =
    !caption.trim() || caption.length > spec.maxCaptionLength;

  return { valid: !hasHardError, warnings };
}
