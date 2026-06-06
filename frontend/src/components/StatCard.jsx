import { motion } from 'framer-motion';

const colorClasses = {
  blue: 'bg-sky-500/10 text-sky-300',
  emerald: 'bg-emerald-500/10 text-emerald-300',
  amber: 'bg-amber-500/10 text-amber-300',
  rose: 'bg-rose-500/10 text-rose-300'
};

const StatCard = ({ title, value, icon: Icon, color = 'blue' }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.35 }}
      className="flex items-center justify-between rounded-[28px] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl"
    >
      <div className="min-w-0">
        <p className="mb-2 text-sm font-medium uppercase tracking-[0.18em] text-slate-400">{title}</p>
        <motion.h3
          animate={{ opacity: 1, y: 0 }}
          initial={{ opacity: 0, y: 10 }}
          className="truncate text-3xl font-bold tracking-tight text-white"
        >
          {value}
        </motion.h3>
      </div>
      <div className={`rounded-3xl p-4 ${colorClasses[color] || colorClasses.blue}`}>
        <Icon size={24} aria-hidden="true" />
      </div>
    </motion.div>
  );
};

export default StatCard;
