import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  customerName,
  formatPrice,
  trimNames,
  type Customer,
  type CustomerNames,
  type Order,
} from '../../../frontend/api';
import { deleteCustomer, getCustomers, getOrders, saveCustomer } from '../../../frontend/request';

type Status = 'loading' | 'ready' | 'error';

export default function Dashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerStatus, setCustomerStatus] = useState<Status>('loading');
  const [customerAttempt, setCustomerAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [orderAttempt, setOrderAttempt] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderStatus, setOrderStatus] = useState<Status>('loading');
  const [editing, setEditing] = useState<Customer | null>(null);
  const [names, setNames] = useState<CustomerNames>({
    firstName: '',
    lastName: '',
  });
  const [busy, setBusy] = useState(false);
  const [editError, setEditError] = useState('');
  const editor = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = customers.find((customer) => customer.id === selectedId);

  useEffect(() => {
    const request = new AbortController();
    void getCustomers(request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        setCustomers(result);
        setCustomerStatus('ready');
      })
      .catch(() => {
        if (!request.signal.aborted) setCustomerStatus('error');
      });
    return () => request.abort();
  }, [customerAttempt]);

  useEffect(() => {
    if (selectedId === null) return;
    const request = new AbortController();
    void getOrders(selectedId, request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        setOrders(result);
        setOrderStatus('ready');
      })
      .catch(() => {
        if (!request.signal.aborted) setOrderStatus('error');
      });
    return () => request.abort();
  }, [selectedId, orderAttempt]);

  function select(id: number) {
    setSelectedId(id);
    setOrderStatus('loading');
    setOrderAttempt((attempt) => attempt + 1);
  }

  function edit(customer: Customer, button: HTMLButtonElement) {
    trigger.current = button;
    setEditing(customer);
    setNames({ firstName: customer.firstName, lastName: customer.lastName });
    setEditError('');
    editor.current?.showModal();
  }

  async function mutate(action: 'save' | 'delete') {
    if (!editing || busy) return;
    const trimmed = trimNames(names);
    if (action === 'save' && (!trimmed.firstName || !trimmed.lastName)) {
      setEditError('Enter a first and last name.');
      return;
    }
    if (action === 'delete' && !confirm(`Delete ${customerName(editing)}?`)) return;
    const { id } = editing;
    setBusy(true);
    setEditError('');
    try {
      if (action === 'save') {
        const updated = await saveCustomer(id, trimmed);
        setCustomers((list) => list.map((customer) => (customer.id === id ? updated : customer)));
      } else {
        await deleteCustomer(id);
        setCustomers((list) => list.filter((customer) => customer.id !== id));
        if (selectedId === id) setSelectedId(null);
      }
      editor.current?.close();
    } catch {
      setEditError(`Could not ${action} customer. Try again.`);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate('save');
  }

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        Dashboard
      </h1>
      <div className="dashboard-grid">
        <section className="dashboard-panel" aria-labelledby="customers-heading">
          <h2 id="customers-heading">Customers</h2>
          {customerStatus === 'loading' ? (
            <p role="status">Loading customers...</p>
          ) : customerStatus === 'error' ? (
            <>
              <p role="alert" className="message-error">
                Could not load customers.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCustomerStatus('loading');
                  setCustomerAttempt((attempt) => attempt + 1);
                }}
              >
                Retry customers
              </button>
            </>
          ) : (
            <ul className="customer-list">
              {customers.length === 0 && <li>No customers found.</li>}
              {customers.map((customer) => (
                <li key={customer.id}>
                  <button
                    type="button"
                    className="customer-select"
                    aria-pressed={selectedId === customer.id}
                    onClick={() => select(customer.id)}
                  >
                    {customerName(customer)}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${customerName(customer)}`}
                    onClick={(event) => edit(customer, event.currentTarget)}
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="dashboard-panel" aria-labelledby="orders-heading">
          <h2 id="orders-heading">Orders</h2>
          {!selected ? (
            <p>Select a customer to see their orders.</p>
          ) : (
            <>
              <p>{customerName(selected)}</p>
              {orderStatus === 'loading' ? (
                <p role="status">Loading orders...</p>
              ) : orderStatus === 'error' ? (
                <>
                  <p role="alert" className="message-error">
                    Could not load orders.
                  </p>
                  <button type="button" onClick={() => select(selected.id)}>
                    Retry orders
                  </button>
                </>
              ) : orders.length === 0 ? (
                <p>No orders found.</p>
              ) : (
                <table className="orders-table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>{order.id}</td>
                        <td>{formatPrice(order.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </section>
      </div>
      <dialog
        ref={editor}
        className="customer-dialog"
        aria-labelledby="edit-heading"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => (trigger.current?.isConnected ? trigger.current : heading.current)?.focus()}
      >
        <form onSubmit={submit}>
          <h2 id="edit-heading">Edit customer</h2>
          <label>
            First name{' '}
            <input
              name="firstName"
              required
              value={names.firstName}
              disabled={busy}
              onChange={(event) => setNames({ ...names, firstName: event.target.value })}
            />
          </label>
          <label>
            Last name{' '}
            <input
              name="lastName"
              required
              value={names.lastName}
              disabled={busy}
              onChange={(event) => setNames({ ...names, lastName: event.target.value })}
            />
          </label>
          {editError && (
            <p role="alert" className="message-error">
              {editError}
            </p>
          )}
          <footer>
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => void mutate('delete')}
            >
              Delete
            </button>
            <button type="button" disabled={busy} onClick={() => editor.current?.close()}>
              Cancel
            </button>
            <button type="submit" disabled={busy}>
              Save
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
