import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwt.js'; 

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  console.log('Auth middleware - Token received:', token ? token.substring(0, 20) + '...' : 'No token');
  console.log('Using JWT_SECRET from config:', JWT_SECRET); 
  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log('Token verification failed:', err.message);
      return res.status(403).json({ error: 'Invalid token', details: err.message });
    }
    
    console.log('Token verified successfully for user:', user);
    req.user = user;
    next();
  });
};