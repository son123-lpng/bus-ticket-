import { Router } from 'express';
import TripController from '../controllers/trip.c.js';

const router = Router();

router.get('/search', TripController.search);
router.get('/:id', TripController.detail);

export default router;
