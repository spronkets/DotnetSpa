import { expect, test, type Page, type Route } from '@playwright/test';
import { customerName, formatPrice, type Customer, type Order } from '../frontend/api';

const ada = { id: 1, firstName: 'Ada', lastName: 'Lovelace' };
const grace = { id: 2, firstName: 'Grace', lastName: 'Hopper' };
const order = { id: 101, customerId: 1, totalPrice: 42.5 };
const customers = /\/api\/customers$/;
const orders = /\/api\/customer\/\d+\/orders$/;
const customer = /\/api\/customer\/1$/;

async function fixtures(page: Page) {
  await page.route(customers, (route) => route.fulfill({ json: [ada, grace] }));
  await page.route(orders, (route) =>
    route.fulfill({
      json: route.request().url().endsWith('/1/orders') ? [order] : [],
    }),
  );
}

test('redirects home, shows orders and empty state, and recovers from not-found', async ({
  page,
}) => {
  await fixtures(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByText('Select a customer to see their orders.')).toBeVisible();
  await page.getByRole('button', { name: 'Ada Lovelace', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ada Lovelace', pressed: true })).toBeVisible();
  await expect(page.getByRole('row', { name: '101 $42.50' })).toBeVisible();
  await page.getByRole('button', { name: 'Grace Hopper', exact: true }).click();
  await expect(page.getByText('No orders found.')).toBeVisible();
  await page.goto('/not-a-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  await expect(page.getByRole('button', { name: 'Ada Lovelace', exact: true })).toBeVisible();
});

test('shows loading, retry, and empty customer states', async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let shouldFail = true;
  await page.route(customers, async (route) => {
    if (shouldFail) {
      await pending;
      await route.fulfill({ status: 503, json: {} });
    } else {
      await route.fulfill({ json: [] });
    }
  });
  await page.goto('/dashboard');
  try {
    await expect(page.getByRole('status')).toHaveText('Loading customers...');
  } finally {
    release();
  }
  await expect(page.getByRole('alert')).toHaveText('Could not load customers.');
  shouldFail = false;
  await page.getByRole('button', { name: 'Retry customers' }).click();
  await expect(page.getByText('No customers found.')).toBeVisible();
});

test('retries order failures and ignores a late response from a previous selection', async ({
  page,
}) => {
  await fixtures(page);
  let late: Route | undefined;
  let attempts = 0;
  await page.route(orders, async (route) => {
    if (route.request().url().endsWith('/1/orders')) {
      late = route;
    } else if (++attempts === 1) {
      await route.fulfill({ status: 503, json: {} });
    } else {
      await route.fulfill({ json: [] });
    }
  });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Ada Lovelace', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Loading orders...');
  await expect.poll(() => Boolean(late)).toBe(true);
  await page.getByRole('button', { name: 'Grace Hopper', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Could not load orders.');
  await page.getByRole('button', { name: 'Retry orders' }).click();
  await expect(page.getByText('No orders found.')).toBeVisible();
  await late?.fulfill({ json: [order] });
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('edits with keyboard focus, validates and retries mutations, and confirms delete', async ({
  page,
}) => {
  await fixtures(page);
  let saves = 0;
  let deletes = 0;
  await page.route(customer, async (route) => {
    if (route.request().method() === 'PUT') {
      expect(route.request().postDataJSON()).toEqual({
        firstName: 'Augusta',
        lastName: 'Lovelace',
      });
      if (++saves === 1) await route.fulfill({ status: 503, json: {} });
      else await route.fulfill({ json: { ...ada, firstName: 'Augusta' } });
    } else {
      expect(route.request().method()).toBe('DELETE');
      if (++deletes === 1) await route.fulfill({ status: 503, json: {} });
      else await route.fulfill({ status: 200 });
    }
  });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Ada Lovelace', exact: true }).click();
  const edit = page.getByRole('button', { name: 'Edit Ada Lovelace' });
  await edit.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Edit customer' });
  await expect(dialog.getByLabel('First name')).toBeFocused();
  await dialog.getByLabel('First name').fill('Temporary');
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await edit.click();
  await expect(dialog.getByLabel('First name')).toHaveValue('Ada');
  await dialog.getByLabel('First name').fill('   ');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Enter a first and last name.');
  await dialog.getByLabel('First name').fill(' Augusta ');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Could not save customer. Try again.');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('region', { name: 'Orders' })).toContainText('Augusta Lovelace');
  const updatedEdit = page.getByRole('button', { name: 'Edit Augusta Lovelace' });
  await expect(updatedEdit).toBeFocused();
  await updatedEdit.click();
  page.once('dialog', (prompt) => prompt.dismiss());
  await dialog.getByRole('button', { name: 'Delete' }).click();
  expect(deletes).toBe(0);
  for (const attempt of [1, 2]) {
    page.once('dialog', async (prompt) => {
      expect(prompt.message()).toBe('Delete Augusta Lovelace?');
      await prompt.accept();
    });
    await dialog.getByRole('button', { name: 'Delete' }).click();
    if (attempt === 1)
      await expect(dialog.getByRole('alert')).toHaveText('Could not delete customer. Try again.');
  }
  await expect(dialog).toBeHidden();
  await expect(updatedEdit).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeFocused();
  await expect(page.getByText('Select a customer to see their orders.')).toBeVisible();
});

test('uses the same responsive two-panel layout', async ({ page }) => {
  await fixtures(page);
  await page.goto('/dashboard');
  const left = page.getByRole('region', { name: 'Customers' });
  const right = page.getByRole('region', { name: 'Orders' });
  await expect(left).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const wideLeft = await left.boundingBox();
  const wideRight = await right.boundingBox();
  expect(wideRight?.y).toBe(wideLeft?.y);
  expect(wideRight?.x).toBeGreaterThan(wideLeft?.x ?? 0);
  await page.setViewportSize({ width: 390, height: 844 });
  const narrowLeft = await left.boundingBox();
  const narrowRight = await right.boundingBox();
  expect(narrowRight?.x).toBe(narrowLeft?.x);
  expect(narrowRight?.y).toBeGreaterThan(narrowLeft?.y ?? 0);
});

test('renders real customers and orders from the ASP.NET API @live', async ({ page }, testInfo) => {
  test.skip(
    process.env.DOTNETSPA_LIVE !== '1',
    'Run with DOTNETSPA_LIVE=1 against the running API',
  );
  const customersResponse = page.waitForResponse(
    (response) => customers.test(response.url()) && response.ok(),
  );
  await page.goto('/dashboard');
  const data: Customer[] = await (await customersResponse).json();
  expect(data.length).toBeGreaterThan(0);
  const matching = page.getByRole('button', { name: customerName(data[0]), exact: true });
  const ordersResponse = page.waitForResponse(
    (response) => orders.test(response.url()) && response.ok(),
  );
  await matching.first().click();
  const rows: Order[] = await (await ordersResponse).json();
  if (rows.length) {
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(rows.length + 1);
    await expect(
      page.getByRole('cell', { name: formatPrice(rows[0].totalPrice), exact: true }).first(),
    ).toBeVisible();
  } else {
    await expect(page.getByText('No orders found.')).toBeVisible();
  }
  await page.screenshot({ path: testInfo.outputPath('desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile.png') });
});
