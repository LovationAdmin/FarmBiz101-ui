import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: async (email: string, password: string, firstName: string, lastName: string) => {
    const response = await apiClient.post('/auth/register', {
      email,
      password,
      first_name: firstName,
      last_name: lastName,
    });
    return response.data;
  },

  login: async (email: string, password: string) => {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },

  getProfile: async () => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  },
};

export const farmAPI = {
  list: async () => {
    const response = await apiClient.get('/farms');
    return response.data || [];
  },

  get: async (id: string) => {
    const response = await apiClient.get(`/farms/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await apiClient.post('/farms', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await apiClient.put(`/farms/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    await apiClient.delete(`/farms/${id}`);
  },
};

export const productAPI = {
  list: async (farmId: string) => {
    const response = await apiClient.get(`/farms/${farmId}/products`);
    return response.data || [];
  },

  create: async (farmId: string, data: any) => {
    const response = await apiClient.post(`/farms/${farmId}/products`, data);
    return response.data;
  },

  update: async (farmId: string, productId: string, data: any) => {
    const response = await apiClient.put(`/farms/${farmId}/products/${productId}`, data);
    return response.data;
  },

  delete: async (farmId: string, productId: string) => {
    await apiClient.delete(`/farms/${farmId}/products/${productId}`);
  },
};

export const projectAPI = {
  list: async (farmId: string) => {
    const response = await apiClient.get(`/farms/${farmId}/projects`);
    return response.data || [];
  },

  create: async (farmId: string, data: any) => {
    const response = await apiClient.post(`/farms/${farmId}/projects`, data);
    return response.data;
  },

  update: async (farmId: string, projectId: string, data: any) => {
    const response = await apiClient.put(`/farms/${farmId}/projects/${projectId}`, data);
    return response.data;
  },

  delete: async (farmId: string, projectId: string) => {
    await apiClient.delete(`/farms/${farmId}/projects/${projectId}`);
  },
};

export const orderAPI = {
  list: async (farmId: string) => {
    const response = await apiClient.get(`/farms/${farmId}/orders`);
    return response.data || [];
  },

  create: async (farmId: string, data: any) => {
    const response = await apiClient.post(`/farms/${farmId}/orders`, data);
    return response.data;
  },

  update: async (farmId: string, orderId: string, data: any) => {
    const response = await apiClient.put(`/farms/${farmId}/orders/${orderId}`, data);
    return response.data;
  },

  delete: async (farmId: string, orderId: string) => {
    await apiClient.delete(`/farms/${farmId}/orders/${orderId}`);
  },
};

export const financeAPI = {
  listExpenses: async (farmId: string) => {
    const response = await apiClient.get(`/farms/${farmId}/expenses`);
    return response.data || [];
  },

  createExpense: async (farmId: string, data: any) => {
    const response = await apiClient.post(`/farms/${farmId}/expenses`, data);
    return response.data;
  },

  listIncomes: async (farmId: string) => {
    const response = await apiClient.get(`/farms/${farmId}/incomes`);
    return response.data || [];
  },

  createIncome: async (farmId: string, data: any) => {
    const response = await apiClient.post(`/farms/${farmId}/incomes`, data);
    return response.data;
  },
};

export default apiClient;




