import { Router, Response } from 'express';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/groups - List all groups
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;

    let queryText = `
      SELECT g.*,
        (SELECT COUNT(*) FROM conversations WHERE group_id = g.id) as total_conversations,
        (SELECT COUNT(DISTINCT user_id) FROM conversations WHERE group_id = g.id) as active_users
      FROM groups g
    `;
    const params: any[] = [];

    if (search) {
      queryText += ` WHERE g.group_name ILIKE $1`;
      params.push(`%${search}%`);
    }

    queryText += ` ORDER BY g.updated_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await query(queryText, params);

    const countResult = await query(
      'SELECT COUNT(*) as total FROM groups' + (search ? ' WHERE group_name ILIKE $1' : ''),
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
    console.error('List groups error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch groups',
    });
  }
});

// GET /api/groups/:id - Get group details
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT g.*,
        (SELECT COUNT(*) FROM conversations WHERE group_id = g.id) as total_conversations,
        (SELECT COUNT(DISTINCT user_id) FROM conversations WHERE group_id = g.id) as active_users
       FROM groups g WHERE g.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'Group not found',
      });
      return;
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch group',
    });
  }
});

export default router;
