import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, UploadCloud } from 'lucide-react';

const menuItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Upload', path: '/upload', icon: UploadCloud },
  { label: 'Expenses', path: '/expenses', icon: Receipt }
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between gap-1 border-t border-white/10 bg-slate-950/90 px-3 py-2 backdrop-blur-xl md:hidden">
      {menuItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;
        return (
            <Link
              key={item.path}
              to={item.path}
              onClick={(e) => {
                e.preventDefault();
                try {
                  console.debug('BottomNav link clicked:', item.path);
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
                try {
                  console.debug('BottomNav pointerdown:', item.path);
                } catch {}
                try {
                  navigate(item.path);
                } catch (err) {
                  console.error('Navigation error (pointerdown):', err);
                }
              }}
              className={`flex flex-1 flex-col items-center justify-center rounded-3xl px-3 py-2 text-xs font-medium transition ${
                isActive ? 'bg-white/10 text-white shadow-lg shadow-cyan-500/15' : 'text-slate-400 hover:text-white'
              }`}
              aria-label={item.label}
            >
              <Icon size={20} />
              <span className="mt-1">{item.label}</span>
            </Link>
        );
      })}
    </nav>
  );
};

export default BottomNav;
