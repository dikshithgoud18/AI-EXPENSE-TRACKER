import { motion } from 'framer-motion';
import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../lib/api';

const Login = () => {
  const { register, handleSubmit } = useForm();
  const { loginSession } = useContext(AuthContext);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/api/auth/login', data);
      loginSession(res.data);
      navigate('/');
    } catch (err) {
      const message = err.response?.data?.error || 'Authentication failure.';
      setError(message);
      if (err.response?.status === 401 || message.toLowerCase().includes('invalid')) {
        setSuggestCreate(true);
        setPendingCredentials(data);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const [suggestCreate, setSuggestCreate] = useState(false);
  const [pendingCredentials, setPendingCredentials] = useState(null);

  const handleCreateAccount = async () => {
    if (!pendingCredentials) return;
    setSubmitting(true);
    setError('');
    try {
      const identifier = String(pendingCredentials.identifier || pendingCredentials.email || '').trim();
      const name = identifier.includes('@')
        ? String(identifier).split('@')[0]
        : identifier || 'New User';
      const email = pendingCredentials.email
        ? pendingCredentials.email
        : `${String(name).replace(/\s+/g, '').toLowerCase() || 'user'}@ledger.local`;
      const reg = await api.post('/api/auth/register', {
        name,
        email,
        password: pendingCredentials.password
      });
      loginSession(reg.data);
      navigate('/');
    } catch (e) {
      setError(e.response?.data?.error || 'Could not create account.');
    } finally {
      setSubmitting(false);
      setSuggestCreate(false);
      setPendingCredentials(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex min-h-[calc(100vh-6rem)] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="mb-6 space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Sign in</h2>
          <p className="text-sm text-slate-400">Access your expense intelligence workspace.</p>
        </div>
        {error && <div className="mb-4 rounded-3xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>}
        {suggestCreate && (
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleCreateAccount}
              disabled={submitting}
              className="ml-0 rounded-2xl border border-white/10 bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110"
            >
              Create account with these credentials
            </button>
            <button
              type="button"
              onClick={() => { setSuggestCreate(false); setPendingCredentials(null); }}
              className="text-sm text-slate-400 hover:underline"
            >
              Cancel
            </button>
          </div>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <input
            {...register('identifier')}
            type="text"
            placeholder="Email address or username"
            className="w-full rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-sky-400/50"
            required
          />
          <input
            {...register('password')}
            type="password"
            placeholder="Password"
            className="w-full rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-sky-400/50"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-3xl bg-gradient-to-r from-sky-500 to-cyan-400 py-3 font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-sky-400 hover:to-cyan-300 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-400">
          New workspace? <Link to="/register" className="text-sky-300 hover:underline">Create account</Link>
        </p>
      </div>
    </motion.div>
  );
};

export default Login;
