import knex from 'knex';
import config from '../knexfile.js';

// Tạo kết nối database
const db = knex(config);

export default db;
