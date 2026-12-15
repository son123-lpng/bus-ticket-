import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

// Nếu ko có email thì chỉ in ra console 
const hasMailConfig = process.env.MAIL_HOST && process.env.MAIL_USER;

let transporter = null;

if (hasMailConfig) {
  transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS
    }
  });
}

export async function sendMail({ to, subject, html }) {
  if (!transporter) {
    console.log('=== EMAIL (demo mode) ===');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log('Body:', html.replace(/<[^>]+>/g, ' ').slice(0, 200));
    console.log('=========================');
    return { success: true, demo: true };
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
      to,
      subject,
      html
    });
    return { success: true };
  } catch (err) {
    console.error('Loi gui mail:', err.message);
    return { success: false, error: err.message };
  }
}

// Gửi vé điện tử
export async function sendTicketEmail(booking, seats) {
  const seatList = seats.map(s => s.seat_code).join(', ');
  const html = `
    <h2>Vé điện tử - BusTicket</h2>
    <p>Mã đặt chỗ: <strong>${booking.booking_code}</strong></p>
    <p>Hành khách: ${booking.passenger_name}</p>
    <p>Ghế: ${seatList}</p>
    <p>Tổng tiền: ${Number(booking.total_amount).toLocaleString('vi-VN')}đ</p>
    <p>Vui lòng đến trước 30 phút và xuất trình mã này khi lên xe.</p>
  `;
  return sendMail({
    to: booking.passenger_email,
    subject: `Vé xe ${booking.booking_code} - BusTicket`,
    html
  });
}
