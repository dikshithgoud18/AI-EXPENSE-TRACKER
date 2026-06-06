const { analyzeReceiptAI } = require('../services/groqService');
const axios = require('axios');

exports.processReceipt = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No receipt file was uploaded.' });
    }

    const fileSource = req.file.buffer;
    const payloadAI = await analyzeReceiptAI(fileSource, req.file.mimetype);
    return res.json({ ...payloadAI, receiptUrl: null });
  } catch (error) {
    return next(error);
  }
};

exports.getModels = async (req, res, next) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: 'Missing GROQ_API_KEY in server environment.' });
    }
    // Models endpoint is always at /openai/v1/models regardless of the configured API URL
    const resp = await axios.get('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      timeout: 15000
    });
    return res.json({ models: resp.data?.data || resp.data || [] });
  } catch (err) {
    return next(err);
  }
};
