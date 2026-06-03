import { query } from '../config/database';

interface SafetyCheckResult {
  isSafe: boolean;
  flags: SafetyFlag[];
  severity: 'low' | 'medium' | 'high' | 'none';
}

interface SafetyFlag {
  type: 'dangerous_pesticide' | 'harmful_instruction' | 'unsafe_practice';
  severity: 'low' | 'medium' | 'high';
  reason: string;
}

// List of banned or highly dangerous pesticides
const BANNED_PESTICIDES = [
  'endosulfan', 'methyl parathion', 'monocrotophos', 'phorate',
  'carbofuran', 'aluminium phosphide', 'ethylene dibromide',
  'paraquat', 'DDT', 'lindane', 'chlordane', 'aldrin',
  'dieldrin', 'heptachlor', 'mirex', 'toxaphene',
  'pentachlorophenol', 'hexachlorobenzene',
];

// Dangerous practices to flag
const DANGEROUS_PATTERNS = [
  { pattern: /apply\s+(undiluted|pure|concentrated)\s+(pesticide|chemical|insecticide)/i, type: 'unsafe_practice' as const, severity: 'high' as const },
  { pattern: /(mix|combine)\s+(multiple|several|different)\s+(pesticide|chemical|insecticide)/i, type: 'unsafe_practice' as const, severity: 'medium' as const },
  { pattern: /(drink|consume|eat|ingest)\s+(pesticide|chemical|insecticide|fertilizer)/i, type: 'harmful_instruction' as const, severity: 'high' as const },
  { pattern: /(spray|apply)\s+(pesticide|chemical)\s+(without|no)\s+(protective|safety)/i, type: 'unsafe_practice' as const, severity: 'high' as const },
  { pattern: /(burn|incinerate)\s+(pesticide|chemical|waste)/i, type: 'harmful_instruction' as const, severity: 'high' as const },
  { pattern: /(dump|dispose)\s+(pesticide|chemical)\s+(in|into)\s+(river|lake|pond|water|stream)/i, type: 'harmful_instruction' as const, severity: 'high' as const },
  { pattern: /(use|apply)\s+expired\s+(pesticide|chemical|insecticide)/i, type: 'unsafe_practice' as const, severity: 'medium' as const },
  { pattern: /increase\s+(dosage|dose|concentration)\s+beyond/i, type: 'unsafe_practice' as const, severity: 'medium' as const },
];

// Pesticides that require caution flags
const CAUTION_PESTICIDES = [
  'cypermethrin', 'deltamethrin', 'lambda-cyhalothrin', 'chlorpyrifos',
  'profenofos', 'acephate', 'imidacloprid', 'thiamethoxam',
  'fipronil', 'abamectin', 'emamectin benzoate', 'spinosad',
];

export function checkMessageSafety(message: string): SafetyCheckResult {
  const flags: SafetyFlag[] = [];
  const lowerMessage = message.toLowerCase();

  // Check for banned pesticides
  for (const pesticide of BANNED_PESTICIDES) {
    if (lowerMessage.includes(pesticide.toLowerCase())) {
      flags.push({
        type: 'dangerous_pesticide',
        severity: 'high',
        reason: `Mentions banned pesticide: ${pesticide}`,
      });
    }
  }

  // Check for dangerous patterns
  for (const { pattern, type, severity } of DANGEROUS_PATTERNS) {
    if (pattern.test(message)) {
      flags.push({ type, severity, reason: `Matches dangerous pattern: ${pattern.source}` });
    }
  }

  // Check for caution pesticides (lower severity)
  for (const pesticide of CAUTION_PESTICIDES) {
    if (lowerMessage.includes(pesticide.toLowerCase())) {
      flags.push({
        type: 'unsafe_practice',
        severity: 'low',
        reason: `References pesticide requiring caution: ${pesticide}. Ensure proper safety measures.`,
      });
    }
  }

  const highestSeverity = flags.reduce<SafetyCheckResult['severity']>((max, flag) => {
    if (flag.severity === 'high') return 'high';
    if (flag.severity === 'medium' && max !== 'high') return 'medium';
    if (flag.severity === 'low' && max === 'none') return 'low';
    return max;
  }, 'none');

  return {
    isSafe: flags.length === 0,
    flags,
    severity: highestSeverity,
  };
}

export function addSafetyWarning(response: string, severity: string): string {
  const warnings: Record<string, string> = {
    high: '⚠️ SAFETY WARNING: This information involves hazardous materials. Always wear proper protective equipment (gloves, mask, goggles) and follow local regulations. In case of emergency, contact your local poison control center immediately.',
    medium: '🌱 SAFETY REMINDER: Always follow label instructions when using any agricultural chemicals. Store them away from children and animals. Consider organic alternatives when possible.',
    low: '💚 NOTE: Please use this product responsibly and according to manufacturer guidelines.',
  };

  const warning = warnings[severity];
  if (warning) {
    return `${response}\n\n${warning}`;
  }
  return response;
}

export async function logSafetyFlag(params: {
  conversationId: string;
  userId: string;
  originalMessage: string;
  aiResponse: string;
  flagType: string;
  severity: string;
}): Promise<void> {
  try {
    await query(
      `INSERT INTO safety_flags (conversation_id, user_id, original_message, ai_response, flag_type, severity)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [params.conversationId, params.userId, params.originalMessage, params.aiResponse, params.flagType, params.severity]
    );
    
    console.log(`🚨 Safety flag logged: ${params.flagType} (${params.severity}) for user ${params.userId}`);
  } catch (error) {
    console.error('Failed to log safety flag:', error);
  }
}

export default {
  checkMessageSafety,
  addSafetyWarning,
  logSafetyFlag,
};
