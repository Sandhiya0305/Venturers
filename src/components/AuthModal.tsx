import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { X, ShieldCheck, Mail, Lock, LayoutDashboard, ChefHat, UserCheck, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  requestedRole?: UserRole;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  requestedRole = 'admin',
  onClose,
  onLoginSuccess
}) => {
  // Direct Credentials Form State
  const initialRole: UserRole = (requestedRole === 'manager' ? 'admin' : (requestedRole ?? 'admin')) as UserRole;
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  
  const getEmailForRole = (role: UserRole) => {
    if (role === 'admin' || role === 'manager') return 'admin@restoserve.com';
    if (role === 'kitchen') return 'kitchen@restoserve.com';
    return 'staff@restoserve.com';
  };

  const [email, setEmail] = useState(getEmailForRole(initialRole));
  const [password, setPassword] = useState('password123');

  // Google Account chooser overlay
  const [isGoogleOverlayOpen, setIsGoogleOverlayOpen] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  // Status & Error
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleRoleSelect = (r: UserRole) => {
    setSelectedRole(r);
    setEmail(getEmailForRole(r));
    setError('');
  };

  // Google Auth Handler
  const handleGoogleSignIn = async (gEmail?: string, gName?: string) => {
    setError('');
    setLoading(true);

    try {
      const emailToUse = gEmail || customGoogleEmail || 'staff@restoserve.com';
      const nameToUse = gName || customGoogleName || 'Staff Member';

      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailToUse,
          name: nameToUse,
          role: 'waiter' // Staff role
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Google Sign-In failed.');
      }

      if (data.sessionToken) {
        localStorage.setItem('resto_session_token', data.sessionToken);
      }

      setIsGoogleOverlayOpen(false);
      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate with Google.');
    } finally {
      setLoading(false);
    }
  };

  // Direct Credential Submit
  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: selectedRole })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials or sign in failed.');
      }

      if (data.sessionToken) {
        localStorage.setItem('resto_session_token', data.sessionToken);
      }

      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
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
              SignIn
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

        {/* Sign In Form */}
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
                placeholder={getEmailForRole(selectedRole)}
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

        {/* Staff-Only Google Sign-In Option */}
        {selectedRole === 'waiter' && (
          <div className="mt-5 pt-4 border-t border-[#141413]/10 space-y-3">
            <button
              type="button"
              onClick={() => setIsGoogleOverlayOpen(true)}
              className="w-full py-3 px-4 bg-white border border-[#141413]/20 hover:border-[#141413] rounded-2xl text-xs font-bold text-[#141413] flex items-center justify-center gap-3 shadow-xs hover:shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.32 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.17 0 9.99 0 12s.46 3.83 1.26 5.42l4.02-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.68 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>Sign In with Google</span>
            </button>
          </div>
        )}

      </div>

      {/* GOOGLE ACCOUNT SELECTION OVERLAY */}
      {isGoogleOverlayOpen && (
        <div 
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-auth-modal-title"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-white border border-[#141413]/15 rounded-3xl p-6 max-w-sm w-full text-[#141413] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.32 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.17 0 9.99 0 12s.46 3.83 1.26 5.42l4.02-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.68 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span id="google-auth-modal-title" className="font-bold text-sm">Google Sign-In for Staff</span>
              </div>
              <button 
                onClick={() => setIsGoogleOverlayOpen(false)} 
                aria-label="Close Google Sign-In dialog"
                className="text-[#696969] hover:text-[#141413] focus:outline-none"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleGoogleSignIn('staff@restoserve.com', 'Elena Rostova')}
                className="w-full p-3 rounded-2xl border border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100/50 transition text-left flex items-center justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <div>
                  <div className="text-xs font-bold text-[#141413]">Elena Rostova</div>
                  <div className="text-[11px] text-[#696969]">staff@restoserve.com</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-bold">
                  Staff
                </span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#141413]/10 space-y-2">
              <label htmlFor="custom-google-name" className="text-[11px] font-bold text-[#696969] block">
                Or enter custom Google Staff account:
              </label>
              <input
                id="custom-google-name"
                type="text"
                placeholder="Full Name"
                value={customGoogleName}
                onChange={(e) => setCustomGoogleName(e.target.value)}
                className="w-full bg-[#F3F0EE] border border-[#141413]/10 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#141413]"
              />
              <input
                id="custom-google-email"
                type="email"
                placeholder="Google Email"
                value={customGoogleEmail}
                onChange={(e) => setCustomGoogleEmail(e.target.value)}
                className="w-full bg-[#F3F0EE] border border-[#141413]/10 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#141413]"
              />
              <button
                type="button"
                onClick={() => handleGoogleSignIn(customGoogleEmail, customGoogleName)}
                className="w-full mc-btn-primary py-2 text-xs font-bold rounded-xl"
              >
                Sign In with Google
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
