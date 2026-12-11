const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const helmet = require('helmet');
const { createServer } = require('http');
const { Server } = require('socket.io');

dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const { handleWebhook } = require('./controllers/paymentController');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const vehicleRoutes = require('./routes/vehicles');
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const businessRoutes = require('./routes/businesses');
const notificationRoutes = require('./routes/notifications');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');

// Origins of the packaged Rrugo apps: Electron (app://rrugo), Capacitor Android (https://localhost) and iOS (capacitor://localhost).
const APP_ORIGINS = ['app://rrugo', 'https://localhost', 'capacitor://localhost'];

const corsOrigins = [
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean)
    : ['http://localhost:5173']),
  ...APP_ORIGINS,
];

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: corsOrigins, credentials: true } });

connectDB().catch(() => {});

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: corsOrigins, credentials: true }));

// Stripe webhook needs the raw body, so it is mounted before express.json.
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook);

// Vehicle photos are sent as compressed base64 images, so allow a larger JSON body.
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

// Make sure the DB is connected before handling API requests (serverless cold starts).
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({ message: 'Databaza nuk është e disponueshme. Provoni përsëri.' });
  }
});

app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Rrugo API is running' });
});

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Endpoint nuk ekziston' });
});

app.set('io', io);
require('./sockets/index')(io);

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (!process.env.VERCEL) {
  httpServer.listen(PORT, () => {
    console.log(`Rrugo server running on port ${PORT}`);
    // Report whether emails (password reset, verification) can be sent.
    require('./services/emailService').verifyEmailConnection().then(({ ok, reason }) => {
      console.log(ok ? '[email] SMTP ready, emails will be sent' : `[email] Emails are OFF: ${reason}`);
    });
  });
}

module.exports = app;
