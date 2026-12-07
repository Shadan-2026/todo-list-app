const STORAGE_KEY = 'todo_list_v1';

const defaultTasks = [
  { id: 1, text: 'Revise Graph Algorithms notes', priority: 'High', done: false },
  { id: 2, text: 'Push MechForge updates to GitHub', priority: 'Medium', done: true },
];

function safeLoad() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...defaultTasks];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...defaultTasks];
  } catch {
    return [...defaultTasks];
  }
}

function safeSave(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

let tasks = safeLoad();
let currentFilter = 'all';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const prioritySelect = document.getElementById('todo-priority');
const listEl = document.getElementById('todo-list');
const statsEl = document.getElementById('task-stats');

function setActiveFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === filter);
  });
}

function render() {
  listEl.innerHTML = '';

  const filtered = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.done;
    if (currentFilter === 'completed') return task.done;
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'todo-item';
    empty.style.justifyContent = 'center';
    empty.style.color = '#64748b';
    empty.textContent = 'No tasks in this view. Add a task above!';
    listEl.appendChild(empty);
  } else {
    filtered.forEach((task) => {
      const li = document.createElement('li');
      li.className = 'todo-item';

      const left = document.createElement('div');
      left.className = 'todo-left';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => toggleTask(task.id));

      const span = document.createElement('span');
      span.className = `todo-text ${task.done ? 'done' : ''}`;
      span.textContent = task.text;

      left.append(checkbox, span);

      const prio = document.createElement('span');
      prio.className = `priority ${task.priority}`;
      prio.textContent = task.priority;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => deleteTask(task.id));

      li.append(left, prio, delBtn);
      listEl.appendChild(li);
    });
  }

  const remaining = tasks.filter((t) => !t.done).length;
  statsEl.textContent = `${remaining} task${remaining === 1 ? '' : 's'} left`;
}

function toggleTask(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  safeSave(tasks);
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  safeSave(tasks);
  render();
}

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveFilter(btn.dataset.filter);
    render();
  });
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  tasks.unshift({
    id: Date.now(),
    text,
    priority: prioritySelect.value,
    done: false,
  });
  if (currentFilter === 'completed') {
    setActiveFilter('all');
  }
  safeSave(tasks);
  render();
  input.value = '';
  input.focus();
});

render();
