// show_columns.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./employee.db');

db.all("PRAGMA table_info(employees);", [], (err, rows) => {
  if (err) console.error(err);
  console.table(rows);
  db.close();
});
