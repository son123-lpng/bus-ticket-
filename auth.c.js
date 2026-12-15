import User from '../models/user.m.js';

const AuthController = {
  // GET /login
  showLogin(req, res) {
    if (req.session.user) {
      return res.redirect('/');
    }
    res.render('auth/login', {
      title: 'Dang nhap',
      error: req.query.error || null
    });
  },

  // POST /login
  async login(req, res) {
    try {
      const { email, password } = req.body;
      const user = await User.findByEmail(email);

      if (!user) {
        return res.redirect('/login?error=Email hoặc mật khẩu không đúng');
      }

      const ok = await User.checkPassword(password, user.password);
      if (!ok) {
        return res.redirect('/login?error=Email hoặc mật khẩu không đúng');
      }

      // Lưu session (không lưu mật khẩu)
      req.session.user = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role
      };

      // Nếu có returnUrl thì quay lại
      const returnUrl = req.session.returnUrl || '/';
      delete req.session.returnUrl;
      res.redirect(returnUrl);
    } catch (err) {
      console.error(err);
      res.redirect('/login?error=Có lỗi xảy ra, thử lại sau');
    }
  },

  // GET /register
  showRegister(req, res) {
    res.render('auth/register', {
      title: 'Dang ky',
      error: null
    });
  },

  // POST /register
  async register(req, res) {
    try {
      const { email, password, full_name, phone } = req.body;

      if (!email || !password || !full_name || !phone) {
        return res.render('auth/register', {
          title: 'Dang ky',
          error: 'Vui lòng điền đầy đủ thông tin'
        });
      }

      const exist = await User.findByEmail(email);
      if (exist) {
        return res.render('auth/register', {
          title: 'Dang ky',
          error: 'Email đã được sử dụng'
        });
      }

      const user = await User.create({ email, password, full_name, phone });

      // tự động đăng nhập
      req.session.user = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role
      };

      res.redirect('/');
    } catch (err) {
      console.error(err);
      res.render('auth/register', {
        title: 'Dang ky',
        error: 'Có lỗi, vui lòng thử lại'
      });
    }
  },

  // GET /logout
  logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/');
    });
  },

  // GET /forgot
  showForgot(req, res) {
    res.render("auth/forgot", {
      title: "Quên mật khẩu",
      message: null,
      error: null
    });
  },

  // POST /forgot
  async forgot(req, res) {
    try {
      const { email } = req.body;
      const user = await User.findByEmail(email);
      if (!user) {
        return res.render("auth/forgot", {
          title: "Quên mật khẩu",
          message: "Nếu email tồn tại, link đặt lại mật khẩu đã được gửi (kiểm tra console nếu demo).",
          error: null
        });
      }

      // Tạo token 
      const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 phut

      const db = (await import("../models/db.js")).default;
      await db("password_resets").insert({
        email,
        token,
        expires_at: expires
      });

      const resetLink = `http://localhost:3000/reset-password?token=${token}`;
      
      // Gửi mail 
      const { sendMail } = await import("../utils/mail.js");
      await sendMail({
        to: email,
        subject: "Đặt lại mật khẩu - BusTicket",
        html: `<p>Click link sau để đặt lại mật khẩu (hết hạn sau 30 phút):</p><p><a href="${resetLink}">${resetLink}</a></p>`
      });

      res.render("auth/forgot", {
        title: "Quên mật khẩu",
        message: "Nếu email tồn tại, link đặt lại mật khẩu đã được gửi. (Demo: xem console log)",
        error: null
      });
    } catch (err) {
      console.error(err);
      res.render("auth/forgot", {
        title: "Quên mật khẩu",
        message: null,
        error: "Có lỗi, thử lại sau"
      });
    }
  },

  // GET /reset-password
  async showReset(req, res) {
    const { token } = req.query;
    if (!token) {
      return res.redirect("/forgot");
    }
    const db = (await import("../models/db.js")).default;
    const row = await db("password_resets")
      .where({ token, used: false })
      .where("expires_at", ">", new Date())
      .first();

    if (!row) {
      return res.render("auth/reset", {
        title: "Đặt lại mật khẩu",
        error: "Link không hợp lệ hoặc đã hết hạn",
        token: null
      });
    }

    res.render("auth/reset", {
      title: "Đặt lại mật khẩu",
      error: null,
      token
    });
  },

  // POST /reset-password
  async reset(req, res) {
    try {
      const { token, password } = req.body;
      const db = (await import("../models/db.js")).default;
      const row = await db("password_resets")
        .where({ token, used: false })
        .where("expires_at", ">", new Date())
        .first();

      if (!row) {
        return res.render("auth/reset", {
          title: "Đặt lại mật khẩu",
          error: "Link không hợp lệ hoặc đã hết hạn",
          token: null
        });
      }

      // Cập nhật mật khẩu
      const bcrypt = (await import("bcryptjs")).default;
      const hashed = await bcrypt.hash(password, 10);
      await db("users").where({ email: row.email }).update({ password: hashed });
      await db("password_resets").where({ id: row.id }).update({ used: true });

      res.redirect("/login?error=Đặt lại mật khẩu thành công, hãy đăng nhập");
    } catch (err) {
      console.error(err);
      res.render("auth/reset", {
        title: "Đặt lại mật khẩu",
        error: "Có lỗi xảy ra",
        token: req.body.token
      });
    }
  }
};

export default AuthController;

