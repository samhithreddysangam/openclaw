import { Router, Response } from 'express';
import { storeMemory, searchMemories, getMemoryStats, deleteUserMemories } from '../services/chroma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/memory/store - Store a memory entry
router.post('/store', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { content, userId, metadata } = req.body;
    const targetUserId = userId || req.userId;

    if (!content || !targetUserId) {
      res.status(400).json({
        success: false,
        error: 'Content and userId are required',
      });
      return;
    }

    const embeddingId = await storeMemory({
      userId: targetUserId,
      content,
      metadata: {
        ...metadata,
        storedBy: req.userId,
      },
    });

    res.json({
      success: true,
      data: {
        embeddingId,
        message: 'Memory stored successfully',
      },
    });
  } catch (error) {
    console.error('Memory store error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to store memory',
    });
  }
});

// GET /api/memory/search - Search user memories
router.get('/search', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const queryStr = typeof req.query.query === 'string' ? req.query.query : '';
    const userId = typeof req.query.userId === 'string' ? req.query.userId : (req.userId || '');
    const limit = parseInt(typeof req.query.limit === 'string' ? req.query.limit : '5', 10);

    if (!queryStr || !userId) {
      res.status(400).json({
        success: false,
        error: 'Query and userId are required',
      });
      return;
    }

    const results = await searchMemories(queryStr, userId, limit);

    res.json({
      success: true,
      data: results,
      count: results.length,
    });
  } catch (error) {
    console.error('Memory search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search memories',
    });
  }
});

// GET /api/memory/stats - Get memory database stats
router.get('/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const stats = await getMemoryStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Memory stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch memory stats',
    });
  }
});

// DELETE /api/memory/user/:userId - Delete all memories for a user
router.delete('/user/:userId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
      return;
    }

    const userIdStr = Array.isArray(userId) ? userId[0] : userId;
    await deleteUserMemories(userIdStr);

    res.json({
      success: true,
      message: `All memories deleted for user ${userIdStr}`,
    });
  } catch (error) {
    console.error('Memory deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete memories',
    });
  }
});

export default router;
