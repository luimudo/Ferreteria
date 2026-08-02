import React, { useEffect, useState } from 'react';
import axios from 'axios';

const initial = { nombre_completo: '', username: '', password: '', rol: 'VENDEDOR' };

const Usuarios = () => {
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState(initial);
    const [error, setError] = useState('');
    const load = async () => setUsers((await axios.get('/api/usuarios')).data);
    useEffect(() => { load().catch((err) => setError(err.response?.data?.error || 'No se pudo cargar usuarios')); }, []);
    const create = async (event) => { event.preventDefault(); setError(''); try { await axios.post('/api/usuarios', form); setForm(initial); await load(); } catch (err) { setError(err.response?.data?.error || 'No se pudo crear el usuario'); } };
    const toggle = async (user) => { await axios.patch(`/api/usuarios/${user.id}/estado`, { estado: !user.estado }); await load(); };
    return <div className="space-y-6"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Administración</p><h1 className="text-3xl font-black text-slate-900">Usuarios</h1></div><section className="glass-panel p-6"><h2 className="mb-4 text-xl font-bold">Crear usuario</h2>{error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<form onSubmit={create} className="grid gap-3 md:grid-cols-4"><input className="glass-input" placeholder="Nombre completo" value={form.nombre_completo} onChange={(e) => setForm({ ...form, nombre_completo: e.target.value })} /><input className="glass-input" placeholder="Usuario" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /><input className="glass-input" placeholder="Contraseña" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><select className="glass-input" value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}><option value="VENDEDOR">Vendedor</option><option value="ALMACENERO">Almacenero</option></select><button className="btn-primary md:col-span-4">Crear usuario</button></form></section><section className="glass-panel overflow-x-auto p-6"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">Nombre</th><th className="p-3">Usuario</th><th className="p-3">Rol</th><th className="p-3">Estado</th><th className="p-3">Acción</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-slate-100"><td className="p-3">{user.nombre_completo || '-'}</td><td className="p-3 font-semibold">{user.username}</td><td className="p-3">{user.rol}</td><td className="p-3">{user.estado ? 'Activo' : 'Deshabilitado'}</td><td className="p-3"><button onClick={() => toggle(user)} className={user.estado ? 'btn-danger' : 'btn-primary'}>{user.estado ? 'Deshabilitar' : 'Habilitar'}</button></td></tr>)}</tbody></table></section></div>;
};

export default Usuarios;
