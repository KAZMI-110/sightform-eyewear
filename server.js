import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '100kb' }));

/* ---------- Authoritative Catalog ---------- */
const COLOURWAYS = {
  gold: { hex: '#D9B46C', m: 1, r: 0.22, name: 'Champagne Gold' },
  silver: { hex: '#DDE1E6', m: 1, r: 0.17, name: 'Lunar Silver' },
  black: { hex: '#252623', m: 0.65, r: 0.42, name: 'Obsidian Matte' },
  rose: { hex: '#E4AE9C', m: 1, r: 0.24, name: 'Rose Quartz' },
  sage: { hex: '#9FB38A', m: 0.85, r: 0.3, name: 'Sage Anodised' }
};

const PRODUCTS = [
  { id: 'orbit', name: 'Orbit No.1', shape: 'round', price: 189, desc: 'Round · β-titanium', cols: ['gold', 'silver', 'black'], tag: 'Bestseller' },
  { id: 'atlas', name: 'Atlas', shape: 'square', price: 205, desc: 'Soft square · titanium', cols: ['black', 'silver', 'sage'] },
  { id: 'vega', name: 'Vega', shape: 'aviator', price: 229, desc: 'Aviator · double bridge', cols: ['gold', 'rose', 'silver'], tag: 'New' },
  { id: 'lyra', name: 'Lyra', shape: 'cateye', price: 199, desc: 'Cat-eye · featherweight', cols: ['rose', 'black', 'gold'] }
];

/* ---------- Lightweight Persistent Store ---------- */
// Falls back to /tmp on read-only serverless filesystems (e.g. Vercel)
const DATA_DIR = process.env.VERCEL ? '/tmp/sightform-data' : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

let memoryDb = { orders: [], subscribers: [] };

async function loadDb() {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    memoryDb = {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : []
    };
  } catch {
    await saveDb();
  }
}

async function saveDb() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(memoryDb, null, 2), 'utf8');
  } catch (err) {
    console.warn('Database write fallback (in-memory only):', err.message);
  }
}

await loadDb();

/* ---------- API Routes ---------- */
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'sightform-api', timestamp: new Date().toISOString() });
});

app.get('/api/products', (_req, res) => {
  res.json({ products: PRODUCTS, colourways: COLOURWAYS });
});

app.post('/api/orders', async (req, res) => {
  const { customer, items, lens } = req.body || {};

  if (!customer || typeof customer !== 'object') {
    return res.status(400).json({ error: 'Customer details are required.' });
  }
  const name = String(customer.name || '').trim();
  const email = String(customer.email || '').trim().toLowerCase();
  const address = String(customer.address || '').trim();
  const city = String(customer.city || '').trim();
  const postalCode = String(customer.postalCode || '').trim();

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !address || !city) {
    return res.status(400).json({ error: 'Please provide a valid name, email, address, and city.' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your bag is empty.' });
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = PRODUCTS.find((p) => p.id === item.pid);
    const colour = COLOURWAYS[item.col];
    const qty = Math.max(1, Math.min(20, Math.floor(Number(item.q) || 0)));
    if (!product || !colour || qty < 1) {
      return res.status(400).json({ error: 'Invalid product or colourway in bag.' });
    }
    const lineTotal = product.price * qty;
    subtotal += lineTotal;
    normalizedItems.push({
      pid: product.id,
      name: product.name,
      colour: colour.name,
      colourKey: item.col,
      qty,
      unitPrice: product.price,
      lineTotal
    });
  }

  const orderId = 'SF-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const order = {
    id: orderId,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    lens: ['Clear 1.67', 'Blue-cut', 'Sun tint'].includes(lens) ? lens : 'Clear 1.67',
    customer: { name, email, address, city, postalCode },
    items: normalizedItems,
    subtotal,
    shipping: 0,
    total: subtotal
  };

  memoryDb.orders.push(order);
  await saveDb();

  return res.status(201).json({ order });
});

app.get('/api/orders/:id', (req, res) => {
  const order = memoryDb.orders.find((o) => o.id === req.params.id.toUpperCase());
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  return res.json({ order });
});

app.post('/api/newsletter', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const exists = memoryDb.subscribers.some((s) => s.email === email);
  if (!exists) {
    memoryDb.subscribers.push({ email, subscribedAt: new Date().toISOString() });
    await saveDb();
  }

  return res.status(201).json({ subscribed: true, alreadySubscribed: exists, email });
});

/* ---------- Serve Frontend ---------- */
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Export for Vercel serverless, or listen when run directly
export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Sightform full-stack server running at http://localhost:${PORT}`);
  });
}
