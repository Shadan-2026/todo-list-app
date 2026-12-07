const STORAGE_KEY = 'todo_list_v1';

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || [
  { id: 1, text: 'Revise Graph Algorithms notes', priority: 'High', done: false },
  { id: 2, text: 'Push MechForge updates to GitHub', priority: 'Medium', done: true },
];
let currentFilter = 'all';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const prioritySelect = document.getElementById('todo-priority');
const listEl = document.getElementById('todo-list');
const statsEl = document.getElementById('task-stats');

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  listEl.innerHTML = '';

  const filtered = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.done;
    if (currentFilter === 'completed') return task.done;
    return true;
  });

  filtered.forEach((task) => {
    const li = document.createElement('li');
    li.className = 'todo-item';

    const left = document.createElement('div');
    left.className = 'todo-left';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => window.toggleTask(task.id));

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
    delBtn.addEventListener('click', () => window.deleteTask(task.id));

    li.append(left, prio, delBtn);
    listEl.appendChild(li);
  });

  const remaining = tasks.filter((t) => !t.done).length;
  statsEl.textContent = `${remaining} task${remaining === 1 ? '' : 's'} left`;
}

window.toggleTask = function (id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  save();
  render();
};

window.deleteTask = function (id) {
  tasks = tasks.filter((t) => t.id !== id);
  save();
  render();
};

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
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
  save();
  render();
  input.value = '';
});

render();
