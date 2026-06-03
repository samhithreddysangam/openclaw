import {
  makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  WASocket,
  BaileysEventMap,
  proto,
} from 'baileys';
import { Boom } from '@hapi/boom';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
import { query } from '../config/database';
import { chat } from './gemini';
import { searchMemories, storeMemory } from './chroma';

dotenv.config();

const SESSION_DIR = path.join(__dirname, '..', '..', 'wa_sessions');

// Ensure session directory exists
if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

let sock: WASocket | null = null;
let isConnected = false;

const FARMING_KEYWORDS = [
  'crop', 'plant', 'soil', 'seed', 'fertilizer', 'pesticide', 'insecticide',
  'irrigation', 'harvest', 'farming', 'agriculture', 'garden', 'terrace',
  'organic', 'compost', 'manure', 'weed', 'pest', 'disease', 'fungus',
  'leaf', 'root', 'stem', 'flower', 'fruit', 'vegetable', 'herb',
  'water', 'rain', 'season', 'climate', 'weather', 'field', 'farm',
  'chicken', 'cow', 'goat', 'buffalo', 'poultry', 'livestock',
  'polyhouse', 'greenhouse', 'drip', 'sprinkler', 'mulch',
  'nitrogen', 'phosphorus', 'potassium', 'npk', 'micronutrient',
  'blight', 'rust', 'mosaic', 'wilt', 'mildew', 'rot',
  'sapling', 'seedling', 'grafting', 'pruning', 'training',
  'regenerative', 'permaculture', 'hydroponic', 'aquaponics',
];

function isFarmingRelated(message: string): boolean {
  const lower = message.toLowerCase();
  return FARMING_KEYWORDS.some(keyword => lower.includes(keyword));
}

function shouldRespond(message: string): boolean {
  const lower = message.toLowerCase().trim();
  
  // Direct mentions/commands
  if (lower.includes('@agrifriend') || lower.startsWith('agri help')) {
    return true;
  }
  
  // Farming-related questions
  if (isFarmingRelated(lower) && (lower.includes('?') || lower.includes('help') || lower.includes('what') || lower.includes('how'))) {
    return true;
  }
  
  return false;
}

async function handleIncomingMessage(msg: proto.IWebMessageInfo) {
  try {
    if (!msg.key || !msg.message) return;
    
    const messageContent = msg.message?.conversation || 
                          msg.message?.extendedTextMessage?.text || '';
    
    if (!messageContent) return;
    
    const sender = msg.key.participant || msg.key.remoteJid || '';
    const isGroup = msg.key.remoteJid?.endsWith('@g.us') || false;
    const groupJid = isGroup ? msg.key.remoteJid : null;

    // Check if we should respond
    if (!shouldRespond(messageContent)) return;

    // Get or create user
    const userResult = await query(
      `INSERT INTO users (whatsapp_id, name) 
       VALUES ($1, $2) 
       ON CONFLICT (whatsapp_id) 
       DO UPDATE SET total_interactions = users.total_interactions + 1, last_active_at = NOW()
       RETURNING id`,
      [sender, sender.split('@')[0] || 'Unknown']
    );
    const userId = userResult.rows[0].id;

    // Get or create group if applicable
    let groupId: string | null = null;
    if (groupJid) {
      const groupResult = await query(
        `INSERT INTO groups (group_jid, group_name) 
         VALUES ($1, $2) 
         ON CONFLICT (group_jid) DO UPDATE SET member_count = $3
         RETURNING id`,
        [groupJid, `Group ${groupJid}`, msg.key.remoteJid ? 1 : 0]
      );
      groupId = groupResult.rows[0].id;
    }

    // Search memory for context
    const memories = await searchMemories(messageContent, userId);
    const memoryContext = memories.length > 0
      ? `Previous context about this farmer:\n${memories.map((m: any) => `- ${m.content}`).join('\n')}`
      : '';

    // Build context-aware prompt
    const contextualPrompt = memoryContext 
      ? `${memoryContext}\n\nCurrent question: ${messageContent}`
      : messageContent;

    // Get AI response
    const startTime = Date.now();
    const aiResponse = await chat(contextualPrompt);
    const responseTime = Date.now() - startTime;

    let finalResponse = aiResponse.text;

    // If not farming related, just use the decline message
    if (!aiResponse.isFarmingRelated) {
      finalResponse = aiResponse.text;
    }

    // Store conversation
    const convResult = await query(
      `INSERT INTO conversations (user_id, group_id, message, response, is_farming_related, confidence_score, response_time_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [userId, groupId, messageContent, finalResponse, aiResponse.isFarmingRelated, aiResponse.isFarmingRelated ? 0.9 : 0.1, responseTime]
    );

    // Store memory for future context
    if (aiResponse.isFarmingRelated) {
      await storeMemory({
        userId,
        content: `Farmer asked: "${messageContent}". Response: "${finalResponse.substring(0, 200)}"`,
        metadata: {
          type: 'conversation',
          conversationId: convResult.rows[0].id,
          isFarmingRelated: aiResponse.isFarmingRelated,
        },
      });
    }

    // Send response via WhatsApp
    if (sock && isConnected) {
      await sock.sendMessage(msg.key.remoteJid!, {
        text: finalResponse,
      });
    }

    console.log(`✅ Responded to ${sender} in ${responseTime}ms`);

  } catch (error) {
    console.error('WhatsApp message handling error:', error);
  }
}

export async function startBot(): Promise<WASocket> {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
      syncFullHistory: true,
      emitOwnEvents: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log('\n📱 Scan the QR code below to connect WhatsApp:');
        // QR code is printed to terminal by baileys
      }

      if (connection === 'open') {
        isConnected = true;
        console.log('✅ WhatsApp bot connected successfully!');
        
        // Update bot status
        if (sock) {
          sock.sendPresenceUpdate('available');
        }
      }

      if (connection === 'close') {
        isConnected = false;
        const shouldReconnect = 
          (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
        
        console.log('❌ WhatsApp disconnected:', lastDisconnect?.error?.message);
        
        if (shouldReconnect) {
          console.log('🔄 Reconnecting in 5 seconds...');
          setTimeout(() => startBot(), 5000);
        } else {
          console.log('🔴 Logged out. Delete session folder and restart.');
        }
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type === 'notify') {
        for (const msg of messages) {
          await handleIncomingMessage(msg);
        }
      }
    });

    return sock;
  } catch (error) {
    console.error('WhatsApp bot start error:', error);
    throw error;
  }
}

export function getBotStatus(): { connected: boolean } {
  return { connected: isConnected };
}

export async function sendMessage(jid: string, text: string): Promise<void> {
  if (!sock || !isConnected) {
    throw new Error('WhatsApp bot is not connected');
  }
  await sock.sendMessage(jid, { text });
}

export default {
  startBot,
  getBotStatus,
  sendMessage,
};
