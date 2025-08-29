import { getDatabase } from '../database.js';

class ProcessingJob {
  static async create({ videoId, jobType, parameters }) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO processing_jobs (video_id, job_type, parameters) VALUES (?, ?, ?)`,
        [videoId, jobType, JSON.stringify(parameters)],
        function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, videoId, jobType, parameters, status: 'queued' });
        }
      );
    });
  }

  static async updateStatus(id, status, result = null) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      let query, params;
      if (result) {
        query = `UPDATE processing_jobs SET status = ?, result = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?`;
        params = [status, JSON.stringify(result), id];
      } else {
        query = `UPDATE processing_jobs SET status = ? WHERE id = ?`;
        params = [status, id];
      }
      db.run(query, params, function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async findByVideoId(videoId) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM processing_jobs WHERE video_id = ? ORDER BY created_at DESC`,
        [videoId],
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
      db.get(`SELECT * FROM processing_jobs WHERE id = ?`, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async getJobStats() {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      db.all(`SELECT status, COUNT(*) as count FROM processing_jobs GROUP BY status`, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
}

export default ProcessingJob;