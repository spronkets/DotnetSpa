import {
  customersUrl,
  customerUrl,
  ordersUrl,
  type Customer,
  type CustomerNames,
  type Order,
} from './api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

export const getCustomers = (signal?: AbortSignal) =>
  request<Customer[]>(customersUrl(), { signal });
export const getOrders = (id: number, signal?: AbortSignal) =>
  request<Order[]>(ordersUrl(id), { signal });
export const saveCustomer = (id: number, names: CustomerNames) =>
  request<Customer>(customerUrl(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(names),
  });

export async function deleteCustomer(id: number): Promise<void> {
  const response = await fetch(customerUrl(id), { method: 'DELETE' });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
}
