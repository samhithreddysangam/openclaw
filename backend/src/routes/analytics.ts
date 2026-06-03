import { Router, Response } from 'express';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/analytics - Get main analytics overview
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const dateFilter = `NOW() - INTERVAL '${days} days'`;

    const [overallStats, dailyStats, topCrops, topConditions, userGrowth] = await Promise.all([
      // Overall stats
      query(`
        SELECT
          (SELECT COUNT(*) FROM conversations WHERE created_at >= ${dateFilter}) as questions_answered,
          (SELECT COUNT(*) FROM diagnoses WHERE created_at >= ${dateFilter}) as image_analyses_completed,
          (SELECT COUNT(DISTINCT user_id) FROM conversations WHERE created_at >= ${dateFilter}) as active_farmers,
          (SELECT COUNT(*) FROM feedback WHERE created_at >= ${dateFilter} AND rating >= 4) as positive_feedback_count,
          (SELECT COUNT(*) FROM conversations WHERE created_at >= ${dateFilter} AND is_farming_related = true)::float /
            NULLIF((SELECT COUNT(*) FROM conversations WHERE created_at >= ${dateFilter}), 0) as accuracy_score,
          (SELECT COUNT(*) FROM safety_flags WHERE created_at >= ${dateFilter}) as flagged_responses,
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM groups) as total_groups
      `),

      // Daily analytics trend
      query(`
        SELECT date, questions_answered, image_analyses, active_farmers, positive_feedback
        FROM analytics
        WHERE date >= CURRENT_DATE - INTERVAL '${days} days'
        ORDER BY date ASC
      `),

      // Top crops cultivated
      query(`
        SELECT unnest(crops_cultivated) as crop, COUNT(*) as count
        FROM users
        WHERE crops_cultivated IS NOT NULL AND array_length(crops_cultivated, 1) > 0
        GROUP BY crop
        ORDER BY count DESC
        LIMIT 10
      `),

      // Top conditions diagnosed
      query(`
        SELECT condition_type, COUNT(*) as count
        FROM diagnoses
        WHERE created_at >= ${dateFilter}
        GROUP BY condition_type
        ORDER BY count DESC
      `),

      // User signups over time
      query(`
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM users
        WHERE created_at >= ${dateFilter}
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `),
    ]);

    res.json({
      success: true,
      data: {
        overall: overallStats.rows[0],
        daily: dailyStats.rows,
        topCrops: topCrops.rows,
        topConditions: topConditions.rows,
        userGrowth: userGrowth.rows,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics',
    });
  }
});

// GET /api/analytics/realtime - Get real-time activity metrics
router.get('/realtime', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(`
      SELECT
        (SELECT COUNT(*) FROM conversations WHERE created_at >= NOW() - INTERVAL '1 hour') as conversations_last_hour,
        (SELECT COUNT(*) FROM diagnoses WHERE created_at >= NOW() - INTERVAL '1 hour') as analyses_last_hour,
        (SELECT COUNT(*) FROM conversations WHERE created_at >= NOW() - INTERVAL '5 minutes') as conversations_last_5min,
        (SELECT COUNT(*) FROM users WHERE last_active_at >= NOW() - INTERVAL '1 hour') as active_now,
        (SELECT COUNT(*) FROM safety_flags WHERE created_at >= NOW() - INTERVAL '24 hours' AND reviewed = false) as unreviewed_flags
    `);

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Realtime analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch realtime analytics',
    });
  }
});

// GET /api/analytics/feedback - Get feedback data
router.get('/feedback', authenticate, async (req: AuthRequest, res: Response) => {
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

    // Aggregate ratings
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
    console.error('Feedback analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch feedback',
    });
  }
});

// GET /api/analytics/safety-flags - Get safety flag data
router.get('/safety-flags', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    const reviewed = req.query.reviewed;

    let queryText = `
      SELECT sf.*, u.name as user_name, u.whatsapp_id
      FROM safety_flags sf
      JOIN users u ON sf.user_id = u.id
    `;
    const params: any[] = [];

    if (reviewed === 'true' || reviewed === 'false') {
      queryText += ` WHERE sf.reviewed = $1`;
      params.push(reviewed === 'true');
    }

    queryText += ` ORDER BY sf.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await query(queryText, params);
    const countResult = await query(
      'SELECT COUNT(*) as total FROM safety_flags' + (reviewed === 'true' || reviewed === 'false' ? ` WHERE reviewed = $1` : ''),
      reviewed === 'true' || reviewed === 'false' ? [reviewed === 'true'] : []
    );

    res.json({
      success: true,
      data: result.rows,
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
    });
  } catch (error) {
    console.error('Safety flags error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch safety flags',
    });
  }
});

export default router;
