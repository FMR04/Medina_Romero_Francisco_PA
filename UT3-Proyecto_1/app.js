// El servidor Node.js debe exponer los endpoints descritos en README.md.
const API_URL = "/api/pacientes";
const rows = document.querySelector("#patient-rows");
const searchInput = document.querySelector("#search-input");
const statusMessage = document.querySelector("#status-message");
const emptyState = document.querySelector("#empty-state");
const noResults = document.querySelector("#no-results");
const dialog = document.querySelector("#patient-dialog");
const form = document.querySelector("#patient-form");
let patients = [];
let editingPatientId = null;

const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function render() {
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const filtered = patients.filter((patient) => [patient.nombre, patient.apellidos, patient.dni, patient.telefono, patient.email, patient.motivo_consulta]
    .some((value) => String(value || "").toLocaleLowerCase("es").includes(query)));
  rows.innerHTML = filtered.map((patient) => {
    const name = `${patient.nombre || ""} ${patient.apellidos || ""}`.trim();
    const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
    return `<tr>
      <td class="patient-cell"><div class="patient-info"><span class="patient-avatar">${escapeHTML(initials)}</span><span>${escapeHTML(name)}<small>${escapeHTML(patient.email || "Sin correo electrónico")}</small></span></div></td>
      <td>${escapeHTML(patient.dni || "—")}</td><td>${escapeHTML(patient.telefono || "—")}</td>
      <td><span class="reason-tag">${escapeHTML(patient.motivo_consulta || "General")}</span></td>
      <td>${escapeHTML(formatDate(patient.fecha_registro))}</td>
      <td><button class="edit-patient-button" type="button" data-id="${Number(patient.id)}" aria-label="Editar ficha de ${escapeHTML(name)}">Editar</button></td>
    </tr>`;
  }).join("");
  const today = new Date().toISOString().slice(0, 10);
  document.querySelector("#total-count").textContent = patients.length;
  document.querySelector("#today-count").textContent = patients.filter((patient) => String(patient.fecha_registro || "").slice(0, 10) === today).length;
  document.querySelector("#last-updated").textContent = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(new Date());
  document.querySelector("#result-count").textContent = `${filtered.length} ${filtered.length === 1 ? "paciente" : "pacientes"}`;
  emptyState.hidden = patients.length !== 0;
  noResults.hidden = patients.length === 0 || filtered.length !== 0;
  document.querySelector(".table-wrap").hidden = filtered.length === 0;
}

async function loadPatients() {
  statusMessage.textContent = "";
  try {
    const response = await fetch(API_URL, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`El servidor respondió ${response.status}`);
    const data = await response.json();
    patients = Array.isArray(data) ? data : data.pacientes || [];
    render();
  } catch (error) {
    patients = [];
    render();
    statusMessage.textContent = "No se pudo conectar con el servidor. Inícialo y vuelve a actualizar la lista.";
    console.error("Error al cargar pacientes:", error);
  }
}

function openDialog(patient = null) {
  editingPatientId = patient ? Number(patient.id) : null;
  form.reset();
  form.querySelectorAll("[name]").forEach((field) => {
    field.value = patient?.[field.name] ?? "";
  });
  document.querySelector("#form-error").textContent = "";
  document.querySelector("#dialog-eyebrow").textContent = patient ? "EDITAR FICHA" : "NUEVO REGISTRO";
  document.querySelector("#dialog-title").textContent = patient ? "Editar paciente" : "Registrar paciente";
  document.querySelector("#dialog-description").textContent = patient
    ? "Actualiza los datos del paciente y guarda los cambios."
    : "Completa los datos para añadirlo a la clínica.";
  document.querySelector("#save-patient").textContent = patient ? "Guardar cambios" : "Guardar paciente";
  dialog.showModal();
}

document.querySelector("#new-patient-button").addEventListener("click", () => openDialog());
document.querySelector("#empty-add-button").addEventListener("click", () => openDialog());
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#refresh-button").addEventListener("click", loadPatients);
searchInput.addEventListener("input", render);
rows.addEventListener("click", (event) => {
  const button = event.target.closest(".edit-patient-button");
  if (!button) return;
  const patient = patients.find((item) => Number(item.id) === Number(button.dataset.id));
  if (patient) openDialog(patient);
});
document.querySelectorAll("[data-placeholder]").forEach((link) => link.addEventListener("click", (event) => event.preventDefault()));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const errorBox = document.querySelector("#form-error");
  const saveButton = document.querySelector("#save-patient");
  errorBox.textContent = "";
  if (!form.reportValidity()) return;
  const patient = Object.fromEntries(new FormData(form).entries());
  Object.keys(patient).forEach((key) => { patient[key] = patient[key].trim() || null; });
  const patientId = editingPatientId;
  const editing = patientId !== null;
  saveButton.disabled = true;
  saveButton.textContent = "Guardando…";
  try {
    const response = await fetch(editing ? `${API_URL}/${patientId}` : API_URL, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(patient)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "No se pudo guardar el paciente.");
    form.reset();
    dialog.close();
    editingPatientId = null;
    await loadPatients();
    statusMessage.textContent = editing ? "Ficha del paciente actualizada." : "Paciente registrado correctamente.";
  } catch (error) {
    errorBox.textContent = error.message || "No se pudo conectar con el servidor. Revisa que esté iniciado.";
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingPatientId !== null ? "Guardar cambios" : "Guardar paciente";
  }
});

loadPatients();
