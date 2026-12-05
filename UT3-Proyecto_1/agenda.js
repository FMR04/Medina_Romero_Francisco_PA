const patientSelect = document.querySelector("#patient-select");
const appointmentForm = document.querySelector("#appointment-form");
const dateFilter = document.querySelector("#filter-date");
const stateFilter = document.querySelector("#filter-state");
const appointmentRows = document.querySelector("#appointment-rows");
const agendaStatus = document.querySelector("#agenda-status");
const appointmentMessage = document.querySelector("#appointment-message");
const saveButton = document.querySelector("#save-appointment");

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("es-ES", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(date);
}

async function loadPatients() {
  try {
    const response = await fetch("/api/pacientes");
    if (!response.ok) throw new Error("No se pudieron cargar los pacientes");
    const patients = await response.json();
    patientSelect.innerHTML = '<option value="">Selecciona un paciente</option>' + patients.map((patient) =>
      `<option value="${Number(patient.id)}">${escapeHTML(`${patient.nombre} ${patient.apellidos}`)}</option>`
    ).join("");
    if (patients.length === 0) {
      patientSelect.innerHTML = '<option value="">Registra primero un paciente</option>';
      patientSelect.disabled = true;
      saveButton.disabled = true;
      appointmentMessage.textContent = "Para reservar una cita, primero registra un paciente.";
    }
  } catch (error) {
    patientSelect.innerHTML = '<option value="">No se pudieron cargar pacientes</option>';
    patientSelect.disabled = true;
    saveButton.disabled = true;
    appointmentMessage.textContent = error.message;
  }
}

async function loadAppointments() {
  agendaStatus.textContent = "";
  agendaStatus.classList.remove("success-message");
  const date = dateFilter.value;
  const state = stateFilter.value;
  document.querySelector("#appointments-subtitle").textContent = date
    ? `Citas para el ${formatDate(date)}${state ? ` con estado ${state.toLowerCase()}` : ""}.`
    : `Todas las fechas${state ? ` con estado ${state.toLowerCase()}` : ""}.`;
  try {
    const params = new URLSearchParams();
    if (date) params.set("fecha", date);
    if (state) params.set("estado", state);
    const query = params.toString();
    const response = await fetch(`/api/citas${query ? `?${query}` : ""}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No se pudieron cargar las citas");
    appointmentRows.innerHTML = result.map((appointment) => {
      const time = String(appointment.hora).slice(0, 5);
      const name = `${appointment.nombre} ${appointment.apellidos}`;
      const stateClass = appointment.estado.toLocaleLowerCase("es");
      return `<tr>
        <td class="appointment-time">${escapeHTML(time)}</td>
        <td class="patient-cell">${escapeHTML(name)}</td>
        <td>${escapeHTML(appointment.telefono || "—")}</td>
        <td>${escapeHTML(appointment.motivo)}</td>
        <td><span class="appointment-status status-${escapeHTML(stateClass)}">${escapeHTML(appointment.estado)}</span></td>
        <td><select class="appointment-status-select" data-id="${Number(appointment.id)}" aria-label="Cambiar estado de la cita de ${escapeHTML(name)}">
          <option value="Pendiente" ${appointment.estado === "Pendiente" ? "selected" : ""}>Pendiente</option>
          <option value="Completada" ${appointment.estado === "Completada" ? "selected" : ""}>Completada</option>
          <option value="Cancelada" ${appointment.estado === "Cancelada" ? "selected" : ""}>Cancelada</option>
        </select></td>
      </tr>`;
    }).join("");
    const hasAppointments = result.length > 0;
    document.querySelector("#appointments-table-wrap").hidden = !hasAppointments;
    document.querySelector("#appointments-empty").hidden = hasAppointments;
    document.querySelector("#appointment-count").textContent = `${result.length} ${result.length === 1 ? "cita" : "citas"}`;
  } catch (error) {
    document.querySelector("#appointments-table-wrap").hidden = true;
    document.querySelector("#appointments-empty").hidden = true;
    document.querySelector("#appointment-count").textContent = "No disponible";
    agendaStatus.textContent = `${error.message}. Comprueba que ejecutaste database.sql en Workbench.`;
  }
}

dateFilter.value = localDate();
document.querySelector("#appointment-date").value = localDate();
document.querySelector("#appointment-date").min = localDate();
document.querySelector("#refresh-appointments").addEventListener("click", loadAppointments);
dateFilter.addEventListener("change", loadAppointments);
stateFilter.addEventListener("change", loadAppointments);
document.querySelectorAll("[data-placeholder]").forEach((link) => link.addEventListener("click", (event) => event.preventDefault()));

appointmentRows.addEventListener("change", async (event) => {
  const select = event.target.closest(".appointment-status-select");
  if (!select) return;
  const { id } = select.dataset;
  select.disabled = true;
  agendaStatus.textContent = "";
  try {
    const response = await fetch(`/api/citas/${encodeURIComponent(id)}/estado`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ estado: select.value })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "No se pudo actualizar la cita");
    await loadAppointments();
    agendaStatus.classList.add("success-message");
    agendaStatus.textContent = "Estado de la cita actualizado.";
  } catch (error) {
    await loadAppointments();
    agendaStatus.classList.remove("success-message");
    agendaStatus.textContent = error.message;
  }
});

appointmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  appointmentMessage.textContent = "";
  appointmentMessage.classList.remove("success-message");
  if (!appointmentForm.reportValidity()) return;
  const appointment = Object.fromEntries(new FormData(appointmentForm).entries());
  saveButton.disabled = true;
  saveButton.textContent = "Guardando…";
  try {
    const response = await fetch("/api/citas", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(appointment)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "No se pudo reservar la cita");
    dateFilter.value = appointment.fecha;
    appointmentMessage.classList.add("success-message");
    appointmentMessage.textContent = "Cita reservada correctamente.";
    appointmentForm.elements.hora.value = "";
    appointmentForm.elements.motivo.value = "";
    await loadAppointments();
  } catch (error) {
    appointmentMessage.classList.remove("success-message");
    appointmentMessage.textContent = error.message;
  } finally {
    saveButton.disabled = patientSelect.disabled;
    saveButton.innerHTML = "<span>＋</span> Reservar cita";
  }
});

loadPatients();
loadAppointments();
