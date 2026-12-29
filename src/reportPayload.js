export const emptyReport = {
  tipo: "", descripcion: "", pasos: "", dispositivo: "", version: "",
};

export const emptyContact = { nombre: "", email: "" };

// Keep the existing report document contract for the admin views.
// The title is a preview of what the user said, not a generated interpretation.
export function buildReportPayload(form) {
  const descripcion = form.descripcion.trim();
  const singleLine = descripcion.replace(/\s+/g, " ");
  const chars = Array.from(singleLine);
  const titulo = chars.length <= 80 ? singleLine : chars.slice(0, 79).join("").trimEnd() + "…";
  return {
    ...emptyReport,
    tipo: form.tipo,
    descripcion,
    pasos: form.pasos.trim(),
    dispositivo: form.dispositivo.trim(),
    version: form.version.trim(),
    titulo,
    prioridad: "",
    ...emptyContact,
    estado: "pendiente",
  };
}

export function buildContactPayload(contact) {
  return { nombre: contact.nombre.trim(), email: contact.email.trim() };
}
