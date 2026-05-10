import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

const STORAGE_KEY = "inventario_ies_rusadir_demo_v1";

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const initialItems = [
  { id: createId(), codigo: "IM-FR-001", nombre: "Equipo didáctico de refrigeración", categoria: "Frío industrial", ubicacion: "Taller de frío", estado: "Operativo", cantidad: 1, marca: "Genérico", modelo: "Didáctico", serie: "", foto: "", observaciones: "Equipo para prácticas de ciclos frigoríficos.", fechaAlta: new Date().toISOString().slice(0, 10) },
  { id: createId(), codigo: "IM-EL-001", nombre: "Multímetro digital", categoria: "Herramientas eléctricas", ubicacion: "Taller de electricidad", estado: "Operativo", cantidad: 8, marca: "Varios", modelo: "Digital", serie: "", foto: "", observaciones: "Uso en prácticas de medidas eléctricas.", fechaAlta: new Date().toISOString().slice(0, 10) }
];

const emptyForm = { codigo: "", nombre: "", categoria: "", ubicacion: "", estado: "Operativo", cantidad: 1, marca: "", modelo: "", serie: "", foto: "", observaciones: "", fechaAlta: new Date().toISOString().slice(0, 10) };
const categorias = ["Frío industrial", "Climatización", "Herramientas eléctricas", "Herramientas manuales", "Material eléctrico", "Instrumentación", "Consumibles", "Otros"];
const ubicaciones = ["Taller de frío", "Taller de electricidad", "Aula técnica", "Almacén", "Departamento", "Otro"];
const estados = ["Operativo", "Pendiente de revisión", "Averiado", "Prestado", "Dado de baja"];
const tiposMovimiento = ["Entrada", "Salida", "Préstamo", "Devolución", "Baja", "Reubicación"];

export default function App() {
  const [items, setItems] = useState(initialItems);
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [filterEstado, setFilterEstado] = useState("Todos");
  const [filterUbicacion, setFilterUbicacion] = useState("Todas");
  const [movement, setMovement] = useState({ itemId: "", tipo: "Entrada", cantidad: 1, responsable: "", destino: "", observaciones: "" });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { const parsed = JSON.parse(saved); setItems(parsed.items || initialItems); setMovements(parsed.movements || []); } catch { setItems(initialItems); }
    }
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, movements })); }, [items, movements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const text = [item.codigo, item.nombre, item.categoria, item.ubicacion, item.marca, item.modelo, item.serie].join(" ").toLowerCase();
      return (!q || text.includes(q)) && (filterEstado === "Todos" || item.estado === filterEstado) && (filterUbicacion === "Todas" || item.ubicacion === filterUbicacion);
    });
  }, [items, query, filterEstado, filterUbicacion]);

  const stats = useMemo(() => ({ articulos: items.length, unidades: items.reduce((sum, item) => sum + Number(item.cantidad || 0), 0), averiados: items.filter((item) => item.estado === "Averiado").length, prestados: items.filter((item) => item.estado === "Prestado").length }), [items]);

  function resetForm() { setForm({ ...emptyForm, fechaAlta: new Date().toISOString().slice(0, 10) }); setEditingId(null); }
  function saveItem(e) { e.preventDefault(); if (!form.codigo || !form.nombre) return alert("El código y el nombre son obligatorios."); if (editingId) setItems(items.map((item) => item.id === editingId ? { ...item, ...form, cantidad: Number(form.cantidad) } : item)); else setItems([{ id: createId(), ...form, cantidad: Number(form.cantidad) }, ...items]); resetForm(); }
  function editItem(item) { setEditingId(item.id); setForm({ ...item }); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function deleteItem(id) { if (!confirm("¿Eliminar este artículo del inventario?")) return; setItems(items.filter((item) => item.id !== id)); setMovements(movements.filter((m) => m.itemId !== id)); }
  function handlePhoto(e) { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setForm({ ...form, foto: reader.result }); reader.readAsDataURL(file); }
  function saveMovement(e) { e.preventDefault(); if (!movement.itemId) return alert("Selecciona un artículo."); const item = items.find((i) => i.id === movement.itemId); const newMovement = { id: createId(), ...movement, cantidad: Number(movement.cantidad), fecha: new Date().toISOString().slice(0, 10), articulo: item?.nombre || "", codigo: item?.codigo || "" }; setMovements([newMovement, ...movements]); if (["Préstamo", "Baja"].includes(movement.tipo)) setItems(items.map((i) => i.id === movement.itemId ? { ...i, estado: movement.tipo === "Baja" ? "Dado de baja" : "Prestado" } : i)); if (movement.tipo === "Devolución") setItems(items.map((i) => i.id === movement.itemId ? { ...i, estado: "Operativo" } : i)); setMovement({ itemId: "", tipo: "Entrada", cantidad: 1, responsable: "", destino: "", observaciones: "" }); }
  function exportCSV() { const headers = ["Código", "Nombre", "Categoría", "Ubicación", "Estado", "Cantidad", "Marca", "Modelo", "Serie", "Fecha alta", "Observaciones"]; const rows = items.map((i) => [i.codigo, i.nombre, i.categoria, i.ubicacion, i.estado, i.cantidad, i.marca, i.modelo, i.serie, i.fechaAlta, i.observaciones]); const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(";")).join("\n"); const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "inventario_ies_rusadir.csv"; a.click(); URL.revokeObjectURL(url); }

  return <div className="app"><div className="container"><motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="header"><div><p className="subtitle">IES Rusadir · Departamento de Instalación y Mantenimiento</p><h1>Aplicación de inventario</h1><p className="muted">Versión de prueba funcional con guardado local en el navegador.</p></div><button onClick={exportCSV} className="primary">⬇️ Exportar CSV</button></motion.header><section className="stats"><Stat icon="📦" title="Artículos" value={stats.articulos} /><Stat icon="🏷️" title="Unidades" value={stats.unidades} /><Stat icon="🛠️" title="A revisar / averiados" value={stats.averiados} /><Stat icon="🔁" title="Prestados" value={stats.prestados} /></section><main className="grid"><section className="card"><h2>➕ {editingId ? "Editar artículo" : "Alta de artículo"}</h2><form onSubmit={saveItem} className="form"><div className="two"><Field label="Código *" value={form.codigo} onChange={(v) => setForm({ ...form, codigo: v })} placeholder="IM-001" /><Field label="Cantidad" type="number" value={form.cantidad} onChange={(v) => setForm({ ...form, cantidad: v })} /></div><Field label="Nombre *" value={form.nombre} onChange={(v) => setForm({ ...form, nombre: v })} placeholder="Nombre del material" /><div className="two"><Select label="Categoría" value={form.categoria} onChange={(v) => setForm({ ...form, categoria: v })} options={categorias} /><Select label="Ubicación" value={form.ubicacion} onChange={(v) => setForm({ ...form, ubicacion: v })} options={ubicaciones} /></div><div className="two"><Select label="Estado" value={form.estado} onChange={(v) => setForm({ ...form, estado: v })} options={estados} /><Field label="Fecha alta" type="date" value={form.fechaAlta} onChange={(v) => setForm({ ...form, fechaAlta: v })} /></div><div className="two"><Field label="Marca" value={form.marca} onChange={(v) => setForm({ ...form, marca: v })} /><Field label="Modelo" value={form.modelo} onChange={(v) => setForm({ ...form, modelo: v })} /></div><Field label="Nº de serie" value={form.serie} onChange={(v) => setForm({ ...form, serie: v })} /><label className="label">Fotografía</label><div className="photo-row"><label className="file-button">📷 Subir foto<input type="file" accept="image/*" hidden onChange={handlePhoto} /></label>{form.foto && <img src={form.foto} alt="Vista previa" className="thumb" />}</div><label className="label">Observaciones</label><textarea rows={3} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} /><div className="actions"><button type="submit" className="primary">{editingId ? "Guardar cambios" : "Añadir artículo"}</button>{editingId && <button type="button" className="secondary" onClick={resetForm}>Cancelar</button>}</div></form></section><section className="right"><div className="card"><h2>🔎 Inventario</h2><div className="filters"><input placeholder="Buscar por código, nombre, marca..." value={query} onChange={(e) => setQuery(e.target.value)} /><select value={filterEstado} onChange={(e) => setFilterEstado(e.target.value)}><option>Todos</option>{estados.map((e) => <option key={e}>{e}</option>)}</select><select value={filterUbicacion} onChange={(e) => setFilterUbicacion(e.target.value)}><option>Todas</option>{ubicaciones.map((u) => <option key={u}>{u}</option>)}</select></div><div className="table-wrap"><table><thead><tr><th>Artículo</th><th>Ubicación</th><th>Estado</th><th>Cant.</th><th>Acciones</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><div className="item-cell">{item.foto ? <img src={item.foto} className="thumb" alt="" /> : <div className="empty-thumb">📦</div>}<div><strong>{item.nombre}</strong><div className="muted">{item.codigo} · {item.categoria}</div><div className="soft">{item.marca} {item.modelo}</div></div></div></td><td>{item.ubicacion}</td><td><span className="pill">{item.estado}</span></td><td><strong>{item.cantidad}</strong></td><td><button className="icon" onClick={() => editItem(item)}>✏️</button><button className="icon" onClick={() => deleteItem(item.id)}>🗑️</button></td></tr>)}{filtered.length === 0 && <tr><td colSpan={5} className="empty">No hay resultados.</td></tr>}</tbody></table></div></div><div className="card"><h2>🔁 Movimientos</h2><form onSubmit={saveMovement} className="movement-form"><select value={movement.itemId} onChange={(e) => setMovement({ ...movement, itemId: e.target.value })}><option value="">Seleccionar artículo</option>{items.map((i) => <option key={i.id} value={i.id}>{i.codigo} · {i.nombre}</option>)}</select><select value={movement.tipo} onChange={(e) => setMovement({ ...movement, tipo: e.target.value })}>{tiposMovimiento.map((t) => <option key={t}>{t}</option>)}</select><input type="number" value={movement.cantidad} onChange={(e) => setMovement({ ...movement, cantidad: e.target.value })} /><input placeholder="Responsable" value={movement.responsable} onChange={(e) => setMovement({ ...movement, responsable: e.target.value })} /><button className="primary">Registrar</button><input placeholder="Destino o ubicación" value={movement.destino} onChange={(e) => setMovement({ ...movement, destino: e.target.value })} /><input placeholder="Observaciones" value={movement.observaciones} onChange={(e) => setMovement({ ...movement, observaciones: e.target.value })} /></form><div className="movements">{movements.slice(0, 8).map((m) => <div key={m.id} className="movement"><strong>{m.fecha} · {m.tipo} · {m.codigo} · {m.articulo}</strong><div className="muted">Cantidad: {m.cantidad} · Responsable: {m.responsable || "—"} · Destino: {m.destino || "—"}</div>{m.observaciones && <div className="muted">{m.observaciones}</div>}</div>)}{movements.length === 0 && <p className="muted">Todavía no hay movimientos registrados.</p>}</div></div></section></main></div></div>;
}

function Stat({ icon, title, value }) { return <div className="stat card"><div className="stat-icon">{icon}</div><div><p className="muted">{title}</p><h3>{value}</h3></div></div>; }
function Field({ label, value, onChange, type = "text", placeholder = "" }) { return <label><span className="label">{label}</span><input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>; }
function Select({ label, value, onChange, options }) { return <label><span className="label">{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}><option value="">Seleccionar</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>; }
