import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Check, Soup, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRegister } from '@/hooks/useAuth';
import { ApiError } from '@/lib/apiClient';
import { cn } from '@/lib/utils';

/** Mirrors the server's registerSchema so the rules are identical. */
const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Please tell us your name').max(120, 'That name is too long'),
  email: z.string().trim().min(1, 'Enter your email').email('That does not look like an email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .max(72, 'At most 72 characters')
    .refine((value) => /[a-z]/.test(value), 'Needs a lowercase letter')
    .refine((value) => /[A-Z]/.test(value), 'Needs an uppercase letter')
    .refine((value) => /[0-9]/.test(value), 'Needs a number'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 -]{6,19}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
});

type RegisterForm = z.infer<typeof registerSchema>;

const PASSWORD_RULES = [
  { label: '8 characters or more', test: (value: string) => value.length >= 8 },
  { label: 'A lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { label: 'An uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'A number', test: (value: string) => /[0-9]/.test(value) },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', phone: '' },
    mode: 'onChange',
  });

  // Watched so the checklist updates as the user types — showing the rules being
  // met beats revealing them one failure at a time on submit.
  const password = form.watch('password');

  async function onSubmit(values: RegisterForm) {
    try {
      await register.mutateAsync({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        ...(values.phone ? { phone: values.phone } : {}),
      });
      void navigate('/menu', { replace: true });
    } catch (error) {
      if (!(error instanceof ApiError)) return;

      // 409 means the email is taken — that belongs on the email field.
      if (error.status === 409) {
        form.setError('email', { type: 'server', message: error.message });
        return;
      }

      for (const [field, message] of Object.entries(error.fieldIssues)) {
        if (field in registerSchema.shape) {
          form.setError(field as keyof RegisterForm, { type: 'server', message });
        }
      }
    }
  }

  const apiError = register.error instanceof ApiError ? register.error : null;
  const showBanner = apiError && apiError.status !== 409 && apiError.status !== 400;

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="bg-primary text-primary-foreground mx-auto mb-3 grid size-11 place-items-center rounded-xl">
            <Soup className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            It takes a moment, and your cart is waiting.
          </p>
        </div>

        <Card>
          <CardContent className="pt-5">
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
              {showBanner && (
                <div
                  role="alert"
                  className="border-destructive/40 bg-destructive/5 text-destructive flex gap-2 rounded-lg border p-3 text-sm"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>{apiError.message}</p>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full name</Label>
                <Input
                  id="fullName"
                  autoComplete="name"
                  autoFocus
                  placeholder="Ada Lovelace"
                  aria-invalid={Boolean(form.formState.errors.fullName)}
                  {...form.register('fullName')}
                />
                {form.formState.errors.fullName && (
                  <p role="alert" className="text-destructive text-xs">
                    {form.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(form.formState.errors.email)}
                  {...form.register('email')}
                />
                {form.formState.errors.email && (
                  <p role="alert" className="text-destructive text-xs">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">
                  Phone <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  aria-invalid={Boolean(form.formState.errors.phone)}
                  {...form.register('phone')}
                />
                {form.formState.errors.phone && (
                  <p role="alert" className="text-destructive text-xs">
                    {form.formState.errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  aria-invalid={Boolean(form.formState.errors.password)}
                  {...form.register('password')}
                />

                <ul className="mt-2 grid grid-cols-2 gap-1">
                  {PASSWORD_RULES.map((rule) => {
                    const met = rule.test(password);
                    return (
                      <li
                        key={rule.label}
                        className={cn(
                          'flex items-center gap-1.5 text-xs transition-colors',
                          met ? 'text-success' : 'text-muted-foreground',
                        )}
                      >
                        {met ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <X className="size-3 opacity-50" aria-hidden="true" />
                        )}
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>

                {form.formState.errors.password?.type === 'server' && (
                  <p role="alert" className="text-destructive text-xs">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" loading={register.isPending}>
                {register.isPending ? 'Creating account…' : 'Create account'}
              </Button>
            </form>

            <p className="text-muted-foreground mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
