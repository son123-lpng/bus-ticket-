import db from './db.js';

const Station = {
  async getAll() {
    return db('stations').orderBy('city');
  },

  async findById(id) {
    return db('stations').where({ id }).first();
  },

  // Lấy danh sách city để autocomplete
  async getCities() {
    const rows = await db('stations').distinct('city').orderBy('city');
    return rows.map(r => r.city);
  },

  async create(data) {
    const [s] = await db('stations').insert(data).returning('*');
    return s;
  }
};

export default Station;
