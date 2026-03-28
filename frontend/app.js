/**
 * Frontend application with JWT authentication, CSRF protection, and todo management.
 */

const API_BASE = 'http://localhost:3000';
const API_URL = `${API_BASE}/api/todos`;
const AUTH_URL = `${API_BASE}/api/auth`;

// DOM elements
const authSection = document.getElementById('authSection');
const appSection = document.getElementById('appSection');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const statusText = document.getElementById('statusText');
const userEmailSpan = document.getElementById('userEmail');

// ---- Token Management ----

function getAccessToken() {
    return localStorage.getItem('accessToken');
}

function getRefreshToken() {
    return localStorage.getItem('refreshToken');
}

function setTokens(accessToken, refreshToken) {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userEmail');
}

function getStoredEmail() {
    return localStorage.getItem('userEmail');
}

function setStoredEmail(email) {
    localStorage.setItem('userEmail', email);
}

// ---- CSRF Token ----

let csrfToken = '';

async function fetchCsrfToken() {
    try {
        const response = await fetch(`${API_BASE}/api/csrf-token`, {
            credentials: 'include',
        });
        if (response.ok) {
            const data = await response.json();
            csrfToken = data.csrfToken || '';
        }
    } catch (error) {
        // CSRF token fetch failure is non-fatal in development
        console.warn('Could not fetch CSRF token:', error);
    }
}

// ---- Authenticated Fetch ----

async function authFetch(url, options = {}) {
    const token = getAccessToken();
    const headers = {
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
    }

    const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
    });

    // Handle 401 — attempt token refresh
    if (response.status === 401) {
        const refreshed = await attemptTokenRefresh();
        if (refreshed) {
            // Retry original request with new token
            headers['Authorization'] = `Bearer ${getAccessToken()}`;
            return fetch(url, {
                ...options,
                headers,
                credentials: 'include',
            });
        }
        // Refresh failed — force logout
        handleLogout();
        return response;
    }

    return response;
}

async function attemptTokenRefresh() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    try {
        const response = await fetch(`${AUTH_URL}/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
            credentials: 'include',
        });

        if (response.ok) {
            const data = await response.json();
            setTokens(data.accessToken, data.refreshToken);
            return true;
        }
    } catch (error) {
        console.error('Token refresh failed:', error);
    }

    return false;
}

// ---- Auth UI ----

function showAuthForm(form) {
    if (form === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
    }
}

function showApp(email) {
    authSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    userEmailSpan.textContent = email;
    updateStatus('Loading todos...', '');
    fetchTodos();
}

function showAuth() {
    authSection.classList.remove('hidden');
    appSection.classList.add('hidden');
    updateStatus('Please log in or register', '');
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${AUTH_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            credentials: 'include',
        });

        const data = await response.json();

        if (response.ok) {
            setTokens(data.accessToken, data.refreshToken);
            setStoredEmail(data.user.email);
            await fetchCsrfToken();
            showApp(data.user.email);
            updateStatus('Logged in successfully', 'success');
        } else {
            const errorMsg = data.error ? data.error.message : 'Login failed';
            updateStatus(errorMsg, 'error');
        }
    } catch (error) {
        updateStatus('Error connecting to server', 'error');
        console.error('Login error:', error);
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerConfirm').value;

    if (password !== confirm) {
        updateStatus('Passwords do not match', 'error');
        return;
    }

    try {
        const response = await fetch(`${AUTH_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            credentials: 'include',
        });

        const data = await response.json();

        if (response.ok) {
            setTokens(data.accessToken, data.refreshToken);
            setStoredEmail(data.user.email);
            await fetchCsrfToken();
            showApp(data.user.email);
            updateStatus('Registered and logged in', 'success');
        } else {
            const errorMsg = data.error ? data.error.message : 'Registration failed';
            const details = data.error && data.error.details;
            if (details && details.length > 0) {
                updateStatus(`${errorMsg}: ${details.map(d => d.message).join(', ')}`, 'error');
            } else {
                updateStatus(errorMsg, 'error');
            }
        }
    } catch (error) {
        updateStatus('Error connecting to server', 'error');
        console.error('Register error:', error);
    }
}

async function handleLogout() {
    const refreshToken = getRefreshToken();
    try {
        await authFetch(`${AUTH_URL}/logout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
        });
    } catch (error) {
        // Logout API failure is non-critical
        console.warn('Logout API call failed:', error);
    }
    clearTokens();
    showAuth();
    updateStatus('Logged out', 'success');
}

// ---- Todo Operations ----

async function fetchTodos() {
    try {
        const response = await authFetch(API_URL);

        if (!response.ok) {
            if (response.status === 401) return;
            updateStatus('Error loading todos', 'error');
            return;
        }

        const todos = await response.json();
        renderTodos(todos);
        updateStatus(`${todos.length} todo(s) loaded`, 'success');
    } catch (error) {
        updateStatus('Error connecting to backend. Is it running on port 3000?', 'error');
        console.error('Error fetching todos:', error);
    }
}

function renderTodos(todos) {
    todoList.innerHTML = '';

    if (todos.length === 0) {
        todoList.innerHTML = '<p style="text-align: center; color: #888; padding: 20px;">No todos yet. Add one above!</p>';
        return;
    }

    todos.forEach(todo => {
        const todoItem = document.createElement('div');
        todoItem.className = `todo-item ${todo.completed ? 'completed' : ''}`;

        todoItem.innerHTML = `
            <input 
                type="checkbox" 
                class="todo-checkbox" 
                ${todo.completed ? 'checked' : ''}
                onchange="toggleTodo(${todo.id})"
            >
            <span class="todo-text">${escapeHtml(todo.text)}</span>
            <button class="delete-btn" onclick="deleteTodo(${todo.id})">Delete</button>
        `;

        todoList.appendChild(todoItem);
    });
}

async function addTodo() {
    const text = todoInput.value.trim();

    if (!text) {
        updateStatus('Please enter a todo text', 'error');
        return;
    }

    if (text.length > 500) {
        updateStatus('Todo text must not exceed 500 characters', 'error');
        return;
    }

    try {
        const response = await authFetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (response.ok) {
            todoInput.value = '';
            fetchTodos();
            updateStatus('Todo added!', 'success');
        } else {
            const data = await response.json();
            const errorMsg = data.error ? data.error.message : 'Error adding todo';
            updateStatus(errorMsg, 'error');
        }
    } catch (error) {
        updateStatus('Error adding todo', 'error');
        console.error('Error adding todo:', error);
    }
}

async function toggleTodo(id) {
    try {
        const response = await authFetch(`${API_URL}/${id}`, {
            method: 'PUT',
        });

        if (response.ok) {
            fetchTodos();
        }
    } catch (error) {
        updateStatus('Error updating todo', 'error');
        console.error('Error toggling todo:', error);
    }
}

async function deleteTodo(id) {
    try {
        const response = await authFetch(`${API_URL}/${id}`, {
            method: 'DELETE',
        });

        if (response.ok) {
            fetchTodos();
            updateStatus('Todo deleted', 'success');
        }
    } catch (error) {
        updateStatus('Error deleting todo', 'error');
        console.error('Error deleting todo:', error);
    }
}

function updateStatus(message, type) {
    statusText.textContent = message;
    statusText.parentElement.className = `status ${type || ''}`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ---- Initialize ----

addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        addTodo();
    }
});

// Check for existing session on page load
(async function init() {
    const token = getAccessToken();
    const email = getStoredEmail();
    if (token && email) {
        await fetchCsrfToken();
        showApp(email);
    } else {
        showAuth();
    }
})();
