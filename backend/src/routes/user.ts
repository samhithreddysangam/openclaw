import { Router, Response } from 'express';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/user/history - Get user's conversation and activity history
router.get('/history', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = (req.query.userId as string) || req.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    // Get conversations
    const convResult = await query(
      `SELECT id, message, response, is_farming_related, confidence_score, flagged, created_at
       FROM conversations
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    // Get image analyses
    const imageResult = await query(
      `SELECT d.*, i.original_name
       FROM diagnoses d
       JOIN images i ON d.image_id = i.id
       WHERE d.user_id = $1
       ORDER BY d.created_at DESC
       LIMIT 10`,
      [userId]
    );

    // Get crops
    const cropResult = await query(
      `SELECT * FROM crops WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );

    // Get total conversations count
    const countResult = await query(
      'SELECT COUNT(*) as total FROM conversations WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: {
        conversations: convResult.rows,
        diagnoses: imageResult.rows,
        crops: cropResult.rows,
      },
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit),
    });
  } catch (error) {
    console.error('User history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user history',
    });
  }
});

// GET /api/user/profile - Get user profile
router.get('/profile', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = (req.query.userId as string) || req.userId;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    const result = await query(
      `SELECT u.*,
        (SELECT COUNT(*) FROM conversations WHERE user_id = u.id) as total_conversations,
        (SELECT COUNT(*) FROM diagnoses WHERE user_id = u.id) as total_diagnoses,
        (SELECT COUNT(*) FROM crops WHERE user_id = u.id) as total_crops,
        (SELECT COUNT(*) FROM feedback WHERE user_id = u.id AND rating >= 4) as positive_feedback
       FROM users u
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('User profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile',
    });
  }
});

// GET /api/users - List all users (admin)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;

    let queryText = `
      SELECT u.*,
        (SELECT COUNT(*) FROM conversations WHERE user_id = u.id) as total_conversations,
        (SELECT COUNT(*) FROM diagnoses WHERE user_id = u.id) as total_diagnoses
      FROM users u
    `;
    const params: any[] = [];

    if (search) {
      queryText += ` WHERE u.name ILIKE $1 OR u.whatsapp_id ILIKE $1`;
      params.push(`%${search}%`);
    }

    queryText += ` ORDER BY u.last_active_at DESC NULLS LAST LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await query(queryText, params);

    const countResult = await query(
      'SELECT COUNT(*) as total FROM users' + (search ? ' WHERE name ILIKE $1 OR whatsapp_id ILIKE $1' : ''),
      search ? [`%${search}%`] : []
    );

    res.json({
      success: true,
      data: result.rows,
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit),
    });
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users',
    });
  }
});

// GET /api/user/crops - Get user's crops
router.get('/crops', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = (req.query.userId as string) || req.userId;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    const result = await query(
      `SELECT * FROM crops WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('User crops error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch crops',
    });
  }
});

export default router;
