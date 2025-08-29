import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const dbDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'database.sqlite');
let dbInstance = null;

export async function getDatabase() {
  if (!dbInstance) {
    dbInstance = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('DB connection error:', err.message);
      } else {
        console.log('Database connected successfully');
        
        dbInstance.run('PRAGMA journal_mode = WAL;');
        dbInstance.run('PRAGMA busy_timeout = 5000;');
        dbInstance.run('PRAGMA synchronous = NORMAL;');
      }
    });
  }
  
  return dbInstance;
}

// Close database connection
export async function closeDatabase() {
  if (dbInstance) {
    dbInstance.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('Database connection closed');
        dbInstance = null;
      }
    });
  }
}

export { sqlite3 };