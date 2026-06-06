import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, UploadCloud } from 'lucide-react';

const menuItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Analyze Bill', path: '/upload', icon: UploadCloud },
  { name: 'Ledger Engine', path: '/expenses', icon: Receipt }
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <motion.aside
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed bottom-0 left-0 top-16 hidden w-72 flex-col gap-4 border-r border-white/10 bg-slate-950/80 p-5 shadow-2xl shadow-slate-950/20 backdrop-blur-xl md:flex z-50"
    >
      <div className="space-y-2 rounded-[32px] border border-white/10 bg-slate-950/90 p-4 text-sm text-slate-400">
        <p className="font-semibold uppercase tracking-[0.3em] text-slate-400">Workspace</p>
        <p className="text-xs text-slate-500">Navigate your AI expense operations and live insights.</p>
      </div>
      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={(e) => {
                e.preventDefault();
                // ensure navigation occurs
                try {
                  console.debug('Sidebar link clicked:', item.path);
                } catch {}
                try {
                  navigate(item.path);
                } catch (err) {
                  console.error('Navigation error (click):', err);
                }
              }}
              onPointerDown={(e) => {
                try {
                  e.preventDefault();
                } catch {}
                // pointer down is more reliable if clicks are blocked by overlays
                try {
                  console.debug('Sidebar pointerdown:', item.path);
                } catch {}
                try {
                  navigate(item.path);
                } catch (err) {
                  console.error('Navigation error (pointerdown):', err);
                }
              }}
              className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500/20 to-cyan-400/10 text-white shadow-xl shadow-cyan-500/10'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </motion.aside>
  );
};

export default Sidebar;
