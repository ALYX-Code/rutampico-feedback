import { useState, useEffect, useRef, useId } from "react";
import glyphs from "./iconGlyphs.json";
import { emptyReport, emptyContact, buildReportPayload, buildContactPayload } from "./reportPayload";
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
  { value: "bug", label: "Bug / Error técnico", icon: "bug-outline" },
  { value: "ui", label: "Problema de interfaz", icon: "color-palette-outline" },
  { value: "ruta", label: "Ruta incorrecta o faltante", icon: "bus-outline" },
  { value: "rendimiento", label: "Rendimiento / Lentitud", icon: "speedometer-outline" },
  { value: "mejora", label: "Sugerencia de mejora", icon: "sparkles-outline" },
  { value: "otro", label: "Otro", icon: "chatbubble-ellipses-outline" },
];
const PRIORIDAD_OPTIONS = [
  { value: "baja",  label: "Baja",  color: "var(--green)", bg: "var(--green-soft)" },
  { value: "media", label: "Media", color: "var(--warning)", bg: "var(--warning-soft)" },
  { value: "alta",  label: "Alta",  color: "var(--error)", bg: "var(--error-soft)" },
];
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
  titulo: "Título",
  descripcion: "Descripción",
  pasos: "Pasos",
  dispositivo: "Dispositivo",
  version: "Versión",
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
  const [form, setForm] = useState(emptyReport);
  const [contact, setContact] = useState(emptyContact);
  const [reportStep, setReportStep] = useState("report");
  const savedReport = useRef(null);
  const submitting = useRef(false);
  const stepHeading = useRef(null);
  const [sending,       setSending]       = useState(false);
  const [error,         setError]         = useState("");
  const [reportes,      setReportes]      = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [loadingData,   setLoadingData]   = useState(false);
  const [dataError, setDataError] = useState("");
  const [showAdmin,     setShowAdmin]     = useState(false);
  const [adminPass,     setAdminPass]     = useState("");
  const [adminError, setAdminError] = useState("");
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

  useEffect(() => {
    if (tab === "reportes" && reportStep !== "report") {
      window.scrollTo({ top: 0, behavior: "auto" });
      stepHeading.current?.focus({ preventScroll: true });
    }
  }, [tab, reportStep]);

  const handleSubmit = async () => {
    if (submitting.current || reportStep !== "report") return;
    if (!form.tipo || !form.descripcion.trim()) {
      setError("Selecciona el tipo de problema y cuéntanos qué ocurrió.");
      return;
    }
    submitting.current = true;
    setSending(true);
    setError("");
    try {
      // Await the first Firestore write before requesting any contact data.
      savedReport.current = await addDoc(collection(db, "reportes"), {
        ...buildReportPayload(form), fecha: serverTimestamp(),
      });
      setForm(emptyReport);
      setReportStep("contact");
    } catch {
      setError("No se pudo enviar el reporte. Intenta de nuevo.");
    } finally {
      submitting.current = false;
      setSending(false);
    }
  };

  function finishReport() {
    savedReport.current = null;
    setContact(emptyContact);
    setError("");
    setReportStep("thanks");
  }

  const handleContactSubmit = async () => {
    if (submitting.current || reportStep !== "contact" || !savedReport.current) return;
    const payload = buildContactPayload(contact);
    if (!payload.nombre && !payload.email) {
      finishReport();
      return;
    }
    submitting.current = true;
    setSending(true);
    setError("");
    try {
      // Update only the two optional contact fields on the report just created.
      await updateDoc(savedReport.current, payload);
      finishReport();
    } catch {
      setError("Tu reporte ya está guardado. No pudimos guardar tus datos de contacto. Puedes reintentar u omitir este paso.");
    } finally {
      submitting.current = false;
      setSending(false);
    }
  };

  const fetchData = async (includeReports = true) => {
    setLoadingData(true);
    setDataError("");
    try {
      if (includeReports) {
        const rSnap = await getDocs(query(collection(db, "reportes"), orderBy("fecha", "desc")));
        setReportes(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
      const cSnap = await getDocs(collection(db, "colaboradores"));
      setColaboradores(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error("Error loading feedback data", err);
      setDataError("No se pudo cargar la información. Intenta de nuevo.");
    }
    setLoadingData(false);
  };

  useEffect(() => {
    if (tab !== "colaboradores") return;
    const timer = setTimeout(() => fetchData(false), 0);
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
    else setAdminError("Contraseña incorrecta.");
  };


  function closeAdmin() {
    setShowAdmin(false);
    setAdminAuth(false);
    setAdminPass("");
    setAdminError("");
    cancelEditColab();
  }

  const navigation = [
    { key: "reportes", icon: "bug-outline", label: "Reportar problema" },
    { key: "colaboradores", icon: "people-outline", label: "Colaboradores" },
  ];
  const title = tab === "colaboradores" ? "Colaboradores"
    : reportStep === "report" ? "Reportar un problema" : "Reporte enviado";
  const description = tab === "colaboradores"
    ? "Conoce a las personas que hacen posible RuTAMPICO."
    : reportStep === "report" ? "Cuéntanos qué ocurrió para ayudarnos a mejorar RuTAMPICO."
    : "Tu reporte ya está guardado.";

  return (
    <div className="feedback-app">
      <aside className="sidebar" aria-label="Navegación de Feedback">
        <Brand />
        <p className="sidebar-caption">Feedback</p>
        <Navigation items={navigation} tab={tab} onSelect={setTab} />
        <button className="nav-item admin-nav" type="button" onClick={() => setShowAdmin(true)}>
          <Icon name="shield-checkmark-outline" />
          <span>Administración</span>
        </button>
      </aside>

      <div className="workspace">
        <header className="top-sheet">
          <div className="top-sheet-inner">
            <div className="top-sheet-brand">
              <Brand />
              <button className="icon-button header-admin" aria-label="Administración" type="button" onClick={() => setShowAdmin(true)}>
                <Icon name="shield-checkmark-outline" />
              </button>
            </div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </header>

        <main className={`workspace-content ${tab === "reportes" ? "report-workspace" : ""}`}>
          <div className="desktop-heading">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>

          {tab === "reportes" && reportStep === "report" && (
            <div className="report-flow">
              <form className="panel report-form" noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
                <section className="form-section" aria-labelledby="report-details-heading">
                  <div className="section-heading">
                    <h2 id="report-details-heading">¿Qué problema encontraste?</h2>
                    <p>Selecciona la opción que mejor lo describe.</p>
                  </div>
                  <fieldset className="choice-field">
                    <legend className="sr-only">Tipo de reporte (obligatorio)</legend>
                    <div className="type-grid">
                      {TIPO_OPTIONS.map(o => (
                        <button type="button" key={o.value}
                          className="type-option" aria-pressed={form.tipo === o.value}
                          onClick={() => setForm(f => ({ ...f, tipo: o.value }))}>
                          <Icon name={o.icon} />
                          <span>{o.label}</span>
                          {form.tipo === o.value && <Icon name="checkmark" className="choice-check" />}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <Field label="¿Qué ocurrió? *">
                    <textarea name="descripcion" aria-required="true" value={form.descripcion} onChange={handleChange}
                      placeholder="Describe qué pasó y qué esperabas que ocurriera." rows={3} />
                  </Field>
                  <details className="optional-details">
                    <summary><span>Añadir detalles técnicos <small>(opcional)</small></span><Icon name="chevron-back" className="details-chevron" /></summary>
                    <div className="optional-fields">
                      <Field label="¿Cómo podemos reproducirlo? (opcional)">
                        <textarea name="pasos" value={form.pasos} onChange={handleChange}
                          placeholder={"1. Abrí la app\n2. Seleccioné la ruta...\n3. El error apareció cuando..."} rows={3} />
                      </Field>
                      <Row2>
                        <Field label="Dispositivo (opcional)">
                          <input name="dispositivo" value={form.dispositivo} onChange={handleChange} placeholder="iPhone 13, Samsung S21..." />
                        </Field>
                        <Field label="Versión de la app (opcional)">
                          <input name="version" value={form.version} onChange={handleChange} placeholder="1.0.0" />
                        </Field>
                      </Row2>
                    </div>
                  </details>
                </section>
                {error && <Alert tone="error" icon="alert-circle-outline">{error}</Alert>}
                <div className="form-actions">
                  <p className="muted"><Icon name="information-circle-outline" /> No se requieren datos personales.</p>
                  <PrimaryBtn type="submit" disabled={sending} icon="send">{sending ? "Enviando..." : "Enviar reporte"}</PrimaryBtn>
                </div>
              </form>
            </div>
          )}

          {tab === "reportes" && reportStep === "contact" && (
            <section className="panel feedback-step">
              <div className="feedback-step-heading">
                <div className="feedback-step-icon"><Icon name="checkmark-circle-outline" /></div>
                <h2 ref={stepHeading} tabIndex={-1}>¿Podemos contactarte?</h2>
                <p>Si necesitamos aclarar algún detalle, nos ayudaría contar con tus datos. Es completamente opcional.</p>
              </div>
              <form className="contact-form" onSubmit={e => { e.preventDefault(); handleContactSubmit(); }}>
                <Field label="Nombre (opcional)">
                  <input name="nombre" value={contact.nombre} onChange={e => setContact(c => ({ ...c, nombre: e.target.value }))}
                    placeholder="Tu nombre" autoComplete="name" />
                </Field>
                <Field label="Correo electrónico (opcional)">
                  <input name="email" value={contact.email} onChange={e => setContact(c => ({ ...c, email: e.target.value }))}
                    placeholder="tu@email.com" type="email" autoComplete="email" />
                </Field>
                {error && <Alert tone="error" icon="alert-circle-outline">{error}</Alert>}
                <div className="contact-actions">
                  <SecondaryBtn disabled={sending} onClick={finishReport}>Omitir</SecondaryBtn>
                  <PrimaryBtn type="submit" disabled={sending}>{sending ? "Guardando..." : "Guardar datos"}</PrimaryBtn>
                </div>
              </form>
            </section>
          )}

          {tab === "reportes" && reportStep === "thanks" && (
            <section className="panel feedback-step feedback-thanks">
              <div className="feedback-step-icon"><Icon name="checkmark-circle-outline" /></div>
              <h2 ref={stepHeading} tabIndex={-1}>¡Gracias por tus comentarios!</h2>
              <p>Con ellos podemos mejorar RuTAMPICO.</p>
              <SecondaryBtn onClick={() => { setError(""); setReportStep("report"); window.scrollTo({ top: 0, behavior: "auto" }); }}>Enviar otro reporte</SecondaryBtn>
            </section>
          )}

          {tab === "colaboradores" && (
            <>
              {loadingData ? <Loading /> : dataError ? (
                <div className="panel empty">
                  <Icon name="alert-circle-outline" />
                  <p>{dataError}</p>
                  <SecondaryBtn icon="refresh" onClick={() => fetchData(false)}>Reintentar</SecondaryBtn>
                </div>
              ) : colaboradores.length === 0 ? (
                <Empty icon="people-outline" title="Aún no hay colaboradores." description="Aquí aparecerán las personas que contribuyen al proyecto." />
              ) : (
                <div className="collaborator-grid">
                  {colaboradores.map(c => <ColabCard key={c.id} c={c} />)}
                </div>
              )}
              <p className="collaborator-note muted">
                <Icon name="information-circle-outline" />
                Solo el equipo de administración puede agregar o actualizar colaboradores.
              </p>
            </>
          )}

          <footer>Hecho para Tampico, Cd. Madero y Altamira · RuTAMPICO © {new Date().getFullYear()}</footer>
        </main>
      </div>
      <div className="mobile-navigation">
        <Navigation items={navigation} tab={tab} onSelect={setTab} />
      </div>

      {showAdmin && (
        <AdminDialog authenticated={adminAuth} onClose={closeAdmin}>
          {!adminAuth ? (
            <form className="login-form" onSubmit={e => { e.preventDefault(); handleAdminAuth(); }}>
              <div className="login-icon"><Icon name="lock-closed-outline" /></div>
              <p>Ingresa la contraseña para continuar.</p>
              <Field label="Contraseña">
                <input type="password" value={adminPass} onChange={e => { setAdminPass(e.target.value); setAdminError(""); }}
                  placeholder="Contraseña" autoComplete="current-password" autoFocus />
              </Field>
              {adminError && <Alert tone="error" icon="alert-circle-outline">{adminError}</Alert>}
              <PrimaryBtn type="submit" icon="log-in-outline">Entrar</PrimaryBtn>
            </form>
          ) : (
            <>
              <nav className="admin-tabs" aria-label="Secciones de administración">
                {ADMIN_TABS.map(t => <button type="button" key={t.key} aria-pressed={adminTab === t.key}
                  className="admin-tab" onClick={() => setAdminTab(t.key)}>{t.label}</button>)}
              </nav>
              {loadingData && <Loading />}
              {dataError && <Alert tone="error" icon="alert-circle-outline">{dataError} <button type="button" className="text-button" onClick={() => fetchData()}>Reintentar</button></Alert>}
              {adminTab === "reportes" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div className="section-heading">
                      <h2>Reportes completos</h2>
                      <p>{reportes.length} reportes registrados</p>
                    </div>
                    <SecondaryBtn icon="grid-outline" onClick={() => setAdminTab("bugs")}>Bugs ({bugReportes.length})</SecondaryBtn>
                  </div>
                  {!reportes.length && !loadingData && <Empty icon="document-text-outline" title="Sin reportes aún." />}
                  <div className="report-list">{reportes.map(r => <ReportCardFull key={r.id} r={r} />)}</div>
                </section>
              )}
              {adminTab === "bugs" && <BugReportsTable reportes={bugReportes} />}
              {adminTab === "colaboradores" && (
                <section className="admin-section">
                  <div className="section-heading"><h2>Colaboradores</h2><p>{colaboradores.length} colaboradores registrados</p></div>
                  <div className="admin-colab-grid">
                    {colaboradores.map(c => <AdminColabCard key={c.id} c={c} onEdit={() => startEditColab(c)} />)}
                  </div>
                  {!colaboradores.length && !loadingData && <Empty icon="people-outline" title="Sin colaboradores aún." />}
                  {colabEditSuccess && <Alert tone="success" icon="checkmark-circle-outline">Colaborador actualizado.</Alert>}
                  {editingColabId && (
                    <section className="panel admin-form">
                      <h3>Editar colaborador</h3>
                      <ColabFormFields form={editingColabForm} setForm={setEditingColabForm} />
                      <div className="button-row">
                        <SecondaryBtn onClick={cancelEditColab} icon="close">Cancelar</SecondaryBtn>
                        <PrimaryBtn onClick={handleColabUpdate} disabled={colabEditSending} icon="save-outline">{colabEditSending ? "Guardando..." : "Guardar cambios"}</PrimaryBtn>
                      </div>
                    </section>
                  )}
                  <section className="panel admin-form">
                    <h3>Agregar colaborador</h3>
                    {colabSuccess && <Alert tone="success" icon="checkmark-circle-outline">¡Colaborador agregado exitosamente!</Alert>}
                    <ColabFormFields form={colabForm} setForm={setColabForm} />
                    <PrimaryBtn onClick={handleColabSubmit} disabled={colabSending} icon="person-add-outline">{colabSending ? "Guardando..." : "Agregar colaborador"}</PrimaryBtn>
                  </section>
                </section>
              )}
            </>
          )}
        </AdminDialog>
      )}
    </div>
  );
}

function Icon({ name, className = "" }) {
  return <span className={`icon ${className}`} aria-hidden="true">{String.fromCodePoint(glyphs[name])}</span>;
}

function Brand() {
  return <img className="brand-logo" src="/rutampicoWhite.png" alt="RuTAMPICO" />;
}

function Navigation({ items, tab, onSelect }) {
  return (
    <nav className="navigation" aria-label="Secciones de Feedback">
      {items.map(item => (
        <button className="nav-item" type="button" key={item.key} aria-current={tab === item.key ? "page" : undefined}
          onClick={() => onSelect(item.key)}>
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function AdminDialog({ authenticated, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog ref={ref} className={`admin-dialog ${authenticated ? "admin-dialog-workspace" : ""}`} aria-labelledby={titleId}
      onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog-shell">
        <div className="dialog-handle" aria-hidden="true" />
        <header className="dialog-header">
          <h2 id={titleId}>{authenticated ? "Administración" : "Panel de administración"}</h2>
          <button type="button" className="icon-button dialog-close" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  );
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
function Row2({ children }) { return <div className="row-2">{children}</div>; }
function Alert({ tone, icon, children }) {
  return <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}><Icon name={icon} /><div>{children}</div></div>;
}
function PrimaryBtn({ onClick, disabled, icon, children, type = "button" }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="button button-primary">{icon && <Icon name={icon} />}{children}</button>;
}
function SecondaryBtn({ onClick, disabled, icon, children }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="button button-secondary">{icon && <Icon name={icon} />}{children}</button>;
}
function Loading() {
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" /> Cargando…</div>;
}
function Empty({ icon, title, description }) {
  return <div className="panel empty"><Icon name={icon} /><h3>{title}</h3>{description && <p>{description}</p>}</div>;
}

function Badge({ children, color, bg }) {
  return <span className="badge" style={{ color, backgroundColor: bg }}>{children}</span>;
}
function ReportCardFull({ r }) {
  const priority = getPriority(r.prioridad);
  const extraFields = Object.entries(r).filter(([key]) => !KNOWN_REPORT_FIELDS.includes(key));
  return (
    <article className="report-card">
      <header className="report-card-heading">
        <div><h3>{r.titulo || "Sin título"}</h3><p className="muted">{formatDate(r.fecha)}</p></div>
        <div className="badges">
          {priority ? <Badge color={priority.color} bg={priority.bg}>{priority.label}</Badge> : <Badge color="var(--text-muted)" bg="var(--surface-low)">Por clasificar</Badge>}
          <Badge>{getTypeLabel(r.tipo)}</Badge>
          <Badge color="var(--text-secondary)" bg="var(--surface-low)">{r.estado || "Sin estado"}</Badge>
        </div>
      </header>
      <dl className="report-detail-grid">
        <ReportDetail label="Nombre" value={r.nombre} /><ReportDetail label="Email" value={r.email} />
        <ReportDetail label="Tipo" value={getTypeLabel(r.tipo)} /><ReportDetail label="Prioridad" value={priority?.label || r.prioridad || "Por clasificar"} />
        <ReportDetail label="Estado" value={r.estado} /><ReportDetail label="Dispositivo" value={r.dispositivo} />
        <ReportDetail label="Versión" value={r.version} /><ReportDetail label="ID" value={r.id} />
      </dl>
      <dl className="report-detail-text">
        <ReportDetail label="Descripción" value={r.descripcion} /><ReportDetail label="Pasos para reproducirlo" value={r.pasos} />
        {extraFields.map(([key, value]) => <ReportDetail key={key} label={key} value={value} />)}
      </dl>
    </article>
  );
}
function ReportDetail({ label, value }) {
  return <div className="report-detail"><dt>{label}</dt><dd>{formatValue(value)}</dd></div>;
}
function BugReportsTable({ reportes }) {
  const columns = ["Fecha", "Título", "Prioridad", "Estado", "Contacto", "Descripción", "Pasos", "Dispositivo", "Versión"];
  return (
    <section className="admin-section">
      <div className="section-heading"><h2>Bugs</h2><p>{reportes.length} reportes de tipo bug</p></div>
      {reportes.length === 0 ? <Empty icon="bug-outline" title="Sin bugs registrados." /> : (
        <>
          <div className="bug-table" tabIndex={0} role="region" aria-label="Tabla de bugs; desliza para ver todas las columnas">
            <table>
              <thead><tr>{columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead>
              <tbody>{reportes.map(r => {
                const priority = getPriority(r.prioridad);
                const values = [formatDate(r.fecha), formatValue(r.titulo), priority?.label || r.prioridad || "Por clasificar", formatValue(r.estado),
                  formatValue([r.nombre, r.email].filter(Boolean).join(" / ")), formatValue(r.descripcion),
                  formatValue(r.pasos), formatValue(r.dispositivo), formatValue(r.version)];
                return <tr key={r.id}>{values.map((v, index) => <td key={columns[index]}>{v}</td>)}</tr>;
              })}</tbody>
            </table>
          </div>
          <div className="mobile-bug-list report-list">{reportes.map(r => <ReportCardFull key={r.id} r={r} />)}</div>
        </>
      )}
    </section>
  );
}
function AdminColabCard({ c, onEdit }) {
  return (
    <article className="admin-colab-card">
      <div className="person-heading"><Avatar person={c} /><div><h3>{c.nombre}</h3><p>{c.rol}</p></div></div>
      {c.descripcion && <p className="muted">{c.descripcion}</p>}
      <SecondaryBtn onClick={onEdit} icon="pencil-outline">Editar</SecondaryBtn>
    </article>
  );
}
function ColabFormFields({ form, setForm }) {
  const change = key => e => setForm(f => ({ ...f, [key]: e.target.value }));
  return (
    <>
      <Row2>
        <Field label="Nombre *"><input value={form.nombre} onChange={change("nombre")} placeholder="Nombre completo" /></Field>
        <Field label="Rol *"><input value={form.rol} onChange={change("rol")} placeholder="Dev, Diseño, QA..." /></Field>
      </Row2>
      <Field label="Descripción (opcional)"><textarea value={form.descripcion} onChange={change("descripcion")} placeholder="¿En qué contribuyó?" rows={2} /></Field>
      <Row2>
        <Field label="Usuario GitHub (opcional)"><input value={form.github} onChange={change("github")} placeholder="tuusuario" /></Field>
        <Field label="URL LinkedIn (opcional)"><input value={form.linkedin} onChange={change("linkedin")} placeholder="linkedin.com/in/..." /></Field>
      </Row2>
      <Field label="URL de foto/avatar (opcional)"><input value={form.avatar} onChange={change("avatar")} placeholder="https://..." /></Field>
    </>
  );
}
function Avatar({ person }) {
  const [failed, setFailed] = useState(false);
  return person.avatar && !failed
    ? <img className="avatar" src={person.avatar} alt="" onError={() => setFailed(true)} />
    : <div className="avatar avatar-initials" aria-hidden="true">{getInitials(person.nombre || "?")}</div>;
}
function ColabCard({ c }) {
  return (
    <article className="panel collaborator-card">
      <div className="person-heading"><Avatar key={c.avatar || c.nombre} person={c} /><div><h3>{c.nombre}</h3><p>{c.rol}</p></div></div>
      {c.descripcion && <p className="collaborator-description">{c.descripcion}</p>}
      {(c.github || c.linkedin) && <div className="social-links">
        {c.github && <a href={`https://github.com/${c.github}`} target="_blank" rel="noreferrer"><Icon name="logo-github" /> GitHub</a>}
        {c.linkedin && <a href={c.linkedin} target="_blank" rel="noreferrer"><Icon name="logo-linkedin" /> LinkedIn</a>}
      </div>}
    </article>
  );
}
