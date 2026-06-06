import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import { LogOut, Moon, SunMedium, UserCircle2, Wallet } from 'lucide-react';
import SearchBar from './SearchBar';

const Navbar = () => {
  const { user, logoutSession } = useContext(AuthContext);
  const { theme, toggleTheme } = useUI();

  return (
    <nav className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-xl transition duration-500 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-cyan-400 text-white shadow-lg shadow-cyan-500/20">
          <Wallet size={20} aria-hidden="true" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-xs uppercase tracking-[0.35em] text-slate-400">Ledger AI</span>
          <span className="text-lg font-semibold text-white">Expense Intelligence</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SearchBar />
        {user && (
          <>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-2xl border border-white/10 bg-white/5 p-3 text-slate-200 transition hover:bg-white/10"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <SunMedium size={18} /> : <Moon size={18} />}
            </button>
            <div className="hidden items-center gap-2 rounded-3xl bg-white/5 px-4 py-2 text-sm text-slate-100 sm:flex">
              <UserCircle2 size={18} />
              <span className="font-medium truncate">{user.name}</span>
            </div>
            <button
              type="button"
              onClick={logoutSession}
              className="rounded-2xl border border-white/10 bg-rose-500/10 p-3 text-rose-300 transition hover:bg-rose-500/20"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={18} />
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
