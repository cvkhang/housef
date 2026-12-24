import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import useAuthStore from '../../../stores/useAuthStore';
import { DEMO_ACCOUNTS } from '../demo-accounts';
import { homePath } from '../home-path';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, clearError, isLoading, error, isAuthenticated, user } = useAuthStore();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to={homePath(user)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password);
    if (success) navigate(homePath(useAuthStore.getState().user));
  };

  const fillDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    clearError();
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-8 text-center text-2xl font-semibold text-text">HouseF</p>

        <form onSubmit={handleSubmit} className="rounded-md border border-border bg-surface p-6" noValidate>
          <h1 className="text-lg font-semibold text-text">Đăng nhập</h1>
          <p className="mt-1 text-sm text-text-secondary">Dùng tài khoản HouseF cấp cho bạn.</p>

          {error && (
            <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              autoComplete="username"
              placeholder="Ví dụ: ten@housef.vn…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Mật khẩu"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" loading={isLoading} className="mt-6 w-full">
            Đăng nhập
          </Button>
        </form>

        <section aria-labelledby="demo-accounts-title" className="mt-6 rounded-md border border-border bg-surface">
          <div className="px-6 py-4">
            <h2 id="demo-accounts-title" className="text-sm font-semibold text-text">Tài khoản dùng thử</h2>
            <p className="mt-1 text-sm text-text-secondary">Chọn một vai trò để điền sẵn, rồi bấm Đăng nhập.</p>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text">{account.role}</p>
                  <p className="text-xs break-all text-text-secondary">{account.email}</p>
                  <p className="text-xs break-all text-text-secondary">{account.password}</p>
                </div>
                <Button
                  variant="secondary"
                  aria-label={`Điền tài khoản ${account.role}`}
                  onClick={() => fillDemoAccount(account)}
                >
                  Điền
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
