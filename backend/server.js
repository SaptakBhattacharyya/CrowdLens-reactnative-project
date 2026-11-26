require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { setupSockets } = require('./sockets/socket');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const placeRoutes = require('./routes/placeRoutes');
const reportRoutes = require('./routes/reportRoutes');
const savedPlaceRoutes = require('./routes/savedPlaceRoutes');
const activityRoutes = require('./routes/activityRoutes');

const app = express();
const server = http.createServer(app);

// Configure Socket.io on the same HTTP server
const corsOrigin = process.env.CORS_ORIGIN || '*';
const io = new Server(server, {
  cors: { origin: corsOrigin, methods: ['GET', 'POST'] },
});

setupSockets(io);
app.set('io', io);

// Security and request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
  })
);
app.use(express.json({ limit: '100kb' }));

// Global API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please wait a moment and try again.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

app.use('/api', apiLimiter);

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CrowdLens API',
    timestamp: new Date().toISOString(),
  });
});

// REST API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/saved-places', savedPlaceRoutes);
app.use('/api/activity', activityRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`CrowdLens backend running on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, server };
