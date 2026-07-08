import { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import {
  getFirestore, collection, addDoc, getDocs,
  serverTimestamp, query, orderBy, doc, updateDoc,
} from "firebase/firestore";
import "./index.css";

/* ── Firebase ─────────────────────────────── */
const firebaseConfig = {
  apiKey: "AIzaSyCJDi7DYL1xhz9hEy1bALP_P6mG81EaCHo",
  authDomain: "rutampico-feedback.firebaseapp.com",
  projectId: "rutampico-feedback",
  storageBucket: "rutampico-feedback.firebasestorage.app",
  messagingSenderId: "1001305475342",
  appId: "1:1001305475342:web:bf99c64e4113f1dbeb6f5f",
};
const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

/* ── Config ───────────────────────────────── */
const TIPO_OPTIONS = [
  { value: "bug",         label: "🐛 Bug / Error técnico"         },
  { value: "ui",          label: "🎨 Problema de interfaz"        },
  { value: "ruta",        label: "🚌 Ruta incorrecta o faltante"  },
  { value: "rendimiento", label: "⚡ Rendimiento / Lentitud"      },
  { value: "mejora",      label: "✨ Sugerencia de mejora"        },
  { value: "otro",        label: "💬 Otro"                        },
];
const PRIORIDAD_OPTIONS = [
  { value: "baja",  label: "Baja",  color: "#007D55", bg: "#CFFBE4" },
  { value: "media", label: "Media", color: "#A53C05", bg: "#FFE0D2" },
  { value: "alta",  label: "Alta",  color: "#BA1A1A", bg: "#FFDAD6" },
];
const initialForm = {
  nombre: "", email: "", tipo: "", prioridad: "media",
  titulo: "", descripcion: "", pasos: "", dispositivo: "", version: "",
};
const emptyColabForm = {
  nombre: "", rol: "", descripcion: "", github: "", linkedin: "", avatar: "",
};
const ADMIN_TABS = [
  { key: "reportes", label: "Reportes" },
  { key: "bugs", label: "Bugs" },
  { key: "colaboradores", label: "Colaboradores" },
];
const REPORT_FIELD_LABELS = {
  id: "ID",
  fecha: "Fecha",
  estado: "Estado",
  tipo: "Tipo",
  prioridad: "Prioridad",
  nombre: "Nombre",
  email: "Email",
  titulo: "Titulo",
  descripcion: "Descripcion",
  pasos: "Pasos",
  dispositivo: "Dispositivo",
  version: "Version",
};
const KNOWN_REPORT_FIELDS = Object.keys(REPORT_FIELD_LABELS);

/* ── Helpers ──────────────────────────────── */
const getInitials = (name) =>
  name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

const formatDate = (value) => {
  if (!value) return "Sin fecha";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return date.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
};

const formatValue = (value) => {
  if (value === undefined || value === null || value === "") return "Sin dato";
  if (typeof value?.toDate === "function") return formatDate(value);
  if (Array.isArray(value)) return value.length ? value.join(", ") : "Sin dato";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const getTypeLabel = (tipo) =>
  TIPO_OPTIONS.find((o) => o.value === tipo)?.label || tipo || "Sin tipo";

const getPriority = (prioridad) =>
  PRIORIDAD_OPTIONS.find((o) => o.value === prioridad);

/* ── Main App ─────────────────────────────── */
export default function App() {
  const [tab,           setTab]           = useState("reportes");
  const [form,          setForm]          = useState(initialForm);
  const [sending,       setSending]       = useState(false);
  const [success,       setSuccess]       = useState(false);
  const [error,         setError]         = useState("");
  const [reportes,      setReportes]      = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [loadingData,   setLoadingData]   = useState(false);
  const [showAdmin,     setShowAdmin]     = useState(false);
  const [adminPass,     setAdminPass]     = useState("");
  const [adminAuth,     setAdminAuth]     = useState(false);
  const [adminTab,      setAdminTab]      = useState("reportes");
  const [colabForm,     setColabForm]     = useState(emptyColabForm);
  const [colabSending, setColabSending] = useState(false);
  const [colabSuccess, setColabSuccess] = useState(false);
  const [editingColabId, setEditingColabId] = useState("");
  const [editingColabForm, setEditingColabForm] = useState(emptyColabForm);
  const [colabEditSending, setColabEditSending] = useState(false);
  const [colabEditSuccess, setColabEditSuccess] = useState(false);

  const bugReportes = reportes.filter((r) => r.tipo === "bug");

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.tipo || !form.titulo || !form.descripcion) {
      setError("Completa los campos obligatorios: tipo, título y descripción.");
      return;
    }
    setSending(true); setError("");
    try {
      await addDoc(collection(db, "reportes"), {
        ...form, fecha: serverTimestamp(), estado: "pendiente",
      });
      setSuccess(true); setForm(initialForm);
      setTimeout(() => setSuccess(false), 4000);
    } catch { setError("Error al enviar. Intenta de nuevo."); }
    setSending(false);
  };

  const fetchData = async () => {
    setLoadingData(true);
    try {
      const rSnap = await getDocs(query(collection(db, "reportes"), orderBy("fecha", "desc")));
      setReportes(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      const cSnap = await getDocs(collection(db, "colaboradores"));
      setColaboradores(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error("Error loading admin data", err);
    }
    setLoadingData(false);
  };

  useEffect(() => {
    if (tab !== "colaboradores") return;
    const timer = setTimeout(fetchData, 0);
    return () => clearTimeout(timer);
  }, [tab]);

  const handleColabSubmit = async () => {
    if (!colabForm.nombre || !colabForm.rol) return;
    setColabSending(true);
    try {
      await addDoc(collection(db, "colaboradores"), { ...colabForm, fecha: serverTimestamp() });
      setColabSuccess(true);
      setColabForm(emptyColabForm);
      fetchData();
      setTimeout(() => setColabSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving collaborator", err);
    }
    setColabSending(false);
  };

  const startEditColab = (colab) => {
    setEditingColabId(colab.id);
    setEditingColabForm({
      nombre: colab.nombre || "",
      rol: colab.rol || "",
      descripcion: colab.descripcion || "",
      github: colab.github || "",
      linkedin: colab.linkedin || "",
      avatar: colab.avatar || "",
    });
    setColabEditSuccess(false);
  };

  const cancelEditColab = () => {
    setEditingColabId("");
    setEditingColabForm(emptyColabForm);
    setColabEditSuccess(false);
  };

  const handleColabUpdate = async () => {
    if (!editingColabId || !editingColabForm.nombre || !editingColabForm.rol) return;
    setColabEditSending(true);
    try {
      await updateDoc(doc(db, "colaboradores", editingColabId), {
        ...editingColabForm,
        fechaActualizacion: serverTimestamp(),
      });
      setColabEditSuccess(true);
      setEditingColabId("");
      setEditingColabForm(emptyColabForm);
      fetchData();
      setTimeout(() => setColabEditSuccess(false), 3000);
    } catch (err) {
      console.error("Error updating collaborator", err);
    }
    setColabEditSending(false);
  };

  const handleAdminAuth = () => {
    if (adminPass === "rutampico2024") { setAdminAuth(true); fetchData(); }
    else alert("Contraseña incorrecta");
  };

  /* ── Render ─────────────────────────────── */
  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>

      {/* ══ HEADER ══════════════════════════ */}
      <header style={{
        position: "sticky", top: 0, zIndex: 40,
        background: "rgba(248,249,252,0.88)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid var(--outline)",
        padding: "0 20px",
      }}>
        <div style={{ maxWidth: 680, margin: "0 auto", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Brand */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 2, minWidth: 0 }}>
            <div style={{ width: 150, height: 24, overflow: "hidden", display: "flex", alignItems: "center" }}>
              <img
                src="/rutampicoOficial.svg"
                alt="RuTampico"
                style={{ width: 178, maxWidth: "none", display: "block", transform: "translateX(-11px)" }}
              />
            </div>
            <div style={{ marginLeft: 5, fontSize: 15, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>Feedback</div>
          </div>
          {/* Admin btn */}
          <button onClick={() => setShowAdmin(true)} style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "8px 14px", borderRadius: "var(--r-pill)",
            background: "var(--surface-low)", border: "1.5px solid var(--outline)",
            color: "var(--text-muted)", fontSize: 13, fontWeight: 700,
            transition: "background 0.15s",
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>admin_panel_settings</span>
            Admin
          </button>
        </div>

        {/* Tabs */}
        <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", gap: 4, paddingBottom: 0 }}>
          {[
            { key: "reportes",      icon: "bug_report",  label: "Reportar problema" },
            { key: "colaboradores", icon: "group",       label: "Colaboradores"     },
          ].map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "10px 16px",
              background: "none", border: "none",
              borderBottom: tab === t.key ? "2.5px solid var(--primary)" : "2.5px solid transparent",
              color: tab === t.key ? "var(--primary)" : "var(--text-muted)",
              fontSize: 14, fontWeight: tab === t.key ? 800 : 600,
              cursor: "pointer", transition: "color 0.15s",
              whiteSpace: "nowrap",
            }}>
              <span className="material-symbols-outlined" style={{
                fontSize: 18,
                fontVariationSettings: tab === t.key ? "'FILL' 1" : "'FILL' 0",
              }}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* ══ MAIN ════════════════════════════ */}
      <main style={{ flex: 1, maxWidth: 680, margin: "0 auto", width: "100%", padding: "24px 20px 48px" }}>

        {/* ── REPORTAR TAB ─────────────────── */}
        {tab === "reportes" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Hero card */}
            <div style={{
              background: "var(--primary)",
              borderRadius: "var(--r-2xl)",
              padding: "28px 24px",
              color: "#fff",
              display: "flex", alignItems: "center", gap: 16,
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: "var(--r-lg)",
                background: "rgba(255,255,255,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 28, color: "#fff", fontVariationSettings: "'FILL' 1" }}>bug_report</span>
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.2 }}>Reporta un problema</div>
                <div style={{ fontSize: 13, opacity: 0.82, marginTop: 4, lineHeight: 1.5 }}>
                  Todos los reportes son leídos por el equipo de RuTampico.
                </div>
              </div>
            </div>

            {/* Alerts */}
            {success && (
              <Alert color="var(--green)" bg="var(--green-soft)" icon="check_circle">
                ¡Reporte enviado! Gracias por ayudarnos a mejorar.
              </Alert>
            )}
            {error && (
              <Alert color="var(--error)" bg="var(--error-soft)" icon="error">
                {error}
              </Alert>
            )}

            {/* Form card */}
            <Card>
              {/* Nombre / Email */}
              <Row2>
                <Field label="Nombre (opcional)">
                  <input name="nombre" value={form.nombre} onChange={handleChange} placeholder="Tu nombre" />
                </Field>
                <Field label="Email (opcional)">
                  <input name="email" value={form.email} onChange={handleChange} placeholder="tu@email.com" type="email" />
                </Field>
              </Row2>

              {/* Tipo */}
              <Field label="Tipo de reporte *">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {TIPO_OPTIONS.map((o) => (
                    <TipoBtn key={o.value} o={o} selected={form.tipo === o.value}
                      onClick={() => setForm((f) => ({ ...f, tipo: o.value }))} />
                  ))}
                </div>
              </Field>

              {/* Prioridad */}
              <Field label="Prioridad">
                <div style={{ display: "flex", gap: 8 }}>
                  {PRIORIDAD_OPTIONS.map((o) => (
                    <button key={o.value} onClick={() => setForm((f) => ({ ...f, prioridad: o.value }))} style={{
                      flex: 1, padding: "10px 0",
                      borderRadius: "var(--r-md)", border: "2px solid",
                      borderColor: form.prioridad === o.value ? o.color : "var(--outline)",
                      background: form.prioridad === o.value ? o.bg : "var(--surface-low)",
                      color: form.prioridad === o.value ? o.color : "var(--text-muted)",
                      fontSize: 14, fontWeight: 800, transition: "all 0.15s",
                    }}>{o.label}</button>
                  ))}
                </div>
              </Field>

              {/* Título */}
              <Field label="Título del problema *">
                <input name="titulo" value={form.titulo} onChange={handleChange}
                  placeholder="Describe brevemente el problema" />
              </Field>

              {/* Descripción */}
              <Field label="Descripción detallada *">
                <textarea name="descripcion" value={form.descripcion} onChange={handleChange}
                  placeholder="¿Qué pasó? ¿Qué esperabas que pasara?" rows={4} />
              </Field>

              {/* Pasos */}
              <Field label="Pasos para reproducirlo (opcional)">
                <textarea name="pasos" value={form.pasos} onChange={handleChange}
                  placeholder={"1. Abrí la app\n2. Seleccioné la ruta...\n3. El error apareció cuando..."} rows={3} />
              </Field>

              {/* Dispositivo / Versión */}
              <Row2>
                <Field label="Dispositivo (opcional)">
                  <input name="dispositivo" value={form.dispositivo} onChange={handleChange} placeholder="iPhone 13, Samsung S21..." />
                </Field>
                <Field label="Versión de la app (opcional)">
                  <input name="version" value={form.version} onChange={handleChange} placeholder="1.0.0" />
                </Field>
              </Row2>

              <PrimaryBtn onClick={handleSubmit} disabled={sending} icon="send">
                {sending ? "Enviando..." : "Enviar reporte"}
              </PrimaryBtn>
            </Card>

            {/* Info chips */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {[
                ["🐛","Bugs técnicos"],
                ["🗺","Rutas faltantes"],
                ["🎨","Problemas de UI"],
                ["✨","Sugerencias"],
                ["⚡","Rendimiento"],
              ].map(([icon, label]) => (
                <div key={label} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "8px 14px", borderRadius: "var(--r-pill)",
                  background: "var(--surface)", border: "1.5px solid var(--outline)",
                  fontSize: 13, fontWeight: 600, color: "var(--text-muted)",
                }}>
                  {icon} {label}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── COLABORADORES TAB ──────────────── */}
        {tab === "colaboradores" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 900, color: "var(--text)" }}>Las personas detrás de RuTampico</h2>
              <p style={{ color: "var(--text-muted)", marginTop: 4, fontSize: 15 }}>
                Gracias a todos los que hicieron posible este proyecto.
              </p>
            </div>

            {loadingData ? (
              <div style={{ textAlign: "center", padding: 48, color: "var(--primary)" }}>
                <span className="material-symbols-outlined" style={{ fontSize: 32, animation: "spin 1s linear infinite" }}>autorenew</span>
                <p style={{ marginTop: 8, fontWeight: 600 }}>Cargando...</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                {colaboradores.length === 0 && (
                  <div style={{
                    gridColumn: "1/-1", textAlign: "center", padding: 56,
                    background: "var(--surface)", borderRadius: "var(--r-xl)",
                    border: "1.5px dashed var(--outline)",
                    color: "var(--text-muted)",
                  }}>
                    <div style={{ fontSize: 44, marginBottom: 12 }}>👥</div>
                    <p style={{ fontWeight: 600 }}>Aún no hay colaboradores.</p>
                    <p style={{ fontSize: 14, marginTop: 4 }}>¡Sé el primero en agregarte!</p>
                  </div>
                )}
                {colaboradores.map((c) => (
                  <ColabCard key={c.id} c={c} getInitials={getInitials} />
                ))}
              </div>
            )}

            {/* Info: only admins can add collaborators */}
            <div style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "14px 16px", borderRadius: "var(--r-lg)",
              background: "var(--primary-soft)", border: "1.5px solid rgba(16,74,240,0.2)",
            }}>
              <span className="material-symbols-outlined"
                style={{ fontSize: 20, color: "var(--primary)", flexShrink: 0, fontVariationSettings: "'FILL' 1" }}>
                admin_panel_settings
              </span>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--primary)", lineHeight: 1.5 }}>
                Solo los administradores pueden agregar colaboradores. Accede al panel de administración para hacerlo.
              </span>
            </div>
          </div>
        )}
      </main>

      {/* ══ FOOTER ══════════════════════════ */}
      <footer style={{
        textAlign: "center", padding: "20px 20px 32px",
        borderTop: "1px solid var(--outline)",
        color: "var(--text-muted)", fontSize: 13, fontWeight: 500,
      }}>
        Hecho con ❤️ para Tampico · RuTampico © 2026
      </footer>

      {/* ══ ADMIN MODAL ═════════════════════ */}
      {showAdmin && (
        <div
          onClick={(e) => e.target === e.currentTarget && (setShowAdmin(false), setAdminAuth(false), setAdminPass(""), cancelEditColab())}
          style={{
            position: "fixed", inset: 0,
            background: "rgba(11,27,64,0.5)", backdropFilter: "blur(6px)",
            display: "flex", alignItems: "flex-end", justifyContent: "center",
            zIndex: 100, padding: "0 0 0",
          }}
        >
          <div style={{
            background: "var(--surface)", borderRadius: "var(--r-2xl) var(--r-2xl) 0 0",
            width: "100%", maxWidth: 680, maxHeight: "90dvh",
            overflowY: "auto", padding: "8px 20px 40px",
          }}>
            {/* Handle bar */}
            <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--outline)", margin: "12px auto 20px" }} />

            {!adminAuth ? (
              <div style={{ textAlign: "center", padding: "16px 0 24px" }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "var(--r-xl)",
                  background: "var(--primary-soft)", margin: "0 auto 16px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 28 }}>lock</span>
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 900, marginBottom: 6 }}>Panel de administración</h3>
                <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 24 }}>
                  Ingresa la contraseña para continuar.
                </p>
                <input type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)}
                  placeholder="Contraseña" onKeyDown={e => e.key === "Enter" && handleAdminAuth()}
                  style={{ maxWidth: 300, margin: "0 auto 16px", display: "block" }} />
                <PrimaryBtn onClick={handleAdminAuth} icon="login">Entrar</PrimaryBtn>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h3 style={{ fontSize: 20, fontWeight: 900 }}>Panel Admin</h3>
                  <button onClick={() => { setShowAdmin(false); setAdminAuth(false); setAdminPass(""); cancelEditColab(); }} style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "8px 14px", borderRadius: "var(--r-pill)",
                    background: "var(--surface-low)", border: "1.5px solid var(--outline)",
                    color: "var(--text-muted)", fontSize: 14, fontWeight: 700,
                  }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                    Cerrar
                  </button>
                </div>

                {/* Admin tabs */}
                <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
                  {ADMIN_TABS.map(t => (
                    <button key={t.key} onClick={() => setAdminTab(t.key)} style={{
                      padding: "9px 18px", borderRadius: "var(--r-pill)",
                      border: "2px solid",
                      borderColor: adminTab === t.key ? "var(--primary)" : "var(--outline)",
                      background: adminTab === t.key ? "var(--primary-soft)" : "var(--surface-low)",
                      color: adminTab === t.key ? "var(--primary)" : "var(--text-muted)",
                      fontSize: 14, fontWeight: 800, transition: "all 0.15s",
                    }}>{t.label}</button>
                  ))}
                </div>

                {loadingData && <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 24 }}>Cargando...</p>}

                {adminTab === "reportes" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      gap: 12, flexWrap: "wrap", marginBottom: 4,
                    }}>
                      <div>
                        <h4 style={{ fontSize: 16, fontWeight: 900, margin: 0 }}>Reportes completos</h4>
                        <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
                          {reportes.length} reportes registrados
                        </p>
                      </div>
                      <button onClick={() => setAdminTab("bugs")} style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "9px 14px", borderRadius: "var(--r-pill)",
                        background: "var(--primary)", color: "#fff", border: "none",
                        fontSize: 13, fontWeight: 800,
                      }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>table_view</span>
                        Bugs ({bugReportes.length})
                      </button>
                    </div>
                    {reportes.length === 0 && !loadingData && (
                      <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>Sin reportes aún.</p>
                    )}
                    {reportes.length < 0 && reportes.map(r => {
                      const p = PRIORIDAD_OPTIONS.find(o => o.value === r.prioridad);
                      return (
                        <div key={r.id} style={{
                          background: "var(--surface-low)", borderRadius: "var(--r-lg)",
                          padding: "16px", border: "1.5px solid var(--outline)",
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                            <span style={{ fontWeight: 800, fontSize: 15 }}>{r.titulo}</span>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {p && (
                                <span style={{
                                  fontSize: 11, fontWeight: 800, padding: "3px 9px",
                                  borderRadius: "var(--r-pill)", background: p.bg, color: p.color,
                                }}>{p.label.toUpperCase()}</span>
                              )}
                              <span style={{
                                fontSize: 11, fontWeight: 700, padding: "3px 9px",
                                borderRadius: "var(--r-pill)", background: "var(--primary-soft)", color: "var(--primary)",
                              }}>{r.tipo}</span>
                              <span style={{
                                fontSize: 11, fontWeight: 700, padding: "3px 9px",
                                borderRadius: "var(--r-pill)", background: "var(--green-soft)", color: "var(--green)",
                              }}>{r.estado}</span>
                            </div>
                          </div>
                          <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 6, lineHeight: 1.5 }}>{r.descripcion}</p>
                          <div style={{ fontSize: 12, color: "var(--outline-strong)" }}>
                            {r.nombre && `👤 ${r.nombre}`}{r.email && ` · ${r.email}`}{r.dispositivo && ` · 📱 ${r.dispositivo}`}
                          </div>
                        </div>
                      );
                    })}
                    {reportes.map(r => <ReportCardFull key={r.id} r={r} />)}
                  </div>
                )}
                {adminTab === "bugs" && (
                  <BugReportsTable reportes={bugReportes} />
                )}
                {adminTab === "colaboradores" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    {/* Existing collaborators list */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {colaboradores.length === 0 && !loadingData && (
                        <p style={{ gridColumn: "1/-1", color: "var(--text-muted)", padding: 24 }}>Sin colaboradores aún.</p>
                      )}
                      {colaboradores.map(c => (
                        <AdminColabCard key={c.id} c={c} onEdit={() => startEditColab(c)} />
                      ))}
                    </div>

                    {colabEditSuccess && (
                      <Alert color="var(--green)" bg="var(--green-soft)" icon="check_circle">
                        Colaborador actualizado.
                      </Alert>
                    )}

                    {editingColabId && (
                      <div style={{
                        background: "var(--surface-low)", borderRadius: "var(--r-xl)",
                        padding: 20, border: "1.5px solid var(--outline)",
                        display: "flex", flexDirection: "column", gap: 14,
                      }}>
                        <h4 style={{ fontSize: 16, fontWeight: 900, color: "var(--text)", margin: 0 }}>
                          Editar colaborador
                        </h4>
                        <ColabFormFields form={editingColabForm} setForm={setEditingColabForm} />
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                          <SecondaryBtn onClick={cancelEditColab} icon="close">Cancelar</SecondaryBtn>
                          <PrimaryBtn onClick={handleColabUpdate} disabled={colabEditSending} icon="save">
                            {colabEditSending ? "Guardando..." : "Guardar cambios"}
                          </PrimaryBtn>
                        </div>
                      </div>
                    )}

                    {/* Add collaborator form (admin only) */}
                    <div style={{
                      background: "var(--surface-low)", borderRadius: "var(--r-xl)",
                      padding: 20, border: "1.5px solid var(--outline)",
                      display: "flex", flexDirection: "column", gap: 14,
                    }}>
                      <h4 style={{ fontSize: 16, fontWeight: 900, color: "var(--text)", margin: 0 }}>
                        Agregar colaborador
                      </h4>

                      {colabSuccess && (
                        <Alert color="var(--green)" bg="var(--green-soft)" icon="check_circle">
                          ¡Colaborador agregado exitosamente!
                        </Alert>
                      )}

                      <Row2>
                        <Field label="Nombre *">
                          <input value={colabForm.nombre} onChange={e => setColabForm(f => ({ ...f, nombre: e.target.value }))}
                            placeholder="Nombre completo" />
                        </Field>
                        <Field label="Rol *">
                          <input value={colabForm.rol} onChange={e => setColabForm(f => ({ ...f, rol: e.target.value }))}
                            placeholder="Dev, Diseño, QA..." />
                        </Field>
                      </Row2>
                      <Field label="Descripción (opcional)">
                        <textarea value={colabForm.descripcion} onChange={e => setColabForm(f => ({ ...f, descripcion: e.target.value }))}
                          placeholder="¿En qué contribuyó?" rows={2} />
                      </Field>
                      <Row2>
                        <Field label="Usuario GitHub (opcional)">
                          <input value={colabForm.github} onChange={e => setColabForm(f => ({ ...f, github: e.target.value }))}
                            placeholder="tuusuario" />
                        </Field>
                        <Field label="URL LinkedIn (opcional)">
                          <input value={colabForm.linkedin} onChange={e => setColabForm(f => ({ ...f, linkedin: e.target.value }))}
                            placeholder="linkedin.com/in/..." />
                        </Field>
                      </Row2>
                      <Field label="URL de foto/avatar (opcional)">
                        <input value={colabForm.avatar} onChange={e => setColabForm(f => ({ ...f, avatar: e.target.value }))}
                          placeholder="https://..." />
                      </Field>
                      <PrimaryBtn onClick={handleColabSubmit} disabled={colabSending} icon="person_add">
                        {colabSending ? "Guardando..." : "Agregar colaborador"}
                      </PrimaryBtn>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Sub-components ───────────────────────── */

function Card({ children }) {
  return (
    <div style={{
      background: "var(--surface)", borderRadius: "var(--r-2xl)",
      padding: "24px", border: "1.5px solid var(--outline)",
      display: "flex", flexDirection: "column", gap: 16,
      boxShadow: "0 4px 24px var(--shadow)",
    }}>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 800, color: "var(--text)", letterSpacing: "0.01em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Row2({ children }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      {children}
    </div>
  );
}

function Alert({ color, bg, icon, children }) {
  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 10,
      padding: "14px 16px", borderRadius: "var(--r-lg)",
      background: bg, border: `1.5px solid ${color}33`,
    }}>
      <span className="material-symbols-outlined"
        style={{ fontSize: 20, color, flexShrink: 0, marginTop: 1, fontVariationSettings: "'FILL' 1" }}>
        {icon}
      </span>
      <span style={{ fontSize: 14, fontWeight: 700, color, lineHeight: 1.5 }}>{children}</span>
    </div>
  );
}

function TipoBtn({ o, selected, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding: "11px 12px", borderRadius: "var(--r-md)",
      border: "2px solid", textAlign: "left",
      borderColor: selected ? "var(--primary)" : "var(--outline)",
      background: selected ? "var(--primary-soft)" : "var(--surface-low)",
      color: selected ? "var(--primary)" : "var(--text-muted)",
      fontSize: 13, fontWeight: 700, transition: "all 0.15s",
      lineHeight: 1.3,
    }}>
      {o.label}
    </button>
  );
}

function PrimaryBtn({ onClick, disabled, icon, children }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: "100%", padding: "15px",
      borderRadius: "var(--r-pill)",
      background: disabled ? "var(--outline-strong)" : "var(--primary)",
      color: "#fff", border: "none",
      fontSize: 15, fontWeight: 800,
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      boxShadow: disabled ? "none" : "0 4px 18px rgba(16,74,240,0.30)",
      transition: "all 0.2s",
      cursor: disabled ? "not-allowed" : "pointer",
    }}>
      {icon && <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{icon}</span>}
      {children}
    </button>
  );
}

function SecondaryBtn({ onClick, icon, children }) {
  return (
    <button onClick={onClick} style={{
      width: "100%", padding: "15px",
      borderRadius: "var(--r-pill)",
      background: "var(--surface)",
      color: "var(--text-muted)",
      border: "1.5px solid var(--outline)",
      fontSize: 15, fontWeight: 800,
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    }}>
      {icon && <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{icon}</span>}
      {children}
    </button>
  );
}

function ReportCardFull({ r }) {
  const p = getPriority(r.prioridad);
  const extraFields = Object.entries(r).filter(([key]) => !KNOWN_REPORT_FIELDS.includes(key));

  return (
    <div style={{
      background: "var(--surface-low)", borderRadius: "var(--r-lg)",
      padding: "16px", border: "1.5px solid var(--outline)",
      display: "flex", flexDirection: "column", gap: 12,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div>
          <div style={{ fontWeight: 900, fontSize: 16, color: "var(--text)", lineHeight: 1.3 }}>
            {r.titulo || "Sin titulo"}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
            {formatDate(r.fecha)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-start" }}>
          {p && (
            <span style={{
              fontSize: 11, fontWeight: 800, padding: "3px 9px",
              borderRadius: "var(--r-pill)", background: p.bg, color: p.color,
            }}>{p.label.toUpperCase()}</span>
          )}
          <span style={{
            fontSize: 11, fontWeight: 700, padding: "3px 9px",
            borderRadius: "var(--r-pill)", background: "var(--primary-soft)", color: "var(--primary)",
          }}>{getTypeLabel(r.tipo)}</span>
          <span style={{
            fontSize: 11, fontWeight: 700, padding: "3px 9px",
            borderRadius: "var(--r-pill)", background: "var(--green-soft)", color: "var(--green)",
          }}>{r.estado || "sin estado"}</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
        <ReportDetail label="Nombre" value={r.nombre} />
        <ReportDetail label="Email" value={r.email} />
        <ReportDetail label="Tipo" value={getTypeLabel(r.tipo)} />
        <ReportDetail label="Prioridad" value={p?.label || r.prioridad} />
        <ReportDetail label="Estado" value={r.estado} />
        <ReportDetail label="Dispositivo" value={r.dispositivo} />
        <ReportDetail label="Version" value={r.version} />
        <ReportDetail label="ID" value={r.id} />
      </div>

      <ReportDetail label="Descripcion" value={r.descripcion} large />
      <ReportDetail label="Pasos para reproducirlo" value={r.pasos} large />

      {extraFields.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
          {extraFields.map(([key, value]) => (
            <ReportDetail key={key} label={key} value={value} />
          ))}
        </div>
      )}
    </div>
  );
}

function ReportDetail({ label, value, large }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--outline)",
      borderRadius: "var(--r-md)",
      padding: "10px 12px",
      minWidth: 0,
    }}>
      <div style={{ fontSize: 11, fontWeight: 900, color: "var(--text-muted)", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{
        marginTop: 4,
        fontSize: 13,
        color: "var(--text)",
        lineHeight: 1.45,
        whiteSpace: large ? "pre-wrap" : "normal",
        overflowWrap: "anywhere",
      }}>
        {formatValue(value)}
      </div>
    </div>
  );
}

function BugReportsTable({ reportes }) {
  const cell = {
    padding: "10px 12px",
    borderBottom: "1px solid var(--outline)",
    verticalAlign: "top",
    fontSize: 12,
    lineHeight: 1.45,
  };
  const head = {
    ...cell,
    color: "var(--text-muted)",
    fontWeight: 900,
    textTransform: "uppercase",
    background: "var(--surface)",
    position: "sticky",
    top: 0,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <h4 style={{ fontSize: 16, fontWeight: 900, margin: 0 }}>Bugs en tabla</h4>
        <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
          {reportes.length} reportes de tipo bug
        </p>
      </div>
      {reportes.length === 0 ? (
        <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>Sin bugs registrados.</p>
      ) : (
        <div style={{
          overflowX: "auto",
          border: "1.5px solid var(--outline)",
          borderRadius: "var(--r-lg)",
          background: "var(--surface-low)",
        }}>
          <table style={{ width: "100%", minWidth: 1100, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={head}>Fecha</th>
                <th style={head}>Titulo</th>
                <th style={head}>Prioridad</th>
                <th style={head}>Estado</th>
                <th style={head}>Contacto</th>
                <th style={head}>Descripcion</th>
                <th style={head}>Pasos</th>
                <th style={head}>Dispositivo</th>
                <th style={head}>Version</th>
              </tr>
            </thead>
            <tbody>
              {reportes.map((r) => {
                const p = getPriority(r.prioridad);
                return (
                  <tr key={r.id}>
                    <td style={cell}>{formatDate(r.fecha)}</td>
                    <td style={{ ...cell, fontWeight: 800 }}>{formatValue(r.titulo)}</td>
                    <td style={cell}>{p?.label || formatValue(r.prioridad)}</td>
                    <td style={cell}>{formatValue(r.estado)}</td>
                    <td style={cell}>{formatValue([r.nombre, r.email].filter(Boolean).join(" / "))}</td>
                    <td style={{ ...cell, whiteSpace: "pre-wrap", minWidth: 220 }}>{formatValue(r.descripcion)}</td>
                    <td style={{ ...cell, whiteSpace: "pre-wrap", minWidth: 220 }}>{formatValue(r.pasos)}</td>
                    <td style={cell}>{formatValue(r.dispositivo)}</td>
                    <td style={cell}>{formatValue(r.version)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdminColabCard({ c, onEdit }) {
  return (
    <div style={{
      background: "var(--surface-low)", borderRadius: "var(--r-lg)",
      padding: 14, border: "1.5px solid var(--outline)",
      display: "flex", flexDirection: "column", gap: 8,
    }}>
      <div>
        <div style={{ fontWeight: 800, fontSize: 14 }}>{c.nombre}</div>
        <div style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700, marginTop: 2 }}>{c.rol}</div>
      </div>
      {c.descripcion && <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.45 }}>{c.descripcion}</p>}
      <button onClick={onEdit} style={{
        alignSelf: "flex-start",
        display: "flex", alignItems: "center", gap: 5,
        padding: "7px 11px", borderRadius: "var(--r-pill)",
        background: "var(--surface)", border: "1.5px solid var(--outline)",
        color: "var(--primary)", fontSize: 12, fontWeight: 800,
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>edit</span>
        Editar
      </button>
    </div>
  );
}

function ColabFormFields({ form, setForm }) {
  return (
    <>
      <Row2>
        <Field label="Nombre *">
          <input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
            placeholder="Nombre completo" />
        </Field>
        <Field label="Rol *">
          <input value={form.rol} onChange={e => setForm(f => ({ ...f, rol: e.target.value }))}
            placeholder="Dev, Diseno, QA..." />
        </Field>
      </Row2>
      <Field label="Descripcion (opcional)">
        <textarea value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
          placeholder="En que contribuyo?" rows={2} />
      </Field>
      <Row2>
        <Field label="Usuario GitHub (opcional)">
          <input value={form.github} onChange={e => setForm(f => ({ ...f, github: e.target.value }))}
            placeholder="tuusuario" />
        </Field>
        <Field label="URL LinkedIn (opcional)">
          <input value={form.linkedin} onChange={e => setForm(f => ({ ...f, linkedin: e.target.value }))}
            placeholder="linkedin.com/in/..." />
        </Field>
      </Row2>
      <Field label="URL de foto/avatar (opcional)">
        <input value={form.avatar} onChange={e => setForm(f => ({ ...f, avatar: e.target.value }))}
          placeholder="https://..." />
      </Field>
    </>
  );
}

function ColabCard({ c, getInitials }) {
  return (
    <div style={{
      background: "var(--surface)", borderRadius: "var(--r-xl)",
      padding: 20, border: "1.5px solid var(--outline)",
      boxShadow: "0 2px 12px var(--shadow)",
      transition: "transform 0.2s, box-shadow 0.2s",
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 24px var(--shadow-md)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 2px 12px var(--shadow)"; }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        {c.avatar ? (
          <img src={c.avatar} alt={c.nombre} style={{ width: 48, height: 48, borderRadius: "var(--r-md)", objectFit: "cover" }} />
        ) : (
          <div style={{
            width: 48, height: 48, borderRadius: "var(--r-md)",
            background: "var(--primary)", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, fontWeight: 900,
          }}>{getInitials(c.nombre)}</div>
        )}
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: "var(--text)" }}>{c.nombre}</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", marginTop: 2 }}>{c.rol}</div>
        </div>
      </div>
      {c.descripcion && (
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>{c.descripcion}</p>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {c.github && (
          <a href={`https://github.com/${c.github}`} target="_blank" rel="noreferrer" style={{
            fontSize: 12, fontWeight: 700, textDecoration: "none",
            padding: "5px 12px", borderRadius: "var(--r-pill)",
            background: "var(--surface-low)", color: "var(--text)",
            border: "1.5px solid var(--outline)", display: "flex", alignItems: "center", gap: 4,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>code</span>
            GitHub
          </a>
        )}
        {c.linkedin && (
          <a href={c.linkedin} target="_blank" rel="noreferrer" style={{
            fontSize: 12, fontWeight: 700, textDecoration: "none",
            padding: "5px 12px", borderRadius: "var(--r-pill)",
            background: "var(--primary-soft)", color: "var(--primary)",
            border: "1.5px solid rgba(16,74,240,0.2)", display: "flex", alignItems: "center", gap: 4,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>person</span>
            LinkedIn
          </a>
        )}
      </div>
    </div>
  );
}
