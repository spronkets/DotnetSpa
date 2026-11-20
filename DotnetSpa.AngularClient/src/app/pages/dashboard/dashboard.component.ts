import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { EMPTY, Subject, catchError, finalize, switchMap, tap } from 'rxjs';
import {
  customerName,
  customersUrl,
  customerUrl,
  formatPrice,
  ordersUrl,
  trimNames,
  type Customer,
  type CustomerNames,
  type Order,
} from '../../../../../frontend/api';

@Component({
  imports: [FormsModule],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderRequest = new Subject<number | null>();
  private readonly editor = viewChild.required<ElementRef<HTMLDialogElement>>('editor');
  private editTrigger: HTMLElement | null = null;
  protected readonly customers = signal<Customer[]>([]);
  protected readonly selected = signal<Customer | null>(null);
  protected readonly orders = signal<Order[]>([]);
  protected readonly customerStatus = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly orderStatus = signal<'loading' | 'ready' | 'error'>('ready');
  protected readonly busy = signal(false);
  protected readonly editError = signal('');
  protected readonly name = customerName;
  protected readonly price = formatPrice;
  protected editing: Customer | null = null;
  protected names: CustomerNames = { firstName: '', lastName: '' };

  constructor() {
    this.orderRequest
      .pipe(
        switchMap((id) => {
          this.orders.set([]);
          if (id === null) return EMPTY;
          this.orderStatus.set('loading');
          return this.http.get<Order[]>(ordersUrl(id)).pipe(
            tap((orders) => {
              this.orders.set(orders);
              this.orderStatus.set('ready');
            }),
            catchError(() => {
              this.orderStatus.set('error');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
    this.loadCustomers();
  }

  protected loadCustomers(): void {
    this.customerStatus.set('loading');
    this.http
      .get<Customer[]>(customersUrl())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (customers) => {
          this.customers.set(customers);
          this.customerStatus.set('ready');
        },
        error: () => this.customerStatus.set('error'),
      });
  }

  protected select(customer: Customer): void {
    this.selected.set(customer);
    this.loadOrders();
  }

  protected loadOrders(): void {
    this.orderRequest.next(this.selected()?.id ?? null);
  }

  protected edit(customer: Customer, trigger: HTMLElement): void {
    this.editing = customer;
    this.editTrigger = trigger;
    this.names = { firstName: customer.firstName, lastName: customer.lastName };
    this.editError.set('');
    this.editor().nativeElement.showModal();
  }

  protected close(): void {
    this.editor().nativeElement.close();
  }

  protected onCancel(event: Event): void {
    if (this.busy()) event.preventDefault();
  }

  protected restoreFocus(fallback: HTMLElement): void {
    (this.editTrigger?.isConnected ? this.editTrigger : fallback).focus();
  }

  protected save(): void {
    const names = trimNames(this.names);
    const customer = this.editing;
    if (!customer || this.busy()) return;
    if (!names.firstName || !names.lastName) {
      this.editError.set('Enter a first and last name.');
      return;
    }
    this.busy.set(true);
    this.editError.set('');
    this.http
      .put<Customer>(customerUrl(customer.id), names)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.customers.update((list) =>
            list.map((item) => (item.id === updated.id ? updated : item)),
          );
          if (this.selected()?.id === updated.id) this.selected.set(updated);
          this.close();
        },
        error: () => this.editError.set('Could not save customer. Try again.'),
      });
  }

  protected remove(): void {
    const customer = this.editing;
    if (!customer || this.busy() || !confirm(`Delete ${customerName(customer)}?`)) return;
    this.busy.set(true);
    this.editError.set('');
    this.http
      .delete(customerUrl(customer.id))
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.customers.update((list) => list.filter((item) => item.id !== customer.id));
          if (this.selected()?.id === customer.id) {
            this.selected.set(null);
            this.loadOrders();
          }
          this.close();
        },
        error: () => this.editError.set('Could not delete customer. Try again.'),
      });
  }
}
