const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const dbPath = path.join(__dirname, 'darkstore.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    image_url TEXT,
    color TEXT
  );

  CREATE TABLE IF NOT EXISTS subcategories (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL,
    name TEXT NOT NULL,
    image_url TEXT,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT,
    category TEXT NOT NULL,
    subcategory TEXT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    old_price REAL,
    weight_g REAL,
    description TEXT,
    image_url TEXT,
    quota INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL,
    status TEXT DEFAULT 'new',
    address TEXT,
    entrance TEXT,
    entrance_num TEXT,
    intercom_code TEXT,
    courier_comment TEXT,
    phone TEXT,
    payment_method TEXT,
    delivery_fee REAL DEFAULT 0,
    service_fee REAL DEFAULT 0,
    total_price REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    image_url TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );
`);

// Migration: ensure existing databases have the subcategory column
const productColumns = db.prepare('PRAGMA table_info(products)').all();
if (!productColumns.some((c) => c.name === 'subcategory')) {
  db.exec('ALTER TABLE products ADD COLUMN subcategory TEXT');
}

// ============ PRODUCTS API ============

// Get all products
app.get('/api/products', (req, res) => {
  try {
    const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get product by id
app.get('/api/products/:id', (req, res) => {
  try {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create product
app.post('/api/products', (req, res) => {
  try {
    const { sku, category, subcategory, name, price, old_price, weight_g, description, image_url, quota, status } = req.body;
    const id = uuidv4();

    const stmt = db.prepare(`
      INSERT INTO products (id, sku, category, subcategory, name, price, old_price, weight_g, description, image_url, quota, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, sku || null, category, subcategory || null, name, price, old_price || null, weight_g || null, description || '', image_url || '', quota || 0, status || 'active');
    
    const newProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update product — merges provided fields with the existing row, so partial
// updates (e.g. inline price edit) keep untouched fields like subcategory intact
app.put('/api/products/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const body = req.body || {};
    const pick = (key) => (body[key] !== undefined ? body[key] : existing[key]);

    const stmt = db.prepare(`
      UPDATE products
      SET sku = ?, category = ?, subcategory = ?, name = ?, price = ?, old_price = ?, weight_g = ?, description = ?, image_url = ?, quota = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    stmt.run(
      pick('sku'),
      pick('category'),
      pick('subcategory'),
      pick('name'),
      pick('price'),
      pick('old_price'),
      pick('weight_g'),
      pick('description'),
      pick('image_url'),
      pick('quota'),
      pick('status'),
      req.params.id
    );

    const updatedProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete product
app.delete('/api/products/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ CATEGORIES API ============

// Get all categories with subcategories
app.get('/api/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT * FROM categories').all();
    const subcategories = db.prepare('SELECT * FROM subcategories').all();
    
    const result = categories.map(cat => ({
      ...cat,
      subCategories: subcategories.filter(sub => sub.category_id === cat.id)
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create category
app.post('/api/categories', (req, res) => {
  try {
    const { name, image_url, color } = req.body;
    const id = uuidv4();
    
    db.prepare('INSERT INTO categories (id, name, image_url, color) VALUES (?, ?, ?, ?)').run(id, name, image_url || '', color || '');
    
    const newCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    res.status(201).json(newCategory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create subcategory
app.post('/api/subcategories', (req, res) => {
  try {
    const { category_id, name, image_url } = req.body;
    const id = uuidv4();
    
    db.prepare('INSERT INTO subcategories (id, category_id, name, image_url) VALUES (?, ?, ?, ?)').run(id, category_id, name, image_url || '');
    
    const newSubcategory = db.prepare('SELECT * FROM subcategories WHERE id = ?').get(id);
    res.status(201).json(newSubcategory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete category
app.delete('/api/categories/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM subcategories WHERE category_id = ?').run(req.params.id);
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ORDERS API ============

// Get all orders
app.get('/api/orders', (req, res) => {
  try {
    const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    const orderItems = db.prepare('SELECT * FROM order_items').all();
    
    const result = orders.map(order => ({
      ...order,
      items: orderItems.filter(item => item.order_id === order.id)
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create order
app.post('/api/orders', (req, res) => {
  try {
    const { order_number, address, entrance, entrance_num, intercom_code, courier_comment, phone, payment_method, delivery_fee, service_fee, total_price, items } = req.body;
    const id = uuidv4();
    
    db.prepare(`
      INSERT INTO orders (id, order_number, address, entrance, entrance_num, intercom_code, courier_comment, phone, payment_method, delivery_fee, service_fee, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, order_number, address, entrance, entrance_num, intercom_code, courier_comment, phone, payment_method, delivery_fee, service_fee, total_price);
    
    if (items && items.length > 0) {
      const insertItem = db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, product_name, quantity, price, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      
      for (const item of items) {
        insertItem.run(uuidv4(), id, item.product_id, item.product_name, item.quantity, item.price, item.image_url);
      }
    }
    
    const newOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    res.status(201).json({ ...newOrder, items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status
app.put('/api/orders/:id', (req, res) => {
  try {
    const { status } = req.body;
    db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
    
    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ HEALTH CHECK ============
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Dark Store Backend running on http://localhost:${PORT}`);
  console.log(`📦 Database: ${dbPath}`);
});