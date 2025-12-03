// add_phone_column.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./employee.db');

db.run("ALTER TABLE employees ADD COLUMN phone TEXT;", (err) => {
  if (err) console.log("Result:", err.message);
  else console.log("Added phone column.");
  db.close();
});
