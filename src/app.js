import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import fileUpload from 'express-fileupload';
import jwt from 'jsonwebtoken';
import path from 'path';
import fs from 'fs';
import { JWT_SECRET } from './config/jwt.js';
import { authenticateToken } from './middleware/auth.js';

import { getDatabase } from './database.js';

async function initializeDatabase() {
  try {
    const db = await getDatabase();
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        original_name TEXT NOT NULL,
        stored_name TEXT NOT NULL,
        status TEXT DEFAULT 'uploaded',
        format TEXT,
        duration REAL,
        size INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      );
      CREATE TABLE IF NOT EXISTS processing_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        video_id INTEGER NOT NULL,
        job_type TEXT NOT NULL,
        status TEXT DEFAULT 'queued',
        parameters TEXT,
        result TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY (video_id) REFERENCES videos (id)
      )
    `);
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
}

initializeDatabase();

import authRoutes from './routes/auth.js';
import videoRoutes from './routes/videos.js';
import userRoutes from './routes/users.js';

dotenv.config();
const app = express();

const tempDir = path.join(process.cwd(), 'temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
  console.log('Created temp directory:', tempDir);
}

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Length', 'Content-Range']
}));
app.options('*', cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use(fileUpload({
  createParentPath: true,
  limits: { 
    fileSize: 50 * 1024 * 1024,
    files: 1
  },
  abortOnLimit: true,
  useTempFiles: false, 
  safeFileNames: true,
  preserveExtension: true
}));

app.use((req, res, next) => {
  const start = Date.now();
  const label = `${req.method} ${req.originalUrl}`;
  
  console.log(`→ ${req.method} ${req.originalUrl}`);
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`← ${req.method} ${req.originalUrl} - ${duration}ms`);
  });
  
  res.on('close', () => {
    const duration = Date.now() - start;
    console.log(`✗ ${req.method} ${req.originalUrl} - Connection closed - ${duration}ms`);
  });
  
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/videos', authenticateToken, videoRoutes);
app.use('/api/users', authenticateToken, userRoutes);

// Health check
app.get('/health', (req, res) => res.status(200).json({ status: 'OK', message: 'Server is running' }));

// Test routes
app.get('/test-simple', (req, res) => {
  res.json({ message: 'Simple test works!' });
});

app.post('/test-post', (req, res) => {
  console.log('Test POST body:', req.body);
  res.json({ received: req.body });
});

// CORS test route
app.get('/cors-test', (req, res) => {
  console.log('CORS test endpoint hit');
  res.json({ 
    message: 'CORS test successful',
    timestamp: new Date().toISOString()
  });
});

// Token debug route
app.get('/api/debug/token', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  console.log('Debug token endpoint hit');
  console.log('Authorization header:', req.headers['authorization']);
  console.log('Extracted token:', token ? token.substring(0, 20) + '...' : 'No token');
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ 
      valid: true, 
      decoded, 
      tokenPreview: token.substring(0, 20) + '...',
      message: 'Token is valid'
    });
  } catch (err) {
    res.status(403).json({ 
      valid: false, 
      error: err.message,
      tokenPreview: token.substring(0, 20) + '...',
      message: 'Token is invalid' 
    });
  }
});

// Catch-all 404
app.use('*', (req, res) => {
  console.log('404 Route not found:', req.method, req.originalUrl);
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack || err);
  res.status(500).json({ error: 'Something went wrong!', details: err.message });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));