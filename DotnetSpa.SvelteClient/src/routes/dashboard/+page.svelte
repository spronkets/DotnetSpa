<script lang="ts">
  import { onMount, tick } from 'svelte';
  import {
    customerName,
    formatPrice,
    trimNames,
    type Customer,
    type CustomerNames,
    type Order,
  } from '../../../../frontend/api';
  import {
    deleteCustomer,
    getCustomers,
    getOrders,
    saveCustomer,
  } from '../../../../frontend/request';

  type Status = 'loading' | 'ready' | 'error';
  let customers = $state<Customer[]>([]);
  let orders = $state<Order[]>([]);
  let selectedId = $state<number | null>(null);
  const selected = $derived(customers.find((customer) => customer.id === selectedId));
  let customerStatus = $state<Status>('loading');
  let orderStatus = $state<Status>('loading');
  let editing: Customer | null = null;
  let names = $state<CustomerNames>({ firstName: '', lastName: '' });
  let busy = $state(false);
  let editError = $state('');
  let editor: HTMLDialogElement;
  let heading: HTMLHeadingElement;
  let trigger: HTMLButtonElement | null = null;
  let customerRequest: AbortController | undefined;
  let orderRequest: AbortController | undefined;

  async function loadCustomers() {
    customerRequest?.abort();
    const { signal } = (customerRequest = new AbortController());
    customerStatus = 'loading';
    try {
      const result = await getCustomers(signal);
      if (signal.aborted) return;
      customers = result;
      customerStatus = 'ready';
    } catch {
      if (!signal.aborted) customerStatus = 'error';
    }
  }

  async function select(id: number) {
    orderRequest?.abort();
    const { signal } = (orderRequest = new AbortController());
    selectedId = id;
    orderStatus = 'loading';
    try {
      const result = await getOrders(id, signal);
      if (signal.aborted) return;
      orders = result;
      orderStatus = 'ready';
    } catch {
      if (!signal.aborted) orderStatus = 'error';
    }
  }

  async function edit(customer: Customer, button: HTMLButtonElement) {
    trigger = button;
    editing = customer;
    names = { firstName: customer.firstName, lastName: customer.lastName };
    editError = '';
    await tick();
    editor.showModal();
  }

  async function mutate(action: 'save' | 'delete') {
    if (!editing || busy) return;
    const trimmed = trimNames(names);
    if (action === 'save' && (!trimmed.firstName || !trimmed.lastName)) {
      editError = 'Enter a first and last name.';
      return;
    }
    if (action === 'delete' && !confirm(`Delete ${customerName(editing)}?`)) return;
    const { id } = editing;
    busy = true;
    editError = '';
    try {
      if (action === 'save') {
        const updated = await saveCustomer(id, trimmed);
        customers = customers.map((customer) => (customer.id === id ? updated : customer));
      } else {
        await deleteCustomer(id);
        customers = customers.filter((customer) => customer.id !== id);
        if (selectedId === id) {
          orderRequest?.abort();
          selectedId = null;
        }
      }
      await tick();
      editor?.close();
    } catch {
      editError = `Could not ${action} customer. Try again.`;
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    void loadCustomers();
    return () => {
      customerRequest?.abort();
      orderRequest?.abort();
    };
  });
</script>

<h1 bind:this={heading} tabindex="-1">Dashboard</h1>
<div class="dashboard-grid">
  <section class="dashboard-panel" aria-labelledby="customers-heading">
    <h2 id="customers-heading">Customers</h2>
    {#if customerStatus === 'loading'}
      <p role="status">Loading customers...</p>
    {:else if customerStatus === 'error'}
      <p role="alert" class="message-error">Could not load customers.</p>
      <button type="button" onclick={loadCustomers}>Retry customers</button>
    {:else}
      <ul class="customer-list">
        {#each customers as customer (customer.id)}
          <li>
            <button
              type="button"
              class="customer-select"
              aria-pressed={selectedId === customer.id}
              onclick={() => select(customer.id)}
            >
              {customerName(customer)}
            </button>
            <button
              type="button"
              aria-label={`Edit ${customerName(customer)}`}
              onclick={(event) => edit(customer, event.currentTarget)}
            >
              Edit
            </button>
          </li>
        {:else}
          <li>No customers found.</li>
        {/each}
      </ul>
    {/if}
  </section>
  <section class="dashboard-panel" aria-labelledby="orders-heading">
    <h2 id="orders-heading">Orders</h2>
    {#if selected}
      <p>{customerName(selected)}</p>
      {#if orderStatus === 'loading'}
        <p role="status">Loading orders...</p>
      {:else if orderStatus === 'error'}
        <p role="alert" class="message-error">Could not load orders.</p>
        <button type="button" onclick={() => selected && select(selected.id)}>Retry orders</button>
      {:else if !orders.length}
        <p>No orders found.</p>
      {:else}
        <table class="orders-table">
          <thead><tr><th scope="col">Order</th><th scope="col">Total</th></tr></thead>
          <tbody>
            {#each orders as order (order.id)}
              <tr><td>{order.id}</td><td>{formatPrice(order.totalPrice)}</td></tr>
            {/each}
          </tbody>
        </table>
      {/if}
    {:else}
      <p>Select a customer to see their orders.</p>
    {/if}
  </section>
</div>
<dialog
  bind:this={editor}
  class="customer-dialog"
  aria-labelledby="edit-heading"
  onclose={() => (trigger?.isConnected ? trigger : heading).focus()}
  oncancel={(event) => {
    if (busy) event.preventDefault();
  }}
>
  <form
    onsubmit={(event) => {
      event.preventDefault();
      void mutate('save');
    }}
  >
    <h2 id="edit-heading">Edit customer</h2>
    <label>
      First name <input name="firstName" required bind:value={names.firstName} disabled={busy} />
    </label>
    <label>
      Last name <input name="lastName" required bind:value={names.lastName} disabled={busy} />
    </label>
    {#if editError}<p role="alert" class="message-error">{editError}</p>{/if}
    <footer>
      <button type="button" class="danger" disabled={busy} onclick={() => mutate('delete')}>
        Delete
      </button>
      <button type="button" disabled={busy} onclick={() => editor.close()}>Cancel</button>
      <button type="submit" disabled={busy}>Save</button>
    </footer>
  </form>
</dialog>
