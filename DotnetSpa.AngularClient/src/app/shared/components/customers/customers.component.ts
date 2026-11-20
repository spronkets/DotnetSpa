import { Component, Input, ChangeDetectionStrategy, output } from '@angular/core';
import Customer from '../../models/customer';

@Component({
  selector: 'customers',
  standalone: true,
  imports: [],
  templateUrl: './customers.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./customers.component.scss'],
})
export class CustomersComponent {
  @Input() customers: Customer[] = [];

  readonly selected = output<Customer | undefined>();

  private _selectedCustomer?: Customer;

  get selectedCustomer(): Customer | undefined {
    return this._selectedCustomer;
  }

  selectCustomer(customer: Customer): void {
    if (!this.selectedCustomer || this.selectedCustomer.id !== customer.id) {
      this._selectedCustomer = customer;
    } else {
      this._selectedCustomer = undefined;
    }
    this.selected.emit(this._selectedCustomer);
  }

  isCustomerSelected(customerId: number): boolean {
    return !!this.selectedCustomer && this.selectedCustomer.id === customerId;
  }
}

export default CustomersComponent;
