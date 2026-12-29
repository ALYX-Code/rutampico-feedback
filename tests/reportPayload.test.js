import assert from "node:assert/strict";
import test from "node:test";
import { emptyReport, buildReportPayload, buildContactPayload } from "../src/reportPayload.js";

test("first report excludes personal data and keeps the existing admin fields", () => {
  const payload = buildReportPayload({ ...emptyReport, tipo: "bug", descripcion: "  No carga\n  el mapa.  ", nombre: "Persona", email: "privado@example.com", prioridad: "alta" });
  assert.equal(payload.titulo, "No carga el mapa.");
  assert.equal(payload.descripcion, "No carga\n  el mapa.");
  assert.equal(payload.tipo, "bug");
  assert.equal(payload.prioridad, "");
  assert.equal(payload.nombre, "");
  assert.equal(payload.email, "");
  assert.equal(payload.estado, "pendiente");
});
test("title truncates without splitting emoji and never changes full description", () => {
  const descripcion = "🚍".repeat(81);
  const payload = buildReportPayload({...emptyReport, tipo: "ruta", descripcion});
  assert.equal(payload.descripcion, descripcion);
  assert.equal(Array.from(payload.titulo).length, 80);
  assert.equal(payload.titulo, "🚍".repeat(79) + "…");
});
test("optional contact update can only contain the two contact fields", () => {
  assert.deepEqual(buildContactPayload({nombre: " Ana ", email: " ana@example.com ", estado: "cerrado", prioridad: "alta"}), {
    nombre: "Ana", email: "ana@example.com",
  });
  assert.deepEqual(buildContactPayload({nombre: " ", email: ""}), {nombre:"", email:""});
});
