import { useState } from 'react';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Checkbox } from '@/src/components/ui/checkbox';
import { settingsService } from '@/src/services/settingsService';
import type { NotificationPreferences } from '@/src/types';

interface NotificationPreferencesCardProps {
  role: 'admin' | 'student';
}

const PREF_ITEMS: Array<{
  key: keyof NotificationPreferences;
  label: string;
  description: string;
}> = [
  {
    key: 'assessmentPublished',
    label: 'New assessment published',
    description: 'Alert when new MCQ exams, coding labs, or assignments are released.',
  },
  {
    key: 'assessmentReminder',
    label: 'Assessment reminders',
    description: 'Send timely reminders before scheduled assessment windows open.',
  },
  {
    key: 'assessmentDeadline',
    label: 'Assessment deadlines',
    description: 'Notify 24–48 hours before submissions or exams close.',
  },
  {
    key: 'resultsPublished',
    label: 'Results published',
    description: 'Notify when marks, percentages, and performance reports are released.',
  },
  {
    key: 'projectFeedback',
    label: 'Project feedback',
    description: 'Alert when project submissions receive reviewer notes or updated statuses.',
  },
  {
    key: 'accountNotifications',
    label: 'Account notifications',
    description: 'Security alerts, profile updates, and enrollment standing changes.',
  },
  {
    key: 'emailDigest',
    label: 'Weekly email digest',
    description: 'Receive a consolidated summary email every Monday morning (FastAPI-ready).',
  },
];

export function NotificationPreferencesCard({ role }: NotificationPreferencesCardProps) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(() =>
    settingsService.getNotificationPreferences(role)
  );
  const [dirty, setDirty] = useState(false);

  const toggle = (key: keyof NotificationPreferences) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    setDirty(true);
  };

  const handleSave = () => {
    settingsService.saveNotificationPreferences(role, prefs);
    setDirty(false);
    toast.success('Notification preferences saved');
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>Notification preferences</CardTitle>
            <CardDescription>
              Choose which academic alerts appear in your notification center and email digests.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="divide-y divide-border pt-0">
        {PREF_ITEMS.map((item) => (
          <label
            key={item.key}
            className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0 cursor-pointer"
          >
            <Checkbox
              checked={prefs[item.key]}
              onCheckedChange={() => toggle(item.key)}
              className="mt-0.5"
            />
            <span className="space-y-0.5">
              <span className="text-sm font-medium text-foreground block">{item.label}</span>
              <span className="text-xs text-muted-foreground block leading-relaxed">
                {item.description}
              </span>
            </span>
          </label>
        ))}
      </CardContent>

      <CardFooter className="justify-between border-t border-border pt-4">
        <span className="text-xs text-muted-foreground">
          {dirty ? 'Unsaved preference changes' : 'Preferences synced locally'}
        </span>
        <Button
          onClick={handleSave}
          disabled={!dirty}
          className="bg-[#0F2544] text-white hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
        >
          Save preferences
        </Button>
      </CardFooter>
    </Card>
  );
}
