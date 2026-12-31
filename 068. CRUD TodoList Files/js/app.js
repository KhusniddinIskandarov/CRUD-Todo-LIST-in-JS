"use strict";

const $ = (id) => document.getElementById(id);
const list = $("list-group-todo");
const dialog = $("modal");
const createForm = $("form-create");
const editForm = $("form-edit");
const storageKey = "list"; // Preserve the original project's saved tasks.
let view = "all";
let selectedDate = "";
let month = new Date();
month = new Date(month.getFullYear(), month.getMonth(), 1);
let editingId = null;
let undoTimer;
let undoAction = null;
let storageWarning = false;
let serial = 0;

function makeId() {
  return (
    globalThis.crypto?.randomUUID?.() || "task-" + Date.now() + "-" + ++serial
  );
}
function dateKey(d) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}
function loadTasks() {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) throw new Error("Invalid saved task list");
    return parsed
      .filter((item) => item && typeof item.text === "string")
      .map((item) => ({
        ...item,
        id: item.id || makeId(),
        completed: Boolean(item.completed),
        due: /^\d{4}-\d{2}-\d{2}$/.test(item.due || "") ? item.due : "",
        priority: ["high", "normal", "low"].includes(item.priority)
          ? item.priority
          : "normal",
      }));
  } catch (error) {
    storageWarning = true;
    return [];
  }
}
let tasks = loadTasks();
function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    storageWarning = false;
  } catch (error) {
    storageWarning = true;
  }
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}
function notify(message, undo) {
  clearTimeout(undoTimer);
  undoAction = undo || null;
  $("toast-text").textContent = message;
  $("undo").hidden = !undoAction;
  $("toast").hidden = false;
  undoTimer = setTimeout(() => {
    $("toast").hidden = true;
    undoAction = null;
  }, 6000);
}
$("undo").addEventListener("click", () => {
  if (undoAction) undoAction();
  undoAction = null;
  $("toast").hidden = true;
  clearTimeout(undoTimer);
});
function commit() {
  saveTasks();
  render();
  if (storageWarning)
    notify("Browser storage is unavailable. Changes may not be saved.");
}
function prettyDate(value) {
  const parts = value.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric" },
  );
}
function taskButton(name, label, handler, extra) {
  const b = el("button", "icon-button" + (extra ? " " + extra : ""));
  b.type = "button";
  b.setAttribute("aria-label", label);
  b.title = label;
  b.append(icon(name));
  b.addEventListener("click", handler);
  return b;
}
function openEdit(id) {
  const item = tasks.find((task) => task.id === id);
  if (!item) return;
  editingId = id;
  $("input-edit").value = item.text;
  $("edit-date").value = item.due;
  $("edit-priority").value = item.priority;
  $("message-edit").textContent = "";
  dialog.showModal();
  $("input-edit").focus();
}
function deleteTask(id) {
  const index = tasks.findIndex((item) => item.id === id);
  if (index < 0) return;
  const removed = tasks[index];
  tasks.splice(index, 1);
  commit();
  notify("Task deleted.", () => {
    if (!tasks.some((item) => item.id === removed.id))
      tasks.splice(Math.min(index, tasks.length), 0, removed);
    commit();
    notify("Task restored.");
  });
}
function taskRow(task) {
  const li = el("li", "task-row" + (task.completed ? " is-done" : ""));
  li.dataset.taskId = task.id;
  const check = el("input", "task-check");
  check.type = "checkbox";
  check.checked = task.completed;
  check.setAttribute("aria-label", "Complete task: " + task.text);
  check.addEventListener("change", () => {
    task.completed = check.checked;
    commit();
    const updated = Array.from(list.children).find(
      (row) => row.dataset.taskId === task.id,
    );
    if (updated) updated.querySelector(".task-check").focus();
  });
  const content = el("div", "task-content");
  content.append(el("div", "task-title", task.text));
  const meta = el("div", "task-meta");
  meta.append(
    el(
      "span",
      "tag " + task.priority,
      task.priority[0].toUpperCase() + task.priority.slice(1),
    ),
  );
  if (task.due) meta.append(el("span", "", "Due " + prettyDate(task.due)));
  else if (task.time) meta.append(el("span", "", task.time));
  content.append(meta);
  const actions = el("div", "task-actions");
  actions.append(
    taskButton("edit", "Edit " + task.text, () => openEdit(task.id)),
  );
  actions.append(
    taskButton(
      "trash",
      "Delete " + task.text,
      () => deleteTask(task.id),
      "delete-btn",
    ),
  );
  li.append(check, content, actions);
  return li;
}
function renderCalendar() {
  const year = month.getFullYear(),
    m = month.getMonth();
  $("month-label").textContent = month.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const holder = $("calendar-days");
  holder.replaceChildren();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) holder.append(el("span"));
  const days = new Date(year, m + 1, 0).getDate();
  const today = dateKey(new Date());
  for (let d = 1; d <= days; d++) {
    const key = dateKey(new Date(year, m, d));
    const b = el("button", "", String(d));
    b.type = "button";
    b.setAttribute(
      "aria-label",
      prettyDate(key) + (tasks.some((t) => t.due === key) ? ", has tasks" : ""),
    );
    b.setAttribute("aria-pressed", String(key === selectedDate));
    if (key === today) b.classList.add("today");
    if (key === selectedDate) b.classList.add("selected");
    if (tasks.some((t) => t.due === key)) b.classList.add("has-task");
    b.addEventListener("click", () => {
      selectedDate = selectedDate === key ? "" : key;
      view = "all";
      render();
    });
    holder.append(b);
  }
}
function render() {
  const done = tasks.filter((t) => t.completed).length;
  const active = tasks.length - done;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  $("nav-all").textContent = tasks.length;
  $("nav-active").textContent = active;
  $("nav-done").textContent = done;
  $("stat-total").textContent = tasks.length;
  $("stat-active").textContent = active;
  $("stat-done").textContent = done;
  $("progress-percent").textContent = percent + "%";
  $("progress-ring").style.setProperty("--progress", percent + "%");
  $("progress-ring").setAttribute("aria-label", percent + " percent completed");
  $("list-title").textContent = {
    all: "All tasks",
    active: "In progress",
    done: "Completed",
  }[view];
  document.querySelectorAll("[data-view]").forEach((b) => {
    const selected = b.dataset.view === view;
    b.classList.toggle("active", selected);
    if (b.closest("nav")) {
      if (selected) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    } else b.setAttribute("aria-pressed", String(selected));
  });
  const query = $("search").value.trim().toLowerCase();
  const visible = tasks.filter(
    (t) =>
      (view === "all" || (view === "done" ? t.completed : !t.completed)) &&
      (!selectedDate || t.due === selectedDate) &&
      (!query || t.text.toLowerCase().includes(query)),
  );
  list.replaceChildren(...visible.map(taskRow));
  $("visible-count").textContent =
    visible.length + (visible.length === 1 ? " task" : " tasks");
  $("empty").hidden = visible.length > 0;
  $("empty-title").textContent = tasks.length
    ? "No matching tasks"
    : "Your list is clear";
  $("empty-text").textContent = tasks.length
    ? "Try another filter or add a new task."
    : "Add your first task above to get started.";
  $("date-filter").hidden = !selectedDate;
  $("filter-date-label").textContent = selectedDate
    ? "Due on " + prettyDate(selectedDate)
    : "";
  renderCalendar();
}
document.querySelectorAll("[data-view]").forEach((button) =>
  button.addEventListener("click", () => {
    view = button.dataset.view;
    selectedDate = "";
    render();
  }),
);
$("search").addEventListener("input", render);
$("clear-date").addEventListener("click", () => {
  selectedDate = "";
  render();
});
$("prev-month").addEventListener("click", () => {
  month = new Date(month.getFullYear(), month.getMonth() - 1, 1);
  renderCalendar();
});
$("next-month").addEventListener("click", () => {
  month = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  renderCalendar();
});
createForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("input-create").value.trim();
  if (!text) {
    $("message-create").textContent = "Enter a task name.";
    return;
  }
  tasks.push({
    id: makeId(),
    text,
    completed: false,
    priority: "normal",
    due: "",
    time: new Date().toLocaleDateString(),
  });
  createForm.reset();
  $("message-create").textContent = "";
  view = "all";
  selectedDate = "";
  $("search").value = "";
  commit();
  $("input-create").focus();
});
editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("input-edit").value.trim();
  if (!text) {
    $("message-edit").textContent = "Enter a task name.";
    return;
  }
  const task = tasks.find((t) => t.id === editingId);
  if (!task) {
    dialog.close();
    return;
  }
  task.text = text;
  task.due = $("edit-date").value;
  task.priority = $("edit-priority").value;
  dialog.close();
  commit();
  if (!storageWarning) notify("Task updated.");
});
$("close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  editingId = null;
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  }
});
function updateClock() {
  const now = new Date();
  $("clock").textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  $("clock").dateTime = now.toISOString();
  $("full-day").textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
updateClock();
setInterval(updateClock, 1000);
render();
if (storageWarning)
  notify(
    "Saved tasks could not be read. Existing browser data has not been changed.",
  );
