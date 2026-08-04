import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Soup } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLogin } from '@/hooks/useAuth';
import { ApiError } from '@/lib/apiClient';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('That does not look like an email'),
  // No strength rules on sign-in: enforcing them here would lock out anyone whose
  // password predates a policy change, and would advertise the policy.
  password: z.string().min(1, 'Enter your password'),
});

type LoginForm = z.infer<typeof loginSchema>;

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();

  // ProtectedRoute stashes the attempted path here, so signing in resumes the
  // journey instead of dumping the user on the menu.
  const redirectTo = (location.state as LocationState | null)?.from ?? '/menu';

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginForm) {
    try {
      await login.mutateAsync(values);
      void navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // Attached to the password field, since that is where the user will look.
        form.setError('password', { type: 'server', message: error.message });
        return;
      }
      // 429 (locked out) and everything else render in the banner below.
    }
  }

  const apiError = login.error instanceof ApiError ? login.error : null;
  const showBanner = apiError && apiError.status !== 401;

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="bg-primary text-primary-foreground mx-auto mb-3 grid size-11 place-items-center rounded-xl">
            <Soup className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Sign in to place an order and track it live.
          </p>
        </div>

        <Card>
          <CardHeader className="sr-only">
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Enter your email and password</CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
              {showBanner && (
                <div
                  role="alert"
                  className="border-destructive/40 bg-destructive/5 text-destructive flex gap-2 rounded-lg border p-3 text-sm"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p>{apiError.message}</p>
                    {apiError.isRateLimited && apiError.retryAfterSeconds && (
                      <p className="mt-1 text-xs opacity-80">
                        Try again in about {Math.ceil(apiError.retryAfterSeconds / 60)} minute
                        {Math.ceil(apiError.retryAfterSeconds / 60) === 1 ? '' : 's'}.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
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
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-invalid={Boolean(form.formState.errors.password)}
                  {...form.register('password')}
                />
                {form.formState.errors.password && (
                  <p role="alert" className="text-destructive text-xs">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" loading={login.isPending}>
                {login.isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <p className="text-muted-foreground mt-4 text-center text-sm">
              New here?{' '}
              <Link to="/register" className="text-primary font-medium hover:underline">
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>

        {/* Seeded by db/sql/06_seed.sql — saves a reviewer from registering. */}
        <div className="bg-muted/40 mt-4 rounded-lg border p-3 text-center">
          <p className="text-muted-foreground text-xs">Demo accounts (from the database seed)</p>
          <div className="mt-2 flex flex-col gap-1.5">
            <DemoAccount
              email="customer@raftlabs.dev"
              role="Customer"
              onUse={(email) => {
                form.setValue('email', email);
                form.setValue('password', 'Password123!');
              }}
            />
            <DemoAccount
              email="admin@raftlabs.dev"
              role="Admin"
              onUse={(email) => {
                form.setValue('email', email);
                form.setValue('password', 'Password123!');
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoAccount({
  email,
  role,
  onUse,
}: {
  email: string;
  role: string;
  onUse: (email: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onUse(email)}
      className="hover:bg-secondary flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors"
    >
      <span className="font-mono">{email}</span>
      <span className="text-muted-foreground">{role} · fill</span>
    </button>
  );
}
