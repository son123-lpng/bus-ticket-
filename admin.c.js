import Route from '../models/route.m.js';
import Bus from '../models/bus.m.js';
import Station from '../models/station.m.js';
import News from '../models/news.m.js';
import User from '../models/user.m.js';
import Booking from '../models/booking.m.js';
import Trip from '../models/trip.m.js';

// Middleware kiểm tra admin
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/login?error=Bạn cần đăng nhập quyền admin');
  }
  next();
}

const AdminController = {
  requireAdmin,

  // Dashboard
  async dashboard(req, res) {
    const [ticketCount, todayTrips] = await Promise.all([
      Booking.countActiveTickets(),
      Trip.getAllForAdmin()
    ]);
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
    const tripsToday = todayTrips.filter(t => new Date(t.departure_time).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }) === today).length;
    res.render('admin/dashboard', {
      title: 'Admin Dashboard', user: req.session.user,
      ticketCount, tripsToday
    });
  },

  async listTrips(req, res) {
    const trips = await Trip.getAllForAdmin();
    res.render('admin/trips', { title: 'Quản lý chuyến xe', trips, user: req.session.user });
  },

  async showTripForm(req, res) {
    const [routes, buses] = await Promise.all([Route.getAll(), Bus.getAll()]);
    res.render('admin/trip-form', { title: 'Tạo chuyến xe', routes, buses, user: req.session.user });
  },

  async createTrip(req, res) {
    const route_id = Number(req.body.route_id);
    const bus_id = Number(req.body.bus_id);
    const departure_time = req.body.departure_time;
    const arrival_time = req.body.arrival_time || null;
    const price = Number(req.body.price);
    const bus = await Bus.findById(bus_id);
    const route = route_id ? await Route.findById(route_id) : null;
    const departureDate = new Date(departure_time);
    if (!route || !route.is_active || !bus || !bus.is_active || !departure_time || Number.isNaN(departureDate.getTime()) || !Number.isFinite(price) || price <= 0) {
      return res.status(400).send('Vui lòng nhập đầy đủ thông tin chuyến xe hợp lệ.');
    }
    await Trip.create({ route_id, bus_id, departure_time, arrival_time, price, status: 'active', available_seats: bus.total_seats });
    res.redirect('/admin/trips');
  },

  async showCreateBookingForm(req, res) {
    const customer = await User.findById(req.params.id);
    if (!customer) return res.status(404).send('Không tìm thấy tài khoản');
    const trips = await Trip.findAvailableForAdmin();
    res.render('admin/create-booking', { title: 'Tạo vé cho khách', customer, trips, user: req.session.user });
  },

  async createBookingForCustomer(req, res) {
    const customer = await User.findById(req.params.id);
    if (!customer) return res.status(404).send('Không tìm thấy tài khoản');
    const seats = String(req.body.seats || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
    const passengerPhone = String(req.body.passenger_phone || customer.phone || '').trim();
    if (!passengerPhone) return res.status(400).send('Cần nhập số điện thoại hành khách để tạo vé.');
    try {
      const booking = await Booking.adminCreate({
        user_id: customer.id, trip_id: Number(req.body.trip_id), seats,
        passenger_name: String(req.body.passenger_name || customer.full_name).trim(),
        passenger_phone: passengerPhone,
        passenger_email: String(req.body.passenger_email || customer.email).trim()
      });
      res.redirect('/admin/customers/' + customer.id + '/bookings?created=' + encodeURIComponent(booking.booking_code));
    } catch (err) {
      res.status(400).send('Không thể tạo vé: ' + err.message);
    }
  },

  // ========= ROUTES =========
  async listRoutes(req, res) {
    const routes = await Route.getAll();
    res.render('admin/routes', {
      title: 'Quản lý tuyến',
      routes,
      error: req.query.error || null,
      user: req.session.user
    });
  },

  async showRouteForm(req, res) {
    const stations = await Station.getAll();
    let route = null;
    if (req.params.id) {
      route = await Route.findById(req.params.id);
    }
    res.render('admin/route-form', {
      title: route ? 'Sửa tuyến' : 'Thêm tuyến',
      route,
      stations,
      user: req.session.user
    });
  },

  async saveRoute(req, res) {
    const data = {
      code: req.body.code,
      name: req.body.name,
      origin_station_id: req.body.origin_station_id,
      dest_station_id: req.body.dest_station_id,
      distance_km: req.body.distance_km || 0,
      estimated_hours: req.body.estimated_hours || 0,
      base_price: req.body.base_price || 0,
      is_active: req.body.is_active === 'on'
    };

    if (req.params.id) {
      await Route.update(req.params.id, data);
    } else {
      await Route.create(data);
    }
    res.redirect('/admin/routes');
  },

  async deleteRoute(req, res) {
    try {
      await Route.remove(req.params.id);
      res.redirect('/admin/routes');
    } catch (e) {
      console.error(e);
      const message = e.code === 'ROUTE_HAS_BOOKINGS'
        ? e.message
        : 'Không thể xóa tuyến này. Hãy kiểm tra dữ liệu chuyến xe liên quan.';
      res.redirect('/admin/routes?error=' + encodeURIComponent(message));
    }
  },

  // ======= TÀI KHOẢN VÀ VÉ KHÁCH HÀNG =======
  async searchCustomers(req, res) {
    const phone = String(req.query.phone || '').trim();
    const customers = phone ? await User.findByPhone(phone) : await User.getAll();
    res.render('admin/customers', {
      title: 'Tra cứu tài khoản',
      phone,
      customers,
      searched: Boolean(phone),
      showingAll: !phone,
      user: req.session.user
    });
  },

  async customerBookings(req, res) {
    const customer = await User.findById(req.params.id);
    if (!customer) return res.status(404).send('Không tìm thấy tài khoản');
    const bookings = await Booking.findByUserForAdmin(customer.id);
    res.render('admin/customer-bookings', {
      title: 'Vé của khách hàng',
      customer,
      bookings,
      created: req.query.created || null,
      user: req.session.user
    });
  },

  async editBookingForm(req, res) {
    const booking = await Booking.findAdminById(req.params.id);
    if (!booking) return res.status(404).send('Không tìm thấy vé');
    const seats = await Booking.getSeats(booking.id);
    res.render('admin/booking-form', {
      title: 'Điều chỉnh thông tin vé',
      booking,
      seats,
      user: req.session.user
    });
  },

  async updateBooking(req, res) {
    const booking = await Booking.findAdminById(req.params.id);
    if (!booking) return res.status(404).send('Không tìm thấy vé');
    const { passenger_name, passenger_phone, passenger_email } = req.body;
    if (!passenger_name || !passenger_phone) {
      return res.status(400).send('Họ tên và số điện thoại không được để trống');
    }
    // Không nhận trip_id từ form: admin không thể đổi tuyến/chuyến của khách.
    await Booking.updatePassenger(booking.id, {
      passenger_name: passenger_name.trim(),
      passenger_phone: passenger_phone.trim(),
      passenger_email: (passenger_email || '').trim()
    });
    res.redirect('/admin/customers/' + booking.user_id + '/bookings');
  },

  async cancelBooking(req, res) {
    const booking = await Booking.findAdminById(req.params.id);
    if (!booking) return res.status(404).send('Không tìm thấy vé');
    await Booking.adminCancel(booking.id);
    if (booking.user_id) {
      return res.redirect('/admin/customers/' + booking.user_id + '/bookings');
    }
    res.redirect('/admin/customers');
  },

  async deleteBooking(req, res) {
    const booking = await Booking.findAdminById(req.params.id);
    if (!booking) return res.status(404).send('Không tìm thấy vé');
    await Booking.adminDelete(booking.id);
    if (booking.user_id) {
      return res.redirect('/admin/customers/' + booking.user_id + '/bookings');
    }
    res.redirect('/admin/customers');
  },

  // ======= BUSES =======
  async listBuses(req, res) {
    const buses = await Bus.getAll();
    res.render('admin/buses', {
      title: 'Quản lý xe',
      buses,
      user: req.session.user
    });
  },

  async showBusForm(req, res) {
    let bus = null;
    if (req.params.id) {
      bus = await Bus.findById(req.params.id);
    }
    res.render('admin/bus-form', {
      title: bus ? 'Sửa xe' : 'Thêm xe',
      bus,
      user: req.session.user
    });
  },

  async saveBus(req, res) {
    const data = {
      plate_number: req.body.plate_number,
      bus_type: req.body.bus_type,
      total_seats: Number(req.body.total_seats) || 40,
      description: req.body.description || '',
      is_active: req.body.is_active === 'on'
    };

    if (req.params.id) {
      await Bus.update(req.params.id, data);
    } else {
      await Bus.create(data);
    }
    res.redirect('/admin/buses');
  },

  async deleteBus(req, res) {
    try {
      await Bus.remove(req.params.id);
    } catch (e) {
      console.log('Khong xoa duoc xe');
    }
    res.redirect('/admin/buses');
  },

  // ======= NEW =======
  async listNews(req, res) {
    const news = await News.getAll();
    res.render('admin/news', {
      title: 'Quản lý tin tức',
      news,
      user: req.session.user
    });
  },

  async showNewsForm(req, res) {
    let item = null;
    if (req.params.id) {
      item = await News.findById(req.params.id);
    }
    res.render('admin/news-form', {
      title: item ? 'Sửa tin' : 'Thêm tin',
      item,
      user: req.session.user
    });
  },

  async saveNews(req, res) {
    const data = {
      title: req.body.title,
      content: req.body.content,
      is_published: req.body.is_published === 'on'
    };
    if (req.params.id) {
      await News.update(req.params.id, data);
    } else {
      await News.create(data);
    }
    res.redirect('/admin/news');
  },

  async deleteNews(req, res) {
    await News.remove(req.params.id);
    res.redirect('/admin/news');
  }
};

export default AdminController;
