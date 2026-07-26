const STORAGE = {
  users: 'focusListUsers',
  currentUser: 'focusListCurrentUser',
  tasks: 'focusListTasks'
};

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getCurrentUser() {
  return readStorage(STORAGE.currentUser, null);
}

function showMessage(element, message, type = '') {
  if (!element) return;
  element.textContent = message;
  element.className = `form-message ${type}`.trim();
}

function setupAuthRedirects(page) {
  if (getCurrentUser() && (page === 'login' || page === 'signup')) {
    window.location.href = 'dashboard.html';
  }
}

function setupLogin() {
  const form = document.querySelector('#loginForm');
  const message = document.querySelector('#loginMessage');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const users = readStorage(STORAGE.users, []);
    const user = users.find((item) => item.email === email && item.password === password);

    if (!user) {
      showMessage(message, 'Email or password is incorrect.');
      return;
    }

    saveStorage(STORAGE.currentUser, { name: user.name, email: user.email });
    window.location.href = 'dashboard.html';
  });
}

function setupSignup() {
  const form = document.querySelector('#signupForm');
  const message = document.querySelector('#signupMessage');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;
    const users = readStorage(STORAGE.users, []);

    if (name.length < 2) {
      showMessage(message, 'Please enter your name.');
      return;
    }
    if (password.length < 6) {
      showMessage(message, 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      showMessage(message, 'Passwords do not match.');
      return;
    }
    if (users.some((user) => user.email === email)) {
      showMessage(message, 'An account with this email already exists.');
      return;
    }

    users.push({ name, email, password });
    saveStorage(STORAGE.users, users);
    saveStorage(STORAGE.currentUser, { name, email });
    saveStorage(STORAGE.tasks, { ...readStorage(STORAGE.tasks, {}), [email]: [] });
    window.location.href = 'dashboard.html';
  });
}

function setupDashboard() {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    window.location.href = 'index.html';
    return;
  }

  const userName = document.querySelector('#userName');
  const todayDate = document.querySelector('#todayDate');
  const taskForm = document.querySelector('#taskForm');
  const taskInput = document.querySelector('#taskInput');
  const taskList = document.querySelector('#taskList');
  const emptyState = document.querySelector('#emptyState');
  const taskStore = readStorage(STORAGE.tasks, {});
  let tasks = taskStore[currentUser.email] || [];
  let activeFilter = 'all';

  userName.textContent = currentUser.name.split(' ')[0];
  todayDate.textContent = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());

  function persistTasks() {
    taskStore[currentUser.email] = tasks;
    saveStorage(STORAGE.tasks, taskStore);
  }

  function render() {
    const completed = tasks.filter((task) => task.completed).length;
    document.querySelector('#totalCount').textContent = tasks.length;
    document.querySelector('#completedCount').textContent = completed;
    document.querySelector('#remainingCount').textContent = tasks.length - completed;

    const visibleTasks = tasks.filter((task) => {
      if (activeFilter === 'active') return !task.completed;
      if (activeFilter === 'completed') return task.completed;
      return true;
    });

    taskList.innerHTML = visibleTasks.map((task) => `
      <article class="task-item">
        <button class="task-check ${task.completed ? 'checked' : ''}" data-action="toggle" data-id="${task.id}" aria-label="Mark task as ${task.completed ? 'active' : 'complete'}">${task.completed ? '✓' : ''}</button>
        <span class="task-title ${task.completed ? 'completed' : ''}">${escapeHtml(task.title)}</span>
        <button class="delete-task" data-action="delete" data-id="${task.id}" aria-label="Delete task">×</button>
      </article>
    `).join('');

    emptyState.hidden = visibleTasks.length > 0;
  }

  taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) return;
    tasks.unshift({ id: Date.now(), title, completed: false });
    persistTasks();
    taskInput.value = '';
    render();
    taskInput.focus();
  });

  taskList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const taskId = Number(button.dataset.id);
    if (button.dataset.action === 'toggle') {
      tasks = tasks.map((task) => task.id === taskId ? { ...task, completed: !task.completed } : task);
    } else {
      tasks = tasks.filter((task) => task.id !== taskId);
    }
    persistTasks();
    render();
  });

  document.querySelectorAll('.filter-tab').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelector('.filter-tab.active').classList.remove('active');
      button.classList.add('active');
      activeFilter = button.dataset.filter;
      render();
    });
  });

  document.querySelector('#logoutButton').addEventListener('click', () => {
    localStorage.removeItem(STORAGE.currentUser);
    window.location.href = 'index.html';
  });

  render();
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[character]));
}

const page = document.body.dataset.page;
setupAuthRedirects(page);
if (page === 'login') setupLogin();
if (page === 'signup') setupSignup();
if (page === 'dashboard') setupDashboard();
