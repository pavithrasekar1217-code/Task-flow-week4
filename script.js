const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const prioritySelect = document.querySelector("#task-priority");
const board = document.querySelector("#board");
const message = document.querySelector("#message");
const searchInput = document.querySelector("#search-input");
const importBtn = document.querySelector("#import-btn");

const STORAGE_KEY = "taskflow_tasks";
const statuses = ["todo", "doing", "done"];
const priorities = ["low", "medium", "high"];

let draggedId = null;

// Load saved tasks
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return [
        {
          id: 1,
          title: "Design Homepage",
          priority: "high",
          status: "todo"
        },
        {
          id: 2,
          title: "Create Login Page",
          priority: "medium",
          status: "doing"
        },
        {
          id: 3,
          title: "Project Setup",
          priority: "low",
          status: "done"
        }
      ];
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed)
      ? parsed.filter(task =>
          task &&
          Number.isSafeInteger(task.id) &&
          typeof task.title === "string" &&
          priorities.includes(task.priority) &&
          statuses.includes(task.status)
        )
      : [];

  } catch {
    return [];
  }
}

let tasks = loadTasks();

// Save tasks
function saveTasks() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(tasks)
    );
    return true;
  } catch {
    message.textContent =
      "Unable to save tasks in browser storage.";
    return false;
  }
}

function getNextId() {
  return tasks.reduce(
    (max, task) => Math.max(max, task.id),
    0
  ) + 1;
}

function getStatusName(status) {
  if (status === "todo") return "To Do";
  if (status === "doing") return "In Progress";
  return "Done";
}

function createActionButton(label, action, className) {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = label;
  button.dataset.action = action;
  button.className = className;

  return button;
}

// Render task cards
function renderBoard() {
  const query = searchInput.value.trim().toLowerCase();

  board.querySelectorAll(".column").forEach(column => {
    column.querySelector(".task-list").replaceChildren();
    column.querySelector(".task-count").textContent = "0";
  });

  const visibleTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(query)
  );

  visibleTasks.forEach(task => {
    const column = board.querySelector(
      `.column[data-status="${task.status}"]`
    );

    if (!column) return;

    const card = document.createElement("article");
    card.className = "task-card";
    card.dataset.id = task.id;

    // Enable drag and drop
    card.draggable = true;

    const title = document.createElement("h3");
    title.textContent = task.title;

    const priority = document.createElement("span");
    priority.className =
      `priority priority-${task.priority}`;

    priority.textContent =
      task.priority.charAt(0).toUpperCase() +
      task.priority.slice(1);

    const status = document.createElement("p");
    status.textContent =
      "Task in " + getStatusName(task.status);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const index = statuses.indexOf(task.status);

    // Keyboard and mobile move buttons
    if (index > 0) {
      actions.appendChild(
        createActionButton(
          "← Move left",
          "move-left",
          "move-btn"
        )
      );
    }

    if (index < statuses.length - 1) {
      actions.appendChild(
        createActionButton(
          "Move right →",
          "move-right",
          "move-btn"
        )
      );
    }

    actions.appendChild(
      createActionButton(
        "Delete",
        "delete",
        "delete-btn"
      )
    );

    card.append(title, priority, status, actions);

    column.querySelector(".task-list").appendChild(card);
  });

  board.querySelectorAll(".column").forEach(column => {
    const count =
      column.querySelectorAll(".task-card").length;

    column.querySelector(".task-count").textContent =
      count;
  });
}

// Move and save a task
function moveTask(id, newStatus) {
  const task = tasks.find(item => item.id === id);

  if (!task || !statuses.includes(newStatus)) return;

  if (task.status === newStatus) return;

  task.status = newStatus;

  if (saveTasks()) {
    message.textContent =
      `Task moved to ${getStatusName(newStatus)}.`;
  }

  renderBoard();
}

// Add task
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = taskInput.value.trim();

  if (!title) {
    message.textContent = "Please enter a task title.";
    taskInput.focus();
    return;
  }

  tasks.push({
    id: getNextId(),
    title,
    priority: prioritySelect.value,
    status: "todo"
  });

  taskForm.reset();

  if (saveTasks()) {
    message.textContent = "Task added and saved.";
  }

  renderBoard();
  taskInput.focus();
});

// Move and delete buttons
board.addEventListener("click", event => {
  const button = event.target.closest(
    "button[data-action]"
  );

  if (!button) return;

  const card = button.closest(".task-card");
  if (!card) return;

  const id = Number(card.dataset.id);
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  const action = button.dataset.action;

  if (action === "delete") {
    const confirmed = window.confirm(
      `Delete "${task.title}"?`
    );

    if (!confirmed) return;

    tasks = tasks.filter(item => item.id !== id);

    if (saveTasks()) {
      message.textContent = "Task deleted.";
    }

    renderBoard();
    searchInput.focus();
    return;
  }

  const index = statuses.indexOf(task.status);

  if (action === "move-left" && index > 0) {
    moveTask(id, statuses[index - 1]);

  } else if (
    action === "move-right" &&
    index < statuses.length - 1
  ) {
    moveTask(id, statuses[index + 1]);

  } else {
    return;
  }

  // Keep keyboard focus on the moved card
  const movedCard = board.querySelector(
    `.task-card[data-id="${id}"]`
  );

  if (movedCard) {
    const nextButton =
      movedCard.querySelector(
        `button[data-action="${action}"]`
      ) || movedCard.querySelector("button");

    if (nextButton) nextButton.focus();
  }
});

// Drag start
board.addEventListener("dragstart", event => {
  const card = event.target.closest(".task-card");

  if (!card) return;

  draggedId = Number(card.dataset.id);

  event.dataTransfer.setData(
    "text/plain",
    String(draggedId)
  );

  event.dataTransfer.effectAllowed = "move";
  card.classList.add("dragging");
});

// Remove column highlights
function clearHighlights() {
  board.querySelectorAll(".column").forEach(column => {
    column.classList.remove("drag-over");
  });
}

// Allow dropping and highlight target column
board.addEventListener("dragover", event => {
  const column = event.target.closest(".column");

  if (!column || draggedId === null) return;

  event.preventDefault();
  event.dataTransfer.dropEffect = "move";

  clearHighlights();
  column.classList.add("drag-over");
});

// Remove highlight when leaving column
board.addEventListener("dragleave", event => {
  const column = event.target.closest(".column");

  if (!column) return;

  if (!column.contains(event.relatedTarget)) {
    column.classList.remove("drag-over");
  }
});

// Drop task into another column
board.addEventListener("drop", event => {
  const column = event.target.closest(".column");

  if (!column || draggedId === null) return;

  event.preventDefault();

  const id = Number(
    event.dataTransfer.getData("text/plain")
  );

  const status = column.dataset.status;

  if (id === draggedId) {
    moveTask(id, status);
  }

  draggedId = null;
  clearHighlights();
});

// Clean up after dragging
board.addEventListener("dragend", () => {
  draggedId = null;
  clearHighlights();

  board.querySelectorAll(".dragging").forEach(card => {
    card.classList.remove("dragging");
  });
});

// Live search
searchInput.addEventListener("input", renderBoard);

// Import sample tasks
async function importTasks() {
  importBtn.disabled = true;
  message.textContent = "Importing...";

  try {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/todos?_limit=5"
    );

    if (!response.ok) {
      throw new Error("Import failed");
    }

    const data = await response.json();

    if (
      !Array.isArray(data) ||
      !data.every(item =>
        item && typeof item.title === "string"
      )
    ) {
      throw new Error("Invalid data");
    }

    const firstId = getNextId();

    const importedTasks = data.map((item, index) => ({
      id: firstId + index,
      title: item.title,
      priority: "medium",
      status: item.completed ? "done" : "todo"
    }));

    tasks.push(...importedTasks);

    if (saveTasks()) {
      message.textContent =
        `${importedTasks.length} tasks imported and saved.`;
    }

    renderBoard();

  } catch {
    message.textContent =
      "Import failed. Check your internet and try again.";

  } finally {
    importBtn.disabled = false;
  }
}

importBtn.addEventListener("click", importTasks);

// Start application
renderBoard();