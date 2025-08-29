import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static'; 
import fs from 'fs';
import path from 'path';
import Video from '../models/Video.js';

ffmpeg.setFfmpegPath(ffmpegStatic);
ffmpeg.setFfprobePath(ffprobeStatic.path); 

// CPU-intensive video processing
export const processVideo = (filePath, videoId, operation = 'compress') => {
  return new Promise((resolve, reject) => {
    console.log('Starting video processing for:', filePath);
    
    const absolutePath = path.resolve(filePath);
    console.log('Absolute path:', absolutePath);
    
    if (!fs.existsSync(absolutePath)) {
      const error = new Error(`File not found: ${absolutePath}`);
      console.error('File not found error:', error.message);
      return reject(error);
    }

    // Check file stats
    const stats = fs.statSync(absolutePath);
    console.log('File size:', stats.size, 'bytes');
    
    if (stats.size === 0) {
      const error = new Error('File is empty (0 bytes)');
      console.error('Empty file error:', error.message);
      return reject(error);
    }

    const outputDir = path.join('processed');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
      console.log('Created processed directory');
    }

    const baseName = path.basename(absolutePath, path.extname(absolutePath));
    const outputPath = path.join(outputDir, `${baseName}_${operation}_processed${path.extname(absolutePath)}`);
    
    console.log('Output path:', outputPath);
    console.log('Operation:', operation);

    let command = ffmpeg(absolutePath);

    // CPU-intensive operations
    switch (operation) {
      case 'compress':
  command = command
    .videoCodec('libx264')
    .audioCodec('aac')
    .outputOptions([
      '-crf 23',          
      '-preset slower',   
      '-profile:v high',  
      '-level 4.1',       
      '-movflags +faststart' 
    ]);
  break;

      case 'resize':
        command = command
          .size('1280x720')
          .videoCodec('libx264')
          .audioCodec('aac')
          .outputOptions(['-preset medium']);
        break;

      case 'filters':
        command = command
          .videoCodec('libx264')
          .audioCodec('aac')
          .videoFilters([
            'hue=s=0',
            'unsharp=5:5:1.0'
          ])
          .outputOptions(['-preset medium']);
        break;

        case 'format':
        command = command
    .format('avi')
    .videoCodec('mpeg4')
    .audioCodec('aac') 
    .outputOptions(['-qscale:v 3', '-qscale:a 3']);
  break;

      default:
        command = command
          .videoCodec('libx264')
          .audioCodec('aac')
          .outputOptions(['-crf 23', '-preset medium']);
    }

command
  .on('start', (commandLine) => {
    console.log(`⏳ Processing started for video ${videoId}`);
    console.log('FFmpeg command:', commandLine);
    Video.updateStatus(videoId, 'processing');
  })
  .on('progress', (progress) => {
    if (progress.percent !== undefined && !isNaN(progress.percent)) {
      console.log(`Processing: ${Math.round(progress.percent)}% done`);
    } else {
      console.log('Processing in progress...', {
        timemark: progress.timemark,
        frames: progress.frames
      });
    }
  })

  .on('stderr', (stderrLine) => {
    console.log('FFmpeg output:', stderrLine);
  })

  .on('end', async () => {
  console.log(`Processing completed for video ${videoId}`);
  Video.updateStatus(videoId, 'processed');

  if (fs.existsSync(outputPath)) {
    const processedStats = fs.statSync(outputPath);
    
    try {
      const thumbnailDir = path.join(outputDir, 'thumbnails');
      if (!fs.existsSync(thumbnailDir)) {
        fs.mkdirSync(thumbnailDir, { recursive: true });
      }
      
      console.log('Generating thumbnails...');
      await generateThumbnails(outputPath, thumbnailDir);
      
      const thumbnails = fs.readdirSync(thumbnailDir)
        .filter(file => file.includes(path.basename(outputPath, path.extname(outputPath))));
      
      console.log(`Generated ${thumbnails.length} thumbnails`);

      resolve({
        success: true,
        message: 'Video processed successfully',
        outputPath,
        originalSize: stats.size,
        processedSize: processedStats.size,
        compressionRatio: ((stats.size - processedStats.size) / stats.size * 100).toFixed(1) + '%',
        thumbnails: thumbnails
      });

    } catch (thumbErr) {
      console.error('Thumbnail generation failed:', thumbErr);
      resolve({
        success: true,
        message: 'Video processed but thumbnails failed',
        outputPath,
        originalSize: stats.size,
        processedSize: processedStats.size,
        compressionRatio: ((stats.size - processedStats.size) / stats.size * 100).toFixed(1) + '%',
        thumbnailError: thumbErr.message
      });
    }
  } else {
    reject(new Error('Output file was not created'));
  }
})
  .on('error', (err) => {
    console.error(`Processing error for video ${videoId}:`, err.message);
    Video.updateStatus(videoId, 'failed');
    reject(err);
  })
  .save(outputPath);
  });
};

export const generateThumbnails = (filePath, outputDir) => {
  return new Promise((resolve, reject) => {
    const absolutePath = path.resolve(filePath);
    
    if (!fs.existsSync(absolutePath)) {
      return reject(new Error(`File not found for thumbnails: ${absolutePath}`));
    }

    const baseName = path.basename(filePath, path.extname(filePath));
    
    ffmpeg(absolutePath)
      .on('end', () => {
        console.log('Thumbnails generated successfully');
        resolve();
      })
      .on('error', (err) => {
        console.error('Thumbnail generation error:', err);
        reject(err);
      })
      .screenshots({
        count: 5, // Generate 5 thumbnails
        folder: outputDir,
        size: '320x240',
        filename: `thumb-${baseName}-%i.png`
      });
  });
};