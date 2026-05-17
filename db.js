const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: '#Fazil687', // <--- Apna password yahan likhein
  port: 5432,
});

// Is pool ko export kar rahe hain taaki server.js ise use kar sake
module.exports = pool; 


