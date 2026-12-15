import { Router } from 'express';
import BookingController from '../controllers/booking.c.js';

const router = Router();

router.get('/lookup', BookingController.showLookup);
router.post('/lookup', BookingController.doLookup);
router.get('/my', BookingController.myBookings);

router.get('/pay/:code', BookingController.showPay);
router.post('/pay/:code', BookingController.doPay);
router.get('/ticket/:code', BookingController.showTicket);

router.get('/:tripId', BookingController.showForm);
router.post('/', BookingController.create);

export default router;
