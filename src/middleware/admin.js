export const requireAdmin = (req, res, next) => {
  console.log('Admin check for user:', req.user);
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      error: 'Admin access required',
      message: 'Only administrators can access this resource'
    });
  }
  
  next();
};