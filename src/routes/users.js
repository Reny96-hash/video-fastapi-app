import express from 'express';
import { getProfile, updateProfile, getUsers } from '../controllers/userController.js';
import { requireAdmin } from '../middleware/admin.js';
import jwt from 'jsonwebtoken'; 
import { JWT_SECRET } from '../config/jwt.js';
const router = express.Router();

router.get('/debug-token', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  console.log('User routes debug token endpoint hit');
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET); 
    res.json({ 
      valid: true, 
      decoded,
      message: 'Token is valid - you can access protected routes' 
    });
  } catch (err) {
    res.status(403).json({ 
      valid: false, 
      error: err.message,
      message: 'Token is invalid' 
    });
  }
});

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/', getUsers);

export default router;