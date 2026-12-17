import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL = 'gemini-4-hydrogen';

async function runJsonInteraction<T>(
  systemInstruction: string,
  prompt: string,
  schema: Record<string, unknown>,
): Promise<T> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    store: false,
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Empty response returned from Gemini AI.');
  }
  return JSON.parse(raw) as T;
}

export interface GeneratedContentBundle {
  variations: Array<{
    style: string;
    caption: string;
    cta: string;
    hashtags: string[];
    emojis: string[];
  }>;
  platformVariants: {
    instagram: string;
    facebook: string;
    whatsapp: string;
    linkedin: string;
    x: string;
  };
  originalityNotes: string;
  calendarSuggestion: string;
}

export async function generateSocialContent(params: {
  topic: string;
  brandName: string;
  brandVoice: string;
  contentType: string;
  tone: string;
  language: string;
  actionMode?: 'generate' | 'shorten' | 'expand' | 'grammar' | 'rephrase';
  existingText?: string;
}): Promise<GeneratedContentBundle> {
  const modeNote =
    params.actionMode && params.actionMode !== 'generate' && params.existingText
      ? `Transform mode: "${params.actionMode}". Base text to refine:\n"""${params.existingText}"""\n`
      : '';

  const prompt = `Create social media content for brand "${params.brandName}".
Brand voice: ${params.brandVoice}
Topic / Product / Idea: ${params.topic}
Content Type: ${params.contentType}
Tone: ${params.tone}
Language: ${params.language}
${modeNote}
Generate 3 distinct variations (with style label, caption, CTA, 5 balanced hashtags mixing niche + broad + location where helpful, and 3 emoji suggestions), plus tailored platform-specific adaptations for Instagram, Facebook, WhatsApp Business (concise broadcast/update style), LinkedIn (professional), and X (under 270 chars). Also include brief originality notes and a posting calendar recommendation. Do not promise viral reach.`;

  return runJsonInteraction<GeneratedContentBundle>(
    'You are a senior social media copywriter and strategist. Always return valid JSON matching the schema.',
    prompt,
    {
      type: 'object',
      properties: {
        variations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              style: { type: 'string' },
              caption: { type: 'string' },
              cta: { type: 'string' },
              hashtags: { type: 'array', items: { type: 'string' } },
              emojis: { type: 'array', items: { type: 'string' } },
            },
            required: ['style', 'caption', 'cta', 'hashtags', 'emojis'],
          },
        },
        platformVariants: {
          type: 'object',
          properties: {
            instagram: { type: 'string' },
            facebook: { type: 'string' },
            whatsapp: { type: 'string' },
            linkedin: { type: 'string' },
            x: { type: 'string' },
          },
          required: ['instagram', 'facebook', 'whatsapp', 'linkedin', 'x'],
        },
        originalityNotes: { type: 'string' },
        calendarSuggestion: { type: 'string' },
      },
      required: ['variations', 'platformVariants', 'originalityNotes', 'calendarSuggestion'],
    },
  );
}

export async function generateVideoScriptPack(params: {
  topic: string;
  template: string;
  brandName: string;
  slideCount: number;
  aspectRatio: string;
}): Promise<{
  hook: string;
  voiceoverScript: string;
  slideOverlays: string[];
  subtitles: string[];
  caption: string;
  hashtags: string[];
}> {
  const prompt = `Create a short-form photo-to-video script pack for "${params.brandName}".
Topic: ${params.topic}
Template: ${params.template}
Aspect ratio: ${params.aspectRatio}
Number of photo slides: ${params.slideCount}
Provide:
1. A punchy 2-second opening hook text
2. A concise 15-second voiceover script
3. Exactly ${params.slideCount} short on-screen overlay captions (max 7 words each)
4. 4 timed subtitle lines
5. Post caption & 5 relevant hashtags.`;

  return runJsonInteraction(
    'You are a short-form video director. Write crisp, high-retention visual overlays and natural narration.',
    prompt,
    {
      type: 'object',
      properties: {
        hook: { type: 'string' },
        voiceoverScript: { type: 'string' },
        slideOverlays: { type: 'array', items: { type: 'string' } },
        subtitles: { type: 'array', items: { type: 'string' } },
        caption: { type: 'string' },
        hashtags: { type: 'array', items: { type: 'string' } },
      },
      required: ['hook', 'voiceoverScript', 'slideOverlays', 'subtitles', 'caption', 'hashtags'],
    },
  );
}

export async function generateInboxAssistance(params: {
  platform: string;
  contactName: string;
  messageHistory: string[];
  latestMessage: string;
  tone: string;
  brandVoice: string;
  translateTo?: string;
}): Promise<{
  classification: 'enquiry' | 'complaint' | 'sales_opportunity' | 'feedback' | 'general';
  priority: 'normal' | 'high' | 'urgent';
  summary: string;
  suggestedReplies: Array<{ tone: string; reply: string }>;
  followUpAction: string;
  translatedText: string;
}> {
  const prompt = `Analyze this incoming customer message on ${params.platform} from "${params.contactName}".
Brand voice: ${params.brandVoice}
Requested reply tone: ${params.tone}
${params.translateTo ? `Translate the latest message into ${params.translateTo}.` : 'Provide English translation if non-English, or concise paraphrase.'}
Recent context:
${params.messageHistory.join('\n')}
Latest customer message:
"${params.latestMessage}"`;

  return runJsonInteraction(
    'You are a customer experience and social inbox assistant. Classify accurately and draft helpful, policy-safe replies for human approval.',
    prompt,
    {
      type: 'object',
      properties: {
        classification: { type: 'string' },
        priority: { type: 'string' },
        summary: { type: 'string' },
        suggestedReplies: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              tone: { type: 'string' },
              reply: { type: 'string' },
            },
            required: ['tone', 'reply'],
          },
        },
        followUpAction: { type: 'string' },
        translatedText: { type: 'string' },
      },
      required: [
        'classification',
        'priority',
        'summary',
        'suggestedReplies',
        'followUpAction',
        'translatedText',
      ],
    },
  );
}

export async function generateTrendAndHashtags(params: {
  niche: string;
  region: string;
  platform: string;
}): Promise<{
  trends: Array<{
    topic: string;
    category: string;
    risingKeywords: string[];
    nicheHashtags: string[];
    broadHashtags: string[];
    locationHashtags: string[];
    contentIdea: string;
    freshness: string;
  }>;
}> {
  const prompt = `Identify 4 practical, relevant content trends and hashtag clusters for niche "${params.niche}" in region "${params.region}" on ${params.platform}.
Avoid keyword stuffing or promising viral reach. Provide realistic, high-relevance niche, broad, and location hashtags.`;

  return runJsonInteraction(
    'You are a digital trend analyst. Recommend authentic, niche-aligned content opportunities.',
    prompt,
    {
      type: 'object',
      properties: {
        trends: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              category: { type: 'string' },
              risingKeywords: { type: 'array', items: { type: 'string' } },
              nicheHashtags: { type: 'array', items: { type: 'string' } },
              broadHashtags: { type: 'array', items: { type: 'string' } },
              locationHashtags: { type: 'array', items: { type: 'string' } },
              contentIdea: { type: 'string' },
              freshness: { type: 'string' },
            },
            required: [
              'topic',
              'category',
              'risingKeywords',
              'nicheHashtags',
              'broadHashtags',
              'locationHashtags',
              'contentIdea',
              'freshness',
            ],
          },
        },
      },
      required: ['trends'],
    },
  );
}

export async function generateGrowthIntelligence(params: {
  brandName: string;
  accountSummaries: Array<{
    platform: string;
    handle: string;
    followers: number;
    impressions: number;
    engagementRate: number;
  }>;
  topPostTopics: string[];
  competitorNotes: string[];
}): Promise<{
  recommendations: Array<{
    platform: string;
    category: string;
    actionTitle: string;
    whyRecommended: string;
    expectedObjective: string;
    successMetric: string;
  }>;
}> {
  const prompt = `Analyze historical workspace performance for "${params.brandName}" and generate 4 concrete, plain-language Growth Intelligence action cards.
Account summaries: ${JSON.stringify(params.accountSummaries)}
Recent content topics: ${params.topPostTopics.join(', ') || 'None yet'}
Competitor context: ${params.competitorNotes.join('; ') || 'None logged yet'}
Ground every recommendation in the observed metrics above. Explain: what action is recommended, why it is recommended, which platform it applies to, expected objective, and how success should be measured.`;

  return runJsonInteraction(
    'You are Growth Intelligence, an analytical social media strategist. Base advice strictly on observed account data.',
    prompt,
    {
      type: 'object',
      properties: {
        recommendations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              platform: { type: 'string' },
              category: { type: 'string' },
              actionTitle: { type: 'string' },
              whyRecommended: { type: 'string' },
              expectedObjective: { type: 'string' },
              successMetric: { type: 'string' },
            },
            required: [
              'platform',
              'category',
              'actionTitle',
              'whyRecommended',
              'expectedObjective',
              'successMetric',
            ],
          },
        },
      },
      required: ['recommendations'],
    },
  );
}
