import { api } from './api';

export type ShopSettings = { slug: string; open: boolean; show_phone: boolean; message: string };
export type ShopItem = { product_id: string; name: string; picto: string; unit: string; price: number; available: number };
export type PublicShop = {
  name: string; currency: string; phone: string; message: string; items: ShopItem[];
  payment_accounts: { provider: string; account: string; name: string }[];
};
export type OrderStatus = 'new' | 'accepted' | 'rejected' | 'delivered' | 'cancelled';
export type Order = {
  id: string; buyer_name: string; buyer_phone: string; note: string; status: OrderStatus; total: number; created_at: string;
  items: { product_id: string; name: string; picto: string; unit: string; quantity: number; unit_price: number }[];
};

export const shopUrl = (slug: string) => `${window.location.origin}/b/${slug}`;
export const getShop = (fid: string) => api<ShopSettings>('GET', `/farms/${fid}/shop`);
export const putShop = (fid: string, s: Omit<ShopSettings, 'slug'>) => api<ShopSettings>('PUT', `/farms/${fid}/shop`, s);
export const getOrders = (fid: string) => api<Order[]>('GET', `/farms/${fid}/orders`);
export const updateOrder = (fid: string, id: string, status: OrderStatus, paid = true) =>
  api('PATCH', `/farms/${fid}/orders/${id}`, { status, paid });
