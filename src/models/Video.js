import { getDatabase } from '../database.js';
import { v4 as uuidv4 } from 'uuid';

class Video {
  static async create({ userId, originalName, storedName, format, duration, size }) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO videos (user_id, original_name, stored_name, format, duration, size) VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, originalName, storedName, format, duration, size],
        function (err) {
          if (err) reject(err);
          else resolve({ 
            id: this.lastID, 
            userId, 
            originalName, 
            storedName, 
            format, 
            duration, 
            size 
          });
        }
      );
    });
  }

  static async findByUserId(userId) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM videos WHERE user_id = ? ORDER BY created_at DESC`,
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async findById(id) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.get(`SELECT * FROM videos WHERE id = ?`, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async updateStatus(id, status) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.run(`UPDATE videos SET status = ? WHERE id = ?`, [status, id], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
}

export default Video;