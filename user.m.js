import db from './db.js';
import bcrypt from 'bcryptjs';

const User = {
  // Tìm theo email
  async findByEmail(email) {
    return db('users').where({ email }).first();
  },

  // Tìm theo id
  async findById(id) {
    return db('users').where({ id }).first();
  },

  // Tạo user mới
  async create(data) {
    const hashed = await bcrypt.hash(data.password, 10);
    const [user] = await db('users').insert({
      email: data.email,
      password: hashed,
      full_name: data.full_name,
      phone: data.phone || null,
      role: data.role || 'customer'
    }).returning('*');
    return user;
  },

  // Lấy toàn bộ tài khoản trực tiếp từ database (bao gồm tài khoản đăng ký mới).
  async getAll() {
    return db('users')
      .select('id', 'email', 'full_name', 'phone', 'role', 'created_at')
      .orderBy('created_at', 'desc');
  },

  // Tra cứu tài khoản theo số điện thoại, chuẩn hóa để bỏ khoảng trắng/ký tự phân cách.
  async findByPhone(phone) {
    return db('users')
      .whereRaw('regexp_replace(phone, \'[^0-9]\', \'\', \'g\') = ?', [
        String(phone || '').replace(/\D/g, '')
      ])
      .orderBy('id');
  },

  // Kiểm tra pass
  async checkPassword(plain, hashed) {
    return bcrypt.compare(plain, hashed);
  }
};

export default User;
