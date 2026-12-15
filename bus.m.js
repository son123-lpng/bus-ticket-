import db from './db.js';

const Bus = {
  async getAll() {
    return db('buses').orderBy('id');
  },

  async findById(id) {
    return db('buses').where({ id }).first();
  },

  async create(data) {
    return db.transaction(async trx => {
      const [row] = await trx('buses').insert(data).returning('*');
      const seats = [];
      if (row.total_seats <= 12) {
        for (let i = 1; i <= Math.ceil(row.total_seats / 2); i++) {
          seats.push({ bus_id: row.id, seat_code: `A${i}`, seat_type: 'vip' });
          if (seats.length < row.total_seats) seats.push({ bus_id: row.id, seat_code: `B${i}`, seat_type: 'vip' });
        }
      } else {
        for (let rowNo = 1; rowNo <= Math.ceil(row.total_seats / 4); rowNo++) {
          for (const col of ['A', 'B', 'C', 'D']) {
            if (seats.length < row.total_seats) seats.push({ bus_id: row.id, seat_code: `${rowNo}${col}`, seat_type: col === 'A' || col === 'D' ? 'window' : 'normal' });
          }
        }
      }
      if (seats.length) await trx('seat_maps').insert(seats);
      return row;
    });
  },

  async update(id, data) {
    return db('buses').where({ id }).update(data);
  },

  async remove(id) {
    await db('seat_maps').where({ bus_id: id }).del();
    return db('buses').where({ id }).del();
  }
};

export default Bus;
