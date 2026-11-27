const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createPool({
    port: process.env.DB_PORT,
    host: process.env.DB_HOST,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

connection.getConnection((err, conn) => {
    if (err) {
        console.error("MySQL Connection Error:", err);
        return;
    }

    console.log("MySQL Database Connected Successfully");

    conn.release();
});

module.exports = connection;
