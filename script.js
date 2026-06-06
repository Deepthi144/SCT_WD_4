/* Quiet Tasks — vanilla JS */
(() => {
  const STORAGE_KEY = "quiet-tasks-v1";
  const THEME_KEY = "quiet-tasks-theme";

  /** @type {Array<{id:string,title:string,date:string,time:string,priority:string,done:boolean,createdAt:number,completedAt?:number}>} */
  let tasks = [];

  // ---- Elements
  const $ = (id) => document.getElementById(id);
  const titleInput = $("taskTitle");
  const dateInput = $("taskDate");
  const timeInput = $("taskTime");
  const priorityInput = $("taskPriority");
  const addBtn = $("addTaskBtn");
  const list = $("taskList");
  const completedList = $("completedList");
  const completedSection = $("completedSection");
  const completedLabel = $("completedLabel");
  const pendingLabel = $("pendingLabel");
  const emptyState = $("emptyState");
  const statTotal = $("statTotal");
  const statPending = $("statPending");
  const statCompleted = $("statCompleted");
  const statPercent = $("statPercent");
  const ringFg = $("ringFg");
  const ringValue = $("ringValue");
  const timeline = $("timeline");
  const timelineEmpty = $("timelineEmpty");
  const todayDate = $("todayDate");
  const themeToggle = $("themeToggle");

  // ---- Init
  function init() {
    loadTheme();
    loadTasks();
    renderDate();
    setDefaultDateTime();
    render();

    addBtn.addEventListener("click", addTask);
    [titleInput, dateInput, timeInput, priorityInput].forEach(el =>
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") addTask(); })
    );
    themeToggle.addEventListener("click", toggleTheme);
  }

  // ---- Theme
  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    themeToggle.querySelector(".theme-icon").textContent = saved === "dark" ? "☀" : "☾";
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur);
    themeToggle.querySelector(".theme-icon").textContent = cur === "dark" ? "☀" : "☾";
    localStorage.setItem(THEME_KEY, cur);
  }

  // ---- Date
  function renderDate() {
    const d = new Date();
    todayDate.textContent = d.toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    });
  }
  function setDefaultDateTime() {
    const d = new Date();
    dateInput.value = d.toISOString().slice(0,10);
    timeInput.value = d.toTimeString().slice(0,5);
  }

  // ---- Storage
  function loadTasks() {
    try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { tasks = []; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

  // ---- Actions
  function addTask() {
    const title = titleInput.value.trim();
    if (!title) {
      titleInput.focus();
      titleInput.style.borderColor = "var(--pri-high)";
      setTimeout(() => titleInput.style.borderColor = "", 800);
      return;
    }
    tasks.unshift({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      title,
      date: dateInput.value,
      time: timeInput.value,
      priority: priorityInput.value,
      done: false,
      createdAt: Date.now()
    });
    titleInput.value = "";
    save();
    render();
    titleInput.focus();
  }

  function toggleDone(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? Date.now() : undefined;
    save();
    animateRemove(id, render);
  }

  function deleteTask(id) {
    animateRemove(id, () => {
      tasks = tasks.filter(x => x.id !== id);
      save(); render();
    });
  }

  function editTask(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    const newTitle = prompt("Edit task", t.title);
    if (newTitle === null) return;
    const v = newTitle.trim();
    if (!v) return;
    t.title = v;
    save(); render();
  }

  function animateRemove(id, cb) {
    const el = document.querySelector(`[data-id="${id}"]`);
    if (!el) { cb(); return; }
    el.classList.add("removing");
    setTimeout(cb, 320);
  }

  // ---- Render
  function render() {
    const pending = tasks.filter(t => !t.done);
    const done = tasks.filter(t => t.done);

    // Pending
    list.innerHTML = "";
    pending.forEach(t => list.appendChild(taskCard(t)));
    emptyState.style.display = pending.length ? "none" : "block";
    pendingLabel.textContent = `${pending.length} pending`;

    // Completed
    completedList.innerHTML = "";
    done.forEach(t => completedList.appendChild(taskCard(t)));
    completedSection.hidden = done.length === 0;
    completedLabel.textContent = `${done.length} done`;

    // Stats
    const total = tasks.length;
    const pct = total ? Math.round((done.length / total) * 100) : 0;
    statTotal.textContent = total;
    statPending.textContent = pending.length;
    statCompleted.textContent = done.length;
    statPercent.textContent = pct;

    // Ring (circumference = 2πr where r=52 → ~326.7)
    const C = 2 * Math.PI * 52;
    ringFg.style.strokeDashoffset = String(C - (pct / 100) * C);
    ringValue.textContent = `${pct}%`;

    // Timeline
    const recent = [...done].sort((a,b) => (b.completedAt||0)-(a.completedAt||0)).slice(0, 6);
    timeline.innerHTML = "";
    recent.forEach(t => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span class="timeline-dot"></span>
        <span class="timeline-text">${escapeHtml(t.title)}</span>
        <span class="timeline-time">${relTime(t.completedAt)}</span>
      `;
      timeline.appendChild(li);
    });
    timelineEmpty.style.display = recent.length ? "none" : "block";
  }

  function taskCard(t) {
    const el = document.createElement("article");
    el.className = "task-card" + (t.done ? " done" : "");
    el.dataset.id = t.id;
    const pClass = t.priority.toLowerCase();
    el.innerHTML = `
      <span class="priority ${pClass}">${t.priority}</span>
      <h3 class="task-title">${escapeHtml(t.title)}</h3>
      <div class="task-meta">
        ${t.date ? `<span>◷ ${formatDate(t.date)}</span>` : ""}
        ${t.time ? `<span>· ${t.time}</span>` : ""}
      </div>
      <div class="task-actions">
        <button class="icon-btn complete" data-act="toggle">${t.done ? "Undo" : "Complete"}</button>
        ${t.done ? "" : `<button class="icon-btn" data-act="edit">Edit</button>`}
        <button class="icon-btn delete" data-act="delete">Delete</button>
      </div>
    `;
    el.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "toggle") toggleDone(t.id);
      else if (act === "edit") editTask(t.id);
      else if (act === "delete") deleteTask(t.id);
    });
    return el;
  }

  // ---- Utils
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  function relTime(ts) {
    if (!ts) return "";
    const diff = (Date.now() - ts) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff/60) + "m ago";
    if (diff < 86400) return Math.floor(diff/3600) + "h ago";
    return Math.floor(diff/86400) + "d ago";
  }

  document.addEventListener("DOMContentLoaded", init);
})();
