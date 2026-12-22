import { cn } from '@/src/utils/cn';

interface BrandMarkProps {
  tone?: 'dark' | 'light';
  className?: string;
}

export function BrandMark({ tone = 'dark', className }: BrandMarkProps) {
  const isLight = tone === 'light';

  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="24"
          height="24"
          rx="6"
          className={isLight ? 'fill-white' : 'fill-[#0F2544] dark:fill-primary'}
        />
        <path
          d="M6.5 16.5V7.5L12 12.25L17.5 7.5V16.5"
          stroke={isLight ? '#0F2544' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          'font-display text-base font-semibold tracking-tight',
          isLight ? 'text-white' : 'text-foreground'
        )}
      >
        Meridian
      </span>
    </span>
  );
}
