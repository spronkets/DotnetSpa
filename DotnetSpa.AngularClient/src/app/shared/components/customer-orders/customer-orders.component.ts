import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import Order from '../../models/order';

@Component({
  selector: 'customer-orders',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './customer-orders.component.html',
})
export class CustomerOrdersComponent {
  @Input() orders: Order[] = [];
}

export default CustomerOrdersComponent;
