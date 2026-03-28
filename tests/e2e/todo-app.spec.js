/**
 * @fileoverview End-to-end tests for the Todo List frontend application.
 * Tests page load, todo CRUD operations, and error states using Playwright.
 */

const { test, expect } = require('@playwright/test');

const FRONTEND_URL = process.env.TODO_APP_FRONTEND_URL || 'http://localhost:8080';
const BACKEND_URL = process.env.TODO_APP_BACKEND_URL || 'http://localhost:3000';

test.describe('Todo App - Page Load', () => {
  test('should load the page and display the todo list heading', async ({ page }) => {
    await page.goto(FRONTEND_URL);

    await expect(page.locator('h1')).toContainText('Todo List');
    await expect(page.locator('#todoInput')).toBeVisible();
    await expect(page.locator('#addBtn')).toBeVisible();
  });

  test('should render existing todos from the backend', async ({ page }) => {
    await page.goto(FRONTEND_URL);

    // Wait for todos to load from API
    await page.waitForSelector('#todoList .todo-item, #todoList p', { timeout: 5000 });

    // Status text should indicate todos loaded
    const statusText = await page.locator('#statusText').textContent();
    expect(statusText).toMatch(/\d+ todo\(s\) loaded|Loading/);
  });
});

test.describe('Todo App - CRUD Operations', () => {
  test('should add a new todo', async ({ page }) => {
    await page.goto(FRONTEND_URL);

    // Wait for initial load to complete
    await page.waitForSelector('.status.success, .status.error, #todoList .todo-item, #todoList p', { timeout: 5000 });

    const todoText = `E2E Test Todo ${Date.now()}`;

    await page.fill('#todoInput', todoText);
    await page.click('#addBtn');

    // Wait for the todo to appear in the list — this is the real assertion
    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });

    // Input should be cleared after successful add
    await expect(page.locator('#todoInput')).toHaveValue('');
  });

  test('should complete a todo by clicking checkbox', async ({ page }) => {
    await page.goto(FRONTEND_URL);
    await page.waitForSelector('.status.success, #todoList .todo-item, #todoList p', { timeout: 5000 });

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
    await page.goto(FRONTEND_URL);
    await page.waitForSelector('.status.success, #todoList .todo-item, #todoList p', { timeout: 5000 });

    // Add a todo to delete
    const todoText = `Delete Me ${Date.now()}`;
    await page.fill('#todoInput', todoText);
    await page.click('#addBtn');
    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });

    // Click delete on that todo
    const todoItem = page.locator('.todo-item', { hasText: todoText });
    await todoItem.locator('.delete-btn').click();

    // The todo should no longer be visible — this is the real assertion
    await expect(page.locator('.todo-item', { hasText: todoText })).not.toBeVisible({ timeout: 5000 });
  });

  test('should add a todo by pressing Enter key', async ({ page }) => {
    await page.goto(FRONTEND_URL);
    await page.waitForSelector('.status.success, #todoList .todo-item, #todoList p', { timeout: 5000 });

    const todoText = `Enter Key Todo ${Date.now()}`;

    await page.fill('#todoInput', todoText);
    await page.press('#todoInput', 'Enter');

    await expect(page.locator('.todo-item', { hasText: todoText })).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Todo App - Validation and Error States', () => {
  test('should show error when trying to add empty todo', async ({ page }) => {
    await page.goto(FRONTEND_URL);
    await page.waitForSelector('.status.success, #todoList .todo-item, #todoList p', { timeout: 5000 });

    // Clear input and click add
    await page.fill('#todoInput', '');
    await page.click('#addBtn');

    // Status should show validation error
    await expect(page.locator('#statusText')).toContainText('Please enter a todo text');

    // Status container should have error class
    await expect(page.locator('.status')).toHaveClass(/error/);
  });

  test('should show error state when backend is unreachable', async ({ page }) => {
    // Block API requests to simulate network failure
    await page.route('**/api/todos', (route) => route.abort());

    await page.goto(FRONTEND_URL);

    // Wait for the error status to appear
    await expect(page.locator('.status')).toHaveClass(/error/, { timeout: 10000 });
    await expect(page.locator('#statusText')).toContainText('Error');
  });
});
