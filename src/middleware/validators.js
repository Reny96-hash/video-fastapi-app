export const validateRegister = (req, res, next) => {
  const { username, password, email } = req.body;
  if (!username || !password || !email) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }
  next();
};

export const validateLogin = (req, res, next) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  next();
};

export const validateVideoUpload = (req, res, next) => {
  if (!req.files || !req.files.video) {
    return res.status(400).json({ error: 'Video file is required.' });
  }

  const allowedTypes = ['mp4', 'mov', 'avi', 'mkv'];
  const extension = req.files.video.name.split('.').pop().toLowerCase();

  if (!allowedTypes.includes(extension)) {
    return res.status(400).json({ error: `Invalid file type. Allowed: ${allowedTypes.join(', ')}` });
  }

  next();
};
