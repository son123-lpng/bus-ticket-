import Station from '../models/station.m.js';
import Trip from '../models/trip.m.js';

const HomeController = {
  async index(req, res) {
    try {
      const cities = await Station.getCities();

      // Hiển thị 5 vé gần nhất
      const upcoming = await Trip.search({});
      const featured = upcoming.slice(0, 6);

      res.render('home', {
        title: 'Trang chủ - Đặt vé xe khách',
        cities,
        featured,
        user: req.session.user || null
      });
    } catch (err) {
      console.error(err);
      res.render('home', {
        title: 'Trang chủ',
        cities: [],
        featured: [],
        user: req.session.user || null,
        error: 'Không tải được dữ liệu'
      });
    }
  }
};

export default HomeController;
