const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    connectionString: process.env.SUPABASE_DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('connect', () => {
    console.log('Supabase PostgreSQL Connected Successfully');
});

pool.on('error', (err) => {
    console.error('Supabase PostgreSQL Error:', err);
});

module.exports = pool;
