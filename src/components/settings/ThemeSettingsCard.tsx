import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePreference } from '@/src/types';
import { cn } from '@/src/utils/cn';

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    value: 'light',
    label: 'Light',
    description: 'High-contrast daylight slate canvas for desktop study and grading.',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Reduced-glare dark interface suited for evening coding and review.',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follow your operating system appearance preference automatically.',
    icon: Monitor,
  },
];

export function ThemeSettingsCard() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const handleSelect = (next: ThemePreference) => {
    setTheme(next);
    toast.success(`Theme set to ${next.charAt(0).toUpperCase() + next.slice(1)}`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance & theme</CardTitle>
        <CardDescription>
          Choose how Meridian appears across your browser session. Currently rendering{' '}
          <span className="font-medium text-foreground capitalize">{resolvedTheme}</span> mode.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="radiogroup"
          aria-label="Theme preference"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {THEME_OPTIONS.map(({ value, label, description, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleSelect(value)}
                className={cn(
                  'relative flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors cursor-pointer',
                  active
                    ? 'border-primary bg-accent/60 text-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted/60'
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-md',
                      active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </div>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">{label}</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
