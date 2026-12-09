(() => {
  "use strict";

  const TASKS_STORAGE_KEY = "todo.tasks.v1";
  const THEME_STORAGE_KEY = "todo.theme.v1";
  const FILTER_STORAGE_KEY = "todo.filter.v1";
  const MAX_TASK_LENGTH = 120;
  const VALID_FILTERS = ["all", "active", "completed"];

  const form = document.querySelector("#add-form");
  const taskInput = document.querySelector("#task-input");
  const formMessage = document.querySelector("#form-message");
  const taskList = document.querySelector("#task-list");
  const taskCount = document.querySelector("#task-count");
  const emptyState = document.querySelector("#empty-state");
  const filters = document.querySelector("#filters");
  const clearCompletedButton = document.querySelector("#clear-completed");
  const themeToggle = document.querySelector("#theme-toggle");
  const themeIcon = themeToggle.querySelector(".theme-icon");
  const themeLabel = themeToggle.querySelector(".theme-label");
  const storageMessage = document.querySelector("#storage-message");

  // This array is the single source of truth; the page is rebuilt from it.
  let tasks = loadTasks();
  let activeFilter = loadFilter();
  let currentTheme = loadTheme();

  applyTheme(currentTheme);
  render();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask();
  });

  // Enter submits the form naturally; this listener clears old feedback as the user types.
  taskInput.addEventListener("input", () => {
    showFormMessage("");
  });

  // One delegated list click listener keeps dynamically-created task controls working.
  taskList.addEventListener("click", handleTaskListClick);
  taskList.addEventListener("dblclick", handleTaskListDoubleClick);
  taskList.addEventListener("keydown", handleTaskListKeydown);

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button || !filters.contains(button)) return;

    activeFilter = button.dataset.filter;
    savePreference(FILTER_STORAGE_KEY, activeFilter);
    render();
  });

  clearCompletedButton.addEventListener("click", clearCompleted);
  themeToggle.addEventListener("click", toggleTheme);

  function addTask() {
    const text = taskInput.value.trim();

    if (!text) {
      showFormMessage("Type a task before adding it.");
      taskInput.focus();
      return;
    }

    if (text.length > MAX_TASK_LENGTH) {
      showFormMessage(`Tasks can be up to ${MAX_TASK_LENGTH} characters.`);
      taskInput.focus();
      return;
    }

    // Update state first, then persist it, then draw the current state.
    tasks.push({
      id: createTaskId(),
      text,
      completed: false,
      createdAt: Date.now()
    });
    saveTasks();
    render();

    taskInput.value = "";
    showFormMessage("");
    taskInput.focus();
  }

  function toggleTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    task.completed = !task.completed;
    saveTasks();
    render();
  }

  function deleteTask(id) {
    const removedItem = Array.from(taskList.children).find((item) => item.dataset.id === id);
    const nextTasks = tasks.filter((task) => task.id !== id);
    if (nextTasks.length === tasks.length) return;

    tasks = nextTasks;
    saveTasks();
    render(removedItem ? [removedItem] : []);
  }

  function editTask(id, newText) {
    const text = newText.trim();

    if (!text) {
      showFormMessage("A task can't be empty. Keep editing or press Escape to cancel.");
      return false;
    }

    if (text.length > MAX_TASK_LENGTH) {
      showFormMessage(`Tasks can be up to ${MAX_TASK_LENGTH} characters.`);
      return false;
    }

    const task = tasks.find((item) => item.id === id);
    if (!task) return false;

    task.text = text;
    saveTasks();
    render();
    showFormMessage("");
    return true;
  }

  function clearCompleted() {
    const removedItems = Array.from(taskList.children).filter((item) => {
      const task = tasks.find((currentTask) => currentTask.id === item.dataset.id);
      return task && task.completed;
    });
    const remainingTasks = tasks.filter((task) => !task.completed);
    if (remainingTasks.length === tasks.length) return;

    tasks = remainingTasks;
    saveTasks();
    render(removedItems);
  }

  function saveTasks() {
    // JSON makes the task objects portable between JavaScript and browser storage.
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
      storageMessage.textContent = "";
    } catch {
      storageMessage.textContent = "Your browser couldn't save this change. Check its storage settings.";
    }
  }

  function loadTasks() {
    // Corrupt, missing, or inaccessible storage must never prevent the app from opening.
    try {
      const savedValue = localStorage.getItem(TASKS_STORAGE_KEY);
      if (!savedValue) return [];

      const parsedTasks = JSON.parse(savedValue);
      if (!Array.isArray(parsedTasks)) return [];

      return parsedTasks.filter((task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.text === "string" &&
        task.text.trim().length > 0 &&
        task.text.length <= MAX_TASK_LENGTH &&
        typeof task.completed === "boolean" &&
        Number.isFinite(task.createdAt)
      );
    } catch {
      return [];
    }
  }

  function render(removedItems = []) {
    // Rendering from state prevents the visible list and saved data from drifting apart.
    taskList.replaceChildren();

    const visibleTasks = tasks.filter((task) => {
      if (activeFilter === "active") return !task.completed;
      if (activeFilter === "completed") return task.completed;
      return true;
    });

    const renderedItems = visibleTasks.map((task) => {
      const item = document.createElement("li");
      item.className = "task-item";
      item.dataset.id = task.id;
      if (task.completed) item.classList.add("is-completed");

      const checkbox = document.createElement("input");
      checkbox.className = "task-checkbox";
      checkbox.type = "checkbox";
      checkbox.checked = task.completed;
      checkbox.dataset.action = "toggle";
      checkbox.setAttribute("aria-label", `Mark "${task.text}" ${task.completed ? "active" : "completed"}`);

      const text = document.createElement("span");
      text.className = "task-text";
      text.textContent = task.text;
      text.tabIndex = 0;
      text.setAttribute("role", "button");
      text.setAttribute("aria-label", `Edit task: ${task.text}`);

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-button";
      deleteButton.type = "button";
      deleteButton.dataset.action = "delete";
      deleteButton.setAttribute("aria-label", `Delete task: ${task.text}`);
      deleteButton.textContent = "×";

      item.append(checkbox, text, deleteButton);
      return item;
    });
    taskList.replaceChildren(...renderedItems);

    // Keep deleted rows briefly so their exit animation can finish after state is saved.
    removedItems.forEach((item) => {
      item.classList.add("is-removing");
      item.setAttribute("aria-hidden", "true");
      item.addEventListener("animationend", () => item.remove(), { once: true });
      taskList.append(item);
    });

    const remainingCount = tasks.filter((task) => !task.completed).length;
    taskCount.textContent = `${remainingCount} ${remainingCount === 1 ? "item" : "items"} left`;
    emptyState.hidden = visibleTasks.length > 0;

    const hasTasks = tasks.length > 0;
    if (hasTasks && visibleTasks.length === 0) {
      emptyState.querySelector(".empty-title").textContent =
        activeFilter === "active" ? "No active tasks." : "No completed tasks yet.";
      emptyState.querySelector(".empty-hint").textContent =
        activeFilter === "active" ? "You’re all caught up." : "Completed tasks will show up here.";
    } else {
      emptyState.querySelector(".empty-title").textContent = "No tasks yet. Add your first one!";
      emptyState.querySelector(".empty-hint").textContent = "A small step is still a step.";
    }

    clearCompletedButton.disabled = !tasks.some((task) => task.completed);
    filters.querySelectorAll("[data-filter]").forEach((button) => {
      const isActive = button.dataset.filter === activeFilter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  function handleTaskListClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const item = target.closest(".task-item");
    if (!item) return;

    if (target.closest('[data-action="toggle"]')) {
      // The state drives the checkbox, so cancel its browser-side toggle before re-rendering.
      event.preventDefault();
      toggleTask(item.dataset.id);
      return;
    }

    if (target.closest('[data-action="delete"]')) {
      deleteTask(item.dataset.id);
    }
  }

  function handleTaskListDoubleClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const taskText = target.closest(".task-text");
    if (taskText) startEditing(taskText);
  }

  function handleTaskListKeydown(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target.classList.contains("task-edit-input")) {
      if (event.key === "Enter") {
        event.preventDefault();
        const item = target.closest(".task-item");
        if (item) editTask(item.dataset.id, target.value);
      } else if (event.key === "Escape") {
        event.preventDefault();
        render();
      }
      return;
    }

    if (
      target.classList.contains("task-text") &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      startEditing(target);
    }
  }

  function startEditing(taskText) {
    const item = taskText.closest(".task-item");
    if (!item || item.querySelector(".task-edit-input")) return;

    const input = document.createElement("input");
    input.className = "task-edit-input";
    input.type = "text";
    input.maxLength = MAX_TASK_LENGTH;
    input.value = taskText.textContent;
    input.setAttribute("aria-label", "Edit task");
    taskText.replaceWith(input);
    input.focus();
    input.select();
  }

  function showFormMessage(message) {
    formMessage.textContent = message;
  }

  function createTaskId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function loadFilter() {
    try {
      const savedFilter = localStorage.getItem(FILTER_STORAGE_KEY);
      return VALID_FILTERS.includes(savedFilter) ? savedFilter : "all";
    } catch {
      return "all";
    }
  }

  function loadTheme() {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
    } catch {
      // If storage is unavailable, the system preference still provides a useful default.
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function toggleTheme() {
    currentTheme = currentTheme === "light" ? "dark" : "light";
    applyTheme(currentTheme);
    savePreference(THEME_STORAGE_KEY, currentTheme);
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === "dark";
    themeIcon.textContent = isDark ? "☀" : "☾";
    themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
    themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
    document.querySelector('meta[name="theme-color"]').content = isDark ? "#111b1b" : "#f3f7f6";
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      storageMessage.textContent = "Your browser couldn't save this preference.";
    }
  }
})();
