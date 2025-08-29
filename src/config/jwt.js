const JWT_SECRET = process.env.JWT_SECRET || 'secretkey';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';

export { JWT_SECRET, JWT_EXPIRES_IN };