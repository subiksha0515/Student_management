import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { ChangePasswordCard } from '@/src/components/settings/ChangePasswordCard';
import { ThemeSettingsCard } from '@/src/components/settings/ThemeSettingsCard';
import { NotificationPreferencesCard } from '@/src/components/settings/NotificationPreferencesCard';
import { InstitutionDetailsCard } from '@/src/components/settings/InstitutionDetailsCard';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { useAuth } from '@/src/hooks/useAuth';
import { assessmentService } from '@/src/services/assessmentService';
import { settingsService } from '@/src/services/settingsService';
import {
  profileSettingsSchema,
  type ProfileSettingsFormValues,
} from '@/src/utils/validation';

export function AdminSettingsPage() {
  const { user, updateProfile } = useAuth();
  const [resetOpen, setResetOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema) as never,
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      department: user?.department ?? '',
      title: user?.title ?? '',
    },
  });

  const onSave = (values: ProfileSettingsFormValues) => {
    updateProfile(values);
    toast.success('Administrator profile updated', {
      description: 'Changes are synced locally and ready for FastAPI persistence.',
    });
  };

  const handleResetData = () => {
    assessmentService.resetSampleData();
    settingsService.resetNotifications();
    toast.success('Sample workspace data restored to defaults');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        description="Manage administrator profile, password security, appearance, notification preferences, and institutional details."
      />

      <Tabs defaultValue="profile" className="space-y-5">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Password & Security</TabsTrigger>
          <TabsTrigger value="appearance">Theme</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="institution">Institution</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-5 mt-0">
          <form onSubmit={handleSubmit(onSave)} noValidate>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <UserAvatar name={user?.name ?? 'Admin'} src={user?.avatarUrl} size="lg" />
                  <div>
                    <CardTitle>Administrator profile</CardTitle>
                    <CardDescription>
                      Displayed in portal headers, audit trails, and evaluation records.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-name">Full name</Label>
                    <Input id="set-name" {...register('name')} />
                    {errors.name && (
                      <p className="text-xs text-destructive">{errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-email">Institutional email</Label>
                    <Input id="set-email" type="email" {...register('email')} />
                    {errors.email && (
                      <p className="text-xs text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-dept">Department</Label>
                    <Input id="set-dept" {...register('department')} />
                    {errors.department && (
                      <p className="text-xs text-destructive">{errors.department.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-title">Role title</Label>
                    <Input id="set-title" {...register('title')} />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="justify-end border-t border-border pt-4">
                <Button
                  type="submit"
                  className="bg-[#0F2544] text-white hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
                >
                  Save profile
                </Button>
              </CardFooter>
            </Card>
          </form>

          <Card>
            <CardHeader>
              <CardTitle>Sample workspace data</CardTitle>
              <CardDescription>
                Restore the initial assessments, submissions, and notification records stored locally.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button variant="outline" onClick={() => setResetOpen(true)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset sample data
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-0">
          <ChangePasswordCard />
        </TabsContent>

        <TabsContent value="appearance" className="mt-0">
          <ThemeSettingsCard />
        </TabsContent>

        <TabsContent value="notifications" className="mt-0">
          <NotificationPreferencesCard role="admin" />
        </TabsContent>

        <TabsContent value="institution" className="mt-0">
          <InstitutionDetailsCard editable />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset sample data?"
        description="Any assessments you created, grades you edited, or notification states updated locally will be replaced with default sample records."
        confirmLabel="Reset data"
        destructive
        onConfirm={handleResetData}
      />
    </div>
  );
}
