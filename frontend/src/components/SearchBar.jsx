import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { useState } from 'react';

const SearchBar = () => {
  const [value, setValue] = useState('');

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="hidden items-center gap-2 rounded-3xl border border-white/10 bg-slate-950/70 px-4 py-2 shadow-lg shadow-slate-950/20 backdrop-blur-xl sm:flex"
    >
      <Search size={16} className="text-slate-400" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search expenses..."
        className="w-48 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
      />
    </motion.div>
  );
};

export default SearchBar;
