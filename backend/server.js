const express = require('express');
const path = require('path');
const session = require('express-session');
const fs = require('fs');
const bcrypt = require('bcrypt');

const app = express();

// ✅ قراءة الفورم + JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ✅ session
app.use(session({
  secret: 'secret-key',
  resave: false,
  saveUninitialized: true
}));

// ✅ الصفحة الرئيسية
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ✅ حماية dashboard
app.get('/dashboard.html', (req, res) => {
  if (req.session.user) {
    res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
  } else {
    res.redirect('/login.html');
  }
});

// ✅ حماية admin
app.get('/admin.html', (req, res) => {

  let users = [];
  try {
    users = JSON.parse(fs.readFileSync('users.json'));
  } catch {
    users = [];
  }

  const currentUser = users.find(u => u.username === req.session.user);

  if (currentUser && currentUser.role === "admin") {
    res.sendFile(path.join(__dirname, '../frontend/admin.html'));
  } else {
    res.send("❌ مش مسموح");
  }
});

// ✅ عرض المستخدمين
app.get('/users', (req, res) => {
  if (req.session.user) {
    const users = JSON.parse(fs.readFileSync('users.json'));
    res.json(users);
  } else {
    res.send("❌ غير مسموح");
  }
});

// ✅ حذف مستخدم
app.post('/delete-user', (req, res) => {
  const { username } = req.body;

  let users = JSON.parse(fs.readFileSync('users.json'));

  // ❌ منع حذف نفسك
  if (username === req.session.user) {
    return res.send("❌ لا يمكن حذف نفسك");
  }

  users = users.filter(user => user.username !== username);

  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));

  res.send("✅ تم حذف المستخدم");
});

// ✅ register
app.post('/register', async (req, res) => {
  const { username, password } = req.body;

  let users = [];
  try {
    users = JSON.parse(fs.readFileSync('users.json'));
  } catch {
    users = [];

  }

  const hashedPassword = await bcrypt.hash(password, 10);

  users.push({ username, password: hashedPassword, role: "user" });

  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));

  res.send("✅ تم إنشاء الحساب");
});

// ✅ login
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  let users = [];
  try {
    users = JSON.parse(fs.readFileSync('users.json'));
  } catch {
    users = [];
  }

  const user = users.find(u => u.username === username);

  if (user && await bcrypt.compare(password, user.password)) {
    req.session.user = username;
    res.redirect('/dashboard.html');
  } else {
    res.send("❌ بيانات غلط");
  }
});

// ✅ logout
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login.html');
  });
});

// ✅ static في الآخر
app.use(express.static(path.join(__dirname, '../frontend')));

// ✅ تشغيل السيرفر
app.listen(3000, () => {
  console.log("🔥 server running on http://localhost:3000");
});