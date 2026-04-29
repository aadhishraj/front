import axios, { AxiosError } from 'axios';

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send cookies automatically
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token from localStorage to every request
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
});

// Auto-refresh token on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token!);
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as typeof error.config & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers!['Authorization'] = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${API_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken = data.data.accessToken as string;
        localStorage.setItem('access_token', newToken);
        processQueue(null, newToken);
        originalRequest.headers!['Authorization'] = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.removeItem('access_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ─── Typed API functions ──────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  provider: string;
  is_verified: boolean;
  created_at: string;
}

export interface Item {
  id: string;
  user_id: string;
  collection_id: string | null;
  type: 'article' | 'youtube' | 'tweet' | 'pdf' | 'image' | 'note'
      | 'product' | 'reel' | 'profile' | 'recipe' | 'job' | 'generic';
  status: 'pending' | 'processing' | 'ready' | 'failed';
  url: string | null;
  title: string;
  description: string | null;
  author: string | null;
  site_name: string | null;
  cover_image_url: string | null;
  word_count: number | null;
  reading_time: number | null;
  summary: string | null;
  key_points: string[] | null;
  text_content: string | null;
  youtube_id: string | null;
  is_archived: boolean;
  saved_at: string;
  tags: Array<{ id: string; name: string; color: string; is_ai: boolean }>;
  highlightCount: number;
  // Universal fields
  price: string | null;
  currency: string | null;
  rating: number | null;
  review_count: number | null;
  brand: string | null;
  product_status: string | null;
  availability: string | null;
  profile_name: string | null;
  profile_bio: string | null;
  profile_stats: Record<string, string>;
  ingredients: string[] | null;
  cook_time: string | null;
  servings: string | null;
  job_company: string | null;
  job_location: string | null;
  job_salary: string | null;
  job_type: string | null;
  reel_author: string | null;
  reel_caption: string | null;
  reel_likes: string | null;
}
export interface Collection {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  color: string;
  icon: string;
  is_default: boolean;
  sort_order: number;
}

export interface Highlight {
  id: string;
  item_id: string;
  text: string;
  note: string | null;
  color: string;
  start_offset: number | null;
  end_offset: number | null;
  created_at: string;
}

// Auth
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    apiClient.post<{ success: boolean; data: { user: User; accessToken: string } }>(
      '/api/auth/register', data
    ),
  login: (data: { email: string; password: string }) =>
    apiClient.post<{ success: boolean; data: { user: User; accessToken: string } }>(
      '/api/auth/login', data
    ),
  logout: () => apiClient.post('/api/auth/logout'),
  me: () =>
    apiClient.get<{ success: boolean; data: { user: User } }>('/api/auth/me'),
};

// Items
export const itemsApi = {
  list: (params?: {
    collectionId?: string;
    type?: string;
    archived?: boolean;
    page?: number;
    limit?: number;
  }) =>
    apiClient.get<{
      success: boolean;
      data: { items: Item[]; total: number; page: number; totalPages: number };
    }>('/api/items', { params }),

  get: (id: string) =>
    apiClient.get<{ success: boolean; data: { item: Item } }>(`/api/items/${id}`),

  create: (data: {
    url?: string;
    type: string;
    collectionId?: string;
    title?: string;
    note?: string;
  }) =>
    apiClient.post<{ success: boolean; data: { item: Item } }>('/api/items', data),

  archive: (id: string, archive: boolean) =>
    apiClient.patch(`/api/items/${id}/archive`, { archive }),

  move: (id: string, collectionId: string | null) =>
    apiClient.patch(`/api/items/${id}/move`, { collectionId }),

  delete: (id: string) => apiClient.delete(`/api/items/${id}`),
};

// Collections
export const collectionsApi = {
  list: () =>
    apiClient.get<{ success: boolean; data: { collections: Collection[] } }>(
      '/api/collections'
    ),
  create: (data: { name: string; color?: string; icon?: string }) =>
    apiClient.post<{ success: boolean; data: { collection: Collection } }>(
      '/api/collections', data
    ),
  delete: (id: string) => apiClient.delete(`/api/collections/${id}`),
};

// Search
export const searchApi = {
  search: (params: {
    q: string;
    mode?: string;
    collectionId?: string;
    type?: string;
    page?: number;
    limit?: number;
  }) =>
    apiClient.get<{
      success: boolean;
      data: {
        results: Item[];
        total: number;
        query: string;
        mode: string;
        took: number;
      };
    }>('/api/search', { params }),

  suggestions: (q: string) =>
    apiClient.get<{ success: boolean; data: { suggestions: string[] } }>(
      '/api/search/suggestions', { params: { q } }
    ),
};

// Highlights
export const highlightsApi = {
  list: (itemId: string) =>
    apiClient.get<{ success: boolean; data: { highlights: Highlight[] } }>(
      `/api/items/${itemId}/highlights`
    ),
  create: (itemId: string, data: {
    text: string;
    note?: string;
    color?: string;
    startOffset?: number;
    endOffset?: number;
  }) =>
    apiClient.post<{ success: boolean; data: { highlight: Highlight } }>(
      `/api/items/${itemId}/highlights`, data
    ),
  delete: (itemId: string, highlightId: string) =>
    apiClient.delete(`/api/items/${itemId}/highlights/${highlightId}`),
};

// Upload
export const uploadApi = {
  presign: (data: {
    filename: string;
    mimeType: string;
    fileSizeBytes: number;
    collectionId?: string;
  }) =>
    apiClient.post<{
      success: boolean;
      data: { uploadUrl: string; objectKey: string; itemId: string };
    }>('/api/upload/presign', data),

  confirm: (itemId: string) =>
    apiClient.post<{ success: boolean; data: { item: Item } }>(
      '/api/upload/confirm', { itemId }
    ),
};

export interface GraphNode {
  id: string;
  label: string;
  name: string;
  properties: Record<string, unknown>;
  item_count: number;
}

export interface GraphEdge {
  id: string;
  from_node: string;
  to_node: string;
  relation: string;
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  labelCounts: Array<{ label: string; count: number }>;
}

export const graphApi = {
  getGraph: (params?: { search?: string; label?: string }) =>
    apiClient.get<{ success: boolean; data: GraphData }>(
      '/api/graph', { params }
    ),

  getNodeItems: (nodeId: string) =>
    apiClient.get<{
      success: boolean;
      data: {
        node: { id: string; label: string; name: string } | null;
        items: Array<{
          id: string;
          title: string;
          type: string;
          url: string | null;
          cover_image_url: string | null;
          saved_at: string;
          summary: string | null;
        }>;
      };
    }>(`/api/graph/node/${nodeId}/items`),

  getStats: () =>
    apiClient.get<{
      success: boolean;
      data: {
        nodeCount: number;
        edgeCount: number;
        topNodes: Array<{ name: string; label: string; item_count: number }>;
      };
    }>('/api/graph/stats'),
};