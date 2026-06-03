import { Router, Request, Response } from 'express';
import multer from 'multer';
import { processImage, getUserImageHistory } from '../services/imageAnalysis';
import { authenticate, AuthRequest } from '../middleware/auth';
import { query } from '../config/database';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.'));
    }
  },
});

// POST /api/analyze/image - Analyze a plant/farming image
router.post('/image', authenticate, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        error: 'Image file is required',
      });
      return;
    }

    const { farmingContext, userId } = req.body;
    const targetUserId = userId || req.userId;

    if (!targetUserId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    const result = await processImage({
      userId: targetUserId,
      imageBuffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      farmingContext,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Image analysis error:', error);
    
    if (error.message === 'Invalid file type') {
      res.status(400).json({
        success: false,
        error: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to analyze image',
    });
  }
});

// GET /api/analyze/history - Get user's image analysis history
router.get('/history', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = (req.query.userId as string) || req.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    const history = await getUserImageHistory(userId, limit, offset);

    res.json({
      success: true,
      ...history,
    });
  } catch (error) {
    console.error('Get image history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch image history',
    });
  }
});

// GET /api/analyze/stats - Get aggregate image analysis stats
router.get('/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total_analyses,
        COUNT(DISTINCT user_id) as unique_farmers,
        COUNT(CASE WHEN is_harvest = true THEN 1 END) as harvest_detections,
        COUNT(CASE WHEN condition_type = 'disease' THEN 1 END) as disease_detections,
        COUNT(CASE WHEN condition_type = 'pest_infestation' THEN 1 END) as pest_detections,
        COUNT(CASE WHEN condition_type = 'nutrient_deficiency' THEN 1 END) as deficiency_detections,
        ROUND(AVG(confidence_score)::numeric, 4) as avg_confidence
      FROM diagnoses
    `);

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Image stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch image stats',
    });
  }
});

export default router;
