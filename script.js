// ========================
// GLOBAL STATE & CONFIG
// ========================
let config = null;
let editMode = false;


// ========================
// DOM HELPER FUNCTIONS
// ========================
function getElement(selector) {
  return document.querySelector(selector);
}

function getAllElements(selector) {
  return document.querySelectorAll(selector);
}


function toggleTheme() {
  const body = document.body;
  const btn = document.getElementById("themeToggle");

  body.classList.toggle("light");

  const isLight = body.classList.contains("light");
  btn.textContent = isLight ? "☀️ Light" : "🌙 Dark";

  if (config) {
    config.theme = isLight ? "light" : "dark";
  }
}


// ========================
// TEMPLATE FUNCTIONS
// ========================
function rowTemplate(data = { label: "", user: "", password: "" }) {
  return `
    <div class="row" data-row>
      <button class="delete-row edit-only" onclick="deleteRow(this)">✖</button>
      <div contenteditable="true" class="cell label">${escapeHtml(data.label)}</div>
      <div contenteditable="true" class="cell user">${escapeHtml(data.user)}</div>
      <div contenteditable="true" 
           class="secret password-hidden"
           data-original="${escapeHtml(data.password)}"
           onfocus="passwordFocus(this)"
           onblur="passwordBlur(this)">
        ${escapeHtml(data.password)}
      </div>
      <button onclick="togglePassword(this)">👁</button>
      <button onclick="copyPassword(this)">📋</button>
    </div>
  `;
}

function noteCardTemplate(card = { title: "Note", note: "" }) {
  return `
    <div class="card note-card" data-card data-note>
      <button class="delete-card edit-only" onclick="deleteCard(this)">✖</button>
      <h2 contenteditable="true" class="card-title">${escapeHtml(card.title)}</h2>
      <div class="note-content" contenteditable="true">
        ${escapeHtml(card.note)}
      </div>
    </div>
  `;
}

function fileRowTemplate(f = { title: "Open", path: "", allowNumbers: true }) {
  return `
    <div class="file-card" data-file data-type="file">
      <button class="delete-card edit-only" onclick="deleteFileRow(this)">✖</button>
      <button class="file-open" onclick="openFile(this)">
        ${escapeHtml(f.title)}
      </button>
      <input type="text" 
             class="file-path" 
             placeholder="C:\\path\\to\\file or folder"
             value="${escapeHtml(f.path)}">
      <label class="file-option">
        <input type="checkbox" class="allow-numbers" ${f.allowNumbers ? "checked" : ""}>
        Allow numbers in filename
      </label>
      <button class="edit-title edit-only" onclick="editFileTitle(this)">✏️ Edit title</button>
    </div>
  `;
}

function linkRowTemplate(l = { title: "Open Link", url: "" }) {
  return `
    <div class="file-card" data-file data-type="link">
      <button class="delete-card edit-only" onclick="deleteFileRow(this)">✖</button>
      <button class="file-open" onclick="openLink(this)">
        ${escapeHtml(l.title)}
      </button>
      <input type="text" 
             class="file-path" 
             placeholder="https://example.com"
             value="${escapeHtml(l.url)}">
      <button class="edit-title edit-only" onclick="editFileTitle(this)">
        ✏️ Edit title
      </button>
    </div>
  `;
}

// ========================
// UTILITY FUNCTIONS
// ========================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function confirmAction(message) {
  return confirm(message);
}

// ========================
// EDIT MODE FUNCTIONS
// ========================
function toggleEdit() {
  editMode = !editMode;
  document.body.classList.toggle("edit-mode", editMode);
  const editToggle = getElement("#editToggle");
  editToggle.textContent = editMode ? "✅ Done Editing" : "✏️ Edit";
}

// ========================
// CARD MANAGEMENT
// ========================
function deleteCard(btn) {
  if (!confirmAction("Delete this card and all its contents?")) return;
  btn.closest("[data-card]").remove();
}

function addNoteCard() {
  getElement(".grid-container").insertAdjacentHTML("beforeend", noteCardTemplate());
}

function addPasswordCard() {
  const grid = getElement(".grid-container");
  grid.insertAdjacentHTML("beforeend", `
    <div class="card" data-card>
      <button class="delete-card edit-only" onclick="deleteCard(this)">✖</button>
      <h2 contenteditable="true" class="card-title">New Password Card</h2>
      <div class="rows">
        ${rowTemplate()}
      </div>
      <button class="add-row" onclick="addRow(this)">➕ Add row</button>
    </div>
  `);
}

// ========================
// PASSWORD ROW MANAGEMENT
// ========================
function deleteRow(btn) {
  if (!confirmAction("Delete this row?")) return;
  btn.closest("[data-row]").remove();
}

function addRow(btn) {
  btn.closest(".card").querySelector(".rows").insertAdjacentHTML("beforeend", rowTemplate());
}

function passwordFocus(el) {
  el.dataset.original = el.textContent;
}

function passwordBlur(el) {
  const original = el.dataset.original ?? "";
  const current = el.textContent;
  
  if (original === current) return;
  
  if (!confirmAction("🔐 Password was modified.\n\nDo you want to keep this change?")) {
    el.textContent = original;
  } else {
    el.dataset.original = current;
  }
}

function togglePassword(btn) {
  const passwordField = btn.previousElementSibling;
  passwordField.classList.toggle("password-hidden");
}

function copyPassword(btn) {
  const password = btn.previousElementSibling.previousElementSibling.textContent;
  navigator.clipboard.writeText(password);
}

// ========================
// FILE LAUNCHER MANAGEMENT
// ========================
function showLauncherChoice() {
  getElement("#launcherChoice").classList.remove("hidden");
}

function chooseLauncher(type) {
  const grid = getElement("#file-grid");
  
  if (type === "file") {
    grid.insertAdjacentHTML("beforeend", fileRowTemplate());
  } else {
    grid.insertAdjacentHTML("beforeend", linkRowTemplate());
  }
  
  getElement("#launcherChoice").classList.add("hidden");
}

function deleteFileRow(btn) {
  if (!confirmAction("Remove this file launcher?")) return;
  btn.closest("[data-file]").remove();
}

function editFileTitle(btn) {
  const card = btn.closest("[data-file]");
  const openBtn = card.querySelector(".file-open");
  const title = prompt("Button title:", openBtn.textContent.trim());
  
  if (title !== null && title.trim()) {
    openBtn.textContent = title.trim();
  }
}

function openLink(btn) {
  const card = btn.closest("[data-file]");
  const url = card.querySelector(".file-path").value.trim();
  
  if (!url) {
    alert("Please enter a URL.");
    return;
  }
  
  window.open(url, "_blank");
}

function openFile(btn) {
  const card = btn.closest("[data-file]");
  const path = card.querySelector(".file-path").value.trim();
  const allowNumbers = card.querySelector(".allow-numbers")?.checked ?? false;
  
  if (!window.pywebview?.api?.open_path) {
    alert("pywebview bridge is not available.");
    return;
  }
  
  if (!path) {
    alert("Please enter a file path.");
    return;
  }
  
  window.pywebview.api.open_path(path, allowNumbers);
}

// ========================
// CONFIG LOADING
// ========================
async function loadConfig() {
  try {
    // Load config from Python
    if (window.pywebview?.api?.load_config) {
      config = await window.pywebview.api.load_config();
    } else {
      console.warn("pywebview bridge is not available. Using default config.");
      config = { theme: "dark", cards: [], files: [] };
    }

    // ========================
    // NORMALIZE CONFIG
    // ========================
    config.theme ||= "dark";
    config.cards ||= [];
    config.files ||= [];

    // ========================
    // APPLY THEME FROM CONFIG
    // ========================
    const themeBtn = document.getElementById("themeToggle");

    if (config.theme === "light") {
      document.body.classList.add("light");
      if (themeBtn) themeBtn.textContent = "☀️ Light";
    } else {
      document.body.classList.remove("light");
      if (themeBtn) themeBtn.textContent = "🌙 Dark";
    }

    // ========================
    // DEFAULT CARDS (FIRST RUN)
    // ========================
    if (!config.cards.length) {
      config.cards = [
        { title: "General", rows: [] },
        { title: "Norway", rows: [] },
        { title: "Robotics", rows: [] },
        { title: "Finland", rows: [] }
      ];
    }

    // ========================
    // BUILD FILE LAUNCHERS
    // ========================
    const fileGrid = getElement("#file-grid");
    fileGrid.innerHTML = "";

    config.files.forEach(f => {
      if (f.type === "link") {
        fileGrid.insertAdjacentHTML("beforeend", linkRowTemplate(f));
      } else {
        fileGrid.insertAdjacentHTML("beforeend", fileRowTemplate(f));
      }
    });

    // ========================
    // BUILD PASSWORD & NOTE CARDS
    // ========================
    const grid = getElement(".grid-container");
    grid.innerHTML = "";

    config.cards.forEach(card => {
      if (card.note !== undefined) {
        grid.insertAdjacentHTML("beforeend", noteCardTemplate(card));
      } else {
        const el = document.createElement("div");
        el.className = "card";
        el.dataset.card = "";

        el.innerHTML = `
          <button class="delete-card edit-only" onclick="deleteCard(this)">✖</button>
          <h2 contenteditable="true" class="card-title">${escapeHtml(card.title)}</h2>
          <div class="rows">
            ${(card.rows || []).map(rowTemplate).join("")}
          </div>
          <button class="add-row" onclick="addRow(this)">➕ Add row</button>
        `;

        grid.appendChild(el);
      }
    });

  } catch (error) {
    console.error("Error loading config:", error);
    alert("Error loading configuration. Please refresh the page.");
  }
}


async function saveAll() {
  try {
    // Save file launchers
    config.files = Array.from(getAllElements("[data-file]")).map(card => {
      const type = card.dataset.type;
      const title = card.querySelector(".file-open").textContent.trim();
      const pathOrUrl = card.querySelector(".file-path").value.trim();

      if (type === "link") {
        return { type: "link", title, url: pathOrUrl };
      }

      return {
        type: "file",
        title,
        path: pathOrUrl,
        allowNumbers: card.querySelector(".allow-numbers")?.checked ?? true
      };
    });

    // Save cards
    config.cards = Array.from(getAllElements("[data-card]")).map(card => {
      if (card.hasAttribute("data-note")) {
        return {
          title: card.querySelector(".card-title").innerText.trim(),
          note: card.querySelector(".note-content").innerText.trim()
        };
      }

      return {
        title: card.querySelector(".card-title").innerText.trim(),
        rows: Array.from(card.querySelectorAll("[data-row]")).map(row => ({
          label: row.querySelector(".label").innerText.trim(),
          user: row.querySelector(".user").innerText.trim(),
          password: row.querySelector(".secret").innerText.trim()
        }))
      };
    });

    await window.pywebview.api.save_config(config);
    alert("Saved to disk ✅");

  } catch (error) {
    console.error("Error saving config:", error);
    alert("Error saving configuration.");
  }
}


// ========================
// EVENT LISTENERS
// ========================
function initializeEventListeners() {
  // Modal close on background click
  getElement("#launcherChoice").addEventListener("click", e => {
    if (e.target.id === "launcherChoice") {
      e.target.classList.add("hidden");
    }
  });
  
  // Auto-save on exit
  window.addEventListener("beforeunload", () => {
    if (config && window.pywebview?.api?.save_config) {
      window.pywebview.api.save_config(config);
    }
  });
  
  // Initialize on pywebview ready
  window.addEventListener("pywebviewready", loadConfig);
}

// ========================
// INITIALIZATION
// ========================
document.addEventListener("DOMContentLoaded", () => {
  initializeEventListeners();

  const savedTheme = localStorage.getItem("theme");
if (savedTheme === "light") {
  document.body.classList.add("light");
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = "☀️ Light";
}

  
  // Load config if pywebview is already ready
  if (window.pywebview?.api) {
    loadConfig();
  }
});