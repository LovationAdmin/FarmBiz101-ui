export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

export interface Farm {
  id: string;
  user_id: string;
  name: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  size_hectares?: number;
  farm_type?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  farm_id: string;
  name: string;
  description?: string;
  status: string;
  start_date?: string;
  end_date?: string;
  budget?: number;
  spent?: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  farm_id: string;
  name: string;
  description?: string;
  category?: string;
  quantity: number;
  unit?: string;
  price_per_unit?: number;
  image_url?: string;
  sku?: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  farm_id: string;
  customer_email: string;
  customer_name: string;
  total_amount: number;
  status: string;
  payment_method?: string;
  items?: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  created_at: string;
}

export interface Expense {
  id: string;
  farm_id: string;
  description?: string;
  amount: number;
  category?: string;
  date: string;
  payment_method?: string;
  created_at: string;
  updated_at: string;
}

export interface Income {
  id: string;
  farm_id: string;
  description?: string;
  amount: number;
  source?: string;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface ApiError {
  error: string;
  status?: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}




