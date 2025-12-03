const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./employee.db");

db.run("ALTER TABLE employees ADD COLUMN age INTEGER;", (err) => {
    if (err) {
        console.log("Result:", err.message);
    } else {
        console.log("Column AGE added successfully.");
    }
    db.close();
});
