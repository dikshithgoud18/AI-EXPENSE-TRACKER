const crypto = require('crypto');

// In-memory mock DB for Vercel
let expenses = [];

const generateId = () => crypto.randomBytes(12).toString('hex');

exports.createExpense = async (req, res, next) => {
  try {
    const expenseData = { 
      ...req.body, 
      _id: generateId(),
      userId: String(req.user._id),
      createdAt: new Date().toISOString()
    };
    expenses.push(expenseData);
    return res.status(201).json(expenseData);
  } catch (error) {
    return next(error);
  }
};

exports.getExpenses = async (req, res, next) => {
  try {
    const { category, search, sortBy, page = 1, limit = 10 } = req.query;
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const userId = String(req.user._id);

    let filtered = expenses.filter(e => e.userId === userId);

    if (category) {
      filtered = filtered.filter(e => e.category === category);
    }
    if (search) {
      const searchLower = String(search).trim().toLowerCase();
      filtered = filtered.filter(e => e.merchant && e.merchant.toLowerCase().includes(searchLower));
    }

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (sortBy === 'amount_asc') filtered.sort((a, b) => a.total - b.total);
    if (sortBy === 'amount_desc') filtered.sort((a, b) => b.total - a.total);

    const total = filtered.length;
    const start = (currentPage - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize);

    return res.json({ 
      expenses: paginated, 
      total, 
      page: currentPage, 
      pages: Math.ceil(total / pageSize) 
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateExpense = async (req, res, next) => {
  try {
    const index = expenses.findIndex(e => e._id === req.params.id && e.userId === String(req.user._id));
    if (index === -1) {
      return res.status(404).json({ error: 'Resource context unmapped or unavailable.' });
    }
    expenses[index] = { ...expenses[index], ...req.body };
    return res.json(expenses[index]);
  } catch (error) {
    return next(error);
  }
};

exports.deleteExpense = async (req, res, next) => {
  try {
    const index = expenses.findIndex(e => e._id === req.params.id && e.userId === String(req.user._id));
    if (index === -1) {
      return res.status(404).json({ error: 'Resource destruction target not found.' });
    }
    expenses.splice(index, 1);
    return res.json({ message: 'Resource cleanly dropped from cluster.' });
  } catch (error) {
    return next(error);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const userExpenses = expenses.filter(e => e.userId === String(req.user._id));
    
    // Group by category
    const categoryMap = {};
    let grandTotal = 0;
    
    userExpenses.forEach(e => {
      grandTotal += e.total;
      const cat = e.category || 'Others';
      if (!categoryMap[cat]) categoryMap[cat] = { name: cat, value: 0, count: 0 };
      categoryMap[cat].value += e.total;
      categoryMap[cat].count += 1;
    });

    const breakdown = Object.values(categoryMap)
      .map(item => ({ ...item, value: Number(item.value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);

    return res.json({
      grandTotal: Number(grandTotal.toFixed(2)),
      rawCount: userExpenses.length,
      breakdown
    });
  } catch (error) {
    return next(error);
  }
};
