import React, { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, Eye, EyeOff, Lock, User } from 'lucide-react';
import { AppSessionUser } from '../types';
import {
  authenticateWithIdPassword,
  checkHasPasswordAccount,
  createFirstAdminAccount,
  normalizeLoginId,
  registerNewAccount,
} from '../services/kasService';

interface LoginScreenProps {
  authNotice?: string | null;
  onLoginSuccess: (user: AppSessionUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  authNotice,
  onLoginSuccess,
}) => {
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsInitialAdmin, setNeedsInitialAdmin] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [loginId, setLoginId] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkSetup = async () => {
      try {
        const hasAccount = await checkHasPasswordAccount();
        if (active) {
          setNeedsInitialAdmin(!hasAccount);
          if (!hasAccount) {
            setMode('register');
          }
        }
      } catch {
        if (active) {
          setNeedsInitialAdmin(false);
        }
      } finally {
        if (active) {
          setCheckingSetup(false);
        }
      }
    };
    checkSetup();
    return () => {
      active = false;
    };
  }, []);

  const isRegisterMode = needsInitialAdmin || mode === 'register';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (loginId.includes('@')) {
      setErrorMsg('Gunakan ID Login (tanpa email).');
      return;
    }

    const normalized = normalizeLoginId(loginId);
    if (!normalized) {
      setErrorMsg('ID Login minimal 2 karakter (huruf, angka, titik, _ atau -).');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegisterMode) {
        if (!fullName.trim()) {
          setErrorMsg('Nama lengkap wajib diisi.');
          setIsLoading(false);
          return;
        }
        const user = needsInitialAdmin
          ? await createFirstAdminAccount({
              loginId: loginId.trim(),
              namaLengkap: fullName.trim(),
              password,
            })
          : await registerNewAccount({
              loginId: loginId.trim(),
              namaLengkap: fullName.trim(),
              password,
            });
        onLoginSuccess(user);
      } else {
        const sessionUser = await authenticateWithIdPassword(loginId, password);
        onLoginSuccess(sessionUser);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'ID Login atau password salah.');
    } finally {
      setIsLoading(false);
    }
  };

  const displayedError = errorMsg || authNotice || null;

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200/80 shadow-sm p-7">
        {checkingSetup ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Memuat...</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" />
              </div>
              <h1 className="text-lg font-bold text-slate-900 font-serif">
                {needsInitialAdmin
                  ? 'Buat Akun Admin'
                  : mode === 'register'
                  ? 'Buat Akun Baru'
                  : 'Buku Kas Pengajian'}
              </h1>
              <p className="text-xs text-slate-500">
                {needsInitialAdmin
                  ? 'Atur ID dan password Admin untuk pertama kali.'
                  : mode === 'register'
                  ? 'Buat ID Login dan password baru (tanpa email).'
                  : 'Masukkan ID dan password untuk melanjutkan.'}
              </p>
            </div>

            {displayedError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{displayedError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ID Login
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    placeholder={isRegisterMode ? 'Contoh: bendahara' : 'Masukkan ID'}
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {isRegisterMode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={needsInitialAdmin ? 'Nama Admin' : 'Nama Lengkap'}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 mt-1"
              >
                {isLoading
                  ? 'Memproses...'
                  : isRegisterMode
                  ? 'Buat Akun & Masuk'
                  : 'Masuk'}
              </button>
            </form>

            {!needsInitialAdmin && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setErrorMsg(null);
                  }}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline cursor-pointer"
                >
                  {mode === 'login' ? 'Belum punya akun? Buat Akun' : 'Sudah punya akun? Masuk'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
