import db from './db.js';

function generateCode() {
  // Mã đặt chỗ: BT + 6 ký tự random
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'BT';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

const Booking = {
  async create(data) {
    // data: { trip_id, user_id, passenger_name, phone, email, seats: ['A1','B2'], total_amount }
    const bookingCode = generateCode();

    const [booking] = await db('bookings').insert({
      booking_code: bookingCode,
      trip_id: data.trip_id,
      user_id: data.user_id || null,
      passenger_name: data.passenger_name,
      passenger_phone: data.passenger_phone,
      passenger_email: data.passenger_email || null,
      total_amount: data.total_amount,
      status: 'pending'
    }).returning('*');

    // Thêm ghế
    if (data.seats && data.seats.length > 0) {
      const seatRows = data.seats.map(code => ({
        booking_id: booking.id,
        seat_code: code,
        price: Math.round(data.total_amount / data.seats.length)
      }));
      await db('booking_seats').insert(seatRows);
    }

    return booking;
  },

  async findByCode(code) {
    return db('bookings as b')
      .leftJoin('trips as t', 'b.trip_id', 't.id')
      .leftJoin('routes as r', 't.route_id', 'r.id')
      .where('b.booking_code', code)
      .select(
        'b.*',
        't.departure_time',
        't.arrival_time',
        'r.name as route_name'
      )
      .first();
  },

  async getSeats(bookingId) {
    return db('booking_seats').where({ booking_id: bookingId });
  },

  async markPaid(bookingId) {
    return db('bookings')
      .where({ id: bookingId })
      .update({
        status: 'paid',
        paid_at: db.fn.now()
      });
  },

  async cancel(bookingId) {
    return db('bookings')
      .where({ id: bookingId })
      .update({ status: 'cancelled' });
  },



  // Admin tạo vé cho một tài khoản khách; vé được gắn user_id và giữ đúng chuyến đã chọn.
  async adminCreate(data) {
    return db.transaction(async trx => {
      const trip = await trx('trips').where({ id: data.trip_id }).forUpdate().first();
      if (!trip || trip.status !== 'active') throw new Error('Chuyến xe không còn mở bán');
      const seats = [...new Set(data.seats)];
      if (!seats.length) throw new Error('Vui lòng chọn ít nhất một ghế');
      if (Number(trip.available_seats) < seats.length) throw new Error('Không đủ ghế trống');

      const seatRows = await trx('seat_maps').where({ bus_id: trip.bus_id }).whereIn('seat_code', seats);
      if (seatRows.length !== seats.length) throw new Error('Có mã ghế không hợp lệ');
      const occupied = await trx('booking_seats as bs')
        .join('bookings as bk', 'bs.booking_id', 'bk.id')
        .where('bk.trip_id', trip.id)
        .whereIn('bk.status', ['pending', 'paid', 'checked_in'])
        .whereIn('bs.seat_code', seats)
        .select('bs.seat_code');
      if (occupied.length) throw new Error('Ghế đã có người đặt: ' + occupied.map(x => x.seat_code).join(', '));

      const [booking] = await trx('bookings').insert({
        booking_code: generateCode(), trip_id: trip.id, user_id: data.user_id,
        passenger_name: data.passenger_name, passenger_phone: data.passenger_phone,
        passenger_email: data.passenger_email || null, total_amount: Number(trip.price) * seats.length,
        status: 'pending'
      }).returning('*');
      await trx('booking_seats').insert(seats.map(seat_code => ({
        booking_id: booking.id, seat_code, price: trip.price
      })));
      await trx('trips').where({ id: trip.id }).decrement('available_seats', seats.length);
      return booking;
    });
  },

  // Tổng vé còn hiệu lực: pending, paid, checked_in; loại vé cancelled/expired.
  async countActiveTickets() {
    const row = await db('bookings')
      .whereIn('status', ['pending', 'paid', 'checked_in'])
      .count({ total: 'booking_seats.id' })
      .leftJoin('booking_seats', 'bookings.id', 'booking_seats.booking_id')
      .first();
    return Number(row?.total || 0);
  },

  // Danh sách vé của một tài khoản, bao gồm chưa thanh toán và đã thanh toán
  async findByUserForAdmin(userId) {
    return db('bookings as b')
      .leftJoin('trips as t', 'b.trip_id', 't.id')
      .leftJoin('routes as r', 't.route_id', 'r.id')
      .select(
        'b.*',
        't.departure_time',
        't.arrival_time',
        'r.name as route_name'
      )
      .where('b.user_id', userId)
      .orderBy('b.created_at', 'desc');
  },

  async findAdminById(id) {
    return db('bookings as b')
      .leftJoin('trips as t', 'b.trip_id', 't.id')
      .leftJoin('routes as r', 't.route_id', 'r.id')
      .leftJoin('users as u', 'b.user_id', 'u.id')
      .select(
        'b.*',
        't.departure_time',
        't.arrival_time',
        'r.name as route_name',
        'u.full_name as account_name',
        'u.phone as account_phone'
      )
      .where('b.id', id)
      .first();
  },

  // Chỉ cho phép sửa thông tin hành khách; không thay trip_id/tuyến/chuyến.
  async updatePassenger(id, data) {
    return db('bookings').where({ id }).update({
      passenger_name: data.passenger_name,
      passenger_phone: data.passenger_phone,
      passenger_email: data.passenger_email || null
    });
  },

  // Hủy vé theo cách lưu lịch sử, đồng thời trả ghế về chuyến.
  async adminCancel(id) {
    return db.transaction(async trx => {
      const booking = await trx('bookings').where({ id }).forUpdate().first();
      if (!booking || booking.status === 'cancelled') return false;

      const seatCount = await trx('booking_seats')
        .where({ booking_id: id })
        .count('* as count')
        .first();

      await trx('bookings').where({ id }).update({ status: 'cancelled' });
      if (booking.trip_id && Number(seatCount.count) > 0) {
        await trx('trips')
          .where({ id: booking.trip_id })
          .increment('available_seats', Number(seatCount.count));
      }
      return true;
    });
  },

  // Xóa hẳn vé theo yêu cầu Admin và trả ghế về chuyến nếu vé chưa bị hủy.
  async adminDelete(id) {
    return db.transaction(async trx => {
      const booking = await trx('bookings').where({ id }).forUpdate().first();
      if (!booking) return false;

      const seatCountRow = await trx('booking_seats')
        .where({ booking_id: id })
        .count('* as count')
        .first();
      const seatCount = Number(seatCountRow.count) || 0;

      if (booking.status !== 'cancelled' && booking.trip_id && seatCount > 0) {
        await trx('trips')
          .where({ id: booking.trip_id })
          .increment('available_seats', seatCount);
      }

      // booking_seats được khai báo ON DELETE CASCADE trong create-tables.sql.
      await trx('bookings').where({ id }).del();
      return true;
    });
  },

  // Lịch sử đặt vé
  async findByUser(userId) {
    return db('bookings as b')
      .join('trips as t', 'b.trip_id', 't.id')
      .join('routes as r', 't.route_id', 'r.id')
      .where('b.user_id', userId)
      .select(
        'b.id',
        'b.booking_code',
        'b.passenger_name',
        'b.total_amount',
        'b.status',
        'b.created_at',
        't.departure_time',
        'r.name as route_name'
      )
      .orderBy('b.created_at', 'desc');
  }
};

export default Booking;
