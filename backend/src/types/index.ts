export interface User {
  id: string;
  whatsapp_id: string;
  name: string;
  location?: string;
  crops_cultivated: string[];
  total_interactions: number;
  created_at: Date;
  updated_at: Date;
}

export interface Group {
  id: string;
  group_jid: string;
  group_name: string;
  member_count: number;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Conversation {
  id: string;
  user_id: string;
  group_id?: string;
  message: string;
  response: string;
  is_farming_related: boolean;
  confidence_score: number;
  flagged: boolean;
  flag_reason?: string;
  created_at: Date;
}

export interface Image {
  id: string;
  user_id: string;
  file_path: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  created_at: Date;
}

export interface Diagnosis {
  id: string;
  image_id: string;
  user_id: string;
  plant_type?: string;
  growth_stage?: string;
  condition_type: 'healthy' | 'nutrient_deficiency' | 'pest_infestation' | 'disease' | 'harvest' | 'unknown';
  condition_name?: string;
  confidence_score: number;
  recommendations?: string;
  is_harvest: boolean;
  created_at: Date;
}

export interface Crop {
  id: string;
  user_id: string;
  crop_name: string;
  stage: 'planting' | 'growing' | 'flowering' | 'fruiting' | 'harvested';
  planted_date?: Date;
  harvest_date?: Date;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface MemoryEmbedding {
  id: string;
  user_id: string;
  content: string;
  embedding_id: string;
  metadata: Record<string, any>;
  created_at: Date;
}

export interface Analytics {
  id: string;
  date: Date;
  questions_answered: number;
  image_analyses: number;
  active_farmers: number;
  positive_feedback: number;
  flagged_responses: number;
  created_at: Date;
}

export interface Feedback {
  id: string;
  user_id: string;
  conversation_id?: string;
  diagnosis_id?: string;
  rating: number;
  comment?: string;
  created_at: Date;
}

export interface SafetyFlag {
  id: string;
  conversation_id: string;
  user_id: string;
  original_message: string;
  ai_response: string;
  flag_type: 'dangerous_pesticide' | 'harmful_instruction' | 'unsafe_practice';
  severity: 'low' | 'medium' | 'high';
  reviewed: boolean;
  created_at: Date;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface JwtPayload {
  userId: string;
  role: 'admin' | 'viewer';
}

export interface ImageAnalysisRequest {
  farmingContext?: string;
  userId: string;
}

export interface GeminiResponse {
  text: string;
  isFarmingRelated: boolean;
  confidence: number;
  safetyFlags: string[];
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}
