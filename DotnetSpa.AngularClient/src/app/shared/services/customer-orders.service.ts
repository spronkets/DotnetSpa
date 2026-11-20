import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import Order from '../models/order';

@Service()
export class CustomerOrdersService {
  private http = inject(HttpClient);

  private baseUrl: string = 'https://localhost:44314/api/';

  getCustomerOrders(customerId: number): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.baseUrl}/customer/${customerId}/orders`);
  }
}

export default CustomerOrdersService;
