import db from './db.js';

const Trip = {

  // Danh sách chuyến cho Admin tạo vé và quản lý chuyến.
  async getAllForAdmin() {
    return db('trips as t')
      .join('routes as r', 't.route_id', 'r.id')
      .join('buses as b', 't.bus_id', 'b.id')
      .select('t.*', 'r.name as route_name', 'b.plate_number', 'b.bus_type', 'b.total_seats')
      .orderBy('t.departure_time', 'desc');
  },

  async create(data) {
    const [trip] = await db('trips').insert(data).returning('*');
    return trip;
  },

  async findAvailableForAdmin() {
    return db('trips as t')
      .join('routes as r', 't.route_id', 'r.id')
      .join('buses as b', 't.bus_id', 'b.id')
      .where('t.status', 'active')
      .where('t.departure_time', '>', db.fn.now())
      .where('t.available_seats', '>', 0)
      .select('t.id', 't.departure_time', 't.price', 't.available_seats', 'r.name as route_name', 'b.plate_number', 'b.bus_type')
      .orderBy('t.departure_time');
  },

  // Tìm chuyến
  async search({ fromCity, toCity, date }) {
    let query = db('trips as t')
      .join('routes as r', 't.route_id', 'r.id')
      .join('stations as so', 'r.origin_station_id', 'so.id')
      .join('stations as sd', 'r.dest_station_id', 'sd.id')
      .join('buses as b', 't.bus_id', 'b.id')
      .where('t.status', 'active')
      .select(
        't.id',
        't.departure_time',
        't.arrival_time',
        't.price',
        't.available_seats',
        't.status',
        'r.name as route_name',
        'r.code as route_code',
        'so.city as from_city',
        'so.name as from_station',
        'sd.city as to_city',
        'sd.name as to_station',
        'b.bus_type',
        'b.plate_number',
        'b.total_seats'
      )
      .orderBy('t.departure_time');

    if (fromCity) {
      query = query.whereILike('so.city', `%${fromCity}%`);
    }
    if (toCity) {
      query = query.whereILike('sd.city', `%${toCity}%`);
    }
    if (date) {
      query = query.whereRaw('DATE(t.departure_time) = ?', [date]);
    }

    return query;
  },

  // Chi tiết chuyến đi
  async findById(id) {
    const trip = await db('trips as t')
      .join('routes as r', 't.route_id', 'r.id')
      .join('stations as so', 'r.origin_station_id', 'so.id')
      .join('stations as sd', 'r.dest_station_id', 'sd.id')
      .join('buses as b', 't.bus_id', 'b.id')
      .where('t.id', id)
      .select(
        't.*',
        'r.name as route_name',
        'r.code as route_code',
        'so.city as from_city',
        'so.name as from_station',
        'sd.city as to_city',
        'sd.name as to_station',
        'b.bus_type',
        'b.plate_number',
        'b.total_seats',
        'b.id as bus_id'
      )
      .first();

    if (!trip) return null;

    // lấy số ghế
    const seats = await db('seat_maps')
      .where({ bus_id: trip.bus_id })
      .orderBy('seat_code');

    // Lấy ghế đã đặt 
    const booked = await db('booking_seats as bs')
      .join('bookings as bk', 'bs.booking_id', 'bk.id')
      .where('bk.trip_id', id)
      .whereIn('bk.status', ['pending', 'paid', 'checked_in'])
      .select('bs.seat_code');

    const bookedSet = new Set(booked.map(b => b.seat_code));

    trip.seats = seats.map(s => ({
      ...s,
      is_booked: bookedSet.has(s.seat_code)
    }));

    return trip;
  },

  async updateAvailableSeats(tripId, change) {
    // change: -1 khi đặt, +1 khi hủy
    return db('trips')
      .where({ id: tripId })
      .increment('available_seats', change);
  }
};

export default Trip;
