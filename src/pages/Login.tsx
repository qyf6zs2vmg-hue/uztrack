import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { LogIn, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Logo, PoweredBy } from '../components/Branding';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl"
      >
        <div className="text-center">
          <div className="flex flex-col items-center">
            <h2 className="text-4xl font-black tracking-tight text-slate-900 leading-none uppercase">
              {isRegistering ? "Register" : 'UzTrack'}
            </h2>
            <PoweredBy />
          </div>
          <p className="mt-8 text-[10px] font-bold text-slate-300 uppercase tracking-widest border-t border-slate-100 pt-4 w-1/2 mx-auto">
            {isRegistering ? "Internal Staff Registration" : 'Secure Personnel Portal'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-xs font-bold text-red-600 border-2 border-red-100 uppercase tracking-wider">
              Xatolik: {error}
            </div>
          )}
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Elektron pochta</label>
              <input
                type="email"
                required
                className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Parol</label>
              <input
                type="password"
                required
                className="w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full items-center justify-center gap-3 rounded-xl bg-slate-900 border-b-4 border-black px-6 py-4 text-white transition-all hover:bg-black active:border-b-0 active:translate-y-1 disabled:bg-slate-300 disabled:border-slate-400 font-extrabold uppercase tracking-widest text-sm"
            >
              {loading ? 'YUKLANMOQDA...' : (isRegistering ? "RO'YXATDAN O'TISH" : 'KIRISH')}
            </button>

            <button
              type="button"
              onClick={() => navigate('/register')}
              className="w-full text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors"
            >
              Hisobingiz yo'qmi? Ro'yxatdan o'tish
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
