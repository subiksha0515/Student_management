import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { PasswordInput } from './PasswordInput';
import { registerSchema, type RegisterFormValues } from '@/src/utils/validation';

interface RegisterFormProps {
  onSubmit: (values: RegisterFormValues) => Promise<void>;
  serverError: string | null;
  onClearServerError: () => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Data Science',
  'Applied Economics',
  'Interaction Design',
  'Biological Sciences',
];

/** Public registration strictly creates standard student accounts (no role selector). */
export function RegisterForm({
  onSubmit,
  serverError,
  onClearServerError,
}: RegisterFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema) as never,
    defaultValues: {
      fullName: '',
      email: '',
      department: 'Computer Science',
      password: '',
      confirmPassword: '',
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
      onChange={onClearServerError}
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-3 text-sm text-[#991b1b]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="reg-name" className="text-[#0F2544]">
          Full name
        </Label>
        <Input
          id="reg-name"
          placeholder="Jordan Patel"
          disabled={isSubmitting}
          {...register('fullName')}
        />
        {errors.fullName && (
          <p role="alert" className="text-xs text-destructive">
            {errors.fullName.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-email" className="text-[#0F2544]">
          Institutional email
        </Label>
        <Input
          id="reg-email"
          type="email"
          placeholder="j.patel@meridian.edu"
          disabled={isSubmitting}
          {...register('email')}
        />
        {errors.email && (
          <p role="alert" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-dept" className="text-[#0F2544]">
          Department
        </Label>
        <Controller
          name="department"
          control={control}
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={isSubmitting}
            >
              <SelectTrigger id="reg-dept">
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.department && (
          <p role="alert" className="text-xs text-destructive">
            {errors.department.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="reg-password" className="text-[#0F2544]">
            Password
          </Label>
          <PasswordInput
            id="reg-password"
            placeholder="Min. 8 chars"
            disabled={isSubmitting}
            {...register('password')}
          />
          {errors.password && (
            <p role="alert" className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-confirm" className="text-[#0F2544]">
            Confirm password
          </Label>
          <PasswordInput
            id="reg-confirm"
            placeholder="Repeat password"
            disabled={isSubmitting}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p role="alert" className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Public self-registration creates a student account only. Administrator and faculty accounts must be issued by your institution.
      </p>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full h-10 bg-[#0F2544] text-white hover:bg-[#173663]"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Creating account…
          </>
        ) : (
          'Create student account'
        )}
      </Button>
    </form>
  );
}
