export interface User {
  id: string;
  whatsapp_id: string;
  name: string;
  location?: string;
  crops_cultivated: string[];
  total_interactions: number;
  is_active: boolean;
  last_active_at: string;
  created_at: string;
  total_conversations?: number;
  total_diagnoses?: number;
  total_crops?: number;
}

export interface Group {
  id: string;
  group_jid: string;
  group_name: string;
  member_count: number;
  active: boolean;
  created_at: string;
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
  created_at: string;
  user_name?: string;
  whatsapp_id?: string;
  group_name?: string;
}

export interface Diagnosis {
  id: string;
  image_id: string;
  user_id: string;
  plant_type?: string;
  growth_stage?: string;
  condition_type: string;
  condition_name?: string;
  confidence_score: number;
  recommendations?: string;
  is_harvest: boolean;
  created_at: string;
  original_name?: string;
  file_path?: string;
}

export interface Crop {
  id: string;
  user_id: string;
  crop_name: string;
  stage: string;
  planted_date?: string;
  harvest_date?: string;
  notes?: string;
}

export interface MemoryEmbedding {
  id: string;
  user_id: string;
  content: string;
  embedding_id: string;
  metadata: Record<string, any>;
  created_at: string;
  distance?: number;
}

export interface Feedback {
  id: string;
  user_id: string;
  conversation_id?: string;
  diagnosis_id?: string;
  rating: number;
  comment?: string;
  created_at: string;
  user_name?: string;
  whatsapp_id?: string;
}

export interface SafetyFlag {
  id: string;
  conversation_id: string;
  user_id: string;
  original_message: string;
  ai_response: string;
  flag_type: string;
  severity: string;
  reviewed: boolean;
  created_at: string;
  user_name?: string;
  whatsapp_id?: string;
}

export interface AnalyticsOverview {
  questions_answered: number;
  image_analyses_completed: number;
  active_farmers: number;
  positive_feedback_count: number;
  accuracy_score: number;
  flagged_responses: number;
  total_users: number;
  total_groups: number;
}

export interface DailyAnalytics {
  date: string;
  questions_answered: number;
  image_analyses: number;
  active_farmers: number;
  positive_feedback: number;
}

export interface RealTimeMetrics {
  conversations_last_hour: number;
  analyses_last_hour: number;
  conversations_last_5min: number;
  active_now: number;
  unreviewed_flags: number;
}

export interface MemoryStats {
  totalMemories: number;
  uniqueUsers: number;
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

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'viewer';
}

export interface AuthResponse {
  token: string;
  user: AdminUser;
}

export interface DashboardStats {
  totalUsers: number;
  activeFarmers: number;
  totalConversations: number;
  totalDiagnoses: number;
  avgConfidence: number;
  flaggedCount: number;
  harvestDetections: number;
}
