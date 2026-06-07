const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// In-memory mock DB to bypass Vercel's MongoDB restrictions
const users = [];

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '7d' });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All registration parameters required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Passphrase must be at least 8 characters.' });
    }

    const emailLower = String(email).toLowerCase().trim();
    const userExists = users.find(u => u.email === emailLower);
    
    if (userExists) {
      return res.status(400).json({ error: 'Identity matrix maps to an existing account.' });
    }

    const newUser = {
      _id: crypto.randomBytes(12).toString('hex'),
      name,
      email: emailLower,
      password: password // Plain text since it's just a RAM mock
    };
    users.push(newUser);

    return res.status(201).json({
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      token: generateToken(newUser._id)
    });
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body;
    const lookupValue = String(identifier || email || '').trim().toLowerCase();
    
    const user = users.find(u => 
      u.email === lookupValue || 
      u.name.toLowerCase() === lookupValue
    );

    if (user && user.password === password) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id)
      });
    }

    return res.status(401).json({ error: 'Invalid identification vectors.' });
  } catch (error) {
    return next(error);
  }
};
