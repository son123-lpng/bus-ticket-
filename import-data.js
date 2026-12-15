import dotenv from 'dotenv';
dotenv.config();
import db from './models/db.js';
import bcrypt from 'bcryptjs';

async function importData() {
  try {
    console.log('Bat dau import du lieu mau...');

    // 1. Users
    const hashed = await bcrypt.hash('123456', 10);

    await db('users').del();
    await db('users').insert([
      {
        email: 'admin@bus.vn',
        password: hashed,
        full_name: 'Nguyen Van Admin',
        phone: '0901000001',
        role: 'admin',
        email_verified: true
      },
      {
        email: 'staff@bus.vn',
        password: hashed,
        full_name: 'Tran Thi Staff',
        phone: '0901000002',
        role: 'staff',
        email_verified: true
      },
      {
        email: 'customer@gmail.com',
        password: hashed,
        full_name: 'Le Van Khach',
        phone: '0901234567',
        role: 'customer',
        email_verified: true
      }
    ]);
    console.log('- Users OK (mat khau tat ca: 123456)');

    // 2. Stations
    await db('stations').del();
    const stations = await db('stations').insert([
      { name: 'Ben xe Mien Dong', city: 'Ho Chi Minh', address: '292 Dinh Bo Linh, Binh Thanh' },
      { name: 'Ben xe Da Nang', city: 'Da Nang', address: '201 Ton Duc Thang, Lien Chieu' },
      { name: 'Ben xe Ha Noi', city: 'Ha Noi', address: 'Gia Lam, Ha Noi' },
      { name: 'Ben xe Nha Trang', city: 'Nha Trang', address: 'Nguyen Trai, Nha Trang' },
      { name: 'Ben xe Can Tho', city: 'Can Tho', address: 'Hung Loi, Ninh Kieu' },
      { name: 'Ben xe Hue', city: 'Hue', address: 'An Cuu, Hue' }
    ]).returning('*');
    console.log('- Stations OK');

    // map id theo city 
    const st = {};
    stations.forEach(s => st[s.city] = s.id);

    // 3. Routes
    await db('routes').del();
    const routes = await db('routes').insert([
      {
        code: 'SG-DN',
        name: 'Sai Gon - Da Nang',
        origin_station_id: st['Ho Chi Minh'],
        dest_station_id: st['Da Nang'],
        distance_km: 960,
        estimated_hours: 16,
        base_price: 450000
      },
      {
        code: 'SG-NT',
        name: 'Sai Gon - Nha Trang',
        origin_station_id: st['Ho Chi Minh'],
        dest_station_id: st['Nha Trang'],
        distance_km: 430,
        estimated_hours: 8,
        base_price: 280000
      },
      {
        code: 'HN-DN',
        name: 'Ha Noi - Da Nang',
        origin_station_id: st['Ha Noi'],
        dest_station_id: st['Da Nang'],
        distance_km: 760,
        estimated_hours: 14,
        base_price: 380000
      },
      {
        code: 'SG-CT',
        name: 'Sai Gon - Can Tho',
        origin_station_id: st['Ho Chi Minh'],
        dest_station_id: st['Can Tho'],
        distance_km: 170,
        estimated_hours: 3.5,
        base_price: 120000
      },
      {
        code: 'DN-HUE',
        name: 'Da Nang - Hue',
        origin_station_id: st['Da Nang'],
        dest_station_id: st['Hue'],
        distance_km: 100,
        estimated_hours: 2.5,
        base_price: 90000
      }
    ]).returning('*');
    console.log('- Routes OK');

    // 4. Route stops 
    await db('route_stops').del();
    for (const r of routes) {
      await db('route_stops').insert([
        { route_id: r.id, station_id: r.origin_station_id, stop_order: 1, pickup_allowed: true, dropoff_allowed: false },
        { route_id: r.id, station_id: r.dest_station_id, stop_order: 2, pickup_allowed: false, dropoff_allowed: true }
      ]);
    }
    console.log('- Route stops OK');

    // 5. Buses
    await db('buses').del();
    const buses = await db('buses').insert([
      { plate_number: '51B-12345', bus_type: 'Limousine 9 cho', total_seats: 9, description: 'Xe limousine cao cap' },
      { plate_number: '51B-67890', bus_type: 'Giuong nam 40 cho', total_seats: 40, description: 'Xe giuong nam 2 tang' },
      { plate_number: '29B-11111', bus_type: 'Ghe ngoi 45 cho', total_seats: 45, description: 'Xe ghe ngoi thong thuong' },
      { plate_number: '43B-22222', bus_type: 'Limousine 12 cho', total_seats: 12, description: 'Xe limousine Da Nang' }
    ]).returning('*');
    console.log('- Buses OK');

    // 6. Seat maps 
    await db('seat_maps').del();
    for (const bus of buses) {
      const seats = [];
      if (bus.total_seats <= 12) {
        // limousine: A1-A6, B1-B6
        for (let i = 1; i <= Math.ceil(bus.total_seats / 2); i++) {
          seats.push({ bus_id: bus.id, seat_code: `A${i}`, seat_type: 'vip' });
          if (seats.length < bus.total_seats) {
            seats.push({ bus_id: bus.id, seat_code: `B${i}`, seat_type: 'vip' });
          }
        }
      } else {
        // xe lớn: 1A, 1B, 2A, 2B...
        for (let row = 1; row <= Math.ceil(bus.total_seats / 4); row++) {
          for (const col of ['A', 'B', 'C', 'D']) {
            if (seats.length < bus.total_seats) {
              seats.push({
                bus_id: bus.id,
                seat_code: `${row}${col}`,
                seat_type: col === 'A' || col === 'D' ? 'window' : 'normal'
              });
            }
          }
        }
      }
      await db('seat_maps').insert(seats);
    }
    console.log('- Seat maps OK');

    // 7. Trips (tạo 1 số chuyến trong 7 ngày tới)
    await db('trips').del();
    const now = new Date();
    const tripData = [];

    // SG - DN
    for (let d = 1; d <= 5; d++) {
      const dep = new Date(now);
      dep.setDate(dep.getDate() + d);
      dep.setHours(20, 0, 0, 0); // 20h
      const arr = new Date(dep);
      arr.setHours(arr.getHours() + 16);

      tripData.push({
        route_id: routes[0].id,
        bus_id: buses[1].id, // giường nằm
        departure_time: dep,
        arrival_time: arr,
        price: 450000,
        status: 'active',
        available_seats: 40
      });
    }

    // SG - Nha Trang
    for (let d = 1; d <= 4; d++) {
      const dep = new Date(now);
      dep.setDate(dep.getDate() + d);
      dep.setHours(8, 30, 0, 0);
      const arr = new Date(dep);
      arr.setHours(arr.getHours() + 8);

      tripData.push({
        route_id: routes[1].id,
        bus_id: buses[0].id,
        departure_time: dep,
        arrival_time: arr,
        price: 280000,
        status: 'active',
        available_seats: 9
      });
    }

    // SG - Cần Thơ
    for (let d = 0; d <= 3; d++) {
      const dep = new Date(now);
      dep.setDate(dep.getDate() + d);
      dep.setHours(6, 0, 0, 0);
      const arr = new Date(dep);
      arr.setHours(arr.getHours() + 4);

      tripData.push({
        route_id: routes[3].id,
        bus_id: buses[2].id,
        departure_time: dep,
        arrival_time: arr,
        price: 120000,
        status: 'active',
        available_seats: 45
      });
    }

    await db('trips').insert(tripData);
    console.log('- Trips OK');

    console.log('\n=== IMPORT THANH CONG ===');
    console.log('Tai khoan mau:');
    console.log('  Admin   : admin@bus.vn / 123456');
    console.log('  Staff   : staff@bus.vn / 123456');
    console.log('  Customer: customer@gmail.com / 123456');
    process.exit(0);
  } catch (err) {
    console.error('Loi import:', err);
    process.exit(1);
  }
}

importData();
