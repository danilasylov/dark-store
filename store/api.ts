import Constants from 'expo-constants';

function getApiBaseUrl(): string {
  // 1. Explicitly set in app.json extra.apiBaseUrl (most reliable)
  const explicit = Constants.expoConfig?.extra?.apiBaseUrl as string | undefined;
  if (explicit) return explicit;

  // 2. Derive from Expo Metro host (works when running via `npx expo start`)
  if (__DEV__) {
    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri) {
      return `http://${hostUri.split(':')[0]}:3001/api`;
    }
  }

  return 'http://localhost:3001/api';
}

const API_BASE_URL = getApiBaseUrl();

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 12000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { 'bypass-tunnel-reminder': 'true', ...(options.headers || {}) },
    });
  } finally {
    clearTimeout(timer);
  }
}

// Retries on transient tunnel failures (timeout / 408 / 5xx / network error).
async function fetchWithRetry(url: string, options: RequestInit = {}, attempts = 4): Promise<Response> {
  let lastError: any;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetchWithTimeout(url, options);
      if (res.ok) return res;
      // 4xx (кроме 408) — повтор не поможет, возвращаем как есть
      if (res.status !== 408 && res.status < 500) return res;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastError = e;
    }
    if (i < attempts - 1) {
      await new Promise(resolve => setTimeout(resolve, 700 * (i + 1)));
    }
  }
  throw lastError;
}

export interface Product {
  id: string;
  sku?: string;
  category: string;
  subcategory?: string;
  name: string;
  price: number;
  old_price?: number;
  weight_g?: number;
  description?: string;
  image_url?: string;
  quota?: number;
  status?: string;
}

export interface Category {
  id: string;
  name: string;
  image_url?: string;
  color?: string;
  subCategories?: SubCategory[];
}

export interface SubCategory {
  id: string;
  category_id: string;
  name: string;
  image_url?: string;
}

// Products API
export const productsApi = {
  getAll: async (): Promise<Product[]> => {
    try {
      const response = await fetchWithRetry(`${API_BASE_URL}/products`);
      if (!response.ok) throw new Error(`Failed to fetch products (HTTP ${response.status})`);
      return response.json();
    } catch (error: any) {
      if (error?.name !== 'AbortError') console.error('API Error (products):', error);
      return [];
    }
  },

  getByCategory: async (category: string): Promise<Product[]> => {
    try {
      const allProducts = await productsApi.getAll();
      return allProducts.filter(p => p.category === category);
    } catch (error) {
      console.error('API Error (products by category):', error);
      return [];
    }
  },
};

// Categories API
export const categoriesApi = {
  getAll: async (): Promise<Category[]> => {
    try {
      const response = await fetchWithRetry(`${API_BASE_URL}/categories`);
      if (!response.ok) throw new Error(`Failed to fetch categories (HTTP ${response.status})`);
      return response.json();
    } catch (error: any) {
      if (error?.name !== 'AbortError') console.error('API Error (categories):', error);
      return [];
    }
  },
};

export interface OrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  image_url?: string;
}

export interface Order {
  id?: string;
  order_number: string;
  address?: string;
  entrance?: string;
  entrance_num?: string;
  intercom_code?: string;
  courier_comment?: string;
  phone?: string;
  payment_method?: string;
  delivery_fee?: number;
  service_fee?: number;
  total_price?: number;
  items?: OrderItem[];
}

// Orders API
export const ordersApi = {
  create: async (order: Omit<Order, 'id'>): Promise<Order> => {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      if (!response.ok) throw new Error('Failed to create order');
      return response.json();
    } catch (error) {
      console.error('API Error (create order):', error);
      throw error;
    }
  },
};

// Health check
export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/health`, {}, 3000);
    return response.ok;
  } catch (error) {
    console.error('API Error (health):', error);
    return false;
  }
};