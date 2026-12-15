import { Router } from 'express';
import ChatbotController from '../controllers/chatbot.c.js';

const router = Router();

router.post('/reply', ChatbotController.reply);

export default router;
