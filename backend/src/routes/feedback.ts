import { Router, Request, Response } from 'express';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/feedback - Submit user feedback
router.post('/', async (req: Request, res: Response) => {
  try {
    const { userId, conversationId, diagnosisId, rating, comment } = req.body;

    if (!userId || !rating) {
      res.status(400).json({
        success: false,
        error: 'userId and rating are required',
      });
      return;
    }

    if (rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5',
      });
      return;
    }

    const result = await query(
      `INSERT INTO feedback (user_id, conversation_id, diagnosis_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, conversationId || null, diagnosisId || null, rating, comment || null]
    );

    res.json({
      success: true,
      data: {
        id: result.rows[0].id,
        message: 'Feedback submitted successfully',
      },
    });
  } catch (error) {
    console.error('Feedback submission error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit feedback',
    });
  }
});

// GET /api/feedback - Get feedback (admin)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT f.*, u.name as user_name, u.whatsapp_id
       FROM feedback f
       JOIN users u ON f.user_id = u.id
       ORDER BY f.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) as total FROM feedback');

    const ratingStats = await query(`
      SELECT 
        COUNT(*) as total,
        ROUND(AVG(rating)::numeric, 2) as avg_rating,
        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
      FROM feedback
    `);

    res.json({
      success: true,
      data: {
        feedback: result.rows,
        stats: ratingStats.rows[0],
      },
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch feedback',
    });
  }
});

export default router;
