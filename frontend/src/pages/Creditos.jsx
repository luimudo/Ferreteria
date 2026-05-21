import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CreditCard, CheckCircle, Clock, DollarSign, X, ChevronDown, ChevronUp, History, User, Eye, Receipt, Calendar } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API = '/api/creditos';
const fmt = (n) => parseFloat(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Creditos() {
    const { notify } = useNotification();
    const [creditos, setCreditos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtroEstado, setFiltroEstado] = useState('PENDIENTE');
    const [expandido, setExpandido] = useState(null);

    // Modal abono
    const [modalAbono, setModalAbono] = useState(null); // venta seleccionada
    const [montoAbono, setMontoAbono] = useState('');
    const [metodoPago, setMetodoPago] = useState('EFECTIVO');
    const [referencia, setReferencia] = useState('');
    const [procesando, setProcesando] = useState(false);

    // Modal view details
    const [viewingSale, setViewingSale] = useState(null);

    useEffect(() => {
        fetchCreditos();
    }, [filtroEstado]);

    const fetchCreditos = async () => {
        setLoading(true);
        try {
            const params = filtroEstado ? { estado_deuda: filtroEstado } : {};
            const res = await axios.get(API, { params });
            setCreditos(res.data);
        } catch (e) {
            console.error('Error cargando créditos:', e);
            notify('Error al cargar la lista de créditos', 'error');
        } finally {
            setLoading(false);
        }
    };

    const abrirModalAbono = (credito) => {
        setModalAbono(credito);
        setMontoAbono(credito.saldo.toFixed(2));
        setMetodoPago('EFECTIVO');
        setReferencia('');
    };

    const cerrarModal = () => {
        setModalAbono(null);
        setMontoAbono('');
    };

    const handleAbonar = async (e) => {
        e.preventDefault();
        const monto = parseFloat(montoAbono);
        if (!monto || monto <= 0) {
            return notify('Ingrese un monto válido mayor a 0', 'warning');
        }
        if (monto > modalAbono.saldo + 0.01) {
            return notify(`El monto no puede superar el saldo pendiente (S/ ${fmt(modalAbono.saldo)})`, 'warning');
        }

        setProcesando(true);
        try {
            await axios.post(`${API}/${modalAbono.id}/abonar`, {
                monto,
                metodo_pago: metodoPago,
                referencia
            });
            notify(`Abono de S/ ${fmt(monto)} registrado correctamente`, 'success');
            cerrarModal();
            fetchCreditos();
        } catch (e) {
            notify(e.response?.data?.error || 'Error al registrar el abono', 'error');
        } finally {
            setProcesando(false);
        }
    };

    // Totales
    const totalDeuda = creditos.reduce((a, c) => a + c.total, 0);
    const totalAbonado = creditos.reduce((a, c) => a + c.abonado, 0);
    const totalSaldo = creditos.reduce((a, c) => a + c.saldo, 0);

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-1">Cuentas por Cobrar</h1>
                    <p className="text-slate-500">Gestión de créditos y abonos de clientes</p>
                </div>
            </div>

            {/* KPI resumen */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <KPICard 
                    title="Total en Créditos" 
                    value={`S/ ${fmt(totalDeuda)}`} 
                    icon={<CreditCard size={24} />} 
                    color="text-indigo-600" 
                    bg="bg-indigo-50"
                />
                <KPICard 
                    title="Total Cobrado" 
                    value={`S/ ${fmt(totalAbonado)}`} 
                    icon={<CheckCircle size={24} />} 
                    color="text-emerald-600" 
                    bg="bg-emerald-50"
                />
                <KPICard 
                    title="Saldo Pendiente" 
                    value={`S/ ${fmt(totalSaldo)}`} 
                    icon={<Clock size={24} />} 
                    color="text-rose-600" 
                    bg="bg-rose-50"
                />
            </div>

            {/* Filtro por estado */}
            <div className="flex w-full flex-wrap gap-2 rounded-xl bg-slate-100 p-1 sm:w-fit">
                {['PENDIENTE', 'PAGADO', ''].map((est) => (
                    <button
                        key={est}
                        onClick={() => setFiltroEstado(est)}
                        className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-all sm:flex-none sm:px-6 ${filtroEstado === est
                            ? 'bg-white text-indigo-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        {est === 'PENDIENTE' ? 'Pendientes' : est === 'PAGADO' ? 'Cancelados' : 'Todos'}
                    </button>
                ))}
            </div>

            {/* Tabla */}
            <div className="glass-panel responsive-table overflow-hidden border border-slate-100 shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                        <tr>
                            <th className="p-4">Fecha</th>
                            <th className="p-4">Cliente</th>
                            <th className="p-4">Comprobante</th>
                            <th className="p-4 text-right">Total</th>
                            <th className="p-4 text-right">Abonado</th>
                            <th className="p-4 text-right">Saldo</th>
                            <th className="p-4 text-center">Estado</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {loading ? (
                            <tr><td colSpan="8" className="p-10 text-center text-slate-400">Cargando créditos...</td></tr>
                        ) : creditos.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="p-16 text-center text-slate-400">
                                    <div className="flex flex-col items-center gap-3">
                                        <CreditCard size={48} className="opacity-10" />
                                        <p className="font-medium">No se encontraron créditos registrados</p>
                                    </div>
                                </td>
                            </tr>
                        ) : creditos.map(c => (
                            <React.Fragment key={c.id}>
                                <tr className="hover:bg-slate-50 transition-colors">
                                    <td className="p-4 text-slate-600 font-bold whitespace-nowrap">
                                        {c.fecha_emision ? new Date(c.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE') : '-'}
                                    </td>
                                    <td className="p-4">
                                        <div className="font-bold text-slate-800">{c.cliente?.nombre_razon_social || '-'}</div>
                                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{c.cliente?.numero_documento}</div>
                                    </td>
                                    <td className="p-4 font-mono text-slate-600">
                                        <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded mr-2 uppercase font-bold text-slate-500">{c.tipo_comprobante}</span>
                                        {c.serie}-{c.numero}
                                    </td>
                                    <td className="p-4 text-right font-mono text-slate-600 font-medium">S/ {fmt(c.total)}</td>
                                    <td className="p-4 text-right font-mono text-emerald-600 font-bold">S/ {fmt(c.abonado)}</td>
                                    <td className="p-4 text-right font-mono font-bold text-rose-600">S/ {fmt(c.saldo)}</td>
                                    <td className="p-4 text-center">
                                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${c.estado_deuda === 'PAGADO'
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-amber-100 text-amber-700'
                                            }`}>
                                            {c.estado_deuda === 'PAGADO' ? 'CANCELADO' : 'PENDIENTE'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            {c.estado_deuda === 'PENDIENTE' && (
                                                <button
                                                    onClick={() => abrirModalAbono(c)}
                                                    className="btn-primary text-xs py-1.5 px-4 font-bold shadow-indigo-500/10"
                                                >
                                                    Abonar
                                                </button>
                                            )}
                                            <button 
                                                onClick={() => setViewingSale(c)}
                                                className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                title="Ver Detalle de Venta"
                                            >
                                                <Eye size={18} />
                                            </button>
                                            <button
                                                onClick={() => setExpandido(expandido === c.id ? null : c.id)}
                                                className={`p-2 rounded-lg transition-all ${expandido === c.id ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
                                                title="Historial de Abonos"
                                            >
                                                {expandido === c.id ? <ChevronUp size={18} /> : <History size={18} />}
                                            </button>
                                        </div>
                                    </td>
                                </tr>

                                {/* Historial de pagos expandible */}
                                {expandido === c.id && (
                                    <tr className="bg-slate-50 animate-in slide-in-from-top-2 duration-200">
                                        <td colSpan="8" className="px-4 py-6 border-x-4 border-indigo-500/20 sm:px-8">
                                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">
                                                <History size={14} /> Historial de abonos registrados
                                            </div>
                                            {c.pagos?.length > 0 ? (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {c.pagos.map((p, i) => (
                                                        <div key={p.id || i} className="flex flex-col gap-1 bg-white rounded-xl p-4 border border-slate-100 shadow-sm relative overflow-hidden group">
                                                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                                                <DollarSign size={32} className="text-emerald-600" />
                                                            </div>
                                                            <div className="flex justify-between items-center mb-1">
                                                                <span className="text-xs font-bold text-slate-800">{p.metodo_pago}</span>
                                                                <span className="text-[10px] text-slate-400 font-mono">
                                                                    {p.fecha_pago ? new Date(p.fecha_pago.toString().replace(' ', 'T')).toLocaleDateString('es-PE') : '-'}
                                                                </span>
                                                            </div>
                                                            <div className="text-lg font-bold text-emerald-600 font-mono">S/ {fmt(p.monto)}</div>
                                                            {p.referencia && <div className="text-[10px] text-slate-400 truncate mt-1 italic">Ref: {p.referencia}</div>}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-center py-4 text-slate-400 text-xs italic bg-white rounded-xl border border-dashed border-slate-200">
                                                    No se han registrado abonos aún.
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal: View Sale Details */}
            {viewingSale && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card w-full max-w-2xl border border-white p-5 shadow-2xl relative animate-in fade-in zoom-in duration-200 sm:p-8">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                    <Receipt className="text-indigo-600" /> Detalle de Venta
                                </h2>
                                <p className="text-sm text-slate-500 mt-1 uppercase font-bold tracking-wider">
                                    {viewingSale.tipo_comprobante} {viewingSale.serie}-{viewingSale.numero}
                                </p>
                            </div>
                            <button onClick={() => setViewingSale(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="mb-6 grid grid-cols-1 gap-6 rounded-2xl border border-slate-100 bg-slate-50 p-6 text-sm sm:grid-cols-2">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <User size={12} /> Cliente
                                </p>
                                <p className="font-bold text-slate-800">{viewingSale.cliente?.nombre_razon_social}</p>
                                <p className="text-xs text-slate-500 font-mono">{viewingSale.cliente?.numero_documento}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <Calendar size={12} /> Fecha de Emisión
                                </p>
                                <p className="font-bold text-slate-800">
                                    {new Date(viewingSale.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE')}
                                </p>
                            </div>
                        </div>

                        <div className="responsive-table rounded-2xl border border-slate-100 shadow-sm max-h-64 overflow-y-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100 sticky top-0 z-10">
                                    <tr>
                                        <th className="p-4">Producto</th>
                                        <th className="p-4 text-right">Cant.</th>
                                        <th className="p-4 text-right">Precio Unit.</th>
                                        <th className="p-4 text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {viewingSale.detalle_ventas?.map((d, i) => (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-800">{d.producto?.nombre}</div>
                                                <div className="text-[10px] text-slate-400 font-bold uppercase">{d.producto?.unidad_medida}</div>
                                            </td>
                                            <td className="p-4 text-right text-slate-600 font-mono">{d.cantidad}</td>
                                            <td className="p-4 text-right text-slate-600 font-mono">S/ {parseFloat(d.precio_unitario).toFixed(2)}</td>
                                            <td className="p-4 text-right font-bold text-slate-900 font-mono">S/ {parseFloat(d.subtotal).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
                            <div className="space-y-2">
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-400 font-bold uppercase tracking-wider">Subtotal</span>
                                    <span className="text-slate-600 font-mono">S/ {fmt(viewingSale.subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-400 font-bold uppercase tracking-wider">IGV (18%)</span>
                                    <span className="text-slate-600 font-mono">S/ {fmt(viewingSale.igv)}</span>
                                </div>
                                <div className="flex justify-between text-base font-black border-t border-slate-200/50 pt-2">
                                    <span className="text-slate-800 tracking-tighter">TOTAL VENTA</span>
                                    <span className="text-indigo-600 font-mono">S/ {fmt(viewingSale.total)}</span>
                                </div>
                            </div>
                            <div className="flex flex-col justify-end items-end">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 text-right">Saldo Pendiente</p>
                                <p className="text-3xl font-black text-rose-600 font-mono tracking-tighter">
                                    S/ {fmt(viewingSale.saldo)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button 
                                onClick={() => setViewingSale(null)}
                                className="btn-primary w-full px-10 py-3 font-bold shadow-xl shadow-indigo-500/10 sm:w-auto"
                            >
                                Cerrar Detalle
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Abono */}
            {modalAbono && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card w-full max-w-md border border-white p-5 shadow-2xl relative animate-in fade-in zoom-in duration-200 sm:p-8">
                        {/* Header modal */}
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2 tracking-tight">
                                    <DollarSign className="text-emerald-600" /> Registrar Abono
                                </h2>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded uppercase tracking-wider">
                                        {modalAbono.tipo_comprobante} {modalAbono.serie}-{modalAbono.numero}
                                    </span>
                                </div>
                            </div>
                            <button onClick={cerrarModal} className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-full transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Resumen deuda */}
                        <div className="bg-slate-50 rounded-2xl p-6 mb-6 space-y-3 border border-slate-100">
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                                    <User size={12} /> Cliente
                                </span>
                                <span className="text-slate-800 font-bold">{modalAbono.cliente?.nombre_razon_social}</span>
                            </div>
                            <div className="flex justify-between text-xs border-t border-slate-200/50 pt-2">
                                <span className="text-slate-400 font-bold uppercase tracking-wider">Total Deuda</span>
                                <span className="text-slate-800 font-mono font-bold">S/ {fmt(modalAbono.total)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-400 font-bold uppercase tracking-wider">Abonado</span>
                                <span className="text-emerald-600 font-mono font-bold">S/ {fmt(modalAbono.abonado)}</span>
                            </div>
                            <div className="flex justify-between text-xl font-black border-t-2 border-slate-200 pt-3 mt-1">
                                <span className="text-slate-600 tracking-tighter">SALDO</span>
                                <span className="text-rose-600 font-mono tracking-tighter">S/ {fmt(modalAbono.saldo)}</span>
                            </div>
                        </div>

                        <form onSubmit={handleAbonar} className="space-y-6">
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Monto a Abonar</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-3 text-slate-400 font-mono text-xl">S/</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        max={modalAbono.saldo}
                                        className="glass-input w-full text-2xl font-black pl-10 text-emerald-600"
                                        value={montoAbono}
                                        onChange={e => setMontoAbono(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                    <button type="button" onClick={() => setMontoAbono((modalAbono.saldo / 2).toFixed(2))}
                                        className="flex-1 text-[10px] font-bold py-1.5 bg-white border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition-colors">
                                        ABONAR 50%
                                    </button>
                                    <button type="button" onClick={() => setMontoAbono(modalAbono.saldo.toFixed(2))}
                                        className="flex-1 text-[10px] font-bold py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 hover:bg-indigo-100 transition-colors">
                                        CANCELAR TOTAL
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Método</label>
                                    <select
                                        className="glass-input w-full font-bold text-slate-700"
                                        value={metodoPago}
                                        onChange={e => setMetodoPago(e.target.value)}
                                    >
                                        <option value="EFECTIVO">EFECTIVO</option>
                                        <option value="YAPE">YAPE / PLIN</option>
                                        <option value="TARJETA">TARJETA</option>
                                        <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Referencia</label>
                                    <input
                                        type="text"
                                        className="glass-input w-full"
                                        placeholder="Opcional..."
                                        value={referencia}
                                        onChange={e => setReferencia(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                                <button type="button" onClick={cerrarModal}
                                    className="px-6 py-2.5 text-slate-500 hover:text-slate-700 font-bold transition-colors">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={procesando}
                                    className="btn-primary flex w-full items-center justify-center gap-2 px-8 py-2.5 font-bold shadow-xl shadow-indigo-500/10 disabled:opacity-50 sm:w-auto"
                                >
                                    {procesando ? 'Procesando...' : 'Confirmar Abono'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

// Internal Sub-component for KPIs
const KPICard = ({ title, value, icon, color, bg }) => (
    <div className="glass-panel p-6 border border-slate-100 shadow-sm flex items-center gap-5">
        <div className={`p-4 rounded-2xl ${bg} ${color} shadow-inner`}>
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{title}</p>
            <p className={`text-2xl font-black ${color} font-mono tracking-tighter`}>{value}</p>
        </div>
    </div>
);
