import { useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Lock, LogIn, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { assetUrl } from '@core/assetUrl';
import { useAuth } from '@core/auth/AuthContext';
import { ROLE_META, SELF_REGISTER_ROLES } from '@core/auth/rbac';
import type { UserRole } from '@core/schemas';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { loginGoogle, loginEmail, register, requestPasswordReset, authError, clearError } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setInfoMsg(null);
    clearError();
  };

  const handleGoogle = async () => {
    setBusy(true);
    setInfoMsg(null);
    const ok = await loginGoogle();
    setBusy(false);
    if (ok) onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setInfoMsg(null);

    if (tab === 'login') {
      const ok = await loginEmail(email, password);
      setBusy(false);
      if (ok) onClose();
      return;
    }

    if (tab === 'register') {
      const ok = await register({
        email,
        password,
        displayName,
        role: regRole,
      });
      setBusy(false);
      if (ok) onClose();
      return;
    }

    const ok = await requestPasswordReset(email);
    setBusy(false);
    if (ok) {
      setInfoMsg('Đã gửi liên kết đặt lại mật khẩu đến email của bạn. Vui lòng kiểm tra hộp thư.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="tbs-card w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Đăng nhập SSO TBS Math Universe"
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <img src={assetUrl('logo.png')} alt="TBS" className="h-8 w-8 rounded-lg object-contain" />
            <div>
              <h2 className="text-sm font-bold">TBS Math Universe · SSO</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Xác thực Firebase Auth · Phân quyền phía Server
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5"
            style={{ background: 'var(--bg-surface-2)' }}
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="grid grid-cols-3 gap-1 p-3 pb-0">
          {(
            [
              { id: 'login', label: 'Đăng nhập', Icon: LogIn },
              { id: 'register', label: 'Đăng ký', Icon: UserPlus },
              { id: 'reset', label: 'Quên MK', Icon: KeyRound },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--bg-surface-2)',
                  color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  border: active ? '1px solid var(--accent-ring)' : '1px solid transparent',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 p-5">
          {tab !== 'reset' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:opacity-95 disabled:opacity-60"
                style={{
                  background: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <ShieldCheck className="h-4 w-4 text-sky-500" />
                Tiếp tục bằng tài khoản Google
              </button>

              <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
                <span>hoặc bằng Email</span>
                <div className="h-px flex-1" style={{ background: 'var(--border-subtle)' }} />
              </div>
            </>
          )}

          {authError && (
            <div className="rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              {authError}
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {tab === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Họ và tên</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nguyễn Minh Khang"
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    background: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <div
                className="flex items-center gap-2 rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                <Mail className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@truong.edu.vn"
                  className="w-full bg-transparent text-sm outline-none"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            {tab !== 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Mật khẩu</label>
                <div
                  className="flex items-center gap-2 rounded-xl px-3 py-2"
                  style={{ background: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}
                >
                  <Lock className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    className="w-full bg-transparent text-sm outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
              </div>
            )}

            {tab === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Vai trò đăng ký tự do</label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as UserRole)}
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    background: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {SELF_REGISTER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Quyền Giáo viên / Tổ trưởng do Super Admin cấp trực tiếp trong Trung tâm Quản trị (bảo vệ bởi Firestore Rules).
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
              style={{ background: 'var(--accent-primary)' }}
            >
              {busy
                ? 'Đang xử lý...'
                : tab === 'login'
                  ? 'Đăng nhập'
                  : tab === 'register'
                    ? 'Tạo tài khoản mới'
                    : 'Gửi email đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
