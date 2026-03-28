/**
 * @fileoverview End-to-end tests for the Todo List frontend application.
 * Tests page load, auth flow, todo CRUD operations, and error states using Playwright.
 */

const { test, expect } = require('@playwright/test');

const FRONTEND_URL = process.env.TODO_APP_FRONTEND_URL || 'http://localhost:8080';
const BACKEND_URL = process.env.TODO_APP_BACKEND_URL || 'http://localhost:3000';

/**
 * Registers a new user through the frontend UI and waits for the app section to appear.
 * @param {import('@playwright/test').Page} page
 * @param {string} email
 * @param {string} password
 */
async function registerAndLogin(page, email, password) {
  await page.goto(FRONTEND_URL);

  // Click the Register tab
  await page.click('#registerTab');
  await expect(page.locator('#registerForm')).toBeVisible({ timeout: 5000 });

  // Fill in registration form
  await page.fill('#registerEmail', email);
  await page.fill('#registerPassword', password);
  await page.fill('#registerConfirm', password);

  // Submit registration
  await page.click('#registerForm button[type="submit"]');

  // Wait for the app section to become visible (indicates successful registration + login)
  await expect(page.locator('#appSection')).toBeVisible({ timeout: 10000 });

  // Wait for todos to load
  await page.waitForSelector('#todoList .todo-item, #todoList p, .status.success', { timeout: 5000 });
}

/** Generate a unique email for each test run */
function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;
}

const TEST_PASSWORD = 'TestPass1';

test.describe('Todo App - Page Load & Auth', () => {
  test('should load the page and display the auth form', async ({ page }) => {
    await page.goto(FRONTEND_URL);

    await expect(page.locator('h1')).toContainText('Todo List');
    // Auth section should be visible (login form)
    await expect(page.locator('#authSection')).toBeVisible();
    await expect(page.locator('#loginForm')).toBeVisible();
    // App section should be hidden
    await expect(page.locator('#appSection')).toBeHidden();
  });

  test('should register a new user and show the app', async ({ page }) => {
    const email = uniqueEmail();
    await registerAndLogin(page, email, TEST_PASSWORD);

    // Auth section should be hidden
    await expect(page.locator('#authSection')).toBeHidden();
    // App section should be visible
    await expect(page.locator('#appSection')).toBeVisible();
    // User email should be displayed
    await expect(page.locator('#userEmail')).toContainText(email);
  });

  test('should render empty todo list after registration', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    // Status text should indicate todos loaded (0 for new user)
    await expect(page.locator('#statusText')).toContainText('0 todo(s) loaded', { timeout: 5000 });
  });
});

test.describe('Todo App - CRUD Operations', () => {
  test('should add a new todo', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    const todoText = `E2E Test Todo ${Date.now()}`;

    await page.fill('#todoInput', todoText);
    await page.click('#addBtn');

    // Wait for the todo to appear in the list
    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });

    // Input should be cleared after successful add
    await expect(page.locator('#todoInput')).toHaveValue('');
  });

  test('should complete a todo by clicking checkbox', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    // First, add a todo to complete
    const todoText = `Complete Me ${Date.now()}`;
    await page.fill('#todoInput', todoText);
    await page.click('#addBtn');
    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });

    // Click the checkbox on the todo we just added
    const todoItem = page.locator('.todo-item', { hasText: todoText });
    await todoItem.locator('.todo-checkbox').click();

    // The todo item should now have the completed class
    await expect(todoItem).toHaveClass(/completed/, { timeout: 5000 });
  });

  test('should delete a todo by clicking delete button', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    // Add a todo to delete
    const todoText = `Delete Me ${Date.now()}`;
    await page.fill('#todoInput', todoText);
    await page.click('#addBtn');
    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });

    // Click delete on that todo
    const todoItem = page.locator('.todo-item', { hasText: todoText });
    await todoItem.locator('.delete-btn').click();

    // The todo should no longer be visible
    await expect(page.locator('.todo-item', { hasText: todoText })).not.toBeVisible({ timeout: 5000 });
  });

  test('should add a todo by pressing Enter key', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    const todoText = `Enter Key Todo ${Date.now()}`;

    await page.fill('#todoInput', todoText);
    await page.press('#todoInput', 'Enter');

    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Todo App - Validation and Error States', () => {
  test('should show error when trying to add empty todo', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    // Clear input and click add
    await page.fill('#todoInput', '');
    await page.click('#addBtn');

    // Status should show validation error
    await expect(page.locator('#statusText')).toContainText('Please enter a todo text');

    // Status container should have error class
    await expect(page.locator('.status')).toHaveClass(/error/);
  });

  test('should show error state when backend is unreachable', async ({ page }) => {
    await registerAndLogin(page, uniqueEmail(), TEST_PASSWORD);

    // Now block API requests to simulate network failure
    await page.route('**/api/todos', (route) => route.abort());

    // Trigger a fetch by reloading — but we need to keep auth in localStorage
    // Instead, try adding a todo which will fail
    await page.fill('#todoInput', 'This will fail');
    await page.click('#addBtn');

    // Wait for the error status to appear
    await expect(page.locator('.status')).toHaveClass(/error/, { timeout: 10000 });
    await expect(page.locator('#statusText')).toContainText('Error');
  });
});
