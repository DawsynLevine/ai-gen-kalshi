// Small inline icons. Platform marks are simplified glyphs used only to label which platform a row is.
import { useId } from 'react';
import type { Platform } from './api';

type P = { size?: number };

export const TikTokIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <g fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 10.5a4.5 4.5 0 1 0 4.5 4.5V3.5c.6 2.6 2.4 4.3 5 4.6" stroke="#25F4EE" transform="translate(-0.8,-0.6)" />
      <path d="M10 10.5a4.5 4.5 0 1 0 4.5 4.5V3.5c.6 2.6 2.4 4.3 5 4.6" stroke="#FE2C55" transform="translate(0.8,0.6)" />
      <path d="M10 10.5a4.5 4.5 0 1 0 4.5 4.5V3.5c.6 2.6 2.4 4.3 5 4.6" stroke="#fff" />
    </g>
  </svg>
);

export const InstagramIcon = ({ size = 22 }: P) => {
  const id = 'ig' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <defs>
      <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#FEDA75" /><stop offset=".35" stopColor="#FA7E1E" />
        <stop offset=".6" stopColor="#D62976" /><stop offset=".85" stopColor="#962FBF" /><stop offset="1" stopColor="#4F5BD5" />
      </linearGradient>
    </defs>
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke={`url(#${id})`} strokeWidth="2.4" />
    <circle cx="12" cy="12" r="4.3" fill="none" stroke={`url(#${id})`} strokeWidth="2.4" />
    <circle cx="17.4" cy="6.6" r="1.4" fill={`url(#${id})`} />
  </svg>
  );
};

export const FacebookIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="#1877F2" />
    <path d="M13.2 20v-6.4h2.2l.4-2.6h-2.6V9.4c0-.8.3-1.3 1.4-1.3h1.3V5.8c-.3 0-1-.1-2-.1-2.1 0-3.4 1.2-3.4 3.5V11H8.2v2.6h2.3V20z" fill="#fff" />
  </svg>
);

export const PlatformIcon = ({ platform, size }: P & { platform: Platform }) =>
  platform === 'tiktok' ? <TikTokIcon size={size} /> : platform === 'instagram' ? <InstagramIcon size={size} /> : <FacebookIcon size={size} />;

const line = (d: string, size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

export const BoltLogo = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden>
    <defs><linearGradient id="bolt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b18cff" /><stop offset="1" stopColor="#6d3cff" /></linearGradient></defs>
    <path d="M13.5 1.8 4.6 13.2h6.1l-1.9 9 9.6-12.1h-6.3z" fill="url(#bolt)" />
  </svg>
);
export const PlusIcon = () => line('M12 5v14M5 12h14');
export const UploadIcon = () => line('M12 16V4m0 0-5 5m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3', 40);
export const CloudIcon = () => (
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5H7z" /><path d="M12 15v-5m0 0-2 2m2-2 2 2" />
  </svg>
);
export const SendIcon = () => line('M22 2 11 13M22 2l-7 20-4-9-9-4z', 20);
export const GearIcon = () => line('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z', 22);
export const DotsIcon = () => line('M5 12h.01M12 12h.01M19 12h.01', 20);
export const XIcon = () => line('M18 6 6 18M6 6l12 12', 16);
export const FolderIcon = () => line('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 16);
export const GroupIcon = () => line('M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75', 20);
export const ActivityIcon = () => line('M22 12h-4l-3 9L9 3l-3 9H2', 20);
