import { motion } from 'framer-motion';
import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../lib/api';

const Register = () => {
  const { register, handleSubmit } = useForm();
  const { loginSession } = useContext(AuthContext);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/api/auth/register', data);
      loginSession(res.data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration internal failure.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex min-h-[calc(100vh-6rem)] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="mb-6 space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Create account</h2>
          <p className="text-sm text-slate-400">Provision a secure profile for receipt analysis.</p>
        </div>
        {error && <div className="mb-4 rounded-3xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <input
            {...register('name')}
            type="text"
            placeholder="Full name"
            className="w-full rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-sky-400/50"
            required
          />
          <input
            {...register('email')}
            type="email"
            placeholder="Email address"
            className="w-full rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-sky-400/50"
            required
          />
          <input
            {...register('password')}
            type="password"
            minLength={8}
            placeholder="Password"
            className="w-full rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none transition focus:border-sky-400/50"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-3xl bg-gradient-to-r from-sky-500 to-cyan-400 py-3 font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-sky-400 hover:to-cyan-300 disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered? <Link to="/login" className="text-sky-300 hover:underline">Sign in</Link>
        </p>
      </div>
    </motion.div>
  );
};

export default Register;
