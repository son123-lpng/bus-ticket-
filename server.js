import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { create } from 'express-handlebars';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';

import homeRouter from './routers/home.r.js';
import authRouter from './routers/auth.r.js';
import tripRouter from './routers/trip.r.js';
import bookingRouter from './routers/booking.r.js';
import adminRouter from './routers/admin.r.js';
import newsRouter from './routers/news.r.js';
import chatbotRouter from './routers/chatbot.r.js';

const app = express();
const port = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Handlebars
const hbs = create({
  extname: '.hbs',
  layoutsDir: path.join(__dirname, 'views', 'layouts'),
  defaultLayout: 'main',
  partialsDir: path.join(__dirname, 'views', 'partials'),
  helpers: {
    // Format tiền VND
    money: (value) => {
      if (!value) return '0';
      return Number(value).toLocaleString('vi-VN') + 'đ';
    },
    // Format ngày giờ
    datetime: (value) => {
      if (!value) return '';
      const d = new Date(value);
      return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    },
    // Format chi ngay
    dateOnly: (value) => {
      if (!value) return '';
      const d = new Date(value);
      return d.toLocaleDateString('vi-VN');
    },
    // So sánh
    eq: (a, b) => a === b,
    // Join array
    join: (arr, sep) => Array.isArray(arr) ? arr.join(sep) : ''
  }
});

app.engine('.hbs', hbs.engine);
app.set('view engine', '.hbs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'assets')));
app.use(express.static(path.join(__dirname, 'public')));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'bus-ticket-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 ngay
}));

// Biến toàn cục cho view
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Routers
app.use('/', homeRouter);
app.use('/', authRouter);
app.use('/trips', tripRouter);
app.use('/booking', bookingRouter);
app.use('/admin', adminRouter);
app.use('/news', newsRouter);
app.use('/chatbot', chatbotRouter);

// 404
app.use((req, res) => {
  res.status(404).render('notFound', { title: 'Không tìm thấy trang' });
});

app.listen(port, () => {
  console.log(`Bus Ticket dang chay tai http://localhost:${port}`);
  console.log('Tai khoan mau: admin@bus.vn / 123456');
});
