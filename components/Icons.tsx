type P = { size?: number; color?: string };

const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  style: { flex: 'none' },
});

export const SunIcon = ({ size = 28, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
export const BoltIcon = ({ size = 28, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>
);
export const DropIcon = ({ size = 28, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></svg>
);
export const LayersIcon = ({ size = 28, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></svg>
);
export const WarnIcon = ({ size = 22, color = '#8A4B0F' }: P) => (
  <svg {...base(size, color)}><path d="M12 3l10 18H2L12 3z" /><path d="M12 10v5M12 18h.01" /></svg>
);
export const InfoIcon = ({ size = 20, color = '#8A4B0F' }: P) => (
  <svg {...base(size, color)}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>
);
export const CheckIcon = ({ size = 18, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><path d="M5 12l5 5 9-10" /></svg>
);
export const LockIcon = ({ size = 22, color = '#1E6B47' }: P) => (
  <svg {...base(size, color)}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
);
