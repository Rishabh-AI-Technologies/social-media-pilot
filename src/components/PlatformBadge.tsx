import React from 'react';
import type { SocialPlatform } from '../services/platforms/capabilities.ts';

export const PLATFORM_META: Record<
  SocialPlatform,
  { name: string; short: string; color: string; bg: string }
> = {
  instagram: {
    name: 'Instagram',
    short: 'IG',
    color: '#E1306C',
    bg: '#FDF2F6',
  },
  facebook: {
    name: 'Facebook',
    short: 'FB',
    color: '#1877F2',
    bg: '#EFF6FF',
  },
  whatsapp: {
    name: 'WhatsApp',
    short: 'WA',
    color: '#18A66A',
    bg: '#EAF7F0',
  },
  linkedin: {
    name: 'LinkedIn',
    short: 'IN',
    color: '#0A66C2',
    bg: '#EEF5FC',
  },
  x: {
    name: 'X (Twitter)',
    short: 'X',
    color: '#19242D',
    bg: '#F3F5F7',
  },
};

export function PlatformIcon({
  platform,
  size = 18,
}: {
  platform: SocialPlatform | string;
  size?: number;
}) {
  const key = (platform?.toLowerCase() || 'instagram') as SocialPlatform;
  const meta = PLATFORM_META[key] ?? PLATFORM_META.instagram;

  return (
    <span
      className="inline-flex items-center justify-center rounded-md font-semibold shrink-0 select-none"
      style={{
        width: size + 10,
        height: size + 10,
        backgroundColor: meta.bg,
        color: meta.color,
        fontSize: Math.max(10, Math.round(size * 0.56)),
      }}
      title={meta.name}
    >
      {key === 'instagram' && (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      )}
      {key === 'facebook' && (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      )}
      {key === 'whatsapp' && (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      )}
      {key === 'linkedin' && (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
          <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
        </svg>
      )}
      {key === 'x' && (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      )}
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F6F8F7] text-[#5C6B73] text-xs font-medium ${className}`}
      >
        {alt.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('en-IN');
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
