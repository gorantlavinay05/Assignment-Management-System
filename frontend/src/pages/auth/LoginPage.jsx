import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDefaultRouteForRole } from '../../utils/formatters.js';
import { Alert, Button, Input } from '../../components/ui/index.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registeredMessage = location.state?.registeredMessage || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!password) {
      nextErrors.password = 'Password is required';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const redirectTo =
        location.state?.from?.pathname || getDefaultRouteForRole(user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">Sign in</h2>
        <p className="text-sm text-ink-muted mt-0.5">
          Access your Joineazy account
        </p>
      </div>

      {registeredMessage && (
        <Alert variant="success">{registeredMessage}</Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        required
        error={fieldErrors.email}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@university.edu"
      />

      <div className="relative">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          error={fieldErrors.password}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-[34px] p-1 rounded text-ink-muted hover:text-ink cursor-pointer"
        >
          {showPassword ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <Button type="submit" className="w-full" loading={submitting}>
        Sign in
      </Button>

      <p className="text-center text-sm text-ink-muted">
        New student?{' '}
        <Link
          to="/register"
          className="font-medium text-ink underline decoration-primary decoration-2 underline-offset-4 hover:opacity-80"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
