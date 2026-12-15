import Trip from '../models/trip.m.js';
import Booking from '../models/booking.m.js';
import QRCode from 'qrcode';
import { sendTicketEmail } from '../utils/mail.js';

const BookingController = {
  // GET /booking/:tripId  
  async showForm(req, res) {
    try {
      const trip = await Trip.findById(req.params.tripId);
      if (!trip) {
        return res.status(404).render('notFound', { title: 'Không tìm thấy chuyến' });
      }

      // Nếu  trip hết active thì báo
      if (trip.status !== 'active') {
        return res.render('booking/form', {
          title: 'Đặt vé',
          error: 'Chuyến này hiện không còn mở bán',
          trip: null,
          user: req.session.user || null
        });
      }

      res.render('booking/form', {
        title: 'Đặt vé - Chọn ghế',
        trip,
        user: req.session.user || null,
        error: null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi');
    }
  },

  // POST /booking  
  async create(req, res) {
    try {
      const { trip_id, seats, passenger_name, passenger_phone, passenger_email } = req.body;

      const finalPhone = (passenger_phone || (req.session.user && req.session.user.phone) || '').trim();
      if (!trip_id || !seats || !passenger_name || !finalPhone) {
        return res.status(400).send('Thiếu thông tin bắt buộc');
      }

      let seatList = Array.isArray(seats) ? seats : [seats];
      if (seatList.length === 0) {
        return res.status(400).send('Chưa chọn ghế');
      }

      const trip = await Trip.findById(trip_id);
      if (!trip || trip.status !== 'active') {
        return res.status(400).send('Chuyến không hợp lệ');
      }

      // Kiểm tra ghế trống 
      const available = trip.seats.filter(s => !s.is_booked).map(s => s.seat_code);
      for (const code of seatList) {
        if (!available.includes(code)) {
          return res.status(400).send(`Ghế ${code} đã được đặt, vui lòng chọn lại`);
        }
      }

      const total = trip.price * seatList.length;

      const booking = await Booking.create({
        trip_id: trip.id,
        user_id: req.session.user ? req.session.user.id : null,
        passenger_name,
        passenger_phone: finalPhone,
        passenger_email: passenger_email || null,
        seats: seatList,
        total_amount: total
      });

      // Cập nhật ghế trống
      await Trip.updateAvailableSeats(trip.id, -seatList.length);

      // Chuyển sang thanh toán
      res.redirect(`/booking/pay/${booking.booking_code}`);
    } catch (err) {
      console.error(err);
      res.status(500).send('Có lỗi khi đặt vé');
    }
  },

  // GET /booking/pay/:code
  async showPay(req, res) {
    try {
      const booking = await Booking.findByCode(req.params.code);
      if (!booking) {
        return res.status(404).render('notFound', { title: 'Không tìm thấy mã đặt chỗ' });
      }

      const seats = await Booking.getSeats(booking.id);

      res.render('booking/pay', {
        title: 'Thanh toán',
        booking,
        seats,
        user: req.session.user || null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi');
    }
  },

  // POST /booking/pay/:code  
  async doPay(req, res) {
    try {
      const booking = await Booking.findByCode(req.params.code);
      if (!booking) {
        return res.status(404).send('Không tìm thấy');
      }

      if (booking.status !== 'pending') {
        return res.redirect(`/booking/ticket/${booking.booking_code}`);
      }

      await Booking.markPaid(booking.id);

      // Gửi email về 
      if (booking.passenger_email) {
        const seats = await Booking.getSeats(booking.id);
        await sendTicketEmail(booking, seats);
      }

      res.redirect(`/booking/ticket/${booking.booking_code}`);
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi thanh toán');
    }
  },

  // GET /booking/ticket/:code  
  async showTicket(req, res) {
    try {
      const booking = await Booking.findByCode(req.params.code);
      if (!booking) {
        return res.status(404).render('notFound', { title: 'Không tìm thấy vé' });
      }

      const seats = await Booking.getSeats(booking.id);

      // Tao ma QR 
      let qrDataUrl = null;
      try {
        qrDataUrl = await QRCode.toDataURL(booking.booking_code, { width: 180, margin: 1 });
      } catch (e) {
        console.log('Khong tao duoc QR');
      }

      res.render('booking/ticket', {
        title: 'Vé điện tử',
        booking,
        seats,
        qrDataUrl,
        user: req.session.user || null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi');
    }
  },

  // GET /booking/lookup  (Tra cứu vé bằng mã)
  showLookup(req, res) {
    res.render('booking/lookup', {
      title: 'Tra cứu vé',
      booking: null,
      seats: null,
      user: req.session.user || null,
      error: null
    });
  },

  async doLookup(req, res) {
    try {
      const { code } = req.body;
      const booking = await Booking.findByCode(code.trim().toUpperCase());

      if (!booking) {
        return res.render('booking/lookup', {
          title: 'Tra cứu vé',
          booking: null,
          seats: null,
          user: req.session.user || null,
          error: 'Không tìm thấy mã đặt chỗ này'
        });
      }

      const seats = await Booking.getSeats(booking.id);

      res.render('booking/lookup', {
        title: 'Tra cứu vé',
        booking,
        seats,
        user: req.session.user || null,
        error: null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi tra cứu');
    }
  },

  // GET /my-bookings  (Lịch sử đăng nhập)
  async myBookings(req, res) {
    if (!req.session.user) {
      req.session.returnUrl = '/booking/my';
      return res.redirect('/login');
    }

    try {
      const list = await Booking.findByUser(req.session.user.id);
      res.render('booking/my', {
        title: 'Vé của tôi',
        list,
        user: req.session.user
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi');
    }
  }
};

export default BookingController;
