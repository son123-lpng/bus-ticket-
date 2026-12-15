DROP TABLE IF EXISTS booking_seats CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS trips CASCADE;
DROP TABLE IF EXISTS seat_maps CASCADE;
DROP TABLE IF EXISTS buses CASCADE;
DROP TABLE IF EXISTS route_stops CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS stations CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Người dùng (khách, nhân viên, admin)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,          -- hash bang bcrypt
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  role VARCHAR(20) DEFAULT 'customer',    -- guest, customer, staff, admin
  email_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Bến xe
CREATE TABLE stations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tuyến xe
CREATE TABLE routes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE,                -- VD: SG-DN
  name VARCHAR(200) NOT NULL,              -- Sài Gòn - Đà Nẵng
  origin_station_id INTEGER REFERENCES stations(id),
  dest_station_id INTEGER REFERENCES stations(id),
  distance_km INTEGER,
  estimated_hours NUMERIC(4,1),
  base_price NUMERIC(12,0) DEFAULT 0,     
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Điểm dừng trên tuyến 
CREATE TABLE route_stops (
  id SERIAL PRIMARY KEY,
  route_id INTEGER REFERENCES routes(id) ON DELETE CASCADE,
  station_id INTEGER REFERENCES stations(id),
  stop_order INTEGER NOT NULL,         
  pickup_allowed BOOLEAN DEFAULT true,
  dropoff_allowed BOOLEAN DEFAULT true
);

-- Xe
CREATE TABLE buses (
  id SERIAL PRIMARY KEY,
  plate_number VARCHAR(20) UNIQUE NOT NULL,
  bus_type VARCHAR(50),                   -- Limousine, Giường nằm, Ghế ngồi...
  total_seats INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Sơ đồ ghế 
CREATE TABLE seat_maps (
  id SERIAL PRIMARY KEY,
  bus_id INTEGER REFERENCES buses(id) ON DELETE CASCADE,
  seat_code VARCHAR(10) NOT NULL,         -- A1, A2, B1...
  seat_type VARCHAR(30) DEFAULT 'normal', -- normal, vip, sleeper
  UNIQUE(bus_id, seat_code)
);

-- Chuyến xe
CREATE TABLE trips (
  id SERIAL PRIMARY KEY,
  route_id INTEGER REFERENCES routes(id),
  bus_id INTEGER REFERENCES buses(id),
  departure_time TIMESTAMP NOT NULL,
  arrival_time TIMESTAMP,
  price NUMERIC(12,0) NOT NULL,           -- giá vé thực tế của chuyến
  status VARCHAR(20) DEFAULT 'draft',     -- draft, active, departed, completed, cancelled
  available_seats INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Booking
CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  booking_code VARCHAR(20) UNIQUE NOT NULL,  -- mã đặt cho dễ tra cứu
  trip_id INTEGER REFERENCES trips(id),
  user_id INTEGER REFERENCES users(id),      -- null nếu guest
  passenger_name VARCHAR(100) NOT NULL,
  passenger_phone VARCHAR(20) NOT NULL,
  passenger_email VARCHAR(150),
  pickup_stop_id INTEGER,                    -- route_stops.id
  dropoff_stop_id INTEGER,
  total_amount NUMERIC(12,0) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',      -- pending, paid, checked_in, cancelled, expired
  payment_method VARCHAR(30) DEFAULT 'fake',
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Ghế trong 1 lần booking
CREATE TABLE booking_seats (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  seat_code VARCHAR(10) NOT NULL,
  price NUMERIC(12,0)
);

-- Index cho tìm kiếm
CREATE INDEX idx_trips_departure ON trips(departure_time);
CREATE INDEX idx_trips_status ON trips(status);
CREATE INDEX idx_bookings_code ON bookings(booking_code);
CREATE INDEX idx_bookings_user ON bookings(user_id);

-- Xong schema
SELECT 'Schema da tao xong!' AS message;

-- Tin tức / thông báo
CREATE TABLE IF NOT EXISTS news (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  image VARCHAR(255),
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Token reset mật khẩu 
CREATE TABLE IF NOT EXISTS password_resets (
  id SERIAL PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  token VARCHAR(100) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);
