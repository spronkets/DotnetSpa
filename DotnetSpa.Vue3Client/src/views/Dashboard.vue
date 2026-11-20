<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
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
const customers = ref<Customer[]>([]);
const orders = ref<Order[]>([]);
const selectedId = ref<number | null>(null);
const selected = computed(() =>
  customers.value.find((customer) => customer.id === selectedId.value),
);
const customerStatus = ref<Status>('loading');
const orderStatus = ref<Status>('loading');
const editing = ref<Customer | null>(null);
const names = ref<CustomerNames>({ firstName: '', lastName: '' });
const busy = ref(false);
const editError = ref('');
const editor = useTemplateRef<HTMLDialogElement>('editor');
const heading = useTemplateRef<HTMLHeadingElement>('heading');
let trigger: HTMLElement | null = null;
let customerRequest: AbortController | undefined;
let orderRequest: AbortController | undefined;

async function loadCustomers() {
  customerRequest?.abort();
  const { signal } = (customerRequest = new AbortController());
  customerStatus.value = 'loading';
  try {
    const result = await getCustomers(signal);
    if (signal.aborted) return;
    customers.value = result;
    customerStatus.value = 'ready';
  } catch {
    if (!signal.aborted) customerStatus.value = 'error';
  }
}

async function select(id: number) {
  orderRequest?.abort();
  const { signal } = (orderRequest = new AbortController());
  selectedId.value = id;
  orderStatus.value = 'loading';
  try {
    const result = await getOrders(id, signal);
    if (signal.aborted) return;
    orders.value = result;
    orderStatus.value = 'ready';
  } catch {
    if (!signal.aborted) orderStatus.value = 'error';
  }
}

async function edit(customer: Customer, event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement) trigger = event.currentTarget;
  editing.value = customer;
  names.value = { firstName: customer.firstName, lastName: customer.lastName };
  editError.value = '';
  await nextTick();
  editor.value?.showModal();
}

function restoreFocus() {
  (trigger?.isConnected ? trigger : heading.value)?.focus();
}

async function mutate(action: 'save' | 'delete') {
  if (!editing.value || busy.value) return;
  const trimmed = trimNames(names.value);
  if (action === 'save' && (!trimmed.firstName || !trimmed.lastName)) {
    editError.value = 'Enter a first and last name.';
    return;
  }
  if (action === 'delete' && !confirm(`Delete ${customerName(editing.value)}?`)) return;
  const { id } = editing.value;
  busy.value = true;
  editError.value = '';
  try {
    if (action === 'save') {
      const updated = await saveCustomer(id, trimmed);
      customers.value = customers.value.map((customer) =>
        customer.id === id ? updated : customer,
      );
    } else {
      await deleteCustomer(id);
      customers.value = customers.value.filter((customer) => customer.id !== id);
      if (selectedId.value === id) {
        orderRequest?.abort();
        selectedId.value = null;
      }
    }
    await nextTick();
    editor.value?.close();
  } catch {
    editError.value = `Could not ${action} customer. Try again.`;
  } finally {
    busy.value = false;
  }
}

onMounted(loadCustomers);
onUnmounted(() => {
  customerRequest?.abort();
  orderRequest?.abort();
});
</script>

<template>
  <h1 ref="heading" tabindex="-1">Dashboard</h1>
  <div class="dashboard-grid">
    <section class="dashboard-panel" aria-labelledby="customers-heading">
      <h2 id="customers-heading">Customers</h2>
      <p v-if="customerStatus === 'loading'" role="status">Loading customers...</p>
      <template v-else-if="customerStatus === 'error'">
        <p role="alert" class="message-error">Could not load customers.</p>
        <button type="button" @click="loadCustomers">Retry customers</button>
      </template>
      <ul v-else class="customer-list">
        <li v-if="!customers.length">No customers found.</li>
        <li v-for="customer in customers" :key="customer.id">
          <button
            type="button"
            class="customer-select"
            :aria-pressed="selectedId === customer.id"
            @click="select(customer.id)"
          >
            {{ customerName(customer) }}
          </button>
          <button
            type="button"
            :aria-label="`Edit ${customerName(customer)}`"
            @click="edit(customer, $event)"
          >
            Edit
          </button>
        </li>
      </ul>
    </section>
    <section class="dashboard-panel" aria-labelledby="orders-heading">
      <h2 id="orders-heading">Orders</h2>
      <p v-if="!selected">Select a customer to see their orders.</p>
      <template v-else>
        <p>{{ customerName(selected) }}</p>
        <p v-if="orderStatus === 'loading'" role="status">Loading orders...</p>
        <template v-else-if="orderStatus === 'error'">
          <p role="alert" class="message-error">Could not load orders.</p>
          <button type="button" @click="select(selected.id)">Retry orders</button>
        </template>
        <p v-else-if="!orders.length">No orders found.</p>
        <table v-else class="orders-table">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id">
              <td>{{ order.id }}</td>
              <td>{{ formatPrice(order.totalPrice) }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </section>
  </div>
  <dialog
    ref="editor"
    class="customer-dialog"
    aria-labelledby="edit-heading"
    @close="restoreFocus"
    @cancel="busy && $event.preventDefault()"
  >
    <form @submit.prevent="mutate('save')">
      <h2 id="edit-heading">Edit customer</h2>
      <label
        >First name <input v-model="names.firstName" name="firstName" required :disabled="busy"
      /></label>
      <label
        >Last name <input v-model="names.lastName" name="lastName" required :disabled="busy"
      /></label>
      <p v-if="editError" role="alert" class="message-error">
        {{ editError }}
      </p>
      <footer>
        <button type="button" class="danger" :disabled="busy" @click="mutate('delete')">
          Delete
        </button>
        <button type="button" :disabled="busy" @click="editor?.close()">Cancel</button>
        <button type="submit" :disabled="busy">Save</button>
      </footer>
    </form>
  </dialog>
</template>
