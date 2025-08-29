import { db } from './models/User.js';

db.serialize(() => {
  db.run("INSERT INTO users (username, password, email) VALUES ('test1', 'pass', 'test1@example.com')", (err) => {
    if (err) console.error('DB insert error:', err);
    else console.log('DB insert successful');
  });

  db.all("SELECT * FROM users", (err, rows) => {
    if (err) console.error('DB select error:', err);
    else console.log('Users:', rows);
  });
});
