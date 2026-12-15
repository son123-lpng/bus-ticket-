import db from './db.js';

const Route = {
  async getAll() {
    return db('routes as r')
      .leftJoin('stations as so', 'r.origin_station_id', 'so.id')
      .leftJoin('stations as sd', 'r.dest_station_id', 'sd.id')
      .select(
        'r.*',
        'so.name as origin_name',
        'so.city as origin_city',
        'sd.name as dest_name',
        'sd.city as dest_city'
      )
      .orderBy('r.id');
  },

  async findById(id) {
    return db('routes').where({ id }).first();
  },

  async create(data) {
    const [row] = await db('routes').insert(data).returning('*');
    return row;
  },

  async update(id, data) {
    return db('routes').where({ id }).update(data);
  },

  async remove(id) {
    return db.transaction(async trx => {
      const trips = await trx('trips').where({ route_id: id }).select('id');
      const tripIds = trips.map(t => t.id);

      if (tripIds.length) {
        const ticket = await trx('bookings')
          .whereIn('trip_id', tripIds)
          .first();
        if (ticket) {
          const error = new Error('Tuyến này đã phát sinh vé đặt. Hãy chuyển tuyến sang trạng thái Ẩn thay vì xóa để không làm mất lịch sử vé.');
          error.code = 'ROUTE_HAS_BOOKINGS';
          throw error;
        }
        await trx('trips').whereIn('id', tripIds).del();
      }

      await trx('route_stops').where({ route_id: id }).del();
      return trx('routes').where({ id }).del();
    });
  }
};

export default Route;
