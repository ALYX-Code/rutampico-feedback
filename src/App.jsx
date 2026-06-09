import { useState, useEffect } from "react";
import { initializeApp } from "firebase/app"
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyCJDi7DYL1xhz9hEy1bALP_P6mG81EaCHo",
  authDomain: "rutampico-feedback.firebaseapp.com",
  projectId: "rutampico-feedback",
  storageBucket: "rutampico-feedback.firebasestorage.app",
  messagingSenderId: "1001305475342",
  appId: "1:1001305475342:web:bf99c64e4113f1dbeb6f5f",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const TIPO_OPTIONS = [
  { value: "bug", label: "🐛 Bug / Error técnico" },
  { value: "ui", label: "🎨 Problema de interfaz" },
  { value: "ruta", label: "🚌 Ruta incorrecta o faltante" },
  { value: "rendimiento", label: "⚡ Rendimiento / Lentitud" },
  { value: "mejora", label: "✨ Sugerencia de mejora" },
  { value: "otro", label: "💬 Otro" },
];

const PRIORIDAD_OPTIONS = [
  { value: "baja", label: "Baja", color: "#22c55e" },
  { value: "media", label: "Media", color: "#f59e0b" },
  { value: "alta", label: "Alta", color: "#ef4444" },
];

const initialForm = {
  nombre: "",
  email: "",
  tipo: "",
  prioridad: "media",
  titulo: "",
  descripcion: "",
  pasos: "",
  dispositivo: "",
  version: "",
};

export default function App() {
  const [tab, setTab] = useState("reportes");
  const [form, setForm] = useState(initialForm);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [reportes, setReportes] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Admin modal
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminTab, setAdminTab] = useState("reportes");

  // Colaborador form
  const [colabForm, setColabForm] = useState({
    nombre: "",
    rol: "",
    descripcion: "",
    github: "",
    linkedin: "",
    avatar: "",
  });
  const [colabSending, setColabSending] = useState(false);
  const [colabSuccess, setColabSuccess] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async () => {
    if (!form.tipo || !form.titulo || !form.descripcion) {
      setError("Por favor completa los campos obligatorios: tipo, título y descripción.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await addDoc(collection(db, "reportes"), {
        ...form,
        fecha: serverTimestamp(),
        estado: "pendiente",
      });
      setSuccess(true);
      setForm(initialForm);
      setTimeout(() => setSuccess(false), 4000);
    } catch (e) {
      setError("Error al enviar. Intenta de nuevo.");
    }
    setSending(false);
  };

  const fetchData = async () => {
    setLoadingData(true);
    try {
      const rSnap = await getDocs(query(collection(db, "reportes"), orderBy("fecha", "desc")));
      setReportes(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      const cSnap = await getDocs(collection(db, "colaboradores"));
      setColaboradores(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {}
    setLoadingData(false);
  };

  useEffect(() => {
    if (tab === "colaboradores") fetchData();
  }, [tab]);

  const handleColabSubmit = async () => {
    if (!colabForm.nombre || !colabForm.rol) {
      return;
    }
    setColabSending(true);
    try {
      await addDoc(collection(db, "colaboradores"), {
        ...colabForm,
        fecha: serverTimestamp(),
      });
      setColabSuccess(true);
      setColabForm({ nombre: "", rol: "", descripcion: "", github: "", linkedin: "", avatar: "" });
      fetchData();
      setTimeout(() => setColabSuccess(false), 3000);
    } catch {}
    setColabSending(false);
  };

  const handleAdminAuth = () => {
    if (adminPass === "rutampico2024") {
      setAdminAuth(true);
      fetchData();
    } else {
      alert("Contraseña incorrecta");
    }
  };

  const getInitials = (name) =>
    name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const estadoColor = { pendiente: "#6366f1", "en revisión": "#f59e0b", resuelto: "#22c55e" };

  return (
    <div style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif", minHeight: "100vh", background: "#f0f2ff" }}>
      {/* Header */}
      <header style={{
        background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
        padding: "0",
        boxShadow: "0 4px 24px rgba(79,70,229,0.25)",
      }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 24px", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: "rgba(255,255,255,0.18)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22, border: "2px solid rgba(255,255,255,0.3)"
          }}>🚌</div>
          <div>
            <div style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontWeight: 600, letterSpacing: 1.5, textTransform: "uppercase" }}>RuTampico</div>
            <div style={{ color: "#fff", fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>Centro de Feedback</div>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <button onClick={() => setShowAdmin(true)} style={{
              background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)",
              color: "#fff", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600
            }}>⚙ Admin</button>
          </div>
        </div>
        {/* Tabs */}
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 24px", display: "flex", gap: 4 }}>
          {[
            { key: "reportes", label: "🐛 Reportar problema" },
            { key: "colaboradores", label: "👥 Colaboradores" },
          ].map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              background: tab === t.key ? "#fff" : "transparent",
              color: tab === t.key ? "#4f46e5" : "rgba(255,255,255,0.8)",
              border: "none", borderRadius: "10px 10px 0 0",
              padding: "12px 24px", cursor: "pointer", fontSize: 14, fontWeight: 700,
              transition: "all 0.2s",
            }}>{t.label}</button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>

        {/* ── REPORTES TAB ── */}
        {tab === "reportes" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "start" }}>
            {/* Form */}
            <div style={{ background: "#fff", borderRadius: 20, padding: 32, boxShadow: "0 2px 16px rgba(79,70,229,0.08)" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: "#1e1b4b" }}>Envía tu reporte</h2>
              <p style={{ margin: "0 0 28px", color: "#64748b", fontSize: 14 }}>
                Ayúdanos a mejorar RuTampico. Todos los reportes son leídos por el equipo.
              </p>

              {success && (
                <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 12, padding: "14px 18px", marginBottom: 20, color: "#166534", fontWeight: 600, fontSize: 14 }}>
                  ✅ ¡Reporte enviado exitosamente! Gracias por tu ayuda.
                </div>
              )}
              {error && (
                <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 12, padding: "14px 18px", marginBottom: 20, color: "#991b1b", fontSize: 14 }}>
                  ⚠ {error}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="Nombre (opcional)">
                  <input name="nombre" value={form.nombre} onChange={handleChange} placeholder="Tu nombre" style={inputStyle} />
                </Field>
                <Field label="Email (opcional)">
                  <input name="email" value={form.email} onChange={handleChange} placeholder="tu@email.com" type="email" style={inputStyle} />
                </Field>
              </div>

              <Field label="Tipo de reporte *">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {TIPO_OPTIONS.map((o) => (
                    <button key={o.value} onClick={() => setForm((f) => ({ ...f, tipo: o.value }))} style={{
                      padding: "10px 12px", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600, textAlign: "left",
                      border: form.tipo === o.value ? "2px solid #4f46e5" : "2px solid #e2e8f0",
                      background: form.tipo === o.value ? "#eef2ff" : "#f8fafc",
                      color: form.tipo === o.value ? "#4f46e5" : "#475569",
                      transition: "all 0.15s",
                    }}>{o.label}</button>
                  ))}
                </div>
              </Field>

              <Field label="Prioridad">
                <div style={{ display: "flex", gap: 8 }}>
                  {PRIORIDAD_OPTIONS.map((o) => (
                    <button key={o.value} onClick={() => setForm((f) => ({ ...f, prioridad: o.value }))} style={{
                      flex: 1, padding: "9px 0", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 700,
                      border: form.prioridad === o.value ? `2px solid ${o.color}` : "2px solid #e2e8f0",
                      background: form.prioridad === o.value ? `${o.color}18` : "#f8fafc",
                      color: form.prioridad === o.value ? o.color : "#94a3b8",
                      transition: "all 0.15s",
                    }}>{o.label}</button>
                  ))}
                </div>
              </Field>

              <Field label="Título del problema *">
                <input name="titulo" value={form.titulo} onChange={handleChange} placeholder="Describe brevemente el problema" style={inputStyle} />
              </Field>

              <Field label="Descripción detallada *">
                <textarea name="descripcion" value={form.descripcion} onChange={handleChange}
                  placeholder="¿Qué pasó? ¿Qué esperabas que pasara?" rows={4} style={{ ...inputStyle, resize: "vertical" }} />
              </Field>

              <Field label="Pasos para reproducirlo (opcional)">
                <textarea name="pasos" value={form.pasos} onChange={handleChange}
                  placeholder="1. Abrí la app&#10;2. Seleccioné la ruta...&#10;3. El error apareció cuando..." rows={3}
                  style={{ ...inputStyle, resize: "vertical" }} />
              </Field>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="Dispositivo (opcional)">
                  <input name="dispositivo" value={form.dispositivo} onChange={handleChange} placeholder="iPhone 13, Samsung S21..." style={inputStyle} />
                </Field>
                <Field label="Versión de la app (opcional)">
                  <input name="version" value={form.version} onChange={handleChange} placeholder="1.0.0" style={inputStyle} />
                </Field>
              </div>

              <button onClick={handleSubmit} disabled={sending} style={{
                width: "100%", padding: "15px", marginTop: 8,
                background: sending ? "#a5b4fc" : "linear-gradient(135deg, #4f46e5, #7c3aed)",
                color: "#fff", border: "none", borderRadius: 12,
                fontSize: 16, fontWeight: 800, cursor: sending ? "not-allowed" : "pointer",
                boxShadow: "0 4px 16px rgba(79,70,229,0.35)", transition: "all 0.2s",
              }}>
                {sending ? "Enviando..." : "Enviar reporte →"}
              </button>
            </div>

            {/* Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", borderRadius: 20, padding: 24, color: "#fff" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🚌</div>
                <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800 }}>RuTampico</h3>
                <p style={{ margin: 0, fontSize: 13, opacity: 0.85, lineHeight: 1.6 }}>
                  La app de rutas de transporte público de Tampico, Tamps. Hecha con ❤️ para los tampiqueños.
                </p>
              </div>

              <div style={{ background: "#fff", borderRadius: 20, padding: 24, boxShadow: "0 2px 16px rgba(79,70,229,0.08)" }}>
                <h4 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1e1b4b" }}>📋 ¿Qué puedes reportar?</h4>
                {[
                  ["🐛", "Bugs y errores técnicos"],
                  ["🗺", "Rutas incorrectas o faltantes"],
                  ["🎨", "Problemas de interfaz"],
                  ["✨", "Sugerencias de mejora"],
                  ["⚡", "Lentitud o mal rendimiento"],
                ].map(([icon, text]) => (
                  <div key={text} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #f1f5f9", fontSize: 13, color: "#475569" }}>
                    <span style={{ fontSize: 16 }}>{icon}</span> {text}
                  </div>
                ))}
              </div>

              <div style={{ background: "#fef9ff", border: "1px solid #e9d5ff", borderRadius: 20, padding: 20 }}>
                <p style={{ margin: 0, fontSize: 13, color: "#7c3aed", fontWeight: 600, lineHeight: 1.6 }}>
                  💡 Tu reporte ayuda a que más personas en Tampico tengan una mejor experiencia de transporte.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── COLABORADORES TAB ── */}
        {tab === "colaboradores" && (
          <div>
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <h2 style={{ fontSize: 32, fontWeight: 900, color: "#1e1b4b", margin: "0 0 10px" }}>
                Las personas detrás de RuTampico
              </h2>
              <p style={{ color: "#64748b", fontSize: 16, margin: 0 }}>
                Gracias a todos los que hicieron posible este proyecto.
              </p>
            </div>

            {loadingData ? (
              <div style={{ textAlign: "center", padding: 40, color: "#6366f1" }}>Cargando colaboradores...</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20, marginBottom: 40 }}>
                {colaboradores.length === 0 && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 60, color: "#94a3b8" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
                    <p style={{ fontSize: 16 }}>Aún no hay colaboradores. ¡Sé el primero en agregarte!</p>
                  </div>
                )}
                {colaboradores.map((c) => (
                  <div key={c.id} style={{
                    background: "#fff", borderRadius: 20, padding: 24,
                    boxShadow: "0 2px 16px rgba(79,70,229,0.08)",
                    border: "1px solid #e0e7ff",
                    transition: "transform 0.2s, box-shadow 0.2s",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                      {c.avatar ? (
                        <img src={c.avatar} alt={c.nombre} style={{ width: 52, height: 52, borderRadius: 14, objectFit: "cover" }} />
                      ) : (
                        <div style={{
                          width: 52, height: 52, borderRadius: 14,
                          background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: "#fff", fontSize: 18, fontWeight: 800,
                        }}>{getInitials(c.nombre)}</div>
                      )}
                      <div>
                        <div style={{ fontWeight: 800, color: "#1e1b4b", fontSize: 16 }}>{c.nombre}</div>
                        <div style={{ fontSize: 12, color: "#6366f1", fontWeight: 600 }}>{c.rol}</div>
                      </div>
                    </div>
                    {c.descripcion && (
                      <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b", lineHeight: 1.6 }}>{c.descripcion}</p>
                    )}
                    <div style={{ display: "flex", gap: 8 }}>
                      {c.github && (
                        <a href={`https://github.com/${c.github}`} target="_blank" rel="noreferrer" style={{
                          fontSize: 12, color: "#4f46e5", fontWeight: 600, textDecoration: "none",
                          background: "#eef2ff", borderRadius: 8, padding: "5px 10px",
                        }}>GitHub</a>
                      )}
                      {c.linkedin && (
                        <a href={c.linkedin} target="_blank" rel="noreferrer" style={{
                          fontSize: 12, color: "#0077b5", fontWeight: 600, textDecoration: "none",
                          background: "#e0f2fe", borderRadius: 8, padding: "5px 10px",
                        }}>LinkedIn</a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add collaborator form */}
            <div style={{ background: "#fff", borderRadius: 20, padding: 32, boxShadow: "0 2px 16px rgba(79,70,229,0.08)", maxWidth: 600, margin: "0 auto" }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800, color: "#1e1b4b" }}>¿Colaboraste en RuTampico?</h3>
              <p style={{ margin: "0 0 24px", color: "#64748b", fontSize: 14 }}>Agrega tu nombre a la lista de colaboradores.</p>

              {colabSuccess && (
                <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 12, padding: "14px 18px", marginBottom: 20, color: "#166534", fontWeight: 600, fontSize: 14 }}>
                  ✅ ¡Colaborador agregado!
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="Nombre *">
                  <input value={colabForm.nombre} onChange={e => setColabForm(f => ({ ...f, nombre: e.target.value }))}
                    placeholder="Tu nombre completo" style={inputStyle} />
                </Field>
                <Field label="Rol *">
                  <input value={colabForm.rol} onChange={e => setColabForm(f => ({ ...f, rol: e.target.value }))}
                    placeholder="Dev, Diseñador, QA..." style={inputStyle} />
                </Field>
              </div>
              <Field label="Descripción (opcional)">
                <textarea value={colabForm.descripcion} onChange={e => setColabForm(f => ({ ...f, descripcion: e.target.value }))}
                  placeholder="¿En qué contribuiste?" rows={2} style={{ ...inputStyle, resize: "vertical" }} />
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="Usuario GitHub (opcional)">
                  <input value={colabForm.github} onChange={e => setColabForm(f => ({ ...f, github: e.target.value }))}
                    placeholder="tuusuario" style={inputStyle} />
                </Field>
                <Field label="URL LinkedIn (opcional)">
                  <input value={colabForm.linkedin} onChange={e => setColabForm(f => ({ ...f, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/..." style={inputStyle} />
                </Field>
              </div>
              <Field label="URL de foto/avatar (opcional)">
                <input value={colabForm.avatar} onChange={e => setColabForm(f => ({ ...f, avatar: e.target.value }))}
                  placeholder="https://..." style={inputStyle} />
              </Field>
              <button onClick={handleColabSubmit} disabled={colabSending} style={{
                width: "100%", padding: "14px",
                background: colabSending ? "#a5b4fc" : "linear-gradient(135deg, #4f46e5, #7c3aed)",
                color: "#fff", border: "none", borderRadius: 12,
                fontSize: 15, fontWeight: 800, cursor: colabSending ? "not-allowed" : "pointer",
                boxShadow: "0 4px 16px rgba(79,70,229,0.3)",
              }}>
                {colabSending ? "Guardando..." : "Agregar colaborador →"}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Admin Modal */}
      {showAdmin && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(15,10,40,0.6)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20,
        }} onClick={(e) => e.target === e.currentTarget && setShowAdmin(false)}>
          <div style={{ background: "#fff", borderRadius: 24, padding: 32, width: "100%", maxWidth: 800, maxHeight: "90vh", overflowY: "auto" }}>
            {!adminAuth ? (
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
                <h3 style={{ margin: "0 0 8px", color: "#1e1b4b" }}>Panel de administración</h3>
                <p style={{ color: "#64748b", marginBottom: 20, fontSize: 14 }}>Ingresa la contraseña para continuar</p>
                <input type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)}
                  placeholder="Contraseña" onKeyDown={e => e.key === "Enter" && handleAdminAuth()}
                  style={{ ...inputStyle, maxWidth: 280, margin: "0 auto 16px", display: "block" }} />
                <button onClick={handleAdminAuth} style={{
                  background: "linear-gradient(135deg, #4f46e5, #7c3aed)", color: "#fff",
                  border: "none", borderRadius: 10, padding: "12px 32px", cursor: "pointer", fontWeight: 700,
                }}>Entrar</button>
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                  <h3 style={{ margin: 0, color: "#1e1b4b", fontSize: 20, fontWeight: 800 }}>📊 Panel Admin</h3>
                  <button onClick={() => { setShowAdmin(false); setAdminAuth(false); setAdminPass(""); }}
                    style={{ background: "#f1f5f9", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 600, color: "#475569" }}>
                    Cerrar ✕
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
                  {["reportes", "colaboradores"].map(t => (
                    <button key={t} onClick={() => setAdminTab(t)} style={{
                      padding: "9px 20px", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 14,
                      border: adminTab === t ? "2px solid #4f46e5" : "2px solid #e2e8f0",
                      background: adminTab === t ? "#eef2ff" : "#f8fafc",
                      color: adminTab === t ? "#4f46e5" : "#64748b",
                    }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
                  ))}
                </div>
                {loadingData && <p style={{ color: "#94a3b8" }}>Cargando...</p>}
                {adminTab === "reportes" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {reportes.length === 0 && !loadingData && <p style={{ color: "#94a3b8" }}>Sin reportes aún.</p>}
                    {reportes.map(r => (
                      <div key={r.id} style={{ background: "#f8fafc", borderRadius: 14, padding: 18, border: "1px solid #e2e8f0" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                          <div>
                            <span style={{ fontWeight: 800, color: "#1e1b4b", fontSize: 15 }}>{r.titulo}</span>
                            <span style={{
                              marginLeft: 10, fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 6,
                              background: r.prioridad === "alta" ? "#fef2f2" : r.prioridad === "media" ? "#fffbeb" : "#f0fdf4",
                              color: r.prioridad === "alta" ? "#ef4444" : r.prioridad === "media" ? "#f59e0b" : "#22c55e",
                            }}>{r.prioridad?.toUpperCase()}</span>
                          </div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 11, background: "#eef2ff", color: "#4f46e5", padding: "3px 8px", borderRadius: 6, fontWeight: 600 }}>{r.tipo}</span>
                            <span style={{ fontSize: 11, background: "#f0fdf4", color: "#22c55e", padding: "3px 8px", borderRadius: 6, fontWeight: 600 }}>{r.estado}</span>
                          </div>
                        </div>
                        <p style={{ margin: "0 0 8px", color: "#475569", fontSize: 13 }}>{r.descripcion}</p>
                        <div style={{ fontSize: 12, color: "#94a3b8" }}>
                          {r.nombre && `👤 ${r.nombre}`} {r.email && `· ${r.email}`} {r.dispositivo && `· 📱 ${r.dispositivo}`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {adminTab === "colaboradores" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {colaboradores.length === 0 && !loadingData && <p style={{ color: "#94a3b8", gridColumn: "1/-1" }}>Sin colaboradores aún.</p>}
                    {colaboradores.map(c => (
                      <div key={c.id} style={{ background: "#f8fafc", borderRadius: 14, padding: 16, border: "1px solid #e2e8f0" }}>
                        <div style={{ fontWeight: 800, color: "#1e1b4b" }}>{c.nombre}</div>
                        <div style={{ fontSize: 12, color: "#6366f1", fontWeight: 600, marginBottom: 4 }}>{c.rol}</div>
                        {c.descripcion && <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>{c.descripcion}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <footer style={{ textAlign: "center", padding: "32px 24px", color: "#94a3b8", fontSize: 13 }}>
        Hecho con ❤️ para Tampico · RuTampico © 2024
      </footer>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "11px 14px", borderRadius: 10, fontSize: 14,
  border: "2px solid #e2e8f0", outline: "none", color: "#1e293b",
  background: "#f8fafc", boxSizing: "border-box",
  transition: "border-color 0.15s",
};