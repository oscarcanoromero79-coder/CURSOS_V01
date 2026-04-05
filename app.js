// ======================================================
//  APP.JS — Lógica del panel de cursos CATIA V5
// ======================================================

const STORAGE_KEY = "catia_cursos_v2";

// ── Estado ──────────────────────────────────────────
let courses = loadCourses();
let editingId = null;

// ── Init ─────────────────────────────────────────────
renderAll();

// ── Persistencia ─────────────────────────────────────
function loadCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return JSON.parse(JSON.stringify(DEFAULT_COURSES));
}

function saveCourses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}

// ── Render ────────────────────────────────────────────
function renderAll() {
  ["basico", "intermedio", "avanzado"].forEach(renderLevel);
  updateStats();
}

function renderLevel(level) {
  const grid = document.getElementById("grid-" + level);
  const subset = courses.filter(c => c.level === level);
  grid.innerHTML = "";

  if (subset.length === 0) {
    grid.innerHTML = `<div class="empty-state">Sin cursos en este nivel.<br>Usa el panel de administración para agregar uno.</div>`;
    return;
  }

  subset.forEach((course, i) => {
    const card = buildCard(course, i);
    grid.appendChild(card);
  });
}

function buildCard(course, delay) {
  const levelLabel = { basico: "🟢 Básico", intermedio: "🟡 Intermedio", avanzado: "🔴 Avanzado" };
  const itemsHTML = (course.items || [])
    .map(it => `<li>${it}</li>`)
    .join("");

  const waMsg = encodeURIComponent(
    `Hola, me interesa el curso *${course.name}* de CATIA V5 por $${Number(course.price).toLocaleString("es-MX")}. ¿Me pueden dar más información?`
  );
  const waLink = `https://wa.me/${course.wa || DEFAULT_WA}?text=${waMsg}`;

  const div = document.createElement("div");
  div.className = `card ${course.level}`;
  div.style.animationDelay = `${delay * 80}ms`;
  div.dataset.id = course.id;

  div.innerHTML = `
    <span class="card-level-badge">${levelLabel[course.level]}</span>
    <h3 class="card-title">${escHtml(course.name)}</h3>
    <p class="card-type">Tipo: ${escHtml(course.type)}</p>
    <ul class="card-items">${itemsHTML}</ul>
    <p class="card-price">$${Number(course.price).toLocaleString("es-MX")} MXN<span>(pago único)</span></p>
    <p class="card-delivery">📦 Entrega por Drive</p>
    <div class="card-actions">
      <a class="btn-wa" href="${waLink}" target="_blank" rel="noopener">
        📲 Comprar por WhatsApp
      </a>
      <button class="btn-edit" title="Editar" onclick="editCourse(${course.id})">✏️</button>
      <button class="btn-del" title="Eliminar" onclick="deleteCourse(${course.id})">🗑️</button>
    </div>
  `;
  return div;
}

function updateStats() {
  const total = courses.length;
  const statNums = document.querySelectorAll(".stat-num");
  if (statNums[1]) statNums[1].textContent = total;
}

// ── Admin Panel ───────────────────────────────────────
function toggleAdmin() {
  const panel = document.getElementById("adminPanel");
  panel.classList.toggle("hidden");
  if (!panel.classList.contains("hidden")) {
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    cancelEdit();
  }
}

function saveCourse() {
  const name  = val("f-name").trim();
  const level = val("f-level");
  const type  = val("f-type").trim();
  const items = val("f-items").split("\n").map(s => s.trim()).filter(Boolean);
  const price = parseFloat(val("f-price"));
  const wa    = val("f-wa").trim();

  if (!name)  return showToast("⚠️ Escribe el nombre del curso", true);
  if (!type)  return showToast("⚠️ Escribe el tipo/descripción", true);
  if (isNaN(price) || price <= 0) return showToast("⚠️ Precio inválido", true);
  if (!wa)    return showToast("⚠️ Agrega el número de WhatsApp", true);

  if (editingId !== null) {
    // Editar existente
    const idx = courses.findIndex(c => c.id === editingId);
    if (idx > -1) {
      courses[idx] = { ...courses[idx], name, level, type, items, price, wa };
      showToast("✅ Curso actualizado");
    }
    editingId = null;
  } else {
    // Nuevo curso
    const newId = Date.now();
    courses.push({ id: newId, level, name, type, items, price, wa });
    showToast("✅ Curso agregado");
  }

  saveCourses();
  renderAll();
  clearForm();
}

function editCourse(id) {
  const course = courses.find(c => c.id === id);
  if (!course) return;

  editingId = id;

  setVal("f-name",  course.name);
  setVal("f-level", course.level);
  setVal("f-type",  course.type);
  setVal("f-items", (course.items || []).join("\n"));
  setVal("f-price", course.price);
  setVal("f-wa",    course.wa || DEFAULT_WA);

  const panel = document.getElementById("adminPanel");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ behavior: "smooth", block: "start" });

  document.querySelector(".btn-save").textContent = "💾 Actualizar Curso";
  showToast("✏️ Editando: " + course.name);
}

function deleteCourse(id) {
  const course = courses.find(c => c.id === id);
  if (!course) return;
  if (!confirm(`¿Eliminar el curso "${course.name}"?`)) return;
  courses = courses.filter(c => c.id !== id);
  saveCourses();
  renderAll();
  showToast("🗑️ Curso eliminado");
}

function cancelEdit() {
  editingId = null;
  clearForm();
  document.querySelector(".btn-save").textContent = "💾 Guardar Curso";
}

function clearForm() {
  ["f-name","f-type","f-items","f-price","f-wa"].forEach(id => setVal(id, ""));
  setVal("f-level", "basico");
}

// ── Filtros ───────────────────────────────────────────
function filterLevel(level, btn) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");

  const sections = ["basico","intermedio","avanzado"];
  sections.forEach(l => {
    const sec = document.getElementById("section-" + l);
    if (level === "todos" || level === l) {
      sec.classList.remove("hidden");
    } else {
      sec.classList.add("hidden");
    }
  });
}

// ── Helpers ───────────────────────────────────────────
function val(id) {
  const el = document.getElementById(id);
  return el ? el.value : "";
}
function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v;
}
function escHtml(str) {
  return String(str)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ── Toast ─────────────────────────────────────────────
let toastTimer;
function showToast(msg, isError = false) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  clearTimeout(toastTimer);

  const t = document.createElement("div");
  t.className = "toast" + (isError ? " error" : "");
  t.textContent = msg;
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), 3200);
}
