import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Mail, MapPin, Phone } from 'lucide-react';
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
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { TIMEZONE_OPTIONS } from '@/src/data/mockPortalSettings';
import { settingsService, subscribePortalSettings } from '@/src/services/settingsService';
import type { InstitutionSettings } from '@/src/types';
import {
  institutionSettingsSchema,
  type InstitutionSettingsFormValues,
} from '@/src/utils/validation';

interface InstitutionDetailsCardProps {
  editable?: boolean;
}

export function InstitutionDetailsCard({ editable = false }: InstitutionDetailsCardProps) {
  const [institution, setInstitution] = useState<InstitutionSettings>(() =>
    settingsService.getInstitutionSettings()
  );

  useEffect(() => {
    return subscribePortalSettings(() => {
      setInstitution(settingsService.getInstitutionSettings());
    });
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InstitutionSettingsFormValues>({
    resolver: zodResolver(institutionSettingsSchema) as never,
    defaultValues: institution,
  });

  const timezoneValue = watch('timezone');

  const onSave = (values: InstitutionSettingsFormValues) => {
    settingsService.saveInstitutionSettings(values);
    toast.success('Institution details updated', {
      description: `${values.institutionName} · ${values.academicTerm}`,
    });
  };

  if (!editable) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>{institution.institutionName}</CardTitle>
              <CardDescription>
                {institution.academicTerm} · Academic portal configuration
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Assessment Support Email
            </div>
            <div className="font-medium text-foreground">{institution.supportEmail}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Help Desk Phone
            </div>
            <div className="font-medium text-foreground tabular-nums">
              {institution.supportPhone}
            </div>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Address
            </div>
            <div className="font-medium text-foreground">{institution.address}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Institutional Domain</div>
            <div className="font-mono text-xs text-foreground">{institution.domain}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Passing Grade Threshold</div>
            <div className="font-mono text-xs font-medium text-foreground tabular-nums">
              {institution.passingPercentage}% minimum
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate>
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Institution details</CardTitle>
              <CardDescription>
                Shared branding, active academic term, grading policy, and student help desk contact info.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inst-name">Institution name</Label>
              <Input id="inst-name" {...register('institutionName')} />
              {errors.institutionName && (
                <p className="text-xs text-destructive">{errors.institutionName.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inst-short">Portal short name</Label>
              <Input id="inst-short" {...register('shortName')} />
              {errors.shortName && (
                <p className="text-xs text-destructive">{errors.shortName.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inst-domain">Academic domain</Label>
              <Input id="inst-domain" {...register('domain')} />
              {errors.domain && (
                <p className="text-xs text-destructive">{errors.domain.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inst-term">Active academic term</Label>
              <Input id="inst-term" {...register('academicTerm')} />
              {errors.academicTerm && (
                <p className="text-xs text-destructive">{errors.academicTerm.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inst-email">Support email</Label>
              <Input id="inst-email" type="email" {...register('supportEmail')} />
              {errors.supportEmail && (
                <p className="text-xs text-destructive">{errors.supportEmail.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inst-phone">Support phone</Label>
              <Input id="inst-phone" {...register('supportPhone')} />
              {errors.supportPhone && (
                <p className="text-xs text-destructive">{errors.supportPhone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inst-address">Campus address</Label>
            <Input id="inst-address" {...register('address')} />
            {errors.address && (
              <p className="text-xs text-destructive">{errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="inst-tz">Timezone</Label>
              <Select
                value={timezoneValue}
                onValueChange={(val) => setValue('timezone', val, { shouldValidate: true })}
              >
                <SelectTrigger id="inst-tz">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inst-pass">Passing threshold (%)</Label>
              <Input
                id="inst-pass"
                type="number"
                min={30}
                max={90}
                {...register('passingPercentage')}
              />
              {errors.passingPercentage && (
                <p className="text-xs text-destructive">{errors.passingPercentage.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inst-lock">Max login attempts</Label>
              <Input
                id="inst-lock"
                type="number"
                min={3}
                max={12}
                {...register('maxLoginAttempts')}
              />
              {errors.maxLoginAttempts && (
                <p className="text-xs text-destructive">{errors.maxLoginAttempts.message}</p>
              )}
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-end border-t border-border pt-4">
          <Button
            type="submit"
            className="bg-[#0F2544] text-white hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
          >
            Save institution details
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
