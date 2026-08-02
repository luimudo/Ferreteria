import React, { useEffect, useState } from 'react';
import axios from 'axios';

const money = (value) => `S/ ${Number(value || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
const today = new Date().toISOString().slice(0, 10);

export default function Caja() {
    const [desde, setDesde] = useState(today);
    const [hasta, setHasta] = useState(today);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const load = async () => {
        try { setError(''); const response = await axios.get('/api/caja', { params: { desde, hasta } }); setData(response.data); }
        catch (err) { setError(err.response?.data?.error || 'No se pudieron cargar los movimientos'); }
    };
    useEffect(() => { load(); }, []);
    return <div className="space-y-6 pb-10"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Administración</p><h1 className="text-3xl font-black text-slate-900">Movimientos de Caja</h1><p className="mt-1 text-slate-500">Ventas, abonos y compras al contado para cuadrar el saldo del período.</p></div>
        <section className="glass-panel flex flex-wrap items-end gap-3 p-5"><label className="text-sm font-bold">Desde<input type="date" className="glass-input mt-1 block" value={desde} onChange={(e) => setDesde(e.target.value)} /></label><label className="text-sm font-bold">Hasta<input type="date" className="glass-input mt-1 block" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label><button className="btn-primary" onClick={load}>Actualizar</button></section>
        {error && <p className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
        <div className="grid gap-4 md:grid-cols-3"><Card label="Ingresos" value={money(data?.ingresos)} color="text-emerald-600" /><Card label="Egresos" value={money(data?.egresos)} color="text-rose-600" /><Card label="Saldo del período" value={money(data?.saldo)} color="text-indigo-600" /></div>
        <section className="glass-panel responsive-table overflow-hidden"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-4">Fecha</th><th className="p-4">Concepto</th><th className="p-4">Referencia</th><th className="p-4 text-right">Ingreso</th><th className="p-4 text-right">Egreso</th><th className="p-4 text-right">Saldo</th></tr></thead><tbody>{data?.movimientos?.map((m, i) => <tr key={`${m.referencia}-${i}`} className="border-t border-slate-100"><td className="p-4">{new Date(String(m.fecha).replace(' ', 'T')).toLocaleDateString('es-PE')}</td><td className="p-4 font-semibold">{m.concepto}</td><td className="p-4 font-mono">{m.referencia}</td><td className="p-4 text-right text-emerald-600">{m.ingreso ? money(m.ingreso) : '-'}</td><td className="p-4 text-right text-rose-600">{m.egreso ? money(m.egreso) : '-'}</td><td className="p-4 text-right font-bold">{money(m.saldo)}</td></tr>)}</tbody></table></section></div>;
}

const Card = ({ label, value, color }) => <div className="glass-panel p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p><p className={`mt-2 text-2xl font-black ${color}`}>{value}</p></div>;
