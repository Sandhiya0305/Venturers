import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { X, ShieldCheck, Mail, Lock, LayoutDashboard, ChefHat, UserCheck, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api, setToken } from '../api/client';

interface AuthModalProps {
  isOpen: boolean;
  requestedRole?: UserRole;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  onLogin?: (email: string, password: string, role: UserRole) => Promise<User>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  requestedRole = 'admin',
  onClose,
  onLoginSuccess,
  onLogin
}) => {
  const initialRole: UserRole = (requestedRole === 'manager' ? 'admin' : (requestedRole ?? 'admin')) as UserRole;
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  if (!isOpen) return null;

  const handleRoleSelect = (r: UserRole) => {
    setSelectedRole(r);
    setError('');
    setRegisterSuccess(false);
    setAuthMode('login');
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = onLogin
        ? await onLogin(email, password, selectedRole)
        : await api
            .post<{ success: boolean; user: User; token: string }>('/api/auth/login', {
              email,
              password,
              role: selectedRole
            })
            .then((data) => {
              if (data.token) setToken(data.token);
              return data.user;
            });

      onLoginSuccess(user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await api.post<{ success: boolean; isPendingApproval?: boolean }>('/api/auth/register', {
        name,
        email,
        password
      });

      if (!data || data.success === false) {
        throw new Error('Registration failed.');
      }

      // Registration requires admin approval — never auto-login.
      setRegisterSuccess(true);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/70 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md bg-[#FCFBFA] border border-[#141413]/10 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#141413]"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close Sign In Dialog"
          className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-[#141413]/5 text-[#696969] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#141413] text-[#F3F0EE] flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6 text-[#F79E1B]" aria-hidden="true" />
          </div>
          <div>
            <h2 id="auth-modal-title" className="text-xl font-bold mc-headline text-[#141413]">
              Sign In
            </h2>
          </div>
        </div>

        {/* Role Context Selector (Admin, Kitchen, Staff) */}
        <div className="mb-5">
          <div role="tablist" aria-label="Select Account Role" className="grid grid-cols-3 gap-2">
            {[
              { r: 'admin', label: 'Admin', icon: LayoutDashboard },
              { r: 'kitchen', label: 'Kitchen', icon: ChefHat },
              { r: 'waiter', label: 'Staff', icon: UserCheck }
            ].map(({ r, label, icon: Icon }) => (
              <button
                type="button"
                key={r}
                role="tab"
                aria-selected={selectedRole === r || (selectedRole === 'manager' && r === 'admin')}
                onClick={() => handleRoleSelect(r as UserRole)}
                className={`p-3 rounded-2xl text-xs font-bold border transition flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  (selectedRole === r || (selectedRole === 'manager' && r === 'admin'))
                    ? 'bg-[#141413] text-[#F3F0EE] border-[#141413] shadow-xs'
                    : 'bg-white border-[#141413]/10 text-[#141413] hover:border-[#141413]/30'
                }`}
              >
                <Icon className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Staff Register Success Message */}
        {registerSuccess && (
          <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Registration submitted successfully!</span>
            </div>
            <p>Eleanor Vance (General Manager) will review and approve your account. You will receive access once approved.</p>
            <button
              onClick={() => { setRegisterSuccess(false); setAuthMode('login'); }}
              className="text-emerald-700 font-bold underline hover:no-underline"
            >
              Back to Sign In
            </button>
          </div>
        )}

        {/* Staff: Login / Register Toggle */}
        {selectedRole === 'waiter' && !registerSuccess && (
          <div className="mb-4 flex rounded-2xl bg-[#F3F0EE] p-1">
            <button
              onClick={() => { setAuthMode('login'); setError(''); }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                authMode === 'login' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#696969]'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode('register'); setError(''); }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                authMode === 'register' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#696969]'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Login Form */}
        {(!registerSuccess && authMode === 'login') && (
          <form onSubmit={handleCredentialSubmit} className="space-y-4">
            
            {/* Email Field */}
            <div>
              <label htmlFor="auth-email-input" className="block text-xs font-bold text-[#141413] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#696969] absolute left-3.5 top-3.5" aria-hidden="true" />
                <input
                  id="auth-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl pl-10 pr-3 py-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="auth-password-input" className="block text-xs font-bold text-[#141413] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#696969] absolute left-3.5 top-3.5" aria-hidden="true" />
                <input
                  id="auth-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl pl-10 pr-3 py-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                />
              </div>
            </div>

            {/* Email/Password Sign In Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mc-btn-primary py-3 rounded-2xl text-xs font-bold shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              {loading ? 'Signing In...' : `Sign In as ${selectedRole === 'kitchen' ? 'Kitchen' : selectedRole === 'waiter' ? 'Staff' : 'Admin'}`}
            </button>
          </form>
        )}

        {/* Staff Registration Form */}
        {(!registerSuccess && authMode === 'register' && selectedRole === 'waiter') && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label htmlFor="reg-name-input" className="block text-xs font-bold text-[#141413] mb-1">
                Full Name
              </label>
              <input
                id="reg-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your full name"
                className="w-full bg-white border border-[#141413]/15 rounded-2xl px-3 py-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
              />
            </div>

            <div>
              <label htmlFor="reg-email-input" className="block text-xs font-bold text-[#141413] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#696969] absolute left-3.5 top-3.5" aria-hidden="true" />
                <input
                  id="reg-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl pl-10 pr-3 py-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password-input" className="block text-xs font-bold text-[#141413] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#696969] absolute left-3.5 top-3.5" aria-hidden="true" />
                <input
                  id="reg-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={4}
                  placeholder="Create a password"
                  className="w-full bg-white border border-[#141413]/15 rounded-2xl pl-10 pr-3 py-2.5 text-xs text-[#141413] focus:outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mc-btn-primary py-3 rounded-2xl text-xs font-bold shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              {loading ? 'Submitting...' : 'Request Staff Registration'}
            </button>

            <p className="text-[11px] text-[#696969] text-center">
              Your registration request will be sent to the General Manager for approval.
            </p>
          </form>
        )}

      </div>
    </div>
  );
};
