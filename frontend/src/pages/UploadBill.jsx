import { CheckCircle, Cpu, UploadCloud } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useUI } from '../context/UIContext';
import { AuthContext } from '../context/AuthContext';
import api from '../lib/api';

const categories = ['Food', 'Travel', 'Entertainment', 'Shopping', 'Medical', 'Education', 'Utilities', 'Bills', 'Groceries', 'Others'];
const paymentMethods = ['Cash', 'Card', 'UPI', 'NetBanking', 'Other'];

const UploadBill = () => {
  const { showToast } = useUI();
  const { user } = useContext(AuthContext);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [extractedData, setExtractedData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const updateFile = (selectedFile) => {
    setError('');
    setFile(selectedFile);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
    if (selectedFile?.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selectedFile));
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.files?.[0]) {
      updateFile(event.dataTransfer.files[0]);
    }
  };

  const handleUploadAndAnalyze = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('receipt', file);

    setAnalyzing(true);
    setError('');
    try {
      const res = await api.post('/api/ai/analyze', formData);
      setExtractedData(res.data);
      showToast('Receipt analyzed successfully.', 'success');
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'AI receipt analysis failed.';
      setError(message);
      console.error('AI analysis error:', err.response?.data || err.message || err);
      showToast(message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const saveExpenseToDB = async () => {
    if (!extractedData) return;

    setSaving(true);
    setError('');
    try {
      await api.post('/api/expenses', extractedData);
      showToast('Expense saved to ledger.', 'success');
      navigate('/expenses');
    } catch (err) {
      setError(err.response?.data?.error || 'Database commit failed.');
      showToast('Unable to save expense.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateExtracted = (field, value) => {
    setExtractedData((current) => ({ ...current, [field]: value }));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="rounded-[32px] border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-300/70">AI upload</p>
          <h2 className="mt-3 text-3xl font-extrabold text-white">Analyze receipts instantly</h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">Drag and drop your receipt or select a file to let Groq extract merchant, amount, tax, and category automatically.</p>
        </div>

        <form onSubmit={handleUploadAndAnalyze} className="flex flex-col gap-5">
          <label
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="group flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-[32px] border-2 border-dashed border-white/10 bg-slate-950/60 p-8 text-center transition hover:border-sky-400/70 hover:bg-slate-950/70"
          >
            <UploadCloud size={38} className="text-sky-400" />
            <div className="space-y-2">
              <p className="text-lg font-semibold text-white">Drop receipt here</p>
              <p className="text-sm text-slate-400">Supports PNG, JPG, WEBP and PDF. Or click to select a file.</p>
            </div>
            <span className="rounded-full bg-white/5 px-4 py-2 text-sm text-slate-200">{file ? file.name : 'Select receipt file'}</span>
            <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => updateFile(e.target.files?.[0])} />
          </label>

          <button
            type="submit"
            disabled={!file || analyzing}
            className="flex w-full items-center justify-center gap-3 rounded-3xl bg-gradient-to-r from-sky-500 to-cyan-400 py-4 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-sky-400 hover:to-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Cpu className="animate-spin" size={18} />
                <span>Analyzing receipt</span>
              </>
            ) : (
              'Analyze receipt'
            )}
          </button>

          {analyzing ? (
            <div className="rounded-[28px] border border-slate-900/90 bg-slate-900/80 p-4 text-slate-300">
              <p className="text-sm font-medium text-white">Analyzing receipt with AI…</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300"
                  animate={{ width: ['10%', '80%', '55%'] }}
                  transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                />
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
                <span>Processing receipt items</span>
                <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-sky-300" />
              </div>
            </div>
          ) : null}

          {error && <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>}
        </form>
      </section>

      <section className="rounded-[32px] border border-white/10 bg-slate-950/80 p-8 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Extracted expense</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Review and save the parsed data</h3>
          </div>
          <div className="rounded-full bg-white/5 px-4 py-2 text-sm text-slate-300">{file ? 'Ready to save' : 'Start with upload'}</div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-4">
            {previewUrl ? (
              <img src={previewUrl} alt="Receipt preview" className="h-72 w-full rounded-3xl object-contain" />
            ) : (
              <div className="flex h-72 items-center justify-center rounded-3xl bg-white/5 text-sm text-slate-500">Receipt preview will appear here</div>
            )}
          </div>

          <div className="space-y-4">
            {extractedData ? (
              <div className="grid gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Merchant
                    <input
                      type="text"
                      value={extractedData.merchant || ''}
                      onChange={(e) => updateExtracted('merchant', e.target.value)}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-300">
                    Total
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={extractedData.total || ''}
                      onChange={(e) => updateExtracted('total', Number(e.target.value))}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    />
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Category
                    <select
                      value={extractedData.category || 'Others'}
                      onChange={(e) => updateExtracted('category', e.target.value)}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    >
                      {categories.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm text-slate-300">
                    Payment
                    <select
                      value={extractedData.paymentMethod || 'Other'}
                      onChange={(e) => updateExtracted('paymentMethod', e.target.value)}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    >
                      {paymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm text-slate-300">
                    Date
                    <input
                      type="date"
                      value={(extractedData.date || '').substring(0, 10)}
                      onChange={(e) => updateExtracted('date', e.target.value)}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-300">
                    Subtotal
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={extractedData.subtotal || ''}
                      onChange={(e) => updateExtracted('subtotal', Number(e.target.value))}
                      className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                    />
                  </label>
                </div>
                <label className="grid gap-2 text-sm text-slate-300">
                  Tax
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={extractedData.tax || ''}
                    onChange={(e) => updateExtracted('tax', Number(e.target.value))}
                    className="rounded-3xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white outline-none focus:border-sky-400/50"
                  />
                </label>
              </div>
            ) : (
              <div className="rounded-[32px] border border-white/10 bg-slate-900/70 p-6 text-sm text-slate-400">
                {file ? 'Your parsed fields will appear here after analysis.' : 'Upload a receipt to preview extracted expense fields.'}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!extractedData || saving}
          onClick={saveExpenseToDB}
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-3xl bg-emerald-500 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckCircle size={18} />
          {saving ? 'Saving expense...' : 'Save expense'}
        </button>
      </section>
    </motion.div>
  );
};

export default UploadBill;
