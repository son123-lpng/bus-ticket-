import { Router } from 'express';
import NewsController from '../controllers/news.c.js';

const router = Router();

router.get('/', NewsController.list);
router.get('/:id', NewsController.detail);

export default router;
