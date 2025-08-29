import express from 'express';
import { uploadVideo, getVideos, getVideo, processVideoRequest, testUpload  } from '../controllers/videoController.js';
const router = express.Router();

router.post('/test-upload', testUpload);
router.post('/upload', uploadVideo);
router.get('/', getVideos);
router.get('/:id', getVideo); 
router.post('/:id/process', processVideoRequest);

export default router;
