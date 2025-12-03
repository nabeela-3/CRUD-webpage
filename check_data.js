const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./employee.db');

console.log('\n=== Checking employees table ===\n');

// select specific columns to avoid showing legacy `phone_number`
db.all("SELECT id, name, email, position, salary, age, phone FROM employees", [], (err, rows) => {
  if (err) {
    console.error('Error:', err);
  } else {
    console.log(`Total employees: ${rows.length}`);
    console.table(rows);
  }
  db.close();
});
