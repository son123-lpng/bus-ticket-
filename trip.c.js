import Trip from '../models/trip.m.js';
import Station from '../models/station.m.js';

const TripController = {
  // GET /trips/search
  async search(req, res) {
    try {
      const { from, to, date } = req.query;
      const cities = await Station.getCities();

      let trips = [];
      if (from || to || date) {
        trips = await Trip.search({
          fromCity: from,
          toCity: to,
          date: date
        });
      }

      res.render('trips/search', {
        title: 'Tìm chuyến xe',
        cities,
        trips,
        query: { from: from || '', to: to || '', date: date || '' },
        user: req.session.user || null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi tìm kiếm');
    }
  },

  // GET /trips/:id
  async detail(req, res) {
    try {
      const trip = await Trip.findById(req.params.id);
      if (!trip) {
        return res.status(404).render('notFound', { title: 'Không tìm thấy chuyến' });
      }

      res.render('trips/detail', {
        title: `Chuyến ${trip.route_name}`,
        trip,
        user: req.session.user || null
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Lỗi tải chi tiết chuyến');
    }
  }
};

export default TripController;
