import { Router } from 'express';
import AdminController from '../controllers/admin.c.js';

const router = Router();

//tất cả route admin đều cần quyền admin
router.use(AdminController.requireAdmin);

router.get('/', AdminController.dashboard);

// Tra cứu tài khoản và quản lý vé
router.get('/customers', AdminController.searchCustomers);
router.get('/customers/:id/bookings', AdminController.customerBookings);
router.get('/customers/:id/bookings/add', AdminController.showCreateBookingForm);
router.post('/customers/:id/bookings', AdminController.createBookingForCustomer);
router.get('/bookings/:id/edit', AdminController.editBookingForm);
router.post('/bookings/:id', AdminController.updateBooking);
router.post('/bookings/:id/cancel', AdminController.cancelBooking);
router.post('/bookings/:id/delete', AdminController.deleteBooking);

// Routes
router.get('/routes', AdminController.listRoutes);
router.get('/routes/add', AdminController.showRouteForm);
router.get('/routes/:id/edit', AdminController.showRouteForm);
router.post('/routes', AdminController.saveRoute);
router.post('/routes/:id', AdminController.saveRoute);
router.post('/routes/:id/delete', AdminController.deleteRoute);

// Quản lý chuyến xe
router.get('/trips', AdminController.listTrips);
router.get('/trips/add', AdminController.showTripForm);
router.post('/trips', AdminController.createTrip);

// Buses
router.get('/buses', AdminController.listBuses);
router.get('/buses/add', AdminController.showBusForm);
router.get('/buses/:id/edit', AdminController.showBusForm);
router.post('/buses', AdminController.saveBus);
router.post('/buses/:id', AdminController.saveBus);
router.post('/buses/:id/delete', AdminController.deleteBus);

// News
router.get('/news', AdminController.listNews);
router.get('/news/add', AdminController.showNewsForm);
router.get('/news/:id/edit', AdminController.showNewsForm);
router.post('/news', AdminController.saveNews);
router.post('/news/:id', AdminController.saveNews);
router.post('/news/:id/delete', AdminController.deleteNews);

export default router;
