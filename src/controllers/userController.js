import { User } from '../models/User.js';
import { getDatabase } from '../database.js'; 

// Get all users (admin only)
export const getUsers = async (req, res) => {
  try {
    console.log('Fetching all users (admin only)');
    console.log('Request made by user:', req.user);

    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const db = await getDatabase(); 

    const users = await new Promise((resolve, reject) => {
      db.all('SELECT id, username, email, role, created_at FROM users', (err, rows) => {
        if (err) {
          console.error('Database error:', err);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });

    console.log(`Found ${users.length} users`);
    res.json({ users });

  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users', details: err.message });
  }
};

// Get profile of authenticated user
export const getProfile = async (req, res) => {
  try {
    console.log('Fetching profile for user ID:', req.user.id);
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile', details: err.message });
  }
};

// Update profile
export const updateProfile = async (req, res) => {
  try {
    console.log('Updating profile for user ID:', req.user.id);
    const { username, email } = req.body;
    
    const result = await User.update(req.user.id, { username, email });
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'User not found or no changes made' });
    }
    
    res.json({ message: 'Profile updated successfully', changes: result.changes });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile', details: err.message });
  }
};

export const debugToken = async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    console.log('Debug token endpoint hit');
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    res.json({ valid: true, message: 'Token is valid' });
    
  } catch (err) {
    console.error('Debug token error:', err);
    res.status(500).json({ error: 'Token debug failed', details: err.message });
  }
};