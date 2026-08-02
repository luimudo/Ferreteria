import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const { login } = useAuth();
    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);
        try { await login(form.username, form.password); }
        catch (err) { setError(err.response?.data?.error || 'No se pudo iniciar sesión'); }
        finally { setLoading(false); }
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
            <form onSubmit={submit} className="w-full max-w-md space-y-6 rounded-3xl bg-white p-8 shadow-2xl">
                <div><p className="text-sm font-bold uppercase tracking-[0.25em] text-indigo-600">Venta Express</p><h1 className="mt-2 text-3xl font-black text-slate-900">Iniciar sesión</h1><p className="mt-2 text-slate-500">Accede al panel de tu negocio.</p></div>
                {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
                <label className="block text-sm font-semibold text-slate-700">Usuario<input className="glass-input mt-2 w-full" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
                <label className="block text-sm font-semibold text-slate-700">Contraseña<input type="password" className="glass-input mt-2 w-full" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
                <button className="btn-primary w-full" disabled={loading}>{loading ? 'Ingresando...' : 'Ingresar'}</button>
            </form>
        </main>
    );
};

export default Login;
