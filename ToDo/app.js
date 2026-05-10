const storageKey = "diary-todo-app-v1";

const weatherLabels = {
  "晴れ": "晴れ",
  "くもり": "くもり",
  "雨": "雨",
  "雪": "雪",
};

const priorityLabels = {
  high: "高",
  medium: "中",
  low: "低",
};

const state = {
  entries: [],
  todos: [],
  filter: "all",
  selectedMonth: "all",
  pendingPhoto: "",
  editingEntryId: "",
};

const today = new Date();
const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  month: "long",
  day: "numeric",
});
const weekdayFormatter = new Intl.DateTimeFormat("ja-JP", { weekday: "long" });

const elements = {
  todayWeekday: document.querySelector("#todayWeekday"),
  todayDate: document.querySelector("#todayDate"),
  diaryDate: document.querySelector("#diaryDate"),
  diaryForm: document.querySelector("#diaryForm"),
  diaryText: document.querySelector("#diaryText"),
  photoInput: document.querySelector("#photoInput"),
  photoDrop: document.querySelector(".photo-drop"),
  photoPreview: document.querySelector("#photoPreview"),
  removePhotoButton: document.querySelector("#removePhotoButton"),
  saveDiaryButton: document.querySelector("#saveDiaryButton"),
  cancelEditButton: document.querySelector("#cancelEditButton"),
  entriesList: document.querySelector("#entriesList"),
  entryCount: document.querySelector("#entryCount"),
  monthFilter: document.querySelector("#monthFilter"),
  clearEntriesButton: document.querySelector("#clearEntriesButton"),
  entryTemplate: document.querySelector("#entryTemplate"),
  todoForm: document.querySelector("#todoForm"),
  todoText: document.querySelector("#todoText"),
  prioritySelect: document.querySelector("#prioritySelect"),
  todoList: document.querySelector("#todoList"),
  todoTemplate: document.querySelector("#todoTemplate"),
  todoCount: document.querySelector("#todoCount"),
  filterButtons: document.querySelectorAll(".filter-button"),
};

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    state.entries = Array.isArray(parsed.entries) ? parsed.entries : [];
    state.todos = Array.isArray(parsed.todos) ? parsed.todos : [];
  } catch {
    localStorage.removeItem(storageKey);
  }
}

function saveState() {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      entries: state.entries,
      todos: state.todos,
    }),
  );
}

function setPhotoPreview(photo) {
  const image = elements.photoPreview.querySelector("img");
  if (!photo) {
    image.removeAttribute("src");
    elements.photoPreview.classList.add("is-hidden");
    return;
  }

  image.src = photo;
  elements.photoPreview.classList.remove("is-hidden");
}

function usePhotoFile(file) {
  if (!file || !file.type.startsWith("image/")) return;

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    state.pendingPhoto = reader.result;
    setPhotoPreview(state.pendingPhoto);
  });
  reader.readAsDataURL(file);
}

function setSelectedWeather(weather) {
  const weatherInput = document.querySelector(`input[name="weather"][value="${weather}"]`);
  if (weatherInput) weatherInput.checked = true;
}

function entryMonth(entry) {
  return entry.date ? entry.date.slice(0, 7) : "";
}

function formatMonthLabel(monthValue) {
  const [year, month] = monthValue.split("-");
  return `${year}年${Number(month)}月`;
}

function availableEntryMonths() {
  return [...new Set(state.entries.map(entryMonth).filter(Boolean))].sort().reverse();
}

function syncMonthFilter() {
  const months = availableEntryMonths();
  const currentMonthExists = state.selectedMonth === "all" || months.includes(state.selectedMonth);
  if (!currentMonthExists) state.selectedMonth = months[0] || "all";

  elements.monthFilter.innerHTML = '<option value="all">すべて</option>';
  months.forEach((monthValue) => {
    const option = document.createElement("option");
    option.value = monthValue;
    option.textContent = formatMonthLabel(monthValue);
    elements.monthFilter.append(option);
  });
  elements.monthFilter.value = state.selectedMonth;
}

function visibleEntries() {
  const entries = [...state.entries].sort((a, b) => b.createdAt - a.createdAt);
  if (state.selectedMonth === "all") return entries;
  return entries.filter((entry) => entryMonth(entry) === state.selectedMonth);
}

function setDiaryEditMode(entry) {
  state.editingEntryId = entry.id;
  state.pendingPhoto = entry.photo || "";
  elements.diaryDate.value = entry.date;
  elements.diaryText.value = entry.text || "";
  setSelectedWeather(entry.weather);
  setPhotoPreview(state.pendingPhoto);
  elements.photoInput.value = "";
  elements.saveDiaryButton.textContent = "日記を更新";
  elements.cancelEditButton.classList.remove("is-hidden");
  elements.diaryText.focus();
}

function clearDiaryEditMode() {
  state.editingEntryId = "";
  elements.saveDiaryButton.textContent = "日記を保存";
  elements.cancelEditButton.classList.add("is-hidden");
}

function renderEntries() {
  elements.entriesList.innerHTML = "";
  syncMonthFilter();
  const entries = visibleEntries();
  elements.entryCount.textContent =
    state.selectedMonth === "all"
      ? `${state.entries.length}件`
      : `${formatMonthLabel(state.selectedMonth)}・${entries.length}件`;

  if (state.entries.length === 0) {
    elements.entriesList.innerHTML = '<div class="empty-state">まだ日記がありません</div>';
    return;
  }

  if (entries.length === 0) {
    elements.entriesList.innerHTML = '<div class="empty-state">この月の日記はまだありません</div>';
    return;
  }

  entries.forEach((entry) => {
    const node = elements.entryTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector("strong").textContent = entry.date;
    node.querySelector(".entry-meta span").textContent = weatherLabels[entry.weather] || entry.weather;
    node.querySelector("p").textContent = entry.text || "短い一日メモ";

    const image = node.querySelector("img");
    if (entry.photo) {
      image.src = entry.photo;
    } else {
      image.remove();
    }

    node.querySelector(".edit-entry-button").addEventListener("click", () => {
      setDiaryEditMode(entry);
    });

    node.querySelector(".delete-entry-button").addEventListener("click", () => {
      state.entries = state.entries.filter((item) => item.id !== entry.id);
      if (state.editingEntryId === entry.id) {
        resetDiaryForm();
      }
      saveState();
      renderEntries();
    });

    elements.entriesList.append(node);
  });
}

function filteredTodos() {
  if (state.filter === "active") return state.todos.filter((todo) => !todo.done);
  if (state.filter === "done") return state.todos.filter((todo) => todo.done);
  return state.todos;
}

function renderTodos() {
  elements.todoList.innerHTML = "";
  const todos = filteredTodos();
  const activeCount = state.todos.filter((todo) => !todo.done).length;
  elements.todoCount.textContent = activeCount;

  if (todos.length === 0) {
    elements.todoList.innerHTML = '<li class="empty-state">ToDoは空です</li>';
    return;
  }

  todos.forEach((todo) => {
    const node = elements.todoTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.priority = todo.priority;
    node.classList.toggle("is-done", todo.done);
    node.querySelector(".todo-title").textContent = todo.text;
    node.querySelector(".priority-label").textContent = priorityLabels[todo.priority] || "中";

    const checkbox = node.querySelector("input");
    checkbox.checked = todo.done;
    checkbox.addEventListener("change", () => {
      todo.done = checkbox.checked;
      saveState();
      renderTodos();
    });

    node.querySelector("button").addEventListener("click", () => {
      state.todos = state.todos.filter((item) => item.id !== todo.id);
      saveState();
      renderTodos();
    });

    elements.todoList.append(node);
  });
}

function resetDiaryForm() {
  elements.diaryText.value = "";
  state.pendingPhoto = "";
  elements.photoInput.value = "";
  elements.diaryDate.value = toDateInputValue(today);
  setSelectedWeather("晴れ");
  setPhotoPreview("");
  clearDiaryEditMode();
}

elements.todayWeekday.textContent = weekdayFormatter.format(today);
elements.todayDate.textContent = dateFormatter.format(today);
elements.diaryDate.value = toDateInputValue(today);

loadState();
renderEntries();
renderTodos();

elements.photoInput.addEventListener("change", () => {
  usePhotoFile(elements.photoInput.files[0]);
});

["dragenter", "dragover"].forEach((eventName) => {
  elements.photoDrop.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.photoDrop.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  elements.photoDrop.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.photoDrop.classList.remove("is-dragging");
  });
});

elements.photoDrop.addEventListener("drop", (event) => {
  usePhotoFile(event.dataTransfer.files[0]);
});

document.addEventListener("paste", (event) => {
  if (!event.clipboardData) return;
  const imageItem = [...event.clipboardData.items].find((item) => item.type.startsWith("image/"));
  if (!imageItem) return;
  usePhotoFile(imageItem.getAsFile());
});

elements.removePhotoButton.addEventListener("click", () => {
  state.pendingPhoto = "";
  elements.photoInput.value = "";
  setPhotoPreview("");
});

elements.cancelEditButton.addEventListener("click", () => {
  resetDiaryForm();
});

elements.diaryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.diaryText.value.trim();
  const weather = new FormData(elements.diaryForm).get("weather");
  const entryDate = elements.diaryDate.value;

  if (!text && !state.pendingPhoto) {
    elements.diaryText.focus();
    return;
  }

  if (state.editingEntryId) {
    const entry = state.entries.find((item) => item.id === state.editingEntryId);
    if (entry) {
      entry.date = entryDate;
      entry.weather = weather;
      entry.text = text;
      entry.photo = state.pendingPhoto;
      entry.updatedAt = Date.now();
    }
  } else {
    state.entries.push({
      id: crypto.randomUUID(),
      date: entryDate,
      weather,
      text,
      photo: state.pendingPhoto,
      createdAt: Date.now(),
    });
  }

  state.selectedMonth = entryDate.slice(0, 7);
  saveState();
  resetDiaryForm();
  renderEntries();
});

elements.clearEntriesButton.addEventListener("click", () => {
  if (state.entries.length === 0) return;
  if (!confirm("保存した日記をすべて削除しますか？")) return;
  state.entries = [];
  state.selectedMonth = "all";
  saveState();
  renderEntries();
});

elements.monthFilter.addEventListener("change", () => {
  state.selectedMonth = elements.monthFilter.value;
  renderEntries();
});

elements.todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.todoText.value.trim();
  if (!text) {
    elements.todoText.focus();
    return;
  }

  state.todos.unshift({
    id: crypto.randomUUID(),
    text,
    priority: elements.prioritySelect.value,
    done: false,
    createdAt: Date.now(),
  });

  elements.todoText.value = "";
  elements.prioritySelect.value = "medium";
  saveState();
  renderTodos();
});

elements.todoText.addEventListener("click", () => {
  elements.todoText.focus();
});

elements.filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    elements.filterButtons.forEach((item) => {
      item.classList.toggle("is-active", item === button);
    });
    renderTodos();
  });
});
