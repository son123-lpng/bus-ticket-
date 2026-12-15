import { Router } from 'express';
import AuthController from '../controllers/auth.c.js';

const router = Router();

router.get('/login', AuthController.showLogin);
router.post('/login', AuthController.login);
router.get('/register', AuthController.showRegister);
router.post('/register', AuthController.register);
router.get('/logout', AuthController.logout);

router.get('/forgot', AuthController.showForgot);
router.post('/forgot', AuthController.forgot);
router.get('/reset-password', AuthController.showReset);
router.post('/reset-password', AuthController.reset);

export default router;
