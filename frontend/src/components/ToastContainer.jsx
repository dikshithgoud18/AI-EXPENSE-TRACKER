import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useUI } from '../context/UIContext';

const iconMap = {
  info: Info,
  success: CheckCircle2,
  error: AlertTriangle
};

const ToastContainer = () => {
  const { toast } = useUI();
  const Icon = toast ? iconMap[toast.type] || Info : Info;

  return (
    <div className="pointer-events-none fixed right-4 top-24 z-50 hidden max-w-sm md:block">
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 p-4 shadow-2xl shadow-slate-950/40 backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5 text-slate-100">
                <Icon size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{toast.type === 'success' ? 'Success' : toast.type === 'error' ? 'Error' : 'Info'}</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">{toast.message}</p>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
