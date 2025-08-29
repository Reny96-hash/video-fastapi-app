import bcrypt from 'bcryptjs';
import { getDatabase } from '../database.js';

class User {
  static async create({ username, password, email, role = 'user' }) {
    const db = await getDatabase();
    const hashedPassword = await bcrypt.hash(password, 10);
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)`,
        [username, hashedPassword, email, role],
        function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, username, email, role });
        }
      );
    });
  }

  static async findByUsername(username) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async findById(id) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.get(`SELECT id, username, email, role, created_at FROM users WHERE id = ?`, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async update(id, { username, email }) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE users SET username = COALESCE(?, username), email = COALESCE(?, email) WHERE id = ?`,
        [username, email, id],
        function (err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}

export { User };