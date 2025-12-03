// server.js — complete CRUD server, serves public/ and uses employee.db
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use((req, res, next) => { console.log(new Date().toISOString(), req.method, req.url); next(); });
app.use(express.static(path.join(__dirname, "public")));
console.log('Starting server...');

// open or create DB at project root
const dbPath = path.join(__dirname, 'employee.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening DB:', err.message)
  } else {
    console.log('Connected to SQLite DB at', dbPath);
  }
});

// create table if missing
db.run(`CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
  position TEXT NOT NULL,
  salary INTEGER NOT NULL,
  age INTEGER,
  phone_number TEXT
)`);

// after your CREATE TABLE call (run on startup)
db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_email ON employees(email)`, (err) => {
  if (err) console.error('CREATE INDEX ERROR:', err.message);
  else console.log('Unique index on email ready (idx_employees_email).');
});

// ensure `age` column exists for older DBs — ALTER TABLE will fail if column exists, so ignore that specific error
db.run(`ALTER TABLE employees ADD COLUMN age INTEGER`, (err) => {
  if (err) {
    const msg = String(err.message || '').toLowerCase();
    if (msg.includes('duplicate column') || msg.includes('duplicate column name') || msg.includes('column age already exists')) {
      // expected when column already present — ignore
    } else {
      console.error('ALTER TABLE ERROR (adding age):', err.message);
    }
  } else {
    console.log('Added `age` column to employees table');
  }
});

// ensure `phone_number` column exists for older DBs
db.run(`ALTER TABLE employees ADD COLUMN phone_number TEXT`, (err) => {
  if (err) {
    const msg = String(err.message || '').toLowerCase();
    if (msg.includes('duplicate column') || msg.includes('duplicate column name') || msg.includes('column phone_number already exists')) {
      // expected when column already present — ignore
    } else {
      console.error('ALTER TABLE ERROR (adding phone_number):', err.message);
    }
  } else {
    console.log('Added `phone_number` column to employees table');
  }
});


// ping
app.get('/ping', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// READ all employees (oldest first) — put this in server.js
app.get('/employees', (req, res) => {
  // return a unified `phone` column: prefer `phone`, fall back to legacy `phone_number`
  db.all(`SELECT id, name, age, COALESCE(phone, phone_number) AS phone, email, position, salary FROM employees ORDER BY id ASC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// READ one employee
app.get('/employees/:id', (req, res) => {
  db.get(`SELECT id, name, age, COALESCE(phone, phone_number) AS phone, email, position, salary FROM employees WHERE id = ?`, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });
});

// CREATE employee
app.post('/employees', (req, res) => {
  const { name, email, position, salary, age, phone } = req.body;
  if (!name || !email || !position || salary == null) {
    return res.status(400).json({ error: 'name, email, position and salary are required' });
  }
  // validate phone if provided: must be 10 digits only
  if (phone && !/^\d{10}$/.test(String(phone).replace(/\D/g, ''))) {
    return res.status(400).json({ error: 'phone must be exactly 10 digits' });
  }

  db.get('SELECT id FROM employees WHERE email = ?', [email], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row) return res.status(409).json({ error: 'Employee with this email already exists' });

    db.run('INSERT INTO employees (name, email, position, salary, age, phone) VALUES (?,?,?,?,?,?)',
      [name, email, position, salary, age == null ? null : age, phone || null], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        db.get(`SELECT id, name, age, COALESCE(phone, phone_number) AS phone, email, position, salary FROM employees WHERE id = ?`, [this.lastID], (e, row) => {
          if (e) return res.status(500).json({ error: e.message });
          res.status(201).json(row);
        });
      });
  });
});


// UPDATE employee
app.put('/employees/:id', (req, res) => {
  const { name, email, position, salary, age, phone } = req.body;
  // validate phone if provided: must be 10 digits only
  if (phone && !/^\d{10}$/.test(String(phone).replace(/\D/g, ''))) {
    return res.status(400).json({ error: 'phone must be exactly 10 digits' });
  }
  db.run(
    'UPDATE employees SET name = ?, email = ?, position = ?, salary = ?, age = ?, phone = ? WHERE id = ?',
    [name || null, email || null, position || null, salary || null, age == null ? null : age, phone || null, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
      db.get(`SELECT id, name, age, COALESCE(phone, phone_number) AS phone, email, position, salary FROM employees WHERE id = ?`, [req.params.id], (e, row) => {
        if (e) return res.status(500).json({ error: e.message });
        res.json(row);
      });
    }
  );
});

// DELETE employee
app.delete('/employees/:id', (req, res) => {
  db.run('DELETE FROM employees WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ deleted: true });
  });
});

// fallback for root (static middleware already handles /)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Express server listening on http://localhost:${PORT}`);
});
