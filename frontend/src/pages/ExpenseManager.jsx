import { AnimatePresence, motion } from 'framer-motion';
import { Filter, Pencil, Search, Trash2 } from 'lucide-react';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useUI } from '../context/UIContext';
import { AuthContext } from '../context/AuthContext';
import Modal from '../components/Modal';
import api from '../lib/api';

const categories = ['Food', 'Travel', 'Entertainment', 'Shopping', 'Medical', 'Education', 'Utilities', 'Bills', 'Groceries', 'Others'];

const categoryStyles = {
  Food: 'bg-amber-500/15 text-amber-300',
  Travel: 'bg-sky-500/15 text-sky-300',
  Entertainment: 'bg-fuchsia-500/15 text-fuchsia-300',
  Shopping: 'bg-violet-500/15 text-violet-300',
  Medical: 'bg-emerald-500/15 text-emerald-300',
  Education: 'bg-indigo-500/15 text-indigo-300',
  Utilities: 'bg-cyan-500/15 text-cyan-300',
  Bills: 'bg-rose-500/15 text-rose-300',
  Groceries: 'bg-lime-500/15 text-lime-300',
  Others: 'bg-slate-500/15 text-slate-300'
};

const ExpenseManager = () => {
  const { user } = useContext(AuthContext);
  const { showToast } = useUI();
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [editData, setEditData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/expenses', {
        params: { search, category }
      });
      setExpenses(res.data.expenses);
    } catch (err) {
      setError(err.response?.data?.error || 'Expense synchronization failed.');
    } finally {
      setLoading(false);
    }
  }, [category, search, user]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    if (selectedExpense) {
      setEditData({ ...selectedExpense });
    }
  }, [selectedExpense]);

  const formatCurrency = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);
  const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-');

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/expenses/${id}`);
      setExpenses((current) => current.filter((expense) => expense._id !== id));
      showToast('Expense deleted successfully.', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Deletion failed.');
      showToast('Unable to delete expense.', 'error');
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!editData?._id) return;

    setSavingEdit(true);
    setError('');
    try {
      const res = await api.put(`/api/expenses/${editData._id}`, editData);
      const updated = res.data.expense || res.data || editData;
      setExpenses((current) => current.map((item) => (item._id === updated._id ? updated : item)));
      setSelectedExpense(null);
      showToast('Expense updated successfully.', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed.');
      showToast('Unable to update expense.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const displayedExpenses = useMemo(() => expenses, [expenses]);

  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Expense Ledger</h1>
          <p className="mt-2 text-sm text-slate-400">Browse, filter, and edit your expense history without leaving the dashboard.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex overflow-hidden rounded-full border border-white/10 bg-slate-900/80 p-1">
            {['table', 'cards'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  viewMode === mode ? 'bg-white text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-[220px]">
              <Search className="absolute left-3 top-3 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Search merchant..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-3xl border border-white/10 bg-slate-950/80 py-3 pl-10 pr-4 text-sm text-white outline-none transition focus:border-sky-400/50"
              />
            </div>
            <div className="relative min-w-[200px]">
              <Filter className="absolute left-3 top-3 text-slate-500" size={16} />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-3xl border border-white/10 bg-slate-950/80 py-3 pl-10 pr-4 text-sm text-white outline-none transition focus:border-sky-400/50"
              >
                <option value="">All categories</option>
                {categories.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>}

      {viewMode === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            [...Array(6)].map((_, idx) => (
              <div key={idx} className="h-52 rounded-[32px] bg-slate-900/70 shadow-inner shadow-slate-950/30" />
            ))
          ) : displayedExpenses.length === 0 ? (
            <div className="col-span-full rounded-[32px] border border-dashed border-white/10 bg-slate-950/80 p-10 text-center text-slate-400">
              No expenses matched your search or filter.
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {displayedExpenses.map((expense) => (
                <motion.article
                  key={expense._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  whileHover={{ scale: 1.02 }}
                  className="group rounded-[30px] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Merchant</p>
                      <h2 className="mt-2 text-xl font-semibold text-white">{expense.merchant}</h2>
                    </div>
                    <span className={`rounded-2xl px-3 py-1 text-xs font-semibold ${categoryStyles[expense.category] || categoryStyles.Others}`}>
                      {expense.category}
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-slate-400">{formatDate(expense.date)}</p>
                  <div className="mt-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Total</p>
                      <p className="mt-2 text-2xl font-semibold text-white">{formatCurrency(expense.total)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedExpense(expense)}
                        className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-slate-200 transition hover:bg-white/10"
                        aria-label="Edit expense"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(expense._id)}
                        className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-rose-300 transition hover:bg-red-500/20"
                        aria-label="Delete expense"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          )}
        </div>
      ) : (
        <section className="overflow-hidden rounded-[32px] border border-white/10 bg-slate-950/80 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="bg-white/5 text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                  <th className="px-6 py-4">Merchant</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-white">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="p-10 text-center text-slate-400">
                      Loading expenses...
                    </td>
                  </tr>
                ) : displayedExpenses.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-10 text-center text-slate-400">
                      No matching expenses.
                    </td>
                  </tr>
                ) : (
                  displayedExpenses.map((expense) => (
                    <tr key={expense._id} className="transition hover:bg-white/5">
                      <td className="px-6 py-4 font-semibold text-white">{expense.merchant}</td>
                      <td className="px-6 py-4 text-slate-400">{formatDate(expense.date)}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${categoryStyles[expense.category] || categoryStyles.Others}`}>
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-emerald-300">{formatCurrency(expense.total)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedExpense(expense)}
                            className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-slate-200 transition hover:bg-white/10"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(expense._id)}
                            className="rounded-2xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-rose-300 transition hover:bg-red-500/20"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={Boolean(selectedExpense)}
        title="Edit expense"
        onClose={() => setSelectedExpense(null)}
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setSelectedExpense(null)}
              className="rounded-3xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-200 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={savingEdit}
              className="rounded-3xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:opacity-60"
            >
              {savingEdit ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        }
      >
        {selectedExpense && (
          <form className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-slate-300">
              Merchant
              <input
                type="text"
                value={editData.merchant || ''}
                onChange={(e) => setEditData((current) => ({ ...current, merchant: e.target.value }))}
                className="rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none focus:border-sky-400/50"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Amount
              <input
                type="number"
                min="0"
                step="0.01"
                value={editData.total || ''}
                onChange={(e) => setEditData((current) => ({ ...current, total: Number(e.target.value) }))}
                className="rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none focus:border-sky-400/50"
              />
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Category
              <select
                value={editData.category || 'Others'}
                onChange={(e) => setEditData((current) => ({ ...current, category: e.target.value }))}
                className="rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none focus:border-sky-400/50"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-300">
              Date
              <input
                type="date"
                value={(editData.date || '').substring(0, 10)}
                onChange={(e) => setEditData((current) => ({ ...current, date: e.target.value }))}
                className="rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none focus:border-sky-400/50"
              />
            </label>
          </form>
        )}
      </Modal>
    </motion.div>
  );
};

export default ExpenseManager;
