import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatusBadge } from '@/src/components/common/StatusBadge';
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
import {
  profileSettingsSchema,
  type ProfileSettingsFormValues,
} from '@/src/utils/validation';

interface StudentProfilePageProps {
  defaultTab?: 'profile' | 'security' | 'appearance' | 'notifications' | 'institution';
}

export function StudentProfilePage({ defaultTab = 'profile' }: StudentProfilePageProps) {
  const { user, updateProfile } = useAuth();
  const enrolledCodes = user?.enrolledCourses ?? ['CS-301', 'CS-340', 'STAT-210', 'DES-204'];
  const courses = assessmentService
    .getCourses()
    .filter((c) => enrolledCodes.includes(c.code));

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
    },
  });

  const onSave = (values: ProfileSettingsFormValues) => {
    updateProfile(values);
    toast.success('Profile updated');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Profile & Settings"
        description="Manage your student profile, password security, theme preference, notification alerts, and institution details."
      />

      <Tabs defaultValue={defaultTab} className="space-y-5">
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
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <UserAvatar name={user?.name ?? 'Student'} src={user?.avatarUrl} size="lg" />
                    <div>
                      <CardTitle>{user?.name}</CardTitle>
                      <CardDescription>
                        <span className="font-mono">{user?.studentId ?? 'MRD-2026-0412'}</span> ·{' '}
                        {user?.batch ? `Batch ${user.batch}` : user?.cohort ?? 'Fall 2026'}
                      </CardDescription>
                    </div>
                  </div>
                  {user?.standing && <StatusBadge status={user.standing} />}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="stu-name">Full name</Label>
                    <Input id="stu-name" {...register('name')} />
                    {errors.name && (
                      <p className="text-xs text-destructive">{errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="stu-email">Institutional email</Label>
                    <Input id="stu-email" type="email" {...register('email')} />
                    {errors.email && (
                      <p className="text-xs text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="stu-dept">Department / Major</Label>
                    <Input id="stu-dept" {...register('department')} />
                    {errors.department && (
                      <p className="text-xs text-destructive">{errors.department.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="stu-advisor">Academic advisor</Label>
                    <Input
                      id="stu-advisor"
                      value={user?.advisor ?? 'Prof. Martin Alvarez'}
                      readOnly
                      disabled
                    />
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
              <CardTitle>Enrolled courses</CardTitle>
              <CardDescription>Active course roster for the current academic term.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-0">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">{course.name}</div>
                    <div className="text-xs text-muted-foreground">
                      <span className="font-mono">{course.code}</span> · {course.instructor}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{course.term}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-0">
          <ChangePasswordCard />
        </TabsContent>

        <TabsContent value="appearance" className="mt-0">
          <ThemeSettingsCard />
        </TabsContent>

        <TabsContent value="notifications" className="mt-0">
          <NotificationPreferencesCard role="student" />
        </TabsContent>

        <TabsContent value="institution" className="mt-0">
          <InstitutionDetailsCard editable={false} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
