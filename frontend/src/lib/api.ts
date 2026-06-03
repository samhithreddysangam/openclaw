import type {
  ApiResponse,
  PaginatedResponse,
  User,
  Conversation,
  Diagnosis,
  AnalyticsOverview,
  DailyAnalytics,
  RealTimeMetrics,
  MemoryStats,
  MemoryEmbedding,
  Feedback,
  SafetyFlag,
  AuthResponse,
  Group,
  Crop,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private token: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('agrifriend_token');
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('agrifriend_token', token);
    } else {
      localStorage.removeItem('agrifriend_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    // Don't set Content-Type for FormData
    if (options.body instanceof FormData) {
      delete headers['Content-Type'];
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  // Auth
  async login(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  // Webhook
  async sendMessage(message: string, userId: string, groupId?: string) {
    return this.request('/api/webhook/message', {
      method: 'POST',
      body: JSON.stringify({ message, userId, groupId }),
    });
  }

  async getConversations(page = 1, limit = 50, userId?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (userId) params.set('userId', userId);
    return this.request<PaginatedResponse<Conversation>>(`/api/webhook/conversations?${params}`);
  }

  // Image Analysis
  async analyzeImage(
    image: File,
    userId: string,
    farmingContext?: string
  ): Promise<ApiResponse<Diagnosis>> {
    const formData = new FormData();
    formData.append('image', image);
    formData.append('userId', userId);
    if (farmingContext) formData.append('farmingContext', farmingContext);

    return this.request('/api/analyze/image', {
      method: 'POST',
      body: formData,
    });
  }

  async getImageHistory(userId: string, page = 1, limit = 20) {
    const params = new URLSearchParams({ userId, page: String(page), limit: String(limit) });
    return this.request<PaginatedResponse<Diagnosis>>(`/api/analyze/history?${params}`);
  }

  async getImageStats() {
    return this.request<ApiResponse<any>>('/api/analyze/stats');
  }

  // Users
  async getUsers(page = 1, limit = 20, search?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    return this.request<PaginatedResponse<User>>(`/api/users?${params}`);
  }

  async getUserProfile(userId: string) {
    return this.request<ApiResponse<User>>(`/api/user/profile?userId=${userId}`);
  }

  async getUserHistory(userId: string, page = 1, limit = 20) {
    const params = new URLSearchParams({ userId, page: String(page), limit: String(limit) });
    return this.request<ApiResponse<{ conversations: Conversation[]; diagnoses: Diagnosis[]; crops: Crop[] }>>(
      `/api/user/history?${params}`
    );
  }

  async getUserCrops(userId: string) {
    return this.request<ApiResponse<Crop[]>>(`/api/user/crops?userId=${userId}`);
  }

  // Analytics
  async getAnalytics(days = 30) {
    return this.request<ApiResponse<{
      overall: AnalyticsOverview;
      daily: DailyAnalytics[];
      topCrops: { crop: string; count: number }[];
      topConditions: { condition_type: string; count: number }[];
      userGrowth: { date: string; count: number }[];
    }>>(`/api/analytics?days=${days}`);
  }

  async getRealtimeMetrics() {
    return this.request<ApiResponse<RealTimeMetrics>>('/api/analytics/realtime');
  }

  async getFeedback(page = 1, limit = 20) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    return this.request<ApiResponse<{ feedback: Feedback[]; stats: any }>>(`/api/analytics/feedback?${params}`);
  }

  async getSafetyFlags(page = 1, limit = 20, reviewed?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (reviewed) params.set('reviewed', reviewed);
    return this.request<PaginatedResponse<SafetyFlag>>(`/api/analytics/safety-flags?${params}`);
  }

  // Memory
  async storeMemory(userId: string, content: string, metadata?: Record<string, any>) {
    return this.request('/api/memory/store', {
      method: 'POST',
      body: JSON.stringify({ userId, content, metadata }),
    });
  }

  async searchMemory(userId: string, query: string, limit = 5) {
    const params = new URLSearchParams({ userId, query, limit: String(limit) });
    return this.request<ApiResponse<MemoryEmbedding[]>>(`/api/memory/search?${params}`);
  }

  async getMemoryStats() {
    return this.request<ApiResponse<MemoryStats>>('/api/memory/stats');
  }

  // Feedback
  async submitFeedback(userId: string, rating: number, comment?: string, conversationId?: string, diagnosisId?: string) {
    return this.request<ApiResponse<{ id: string }>>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ userId, rating, comment, conversationId, diagnosisId }),
    });
  }

  async getFeedbackList(page = 1, limit = 20) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    return this.request<ApiResponse<{ feedback: Feedback[]; stats: any }>>(`/api/feedback?${params}`);
  }

  // Groups
  async getGroups() {
    return this.request<ApiResponse<Group[]>>('/api/groups');
  }
}

export const api = new ApiClient();
export default api;
