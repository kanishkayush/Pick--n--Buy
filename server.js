// server.js
require('dotenv').config();

const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('./models/users');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- MongoDB ----------
mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecom', {
    autoIndex: true
  })
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

// ---------- Models ----------
const CartItemSchema = new mongoose.Schema(
  {
    productId: { type: String }, // optional
    name: { type: String, required: true },
    price: { type: Number, required: true },
    img: { type: String, default: '' },
    qty: { type: Number, required: true, min: 1, default: 1 }
  },
  { _id: false }
);

const CartSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    items: { type: [CartItemSchema], default: [] }
  },
  { timestamps: true }
);

const MessageSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    message: String
  },
  { timestamps: true }
);

const Cart = mongoose.model('Cart', CartSchema);
const Message = mongoose.model('Message', MessageSchema);

// ---------- Middleware ----------
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET || 'cookie_secret'));
app.use(express.static(path.join(__dirname, 'public')));

// simple session via signed cookie (no login required)
app.use((req, res, next) => {
  const cookieName = 'sid';
  let sid = req.signedCookies[cookieName];
  if (!sid) {
    sid = uuidv4();
    res.cookie(cookieName, sid, {
      httpOnly: true,
      sameSite: 'lax',
      signed: true,
      // secure: true, // enable if serving over HTTPS
      maxAge: 1000 * 60 * 60 * 24 * 30 // 30 days
    });
  }
  req.sessionId = sid;
  next();
});

async function getOrCreateCart(sessionId) {
  let cart = await Cart.findOne({ sessionId });
  if (!cart) {
    cart = await Cart.create({ sessionId, items: [] });
  }
  return cart;
}

function cartTotals(items) {
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const count = items.reduce((s, it) => s + it.qty, 0);
  return { subtotal, count };
}

// ---------- Contact (works with your existing contact form) ----------
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  await Message.create({ name, email, message });
  res.json({ success: true, message: `Thanks, ${name}! We received your message.` });
});

// ---------- Cart API (no login needed; tied to cookie session) ----------
app.get('/api/cart', async (req, res) => {
  const cart = await getOrCreateCart(req.sessionId);
  const totals = cartTotals(cart.items);
  res.json({ items: cart.items, ...totals });
});

// Expect JSON from front-end extracted from the DOM:
// { productId?, name, price, img, qty }
app.post('/api/cart/add', async (req, res) => {
  const { productId, name, price, img, qty = 1 } = req.body || {};
  if (!name || typeof price !== 'number') {
    return res.status(400).json({ error: 'Missing/invalid name or price' });
  }
  const cart = await getOrCreateCart(req.sessionId);
  // match by productId if provided, else by name
  const idx = cart.items.findIndex(
    (i) => (productId && i.productId === productId) || (!productId && i.name === name)
  );
  if (idx >= 0) {
    cart.items[idx].qty += Number(qty) || 1;
  } else {
    cart.items.push({
      productId,
      name,
      price,
      img: img || '',
      qty: Number(qty) || 1
    });
  }
  await cart.save();
  const totals = cartTotals(cart.items);
  res.json({ items: cart.items, ...totals });
});

// { productId? or name, qty }
app.post('/api/cart/update', async (req, res) => {
  const { productId, name, qty } = req.body || {};
  if (!qty || qty < 1) return res.status(400).json({ error: 'Invalid qty' });

  const cart = await getOrCreateCart(req.sessionId);
  const item = cart.items.find(
    (i) => (productId && i.productId === productId) || (!productId && i.name === name)
  );
  if (!item) return res.status(404).json({ error: 'Item not in cart' });
  item.qty = Number(qty);
  await cart.save();
  const totals = cartTotals(cart.items);
  res.json({ items: cart.items, ...totals });
});

// { productId? or name }
app.post('/api/cart/remove', async (req, res) => {
  const { productId, name } = req.body || {};
  const cart = await getOrCreateCart(req.sessionId);
  cart.items = cart.items.filter((i) => {
    if (productId) return i.productId !== productId;
    if (name) return i.name !== name;
    return true;
  });
  await cart.save();
  const totals = cartTotals(cart.items);
  res.json({ items: cart.items, ...totals });
});

app.post('/api/cart/clear', async (req, res) => {
  const cart = await getOrCreateCart(req.sessionId);
  cart.items = [];
  await cart.save();
  res.json({ items: [], subtotal: 0, count: 0 });
});

// ---------- Auth API ----------
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

app.post('/api/auth/signup', async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ username, email, password: hashedPassword });
    res.json({ success: true, message: 'Signup successful! Please login.' });
  } catch (err) {
    res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, username: user.username });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out' });
});

// ---------- Admin API (view all data) ----------
app.get('/api/admin/data', async (req, res) => {
  try {
    const users = await User.find({}, '-password');
    const carts = await Cart.find();
    const messages = await Message.find();
    res.json({
      users: users,
      totalUsers: users.length,
      carts: carts,
      totalCarts: carts.length,
      messages: messages,
      totalMessages: messages.length
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch data' });
  }
});

// ---------- Payment API ----------
app.post('/api/payment/checkout', async (req, res) => {
  const { name, cardNumber, expiry, cvv, amount } = req.body || {};
  
  // Simple validation (in production, use proper payment gateway)
  if (!name || !cardNumber || !expiry || !cvv || !amount) {
    return res.status(400).json({ error: 'Missing payment details' });
  }
  
  // Simulate payment processing
  const orderId = 'ORD-' + Date.now();
  
  res.json({
    success: true,
    orderId: orderId,
    message: 'Payment successful! Order placed.',
    amount: amount
  });
});

// ---------- Fallback: serve your existing pages ----------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log(`▶ http://localhost:${PORT}`);
});
