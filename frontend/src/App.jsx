import { useContext } from 'react';
import { AnimatePresence } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import ToastContainer from './components/ToastContainer';
import { AuthContext, AuthProvider } from './context/AuthContext';
import { UIProvider, useUI } from './context/UIContext';
import Dashboard from './pages/Dashboard';
import ExpenseManager from './pages/ExpenseManager';
import Login from './pages/Login';
import Register from './pages/Register';
import UploadBill from './pages/UploadBill';

const AppLayout = ({ children }) => {
  const { user } = useContext(AuthContext);
  const { theme } = useUI();

  return (
    <div className={`${theme === 'light' ? 'light' : 'dark'} min-h-screen bg-brand-dark text-white transition-colors duration-500`}>
      <Navbar />
      {user && <Sidebar />}
      <main className={`relative px-4 pb-28 pt-24 transition-all sm:px-6 ${user ? 'md:pl-72' : ''}`}>
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      {user && <BottomNav />}
      <ToastContainer />
    </div>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/upload" element={<ProtectedRoute><UploadBill /></ProtectedRoute>} />
        <Route path="/expenses" element={<ProtectedRoute><ExpenseManager /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <AuthProvider>
      <UIProvider>
        <BrowserRouter>
          <AppLayout>
            <AnimatedRoutes />
          </AppLayout>
        </BrowserRouter>
      </UIProvider>
    </AuthProvider>
  );
}

export default App;
