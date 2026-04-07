const tbody = document.getElementById("calendar-list");
const savedHint = document.getElementById("saved-hint");
const errorEl = document.getElementById("error");

let calendars = [];
let keyMap = {}; // { "1": ["id1", "id2"], ... }

async function load() {
  try {
    [calendars, { keyMap: keyMap = {} }] = await Promise.all([
      messenger.calendarKeys.getCalendars(),
      messenger.storage.local.get("keyMap"),
    ]);
  } catch (e) {
    errorEl.textContent = "Fehler beim Laden der Kalender: " + e.message;
    return;
  }

  render();
}

function keysForCalendar(calId) {
  return Object.entries(keyMap)
    .filter(([, ids]) => ids.includes(calId))
    .map(([k]) => k);
}

function render() {
  tbody.innerHTML = "";

  for (const cal of calendars) {
    const assignedKeys = keysForCalendar(cal.id);

    const tr = document.createElement("tr");

    // Kalender-Name mit Farbpunkt
    const tdName = document.createElement("td");
    tdName.innerHTML = `
      <span class="cal-name">
        <span class="cal-dot" style="background:${cal.color}"></span>
        ${escapeHtml(cal.name)}
      </span>
    `;

    // 10 Checkboxen für Tasten 0–9
    const tdKeys = document.createElement("td");
    tdKeys.className = "key-cells";

    for (let i = 0; i <= 9; i++) {
      const key = String(i);
      const label = document.createElement("label");
      label.className = "key-label";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = assignedKeys.includes(key);
      cb.dataset.calId = cal.id;
      cb.dataset.key = key;
      cb.addEventListener("change", onCheckboxChange);

      label.appendChild(cb);
      label.appendChild(document.createTextNode(key));
      tdKeys.appendChild(label);
    }

    tr.appendChild(tdName);
    tr.appendChild(tdKeys);
    tbody.appendChild(tr);
  }
}

function onCheckboxChange(event) {
  const { calId, key } = event.target.dataset;
  const checked = event.target.checked;

  if (!keyMap[key]) keyMap[key] = [];

  if (checked) {
    if (!keyMap[key].includes(calId)) keyMap[key].push(calId);
  } else {
    keyMap[key] = keyMap[key].filter(id => id !== calId);
    if (keyMap[key].length === 0) delete keyMap[key];
  }

  save();
}

async function save() {
  await messenger.storage.local.set({ keyMap });

  savedHint.classList.add("visible");
  clearTimeout(savedHint._timeout);
  savedHint._timeout = setTimeout(() => savedHint.classList.remove("visible"), 1500);
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

load();
