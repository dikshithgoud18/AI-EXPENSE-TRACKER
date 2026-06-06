import { AlertCircle, DollarSign, PieChart, TrendingUp } from 'lucide-react';
import { useContext, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart as RePie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { motion } from 'framer-motion';
import StatCard from '../components/StatCard';
import { AuthContext } from '../context/AuthContext';
import api from '../lib/api';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [metrics, setMetrics] = useState({ grandTotal: 0, rawCount: 0, breakdown: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/api/expenses/analytics');
        setMetrics(res.data);
      } catch (err) {
        console.error('Analytics fetch failed.', err);
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchAnalytics();
  }, [user]);

  const trendData = useMemo(
    () =>
      metrics.breakdown.slice(0, 6).map((entry) => ({
        name: entry.name,
        value: entry.value || 0,
        trend: Math.max(0, Math.round((entry.value || 0) * 0.9 + 12))
      })),
    [metrics.breakdown]
  );

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="h-28 rounded-[32px] bg-slate-900/70 shadow-inner shadow-slate-950/30" />
        <div className="grid gap-6 md:grid-cols-3">
          {[...Array(3)].map((_, idx) => (
            <div key={idx} className="h-44 rounded-[28px] bg-slate-900/70 shadow-inner shadow-slate-950/30" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-96 rounded-[32px] bg-slate-900/70 shadow-inner shadow-slate-950/30" />
          <div className="h-96 rounded-[32px] bg-slate-900/70 shadow-inner shadow-slate-950/30" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }} className="flex flex-col gap-6">
      <section className="rounded-[32px] border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm uppercase tracking-[0.3em] text-sky-300/70">Welcome back</p>
            <h1 className="text-4xl font-extrabold text-white">Expense analytics built for your AI workflow</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">
              Track receipt insights, monitor monthly spend, and stay ahead with smart category predictions powered by Groq.
            </p>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 px-5 py-4 text-white">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Active user</p>
            <p className="mt-2 text-2xl font-semibold">{user?.name || 'Guest'}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <StatCard title="Total spend" value={`$${metrics.grandTotal.toFixed(2)}`} icon={DollarSign} color="blue" />
        <StatCard title="Receipts ingested" value={metrics.rawCount || 0} icon={PieChart} color="emerald" />
        <StatCard title="Top category" value={metrics.breakdown[0]?.name || 'None'} icon={TrendingUp} color="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[32px] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Category distribution</h3>
              <p className="text-sm text-slate-400">Visual breakdown of your spending footprint.</p>
            </div>
            <span className="rounded-full bg-slate-900/70 px-3 py-1 text-xs uppercase tracking-[0.26em] text-slate-300">Live</span>
          </div>
          <div className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <RePie>
                <Pie data={metrics.breakdown} innerRadius={72} outerRadius={110} paddingAngle={6} dataKey="value">
                  {metrics.breakdown.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#020617', borderColor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
              </RePie>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-[32px] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Spend trend</h3>
              <p className="text-sm text-slate-400">A quick look at the most active categories.</p>
            </div>
            <div className="rounded-full bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.26em] text-white/80">Insights</div>
          </div>
          <div className="h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ left: -28, right: 8, top: 12, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#020617', borderColor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
                <Line type="monotone" dataKey="trend" stroke="#38bdf8" strokeWidth={3} dot={{ r: 4, stroke: '#38bdf8', strokeWidth: 2, fill: '#0f172a' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-[32px] border border-sky-400/10 bg-sky-500/10 p-6 shadow-inner shadow-sky-500/10">
        <div className="flex items-start gap-4">
          <AlertCircle className="mt-1 text-sky-300" />
          <div>
            <h4 className="text-lg font-semibold text-white">AI financial observation</h4>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">
              {metrics.grandTotal > 500
                ? 'High spending detected — review your top categories, subscriptions and recurring bills to keep cashflow efficient.'
                : 'Spending is stable for now. Keep uploading receipts to refine your expense intelligence model.'}
            </p>
          </div>
        </div>
      </section>
    </motion.div>
  );
};

export default Dashboard;
