import db from './db.js';

const News = {
  async getPublished(limit = 10) {
    return db('news')
      .where({ is_published: true })
      .orderBy('created_at', 'desc')
      .limit(limit);
  },

  async findById(id) {
    return db('news').where({ id }).first();
  },

  async getAll() {
    return db('news').orderBy('created_at', 'desc');
  },

  async create(data) {
    const [row] = await db('news').insert(data).returning('*');
    return row;
  },

  async update(id, data) {
    return db('news').where({ id }).update(data);
  },

  async remove(id) {
    return db('news').where({ id }).del();
  }
};

export default News;
