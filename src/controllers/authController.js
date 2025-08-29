import { User } from '../models/User.js';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/jwt.js'; 

export const register = async (req, res) => {
  try {
    const { username, password, email, role } = req.body;
    console.log('Register attempt:', { username, email });

    const userRole = role === 'admin' ? 'admin' : 'user';

    const existingUser = await User.findByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const newUser = await User.create({ username, password, email, role: userRole });
    console.log('User created successfully:', newUser);

    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, role: newUser.role },
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );

    console.log('Generated token for registration:', token.substring(0, 20) + '...');
    
    res.status(201).json({ 
      message: 'User registered successfully', 
      user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role },
      token 
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register user', details: err.message });
  }
};

// Login existing user
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    console.log('Login attempt:', { username });

    const user = await User.findByUsername(username);
    if (!user) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const isMatch = await User.comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );

    console.log('Login successful for user:', user.username);
    console.log('Generated token for login:', token.substring(0, 20) + '...');
    
    res.json({ 
      message: 'Login successful', 
      user: { id: user.id, username: user.username, role: user.role }, 
      token 
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to login', details: err.message });
  }
};