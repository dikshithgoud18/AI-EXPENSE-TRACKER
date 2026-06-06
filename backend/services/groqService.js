const axios = require('axios');
let Tesseract;
try {
  Tesseract = require('tesseract.js');
} catch (e) {
  Tesseract = null;
}
let sharpLib;
try {
  sharpLib = require('sharp');
} catch (e) {
  sharpLib = null;
}
const { categories, paymentMethods } = require('../models/Expense');

const coerceAllowed = (value, allowed, fallback) => {
  if (!value) return fallback;
  const normalized = String(value).trim().toLowerCase();
  return allowed.find((entry) => entry.toLowerCase() === normalized) || fallback;
};

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};

const parseJsonFromText = (text) => {
  if (!text || typeof text !== 'string') {
    throw new Error('No text response was returned from Groq.');
  }

  // Remove fenced codeblocks like ```json
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();

  const extractBalanced = (s) => {
    const startIdxObj = s.indexOf('{');
    const startIdxArr = s.indexOf('[');
    let start = -1;
    let openChar = '';
    if (startIdxObj === -1 && startIdxArr === -1) return null;
    if (startIdxObj === -1) { start = startIdxArr; openChar = '['; }
    else if (startIdxArr === -1) { start = startIdxObj; openChar = '{'; }
    else {
      if (startIdxObj < startIdxArr) { start = startIdxObj; openChar = '{'; } else { start = startIdxArr; openChar = '['; }
    }

    const pairs = { '{': '}', '[': ']' };
    const closeChar = pairs[openChar];
    let depth = 0;
    let inString = false;
    let esc = false;
    for (let i = start; i < s.length; i++) {
      const ch = s[i];
      if (inString) {
        if (esc) { esc = false; }
        else if (ch === '\\') { esc = true; }
        else if (ch === '"') { inString = false; }
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === openChar) { depth++; }
      else if (ch === closeChar) { depth--; if (depth === 0) { return s.slice(start, i + 1); } }
    }
    return null;
  };

  const jsonStr = extractBalanced(cleaned);
  if (!jsonStr) {
    throw new Error(`No JSON found in Groq response. Received: ${cleaned}`);
  }

  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error(`Failed to parse JSON from Groq response: ${e.message}. Extracted: ${jsonStr.slice(0, 200)}`);
  }
};

// Extract text from Chat Completions response (choices[].message.content)
const extractResponseText = (data) => {
  if (!data) return '';
  if (typeof data === 'string') return data;
  // Standard Chat Completions format
  if (data.choices && Array.isArray(data.choices) && data.choices.length > 0) {
    return data.choices.map((c) => {
      const content = c.message?.content || c.text || '';
      return typeof content === 'string' ? content : JSON.stringify(content);
    }).join('\n');
  }
  if (typeof data === 'object') return JSON.stringify(data);
  return String(data);
};

const buildGroqAuthError = (error) => {
  const authError = new Error(
    'Groq API key invalid or unauthorized. Set a valid GROQ_API_KEY in .env and restart the backend.'
  );
  authError.statusCode = 500;
  authError.details = { provider: 'groq', raw: String(error.message || '') };
  return authError;
};

const buildGroqRateLimitError = (error) => {
  const rateError = new Error('Groq API quota exceeded or rate limit hit. Please wait and try again later.');
  rateError.statusCode = 429;
  rateError.details = { provider: 'groq', raw: String(error.message || '') };
  return rateError;
};

const buildGroqServiceError = (error) => {
  const serviceError = new Error('Receipt extraction failed. Please try again later.');
  serviceError.statusCode = 500;
  serviceError.details = { provider: 'groq', raw: String(error.message || '') };
  return serviceError;
};

const getGroqApiUrl = () => {
  const rawUrl = String(process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions').trim().replace(/\/+$/, '');
  return rawUrl;
};

const sanitizeAIExpense = (payload) => {
  const today = new Date().toISOString().slice(0, 10);
  const rawDate = payload.date || payload.transactionDate || payload.datePosted;
  const parsedDate = Number.isNaN(Date.parse(rawDate)) ? today : new Date(rawDate).toISOString().slice(0, 10);
  const merchant = String(payload.merchant || payload.vendor || 'Unknown Merchant').trim();
  const amount = toNumber(payload.amount || payload.total || 0);
  const tax = toNumber(payload.tax);
  const total = amount || toNumber(payload.total, amount + tax);
  const subtotal = toNumber(payload.subtotal, Math.max(total - tax, 0));
  const paymentMethod = coerceAllowed(payload.paymentMethod || payload.payment || '', paymentMethods, 'Other');
  const category = coerceAllowed(payload.category, categories, 'Others');
  const description = String(payload.description || payload.notes || payload.memo || '').trim();
  const timeValue = String(payload.time || payload.transactionTime || '').trim();

  return {
    merchant,
    amount,
    date: parsedDate,
    time: timeValue,
    tax,
    paymentMethod,
    category,
    description,
    subtotal,
    total,
    items: Array.isArray(payload.items)
      ? payload.items.filter((item) => item && item.name).map((item) => ({ name: String(item.name).trim(), price: toNumber(item.price) }))
      : []
  };
};

// Check if a model ID looks like it supports vision/image input
const isVisionModel = (modelId) => {
  const lower = String(modelId || '').toLowerCase();
  return (
    lower.includes('vision') ||
    lower.includes('llava') ||
    lower.includes('scout') ||     // llama-4-scout supports vision
    lower.includes('maverick') ||  // llama-4-maverick supports vision
    lower.includes('image') ||
    lower.includes('multimodal') ||
    lower.includes('llama-4')      // All Llama 4 models support vision
  );
};

const analyzeReceiptAI = async (fileUrlOrBuffer, mimeType) => {
  if (!process.env.GROQ_API_KEY) {
    const missingKeyError = new Error('Missing GROQ_API_KEY. Add a valid Groq API key to .env and restart the backend.');
    missingKeyError.statusCode = 500;
    throw missingKeyError;
  }

  const apiUrl = getGroqApiUrl();
  const model = process.env.GROQ_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';

  const fileBuffer = Buffer.isBuffer(fileUrlOrBuffer)
    ? fileUrlOrBuffer
    : Buffer.from(
        (await axios.get(fileUrlOrBuffer, {
          responseType: 'arraybuffer',
          timeout: 30000,
          maxContentLength: 15 * 1000 * 1000
        })).data
      );
  const base64Data = fileBuffer.toString('base64');

  const config = {
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type': 'application/json'
    },
    timeout: 60000
  };

  const looksLikeVision = isVisionModel(model);

  let requestBody;

  if (looksLikeVision) {
    // Chat Completions format with image_url content part (OpenAI-compatible)
    requestBody = {
      model,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract receipt details from the attached image and return a single valid JSON object with keys: merchant, amount, date (YYYY-MM-DD), time, tax, paymentMethod, category (one of: Food, Travel, Entertainment, Shopping, Medical, Education, Utilities, Bills, Groceries, Others), description, subtotal, total, items (array of {name, price}). Only return JSON, no other text.'
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`
              }
            }
          ]
        }
      ],
      max_tokens: 1024,
      temperature: 0.1
    };
  } else {
    // Text-only model: use OCR first then send text
    if (!Tesseract) {
      const err = new Error('No vision-capable model configured and local OCR (tesseract.js) is not installed. Set GROQ_MODEL to a vision-capable model like meta-llama/llama-4-scout-17b-16e-instruct.');
      err.statusCode = 500;
      err.details = { provider: 'groq', reason: 'no_vision_model_and_no_ocr' };
      throw err;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (String(mimeType || '').toLowerCase().includes('avif')) {
      const err = new Error('Local OCR does not support AVIF images. Please upload PNG/JPG/PDF or use a vision-capable Groq model.');
      err.statusCode = 400;
      throw err;
    }
    if (!buffer || buffer.length < 1024) {
      const err = new Error('Uploaded image appears too small or invalid for OCR. Provide a valid receipt image (PNG/JPG/PDF).');
      err.statusCode = 400;
      throw err;
    }

    let ocrText = '';
    try {
      const { data: { text } } = await Tesseract.recognize(buffer, 'eng');
      ocrText = String(text || '').trim();
    } catch (ocrErr) {
      const err = new Error('Local OCR failed. Please use a vision-capable Groq model.');
      err.statusCode = 500;
      err.details = { provider: 'local_ocr', raw: String(ocrErr?.message || ocrErr) };
      throw err;
    }

    const promptText = `I will provide the text extracted from a receipt via OCR. Extract receipt details and return a single valid JSON object with keys: merchant, amount, date (YYYY-MM-DD), time, tax, paymentMethod, category (one of: Food, Travel, Entertainment, Shopping, Medical, Education, Utilities, Bills, Groceries, Others), description, subtotal, total, items (array of {name, price}). Only return JSON, no other text.\n\nOCR text:\n${ocrText}`;

    requestBody = {
      model,
      messages: [
        {
          role: 'user',
          content: promptText
        }
      ],
      max_tokens: 1024,
      temperature: 0.1
    };
  }

  // Debug log (redact image data)
  try {
    const loggedBody = JSON.parse(JSON.stringify(requestBody));
    if (loggedBody?.messages?.[0]?.content && Array.isArray(loggedBody.messages[0].content)) {
      loggedBody.messages[0].content = loggedBody.messages[0].content.map((part) => {
        if (part.type === 'image_url') return { type: 'image_url', image_url: '[base64 redacted]' };
        return part;
      });
    }
    console.debug('Groq request model:', model, '| url:', apiUrl);
  } catch (_) {}

  try {
    let response;
    try {
      response = await axios.post(apiUrl, requestBody, config);
    } catch (innerError) {
      const innerStatus = innerError.response?.status;
      const innerData = innerError.response?.data;
      console.error('Groq API error:', innerStatus, JSON.stringify(innerData || innerError.message));
      // If model not found, surface friendly error
      if (innerStatus === 404 && innerData?.error?.code === 'model_not_found') {
        const err = new Error(`Groq model "${model}" not found. Update GROQ_MODEL in .env to a valid model (e.g. meta-llama/llama-4-scout-17b-16e-instruct).`);
        err.statusCode = 500;
        err.details = { provider: 'groq', reason: 'model_not_found', model };
        throw err;
      }
      throw innerError;
    }

    if (process.env.NODE_ENV !== 'production') {
      console.debug('Groq raw response status:', response.status);
    }

    const rawText = extractResponseText(response.data);
    if (process.env.NODE_ENV !== 'production') {
      console.debug('Groq extracted text:', rawText.slice(0, 500));
    }

    // Try parsing JSON from the model text output
    try {
      const parsed = parseJsonFromText(rawText);
      const sanitized = sanitizeAIExpense(parsed);
      const isEmptyResult = (!sanitized.merchant || sanitized.merchant === 'Unknown Merchant') && sanitized.amount === 0 && sanitized.items.length === 0;
      if (!isEmptyResult) return sanitized;
      console.debug('Groq parsed result seems empty; attempting OCR+text-model fallback');
    } catch (e) {
      console.debug('Initial JSON parse failed, will attempt OCR+text-model fallback:', e.message);
    }

    // OCR fallback for vision models that returned poor/empty JSON
    if (Tesseract) {
      try {
        let ocrSource = fileBuffer;
        if (sharpLib) {
          try {
            const pre = await sharpLib(fileBuffer)
              .resize({ width: 1800, withoutEnlargement: false })
              .grayscale()
              .normalize()
              .png()
              .toBuffer();
            ocrSource = pre;
          } catch (shErr) {
            console.debug('Sharp preprocessing failed:', shErr.message || shErr);
          }
        }
        const { data: { text: ocrText } } = await Tesseract.recognize(ocrSource, 'eng');
        const textModel = process.env.GROQ_TEXT_MODEL || model;
        const parsePrompt = `You are a JSON extraction tool. Given raw OCR text from a receipt, produce ONLY a single valid JSON object (no surrounding text, no markdown) with these fields: merchant, amount, date (YYYY-MM-DD), time (optional), tax, paymentMethod, category (one of: Food, Travel, Entertainment, Shopping, Medical, Education, Utilities, Bills, Groceries, Others), description, subtotal, total, items (array of {name,price}). If a field cannot be determined, use an empty string for text fields and 0 for numeric fields.\n\nOCR text:\n"""\n${ocrText}\n"""\n\nReturn only the JSON.`;

        const textRequest = {
          model: textModel,
          messages: [{ role: 'user', content: parsePrompt }],
          max_tokens: 1024,
          temperature: 0.1
        };

        const textResp = await axios.post(apiUrl, textRequest, config);
        const textRaw = extractResponseText(textResp.data);
        const parsedFromText = parseJsonFromText(textRaw);
        return sanitizeAIExpense(parsedFromText);
      } catch (ocrErr) {
        console.debug('OCR+text-model fallback failed:', ocrErr.message || ocrErr);
      }
    }

    const err = new Error('Could not extract structured data from receipt. The AI returned an unrecognized response.');
    err.details = { provider: 'groq', raw: rawText.slice(0, 500) };
    throw err;

  } catch (error) {
    const status = error.response?.status;
    const responseData = error.response?.data;
    const rawError = responseData ? JSON.stringify(responseData) : error.message;
    console.error('Groq call failed:', { status, message: error.message });

    if (status === 401 || status === 403 || String(rawError).toLowerCase().includes('unauthorized') || String(rawError).toLowerCase().includes('api key')) {
      throw buildGroqAuthError(error);
    }
    if (status === 429 || String(rawError).toLowerCase().includes('rate limit') || String(rawError).toLowerCase().includes('quota')) {
      throw buildGroqRateLimitError(error);
    }
    // Re-throw errors that already have a statusCode (our custom errors)
    if (error.statusCode) throw error;

    const serviceError = buildGroqServiceError(error);
    serviceError.details.raw = rawError;
    throw serviceError;
  }
};

module.exports = { analyzeReceiptAI };
