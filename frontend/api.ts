export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
}

export interface Order {
  id: number;
  customerId: number;
  totalPrice: number;
}

export type CustomerNames = Pick<Customer, 'firstName' | 'lastName'>;

const apiOrigin = () =>
  globalThis.document?.querySelector<HTMLMetaElement>('meta[name="api-origin"]')?.content ??
  'https://localhost:44314';

export const customersUrl = () => new URL('/api/customers', apiOrigin()).href;
export const customerUrl = (id: number) => new URL(`/api/customer/${id}`, apiOrigin()).href;
export const ordersUrl = (id: number) => `${customerUrl(id)}/orders`;

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatPrice = (price: number) => currency.format(price);
export const customerName = ({ firstName, lastName }: CustomerNames) => `${firstName} ${lastName}`;

export const trimNames = ({ firstName, lastName }: CustomerNames): CustomerNames => ({
  firstName: firstName.trim(),
  lastName: lastName.trim(),
});
