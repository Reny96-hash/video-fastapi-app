import Video from '../models/Video.js';
import ProcessingJob from '../models/ProcessingJob.js';
import fs from 'fs';
import path from 'path';
import { processVideo } from '../utils/videoProcessor.js';

export const uploadVideo = async (req, res) => {
  let filePath;
  
  try {
    console.log('Upload video request received');
    
    if (!req.files || !req.files.video) {
      console.log('No video file found in request');
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const file = req.files.video;
    console.log('File details:', {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      dataAvailable: !!file.data,
      tempFilePath: file.tempFilePath
    });

    // Check file size
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return res.status(400).json({ error: 'File too large. Maximum size is 50MB' });
    }

    const format = path.extname(file.name).substring(1).toLowerCase();
    const uploadDir = path.join(process.cwd(), 'uploads');
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log('Created uploads directory:', uploadDir);
    }

    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.name);
    filePath = path.join(uploadDir, uniqueName);
    console.log('Saving file to:', filePath);

    await file.mv(filePath);
    console.log('File moved successfully using file.mv()');

    const stats = fs.statSync(filePath);
    console.log('Saved file size:', stats.size, 'bytes');
    
    if (stats.size === 0) {
      throw new Error('File saved but is empty (0 bytes)');
    }

    // Create video record
    const video = await Video.create({
      userId: req.user.id,
      originalName: file.name,
      storedName: uniqueName,
      format,
      duration: 0,
      size: file.size
    });

    console.log('Video record created:', video);
    
    res.status(201).json({ 
      message: 'Video uploaded successfully', 
      video 
    });

  } catch (err) {
    console.error('Upload error details:', err);
    
    // Clean up if file was partially uploaded
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('Cleaned up partially uploaded file');
    }
    
    res.status(500).json({ 
      error: 'Failed to upload video', 
      details: err.message
    });
  }
};

export const testUpload = async (req, res) => {
  try {
    console.log('Test upload endpoint hit');
    console.log('Request headers:', req.headers);
    console.log('Request files:', req.files);
    
    res.json({ 
      message: 'Test successful', 
      headers: req.headers,
      hasFiles: !!req.files,
      fileCount: req.files ? Object.keys(req.files).length : 0
    });
  } catch (err) {
    console.error('Test error:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get all videos of authenticated user
export const getVideos = async (req, res) => {
  try {
    console.log('Fetching videos for user ID:', req.user.id);
    const videos = await Video.findByUserId(req.user.id);
    console.log(`Found ${videos.length} videos`);
    res.json({ videos });
  } catch (err) {
    console.error('Get videos error:', err);
    res.status(500).json({ error: 'Failed to fetch videos', details: err.message });
  }
};

// Get single video 
export const getVideo = async (req, res) => {
  try {
    console.log('Fetching video ID:', req.params.id);
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      console.log('Video not found');
      return res.status(404).json({ error: 'Video not found' });
    }
    
    console.log('Video found:', video);
    res.json({ video });
  } catch (err) {
    console.error('Get video error:', err);
    res.status(500).json({ error: 'Failed to fetch video', details: err.message });
  }
};

export const processVideoRequest = async (req, res) => {
  try {
    console.log('Process video request for ID:', req.params.id);
    
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      console.log('Video not found for processing');
      return res.status(404).json({ error: 'Video not found' });
    }

    console.log('Video object:', video);
    console.log('Video fields:', Object.keys(video));

    const { operation } = req.body;
    if (!operation) {
      return res.status(400).json({ error: 'Operation parameter is required' });
    }

    const storedFileName = video.storedName || video.stored_name || video.filename;
    if (!storedFileName) {
      console.log('Available video fields:', Object.keys(video));
      return res.status(500).json({ 
        error: 'Video file not found', 
        details: 'Missing stored file name',
        availableFields: Object.keys(video)
      });
    }

    const videoPath = path.join('uploads', storedFileName);
    console.log('Processing video from path:', videoPath);
    
    if (!fs.existsSync(videoPath)) {
      console.log('Video file not found on disk:', videoPath);
      return res.status(404).json({ error: 'Video file not found on server' });
    }

    const job = await ProcessingJob.create({ 
      videoId: video.id, 
      jobType: operation,
      parameters: {} 
    });

    console.log('Processing job created:', job);

    processVideo(videoPath, video.id, operation)
  .then(result => {
    console.log('Video processing completed:', result);
    ProcessingJob.updateStatus(job.id, 'completed', result);
  })
  .catch(err => {
    console.error('Video processing failed:', err);
    ProcessingJob.updateStatus(job.id, 'failed', { error: err.message });
  });

    res.json({ message: 'Processing started', job });

  } catch (err) {
    console.error('Process video error:', err);
    res.status(500).json({ error: 'Failed to start processing', details: err.message });
  }
};