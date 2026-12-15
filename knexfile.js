import dotenv from 'dotenv';
dotenv.config();

// Cấu hình kết nối database 
export default {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_HOST?.includes('supabase') ? { rejectUnauthorized: false } : false
  },
  pool: {
    min: 0,
    max: 7
  }
};
