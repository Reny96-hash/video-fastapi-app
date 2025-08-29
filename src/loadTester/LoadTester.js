import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class LoadTester {
  constructor(baseURL, concurrency = 10) {
    this.baseURL = baseURL;
    this.concurrency = concurrency;
    this.authToken = null;
    this.activeRequests = 0;
    this.completedRequests = 0;
    this.failedRequests = 0;
    this.startTime = null;
    this.testDuration = 300000; 
    this.testVideoId = null;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async login(username, password) {
    try {
      const response = await axios.post(`${this.baseURL}/api/auth/login`, { username, password });
      this.authToken = response.data.token;
      console.log('Logged in successfully');
      return true;
    } catch (error) {
      console.error('Login failed:', error.response?.data || error.message);
      return false;
    }
  }

  async createTestVideo() {
    const testVideoPath = path.join(__dirname, '../test-video.mp4');
    if (!fs.existsSync(testVideoPath)) {
      console.log('Provide a small test video at src/test-video.mp4');
      return null;
    }
    return testVideoPath;
  }

  async uploadVideo(testVideoPath) {
    const formData = new FormData();
    formData.append('video', fs.createReadStream(testVideoPath));

    const response = await axios.post(`${this.baseURL}/api/videos/upload`, formData, {
      headers: { 
        Authorization: `Bearer ${this.authToken}`, 
        ...formData.getHeaders() 
      },
      timeout: 30000
    });

    return response.data;
  }

  async processVideo(videoId) {
    const response = await axios.post(
      `${this.baseURL}/api/videos/${videoId}/process`,
      { operation: 'compress' },
      { 
        headers: { 
          Authorization: `Bearer ${this.authToken}`, 
          'Content-Type': 'application/json' 
        }, 
        timeout: 120000
      }
    );

    return response.data;
  }

  // CPU-intensive stress method
  async stressCPU() {
    if (!this.testVideoId) {
      console.log('No test video available for processing');
      return;
    }

    try {
      await this.processVideo(this.testVideoId);
      this.completedRequests++;
      console.log(`Processed video ${this.testVideoId}, completed: ${this.completedRequests}`);
    } catch (err) {
      this.failedRequests++;
      console.error('Processing failed:', err.message);
    }
  }

  // Make request method
  async makeRequest() {
    this.activeRequests++;
    try {
      await this.stressCPU();
    } catch (err) {
      this.failedRequests++;
      console.error('Request failed:', err.message);
    } finally {
      this.activeRequests--;
    }
  }

  // Start concurrent requests with controlled timing
  async startConcurrentRequests() {
    while (this.activeRequests < this.concurrency) {
      this.makeRequest();
      await this.delay(1000);
    }
  }

  async runLoadTest() {
    if (!this.authToken) return console.error('Not authenticated.');

    const testVideoPath = await this.createTestVideo();
    if (!testVideoPath) return;

    // Upload test video first
    console.log('Uploading test video...');
    try {
      const uploadResponse = await this.uploadVideo(testVideoPath);
      this.testVideoId = uploadResponse.video.id;
      console.log(`Test video uploaded with ID: ${this.testVideoId}`);
    } catch (err) {
      console.error('Failed to upload test video:', err.message);
      return;
    }

    console.log(`Starting load test for ${this.testDuration / 1000}s with concurrency ${this.concurrency}`);
    this.startTime = Date.now();
    this.completedRequests = 0;
    this.failedRequests = 0;

    const interval = setInterval(() => {
      if (Date.now() - this.startTime >= this.testDuration) {
        clearInterval(interval);
        this.printResults();
        return;
      }
      
      this.startConcurrentRequests();
    }, 100);

    const statusInterval = setInterval(() => {
      if (Date.now() - this.startTime >= this.testDuration) {
        clearInterval(statusInterval);
        return;
      }
      const elapsed = (Date.now() - this.startTime) / 1000;
      const remaining = (this.testDuration / 1000) - elapsed;
      console.log(`Elapsed: ${elapsed.toFixed(0)}s | Remaining: ${remaining.toFixed(0)}s | Completed: ${this.completedRequests} | Failed: ${this.failedRequests} | Active: ${this.activeRequests}`);
    }, 5000);
  }

  printResults() {
    const totalTime = (Date.now() - this.startTime) / 1000;
    const requestsPerSecond = this.completedRequests / totalTime;
    
    console.log('\n === Load Test Results ===');
    console.log(`Total time: ${totalTime.toFixed(2)}s`);
    console.log(`Completed requests: ${this.completedRequests}`);
    console.log(`Failed requests: ${this.failedRequests}`);
    console.log(`Requests/sec: ${requestsPerSecond.toFixed(2)}`);
    console.log(`Success rate: ${((this.completedRequests / (this.completedRequests + this.failedRequests)) * 100).toFixed(1)}%`);
    
    if (requestsPerSecond > 0.1) {
      console.log('SUCCESS: Load test maintained sustained CPU load');
    } else {
      console.log('WARNING: Load may not have been sufficient');
    }
    console.log('=============================');
  }
}

// ES module export
export default LoadTester;