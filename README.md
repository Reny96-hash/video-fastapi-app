Video Processing REST API

A desktop/server-based REST API for uploading, processing, and managing videos. Supports user authentication, video uploads, and CPU-intensive video processing (compression, resize, filters, format conversion). Includes a load testing utility.

Features

User registration and login with JWT authentication.

Video upload and retrieval for authenticated users.

Video processing: compression, resize, filters, and format conversion using FFmpeg.

Video processing job tracking (queued, processing, processed, failed) using SQLite.

Thumbnail generation for processed videos.

Load testing utility for stress-testing the API endpoints.

Input validation using middleware.

API request logging and error handling.

Tech Stack

Node.js & Express.js

SQLite (via sqlite3)

JWT for authentication

FFmpeg (fluent-ffmpeg) for video processing

Axios & FormData for load testing

express-fileupload for handling uploads

Project Structure
src/
├─ controllers/
│  ├─ authController.js
│  ├─ videoController.js
│  └─ userController.js
├─ middleware/
│  ├─ auth.js
│  └─ validators.js
├─ models/
│  ├─ User.js
│  ├─ Video.js
│  └─ ProcessingJob.js
├─ loadtester/
│  └─ LoadTester.js
├─ utils/
│  └─ helpers.js
├─ routes/
│  ├─ auth.js
│  ├─ videos.js
│  └─ users.js
└─ server.js

Setup Instructions

Install dependencies

npm install


Environment Variables

Create a .env file in the root:

PORT=3000
JWT_SECRET=your_jwt_secret


Data Directory

The database and uploaded videos will be stored in data/. It will be created automatically if missing.

Run Server

npm start


Server will run on http://localhost:3000.

API Endpoints
Authentication
Method	Endpoint	Description
POST	/api/auth/register	Register a new user
POST	/api/auth/login	Login and get JWT token
Videos (Protected)
Method	Endpoint	Description
POST	/api/videos/upload	Upload a new video
GET	/api/videos/	Get all user videos
GET	/api/videos/:id	Get video by ID
POST	/api/videos/:id/process	Process video (compress/resize/etc.)
Users (Protected)
Method	Endpoint	Description
GET	/api/users/	Get all users
GET	/api/users/profile	Get current profile
PUT	/api/users/profile	Update profile
Load Testing

The load tester is located at src/loadtester/LoadTester.js.

Example usage:

const LoadTester = require('./src/loadtester/LoadTester');

const tester = new LoadTester('http://localhost:3000', 5);

(async () => {
  await tester.login('testuser', 'password');
  await tester.runLoadTest();
})();


Upload and processing requests are alternated to simulate load.

Prints results including requests/sec and failures.

Video Processing

Supported operations:

compress: H.264 compression with max CPU usage.

resize: Resize to 1280x720.

filters: Grayscale and sharpening.

format: Convert to AVI/MPEG4/MP3.

Thumbnails are automatically generated (5 per video).

Helpers & Utilities

helpers.js contains functions like:

File validation

Directory creation

File size formatting

Safe JSON parsing

validators.js ensures proper input for registration, login, and video upload.

Database Schema

Users

id, username, password, email, role, created_at

Videos

id, user_id, original_name, stored_name, status, format, duration, size, created_at

ProcessingJobs

id, video_id, job_type, status, parameters, result, created_at, completed_at

Requirements

Node.js >= 18

FFmpeg installed and available in PATH

SQLite3

Notes

Ensure src/test-video.mp4 exists for load testing.

JWT token required for /api/videos and /api/users endpoints.

All video uploads are stored with a unique UUID name.