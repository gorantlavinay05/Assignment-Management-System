import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Alert, Button, Input } from '../../components/ui/index.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_REGEX = /^[A-Z0-9_-]{2,50}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    student_code: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (form.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    const trimmedCode = form.student_code.trim().toUpperCase();
    if (trimmedCode && !STUDENT_CODE_REGEX.test(trimmedCode)) {
      nextErrors.student_code =
        'Student ID must be 2–50 characters (letters, numbers, -, _)';
    }
    if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      nextErrors.password =
        'Password must be 8+ characters with at least one letter and one number';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        student_code: form.student_code.trim() || undefined,
        password: form.password,
      });
      navigate('/login', {
        replace: true,
        state: {
          registeredMessage: 'Account created successfully. Please sign in.',
        },
      });
    } catch (err) {
      setError(err?.message || 'Unable to register');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          Student registration
        </h2>
        <p className="text-sm text-ink-muted mt-0.5">
          Create your student account to join groups and confirm assignments
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Input
        label="Full name"
        required
        error={fieldErrors.name}
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Jane Doe"
      />

      <Input
        label="Email address"
        type="email"
        autoComplete="email"
        required
        error={fieldErrors.email}
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        placeholder="jane@university.edu"
      />

      <Input
        label="Student ID (optional)"
        error={fieldErrors.student_code}
        value={form.student_code}
        onChange={(e) => setForm({ ...form, student_code: e.target.value })}
        placeholder="STU101"
      />

      <div className="relative">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          error={fieldErrors.password}
          hint="At least 8 characters with a letter and a number"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Create a strong password"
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
        Create account
      </Button>

      <p className="text-center text-sm text-ink-muted">
        Already registered?{' '}
        <Link
          to="/login"
          className="font-medium text-ink underline decoration-primary decoration-2 underline-offset-4 hover:opacity-80"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
