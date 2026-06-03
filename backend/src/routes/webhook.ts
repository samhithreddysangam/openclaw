import { Router, Request, Response } from 'express';
import { chat } from '../services/gemini';
import { query } from '../config/database';
import { searchMemories, storeMemory } from '../services/chroma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { checkMessageSafety, addSafetyWarning, logSafetyFlag } from '../middleware/safety';

const router = Router();

// POST /api/webhook/message - Receive and process farming messages
router.post('/message', async (req: Request, res: Response) => {
  try {
    const { message, userId, groupId, senderName } = req.body;

    if (!message || !userId) {
      res.status(400).json({
        success: false,
        error: 'Message and userId are required',
      });
      return;
    }

    // Get or create user
    const userResult = await query(
      `INSERT INTO users (whatsapp_id, name) 
       VALUES ($1, $2) 
       ON CONFLICT (whatsapp_id) 
       DO UPDATE SET total_interactions = users.total_interactions + 1, last_active_at = NOW()
       RETURNING id, name`,
      [userId, senderName || userId.split('@')[0] || 'Unknown']
    );
    const dbUserId = userResult.rows[0].id;

    // Search memory for context
    const memories = await searchMemories(message, dbUserId);
    const memoryContext = memories.length > 0
      ? `Previous context:\n${memories.map((m: any) => `- ${m.content}`).join('\n')}`
      : '';

    // Get AI response
    const startTime = Date.now();
    const contextualPrompt = memoryContext
      ? `${memoryContext}\n\nCurrent question: ${message}`
      : message;

    const aiResponse = await chat(contextualPrompt);
    const responseTime = Date.now() - startTime;

    let finalResponse = aiResponse.text;

    // Safety check
    const safetyCheck = checkMessageSafety(message);
    if (!safetyCheck.isSafe) {
      finalResponse = addSafetyWarning(finalResponse, safetyCheck.severity);
    }

    // Store conversation
    const convResult = await query(
      `INSERT INTO conversations (user_id, group_id, message, response, is_farming_related, confidence_score, flagged, response_time_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        dbUserId,
        groupId || null,
        message,
        finalResponse,
        aiResponse.isFarmingRelated,
        aiResponse.isFarmingRelated ? 0.85 : 0.15,
        !safetyCheck.isSafe,
        responseTime,
      ]
    );

    // Log safety flags
    if (!safetyCheck.isSafe) {
      for (const flag of safetyCheck.flags) {
        await logSafetyFlag({
          conversationId: convResult.rows[0].id,
          userId: dbUserId,
          originalMessage: message,
          aiResponse: finalResponse,
          flagType: flag.type,
          severity: flag.severity,
        });
      }
    }

    // Store in memory if farming related
    if (aiResponse.isFarmingRelated) {
      await storeMemory({
        userId: dbUserId,
        content: `Farmer asked: "${message.substring(0, 200)}". Provided guidance.`,
        metadata: {
          type: 'conversation',
          conversationId: convResult.rows[0].id,
        },
      });
    }

    res.json({
      success: true,
      data: {
        response: finalResponse,
        isFarmingRelated: aiResponse.isFarmingRelated,
        conversationId: convResult.rows[0].id,
        safetyFlags: safetyCheck.flags,
      },
    });
  } catch (error) {
    console.error('Webhook message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process message',
    });
  }
});

// GET /api/webhook/conversations - Get recent conversations (admin)
router.get('/conversations', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const userId = req.query.userId as string;

    let queryText = `
      SELECT c.*, u.name as user_name, u.whatsapp_id, g.group_name
      FROM conversations c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN groups g ON c.group_id = g.id
    `;
    const params: any[] = [];

    if (userId) {
      queryText += ` WHERE c.user_id = $1`;
      params.push(userId);
    }

    queryText += ` ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await query(queryText, params);
    
    const countResult = await query('SELECT COUNT(*) as total FROM conversations' + (userId ? ' WHERE user_id = $1' : ''), 
      userId ? [userId] : []);

    res.json({
      success: true,
      data: result.rows,
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit),
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch conversations',
    });
  }
});

export default router;
