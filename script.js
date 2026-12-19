const STORAGE_KEY = 'todo_list_v1';
const THEME_KEY = 'todo_theme_v1';

const defaultTasks = [
  {
    id: 1,
    text: 'Revise Graph Algorithms notes',
    priority: 'High',
    category: 'Study',
    dueDate: '',
    pinned: false,
    done: false,
  },
  {
    id: 2,
    text: 'Push MechForge updates to GitHub',
    priority: 'Medium',
    category: 'Project',
    dueDate: '',
    pinned: false,
    done: true,
  },
];

let tasks = loadTasks();
let filter = 'all';
let searchText = '';
let sortBy = 'newest';
let editingTaskId = null;
let backupTasks = null;
let undoTimeout = null;

const themeBtn = document.getElementById('themeBtn');
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const priorityInput = document.getElementById('priorityInput');
const categoryInput = document.getElementById('categoryInput');
const dueInput = document.getElementById('dueInput');
const errorMsg = document.getElementById('errorMsg');

const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const taskList = document.getElementById('taskList');
const leftCount = document.getElementById('leftCount');
const markAllBtn = document.getElementById('markAllBtn');
const clearDoneBtn = document.getElementById('clearDoneBtn');

const progressText = document.getElementById('progressText');
const progressPct = document.getElementById('progressPct');
const progressFill = document.getElementById('progressFill');

const undoBar = document.getElementById('undoBar');
const undoText = document.getElementById('undoText');
const undoBtn = document.getElementById('undoBtn');

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [...defaultTasks];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [...defaultTasks];
    return parsed.map((item) => ({
      id: item.id || Date.now() + Math.random(),
      text: String(item.text || '').trim(),
      priority: item.priority || 'Medium',
      category: item.category || 'General',
      dueDate: item.dueDate || '',
      pinned: Boolean(item.pinned),
      done: Boolean(item.done),
    })).filter((item) => item.text !== '');
  } catch (err) {
    return [...defaultTasks];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function makeId() {
  return Date.now() + Math.floor(Math.random() * 10000);
}

function getTodayDate() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(dateStr) {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const currentYear = new Date().getFullYear();
  const opts = { month: 'short', day: 'numeric' };
  if (dateObj.getFullYear() !== currentYear) opts.year = 'numeric';
  return dateObj.toLocaleDateString('en-US', opts);
}

function setTheme(dark) {
  document.body.classList.toggle('dark', dark);
  themeBtn.textContent = dark ? 'Light mode' : 'Dark mode';
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
}

setTheme(localStorage.getItem(THEME_KEY) === 'dark');

themeBtn.addEventListener('click', () => {
  setTheme(!document.body.classList.contains('dark'));
});

function showError(msg) {
  if (!msg) {
    errorMsg.textContent = '';
    errorMsg.classList.add('hidden');
    return;
  }
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function showUndo(message, previousList) {
  backupTasks = previousList;
  undoText.textContent = message;
  undoBar.classList.remove('hidden');

  if (undoTimeout) clearTimeout(undoTimeout);
  undoTimeout = setTimeout(() => {
    undoBar.classList.add('hidden');
    backupTasks = null;
  }, 5000);
}

undoBtn.addEventListener('click', () => {
  if (!backupTasks) return;
  tasks = backupTasks;
  backupTasks = null;
  undoBar.classList.add('hidden');
  clearTimeout(undoTimeout);
  saveTasks();
  render();
});

function setFilter(nextFilter) {
  filter = nextFilter;
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === nextFilter);
  });
}

function getVisibleTasks() {
  const query = searchText.trim().toLowerCase();
  const priorityOrder = { High: 1, Medium: 2, Low: 3 };

  const list = tasks.filter((task) => {
    if (filter === 'active' && task.done) return false;
    if (filter === 'completed' && !task.done) return false;
    if (query) {
      const textMatch = task.text.toLowerCase().includes(query);
      const catMatch = task.category.toLowerCase().includes(query);
      if (!textMatch && !catMatch) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (sortBy === 'priority') {
      return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
    }
    if (sortBy === 'due') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    return 0;
  });

  return list;
}

function startEdit(id) {
  editingTaskId = id;
  render();
  const field = taskList.querySelector('.edit-text');
  if (field) field.focus();
}

function saveEdit(id, newText, newPriority, newCategory, newDueDate, inputEl) {
  const cleanText = newText.trim();
  if (!cleanText) {
    if (inputEl) {
      inputEl.classList.add('invalid');
      inputEl.placeholder = 'Task cannot be empty';
      inputEl.focus();
    }
    return;
  }
  showError('');
  tasks = tasks.map((t) =>
    t.id === id
      ? {
          ...t,
          text: cleanText,
          priority: newPriority,
          category: newCategory,
          dueDate: newDueDate,
        }
      : t
  );
  editingTaskId = null;
  saveTasks();
  render();
}

function render() {
  taskList.innerHTML = '';
  const visible = getVisibleTasks();
  const today = getTodayDate();

  if (visible.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    const msg = document.createElement('span');
    if (searchText.trim()) {
      msg.textContent = `No tasks match "${searchText.trim()}".`;
    } else if (filter !== 'all') {
      msg.textContent = `No ${filter} tasks right now.`;
    } else {
      msg.textContent = 'Nothing here yet. Add a task above.';
    }
    empty.appendChild(msg);

    if (searchText.trim() || filter !== 'all') {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.textContent = 'Show all tasks';
      resetBtn.addEventListener('click', () => {
        searchText = '';
        searchInput.value = '';
        setFilter('all');
        render();
      });
      empty.appendChild(resetBtn);
    }

    taskList.appendChild(empty);
  } else {
    visible.forEach((task) => {
      const li = document.createElement('li');
      li.className = `task-item${task.pinned ? ' pinned' : ''}`;

      if (editingTaskId === task.id) {
        const row = document.createElement('div');
        row.className = 'edit-row';

        const editText = document.createElement('input');
        editText.type = 'text';
        editText.className = 'edit-text';
        editText.value = task.text;
        editText.maxLength = 180;

        const editPriority = document.createElement('select');
        editPriority.className = 'edit-select';
        ['High', 'Medium', 'Low'].forEach((p) => {
          const opt = document.createElement('option');
          opt.value = p;
          opt.textContent = p;
          if (task.priority === p) opt.selected = true;
          editPriority.appendChild(opt);
        });

        const editCategory = document.createElement('select');
        editCategory.className = 'edit-select';
        ['Study', 'Project', 'Personal', 'General'].forEach((c) => {
          const opt = document.createElement('option');
          opt.value = c;
          opt.textContent = c;
          if (task.category === c) opt.selected = true;
          editCategory.appendChild(opt);
        });

        const editDate = document.createElement('input');
        editDate.type = 'date';
        editDate.className = 'edit-date';
        editDate.value = task.dueDate || '';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'save-btn';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', () => {
          saveEdit(task.id, editText.value, editPriority.value, editCategory.value, editDate.value, editText);
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'cancel-btn';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => {
          editingTaskId = null;
          render();
        });

        editText.addEventListener('input', () => {
          editText.classList.remove('invalid');
        });

        editText.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveEdit(task.id, editText.value, editPriority.value, editCategory.value, editDate.value, editText);
          } else if (e.key === 'Escape') {
            editingTaskId = null;
            render();
          }
        });

        row.append(editText, editPriority, editCategory, editDate, saveBtn, cancelBtn);
        li.appendChild(row);
        taskList.appendChild(li);
        return;
      }

      const left = document.createElement('div');
      left.className = 'task-left';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => toggleDone(task.id));

      const body = document.createElement('div');
      body.className = 'task-body';

      const title = document.createElement('span');
      title.className = `task-title${task.done ? ' done' : ''}`;
      title.textContent = task.text;
      title.title = 'Double-click to edit';
      title.addEventListener('dblclick', () => startEdit(task.id));

      const tags = document.createElement('div');
      tags.className = 'task-tags';

      const prioTag = document.createElement('span');
      prioTag.className = `tag ${task.priority}`;
      prioTag.textContent = task.priority;
      tags.appendChild(prioTag);

      const catTag = document.createElement('span');
      catTag.className = 'tag';
      catTag.textContent = task.category;
      tags.appendChild(catTag);

      if (task.dueDate) {
        const dueTag = document.createElement('span');
        const readable = formatDate(task.dueDate);
        if (task.dueDate === today) {
          dueTag.className = 'tag due-today';
          dueTag.textContent = 'Due today';
        } else if (task.dueDate < today && !task.done) {
          dueTag.className = 'tag overdue';
          dueTag.textContent = `Overdue (${readable})`;
        } else {
          dueTag.className = 'tag';
          dueTag.textContent = `Due ${readable}`;
        }
        tags.appendChild(dueTag);
      }

      body.append(title, tags);
      left.append(checkbox, body);

      const buttons = document.createElement('div');
      buttons.className = 'task-buttons';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `pin-btn${task.pinned ? ' active' : ''}`;
      pinBtn.textContent = task.pinned ? 'Pinned' : 'Pin';
      pinBtn.addEventListener('click', () => togglePin(task.id));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'edit-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => startEdit(task.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => removeTask(task.id));

      buttons.append(pinBtn, editBtn, delBtn);
      li.append(left, buttons);
      taskList.appendChild(li);
    });
  }

  const total = tasks.length;
  const remaining = tasks.filter((t) => !t.done).length;
  const doneCount = total - remaining;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  leftCount.textContent = `${remaining} left`;
  progressText.textContent = `${doneCount} / ${total} done`;
  progressPct.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;

  markAllBtn.classList.toggle('hidden', total === 0);
  markAllBtn.textContent = remaining === 0 ? 'Unmark all' : 'Mark all done';
  clearDoneBtn.classList.toggle('hidden', doneCount === 0);
}

function toggleDone(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  saveTasks();
  render();
}

function togglePin(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t));
  saveTasks();
  render();
}

function removeTask(id) {
  const prev = [...tasks];
  if (editingTaskId === id) editingTaskId = null;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
  showUndo('Task removed', prev);
}

markAllBtn.addEventListener('click', () => {
  const shouldComplete = tasks.some((t) => !t.done);
  tasks = tasks.map((t) => ({ ...t, done: shouldComplete }));
  saveTasks();
  render();
});

clearDoneBtn.addEventListener('click', () => {
  const prev = [...tasks];
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  render();
  showUndo('Completed tasks cleared', prev);
});

searchInput.addEventListener('input', (e) => {
  searchText = e.target.value;
  render();
});

sortSelect.addEventListener('change', (e) => {
  sortBy = e.target.value;
  render();
});

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setFilter(btn.dataset.filter);
    render();
  });
});

taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    showError('Please enter a task first.');
    taskInput.focus();
    return;
  }

  showError('');
  tasks.unshift({
    id: makeId(),
    text,
    priority: priorityInput.value,
    category: categoryInput.value,
    dueDate: dueInput.value || '',
    pinned: false,
    done: false,
  });

  if (filter === 'completed') {
    setFilter('all');
  }

  saveTasks();
  render();
  taskInput.value = '';
  dueInput.value = '';
  taskInput.focus();
});

taskInput.addEventListener('input', () => {
  if (!errorMsg.classList.contains('hidden')) {
    showError('');
  }
});

render();
