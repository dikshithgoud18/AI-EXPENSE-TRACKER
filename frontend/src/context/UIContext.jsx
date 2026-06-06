import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const UIContext = createContext();

export const UIProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const storedTheme = localStorage.getItem('uiTheme');
    if (storedTheme === 'light' || storedTheme === 'dark') {
      setTheme(storedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('uiTheme', theme);
  }, [theme]);

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
    window.clearTimeout(window.__toastTimer);
    window.__toastTimer = window.setTimeout(() => setToast(null), 3600);
  };

  const value = useMemo(
    () => ({ theme, toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), toast, showToast }),
    [theme, toast]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

export const useUI = () => useContext(UIContext);
