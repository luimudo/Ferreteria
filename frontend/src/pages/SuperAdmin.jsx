import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const empty = { nombre: '', ruc: '', admin_nombre: '', username: '', password: '', dias_suscripcion: 30 };

const SuperAdmin = () => {
    const { logout } = useAuth();
    const [negocios, setNegocios] = useState([]);
    const [form, setForm] = useState(empty);
    const [error, setError] = useState('');
    const [renovando, setRenovando] = useState(null);
    const [diasRenovacion, setDiasRenovacion] = useState(30);

    const load = async () => setNegocios((await axios.get('/api/admin/negocios')).data);
    useEffect(() => { load().catch((err) => setError(err.response?.data?.error || 'No se pudo cargar negocios')); }, []);

    const create = async (event) => {
        event.preventDefault(); setError('');
        try { await axios.post('/api/admin/negocios', form); setForm(empty); await load(); }
        catch (err) { setError(err.response?.data?.error || 'No se pudo crear el negocio'); }
    };

    const toggle = async (negocio) => { await axios.patch(`/api/admin/negocios/${negocio.id}/estado`, { estado: !negocio.estado }); await load(); };
    const renew = async (event) => { event.preventDefault(); if (!renovando) return; try { await axios.patch(`/api/admin/negocios/${renovando.id}/renovar`, { dias: diasRenovacion }); setRenovando(null); await load(); } catch (err) { setError(err.response?.data?.error || 'No se pudo renovar la suscripción'); } };

    return <main className="min-h-screen bg-slate-50 p-4 sm:p-8"><div className="mx-auto max-w-6xl space-y-8">
        <header className="flex items-center justify-between"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Administración global</p><h1 className="text-3xl font-black text-slate-900">Negocios</h1></div><button onClick={logout} className="btn-danger">Cerrar sesión</button></header>
        <section className="glass-panel p-6"><h2 className="mb-4 text-xl font-bold">Crear negocio y administrador</h2>{error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<form onSubmit={create} className="grid gap-3 md:grid-cols-3">{[['nombre','Nombre del negocio'],['ruc','RUC'],['admin_nombre','Nombre del administrador'],['username','Usuario administrador'],['password','Contraseña'],['dias_suscripcion','Días de suscripción']].map(([key,label]) => <input key={key} type={key === 'password' ? 'password' : key === 'dias_suscripcion' ? 'number' : 'text'} min={key === 'dias_suscripcion' ? 1 : undefined} placeholder={label} className="glass-input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required={['nombre','username','password'].includes(key)} />)}<button className="btn-primary">Crear negocio</button></form></section>
        <section className="glass-panel overflow-x-auto p-6"><h2 className="mb-4 text-xl font-bold">Negocios registrados</h2><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Negocio</th><th className="p-3">Administrador</th><th className="p-3">Suscripción</th><th className="p-3">Estado</th><th className="p-3">Acción</th></tr></thead><tbody>{negocios.map((n) => <tr key={n.id} className="border-b border-slate-100"><td className="p-3 font-semibold">{n.nombre}</td><td className="p-3">{n.usuarios?.[0]?.username || '-'}</td><td className="p-3">{n.fecha_inicio_suscripcion && n.fecha_fin_suscripcion ? `${n.fecha_inicio_suscripcion} → ${n.fecha_fin_suscripcion}` : 'Sin vencimiento'}</td><td className="p-3">{n.estado ? 'Activo' : 'Deshabilitado'}</td><td className="p-3 flex gap-2"><button onClick={() => { setDiasRenovacion(30); setRenovando(n); }} className="btn-primary">Renovar</button><button onClick={() => toggle(n)} className={n.estado ? 'btn-danger' : 'btn-primary'}>{n.estado ? 'Deshabilitar' : 'Habilitar'}</button></td></tr>)}</tbody></table></section>
        {renovando && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={renew} className="glass-panel w-full max-w-md space-y-5 p-6 shadow-2xl"><div><p className="text-sm font-bold uppercase tracking-wider text-indigo-600">Renovar suscripción</p><h2 className="mt-1 text-2xl font-black">{renovando.nombre}</h2><p className="mt-2 text-sm text-slate-500">Indica los días que se agregarán a la suscripción.</p></div><label className="block text-sm font-bold text-slate-700">Días<input type="number" min="1" required autoFocus className="glass-input mt-2 w-full" value={diasRenovacion} onChange={(event) => setDiasRenovacion(event.target.value)} /></label><div className="flex justify-end gap-3"><button type="button" onClick={() => setRenovando(null)} className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100">Cancelar</button><button className="btn-primary">Renovar suscripción</button></div></form></div>}
    </div></main>;
};

export default SuperAdmin;
