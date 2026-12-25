import React from 'react';
import { AppSettings } from '../types';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  colorScheme?: AppSettings['logoColor'];
  className?: string;
}

export const MegaToolsLogo: React.FC<LogoProps> = ({
  size = 'md',
  colorScheme = 'purple-blue',
  className = '',
}) => {
  const dims = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  const gradientColors =
    colorScheme === 'indigo-cyan'
      ? { start: '#4F46E5', end: '#06B6D4' }
      : colorScheme === 'emerald-blue'
      ? { start: '#10B981', end: '#3B82F6' }
      : { start: '#7C3AED', end: '#3B82F6' };

  const gradId = `megaLogoGrad-${colorScheme}-${size}`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={gradientColors.start} />
          <stop offset="100%" stopColor={gradientColors.end} />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill={`url(#${gradId})`} />
      <path
        d="M11 27V13L16.5 21L22 13V27"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25.5 14H31M28.25 14V27"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
