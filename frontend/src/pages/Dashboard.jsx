import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, ShoppingCart, Package, AlertTriangle, BarChart2, RefreshCw, Eye, X, Receipt, Truck, User, Calendar } from 'lucide-react';

const API_DASHBOARD = '/api/dashboard/resumen';
const API_VENTAS = '/api/ventas';
const API_COMPRAS = '/api/compras';

const fmt = (n) => parseFloat(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
    const [resumen, setResumen] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('ventas');

    // Reporte state
    const [ventas, setVentas] = useState([]);
    const [compras, setCompras] = useState([]);
    const [filtros, setFiltros] = useState({ desde: '', hasta: '', tipo_comprobante: '' });
    const [loadingReporte, setLoadingReporte] = useState(false);

    // View Detail states
    const [viewingSale, setViewingSale] = useState(null);
    const [viewingPurchase, setViewingPurchase] = useState(null);

    useEffect(() => {
        fetchResumen();
        fetchReportes();
    }, []);

    const fetchResumen = async () => {
        try {
            setLoading(true);
            const res = await axios.get(API_DASHBOARD);
            setResumen(res.data);
        } catch (e) {
            console.error('Error cargando dashboard:', e);
        } finally {
            setLoading(false);
        }
    };

    const fetchReportes = async () => {
        setLoadingReporte(true);
        try {
            const params = {};
            if (filtros.desde) params.desde = filtros.desde;
            if (filtros.hasta) params.hasta = filtros.hasta;
            if (filtros.tipo_comprobante) params.tipo_comprobante = filtros.tipo_comprobante;

            const [vRes, cRes] = await Promise.all([
                axios.get(API_VENTAS, { params }),
                axios.get(API_COMPRAS, { params })
            ]);
            setVentas(vRes.data);
            setCompras(cRes.data);
        } catch (e) {
            console.error('Error cargando reportes:', e);
        } finally {
            setLoadingReporte(false);
        }
    };

    const aplicarFiltros = () => fetchReportes();

    const anularVenta = async (venta) => {
        const motivo = window.prompt(`Motivo de anulación para ${venta.serie}-${venta.numero}:`);
        if (!motivo?.trim()) return;
        if (!window.confirm('Se anulará la venta y se restaurará el stock. ¿Deseas continuar?')) return;
        try {
            const { data } = await axios.patch(`${API_VENTAS}/${venta.id}/anular`, { motivo });
            if (data.pdfUrl) {
                const pdf = await axios.get(data.pdfUrl, { responseType: 'blob' });
                const url = URL.createObjectURL(pdf.data);
                const link = document.createElement('a');
                link.href = url;
                link.download = `anulacion-${venta.serie}-${venta.numero}.pdf`;
                link.click();
                URL.revokeObjectURL(url);
            }
            window.alert('Venta anulada y documento de sustento generado.');
            fetchResumen();
            fetchReportes();
        } catch (error) {
            window.alert(error.response?.data?.error || 'No se pudo anular la venta');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64 text-slate-400">
                <RefreshCw className="animate-spin mr-3" size={24} /> Cargando dashboard...
            </div>
        );
    }

    const maxVentaDia = resumen?.ventas_por_dia?.length
        ? Math.max(...resumen.ventas_por_dia.map(d => d.total))
        : 1;

    const totalVentas = ventas.filter((v) => v.estado === 'EMITIDO').reduce((a, v) => a + parseFloat(v.total || 0), 0);
    const totalCompras = compras.reduce((a, c) => a + parseFloat(c.total_compra || 0), 0);

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-1">Dashboard</h1>
                    <p className="text-slate-500">Resumen general del negocio</p>
                </div>
                <button onClick={fetchResumen} className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2 text-sm sm:w-auto">
                    <RefreshCw size={16} /> Actualizar
                </button>
            </div>

            {/* Fila 1: KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KPICard
                    title="Ventas Hoy"
                    value={`S/ ${fmt(resumen?.ventas_hoy?.total)}`}
                    sub={`${resumen?.ventas_hoy?.count || 0} transacciones`}
                    icon={<TrendingUp size={22} />}
                    color="text-emerald-600"
                    bg="bg-emerald-50"
                />
                <KPICard
                    title="Ventas del Mes"
                    value={`S/ ${fmt(resumen?.ventas_mes?.total)}`}
                    sub={`${resumen?.ventas_mes?.count || 0} transacciones`}
                    icon={<BarChart2 size={22} />}
                    color="text-indigo-600"
                    bg="bg-indigo-50"
                />
                <KPICard
                    title="Compras del Mes"
                    value={`S/ ${fmt(resumen?.compras_mes?.total)}`}
                    sub={`${resumen?.compras_mes?.count || 0} compras`}
                    icon={<ShoppingCart size={22} />}
                    color="text-orange-600"
                    bg="bg-orange-50"
                />
                <KPICard
                    title="Ganancia Bruta"
                    value={`S/ ${fmt(resumen?.ganancia_bruta)}`}
                    sub="Utilidad del mes"
                    icon={<TrendingUp size={22} />}
                    color={(resumen?.ganancia_bruta || 0) >= 0 ? "text-emerald-600" : "text-red-600"}
                    bg={(resumen?.ganancia_bruta || 0) >= 0 ? "bg-emerald-50" : "bg-red-50"}
                />
            </div>

            {/* Fila 2: Gráfico + Alertas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Gráfico de barras ventas 30 días */}
                <div className="lg:col-span-2 glass-panel p-6">
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <BarChart2 size={20} className="text-indigo-600" /> Ventas últimos 30 días
                        </h2>
                        {resumen?.ventas_por_dia?.length > 0 && (
                            <span className="text-xs text-slate-500 font-mono">
                                Máx: <span className="text-indigo-600 font-bold">S/ {fmt(maxVentaDia)}</span>
                            </span>
                        )}
                    </div>

                    {!resumen?.ventas_por_dia?.length ? (
                        <div className="flex flex-col items-center justify-center h-48 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                            <BarChart2 size={36} className="mb-2 opacity-20" />
                            <p className="text-sm">Sin ventas en los últimos 30 días</p>
                        </div>
                    ) : (
                        <div className="relative">
                            {/* Líneas de referencia horizontales */}
                            <div className="absolute inset-x-0 top-0 h-48 flex flex-col justify-between pointer-events-none">
                                {[100, 75, 50, 25].map(pct => (
                                    <div key={pct} className="flex items-center gap-2">
                                        <span className="text-[10px] text-slate-300 w-10 text-right shrink-0 font-mono">
                                            {pct === 100 ? `S/${fmt(maxVentaDia)}` : ''}
                                        </span>
                                        <div className="flex-1 border-t border-slate-100" />
                                    </div>
                                ))}
                                <div /> {/* baseline */}
                            </div>

                            {/* Barras */}
                            <div className="flex items-end gap-[3px] h-48 pl-12 overflow-x-auto pb-0">
                                {resumen.ventas_por_dia.map((d, i) => {
                                    const pct = maxVentaDia > 0 ? (d.total / maxVentaDia) * 100 : 0;
                                    const fecha = d.dia
                                        ? new Date(d.dia.toString().replace(' ', 'T')).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' })
                                        : '';
                                    return (
                                        <div key={i} className="flex flex-col items-center gap-0 group relative flex-1 min-w-[22px] max-w-[40px] h-full justify-end">
                                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-150 z-20 pointer-events-none shadow-xl shadow-black/50">
                                                <div className="font-semibold text-slate-300 mb-0.5">{fecha}</div>
                                                <div className="text-emerald-400 font-bold font-mono">S/ {fmt(d.total)}</div>
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                                            </div>
                                            <div
                                                className="w-full rounded-t-md cursor-pointer transition-all duration-200 group-hover:brightness-110 relative overflow-hidden"
                                                style={{
                                                    height: `${Math.max(pct, 3)}%`,
                                                    background: 'linear-gradient(to top, #4f46e5, #818cf8)',
                                                    boxShadow: '0 0 4px rgba(99,102,241,0.2)',
                                                }}
                                            >
                                                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                                            </div>
                                            <span className="text-[9px] text-slate-400 mt-1 leading-none group-hover:text-indigo-600 transition-colors">
                                                {fecha}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="ml-12 border-t-2 border-slate-200 mt-0" />
                        </div>
                    )}
                </div>

                {/* Panel de alertas de stock */}
                <div className="glass-panel p-6">
                    <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <AlertTriangle size={20} className="text-orange-500" /> Alertas de Stock
                    </h2>
                    {!resumen?.alertas_stock?.length ? (
                        <div className="flex flex-col items-center justify-center h-32 text-slate-400">
                            <Package size={32} className="mb-2 opacity-30" />
                            <p className="text-sm">Sin alertas de stock</p>
                        </div>
                    ) : (
                        <div className="space-y-2 overflow-y-auto max-h-48">
                            {resumen.alertas_stock.map((a, i) => (
                                <div key={i} className="flex justify-between items-center p-3 bg-red-50 border border-red-100 rounded-xl">
                                    <div>
                                        <div className="text-sm font-bold text-slate-800 line-clamp-1">{a.nombre}</div>
                                        <div className="text-xs text-slate-500">Mínimo: {a.stock_minimo}</div>
                                    </div>
                                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-lg whitespace-nowrap">
                                        {parseFloat(a.stock_actual).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Top Productos */}
                    {resumen?.top_productos?.length > 0 && (
                        <div className="mt-4 border-t border-slate-100 pt-4">
                            <h3 className="text-sm font-bold text-slate-700 mb-3">Top productos del mes</h3>
                            <div className="space-y-2">
                                {resumen.top_productos.map((p, i) => (
                                    <div key={i} className="flex justify-between items-center text-sm">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-xs font-bold text-indigo-600 w-4 shrink-0">#{i + 1}</span>
                                            <span className="text-slate-600 truncate">{p.nombre}</span>
                                        </div>
                                        <span className="text-emerald-600 font-mono text-xs font-bold shrink-0 ml-2">
                                            {parseFloat(p.total_vendido).toFixed(0)} uds
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Fila 3: Tabs Reportes */}
            <div className="glass-panel p-6">
                <div className="mb-6 flex items-center justify-between">
                    <div className="flex w-full gap-1 rounded-xl bg-slate-100 p-1 sm:w-fit">
                        <TabButton active={activeTab === 'ventas'} onClick={() => setActiveTab('ventas')} label="Ventas" />
                        <TabButton active={activeTab === 'compras'} onClick={() => setActiveTab('compras')} label="Compras" />
                    </div>
                </div>

                {/* Filtros */}
                <div className="flex flex-wrap gap-3 mb-5 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <div className="flex w-full flex-col gap-1 sm:w-auto">
                        <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Desde</label>
                        <input
                            type="date"
                            className="glass-input w-full px-3 py-2 text-sm"
                            value={filtros.desde}
                            onChange={e => setFiltros(f => ({ ...f, desde: e.target.value }))}
                        />
                    </div>
                    <div className="flex w-full flex-col gap-1 sm:w-auto">
                        <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Hasta</label>
                        <input
                            type="date"
                            className="glass-input w-full px-3 py-2 text-sm"
                            value={filtros.hasta}
                            onChange={e => setFiltros(f => ({ ...f, hasta: e.target.value }))}
                        />
                    </div>
                    {activeTab === 'ventas' && (
                        <div className="flex w-full flex-col gap-1 sm:w-auto">
                            <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Tipo Comprobante</label>
                            <select
                                className="glass-input w-full px-3 py-2 text-sm"
                                value={filtros.tipo_comprobante}
                                onChange={e => setFiltros(f => ({ ...f, tipo_comprobante: e.target.value }))}
                            >
                                <option value="">Todos</option>
                                <option value="BOLETA">BOLETA</option>
                                <option value="FACTURA">FACTURA</option>
                                <option value="TICKET">TICKET</option>
                            </select>
                        </div>
                    )}
                    <div className="flex w-full items-end sm:w-auto">
                        <button onClick={aplicarFiltros} disabled={loadingReporte} className="btn-primary w-full px-5 py-2 text-sm sm:w-auto">
                            {loadingReporte ? 'Cargando...' : 'Aplicar'}
                        </button>
                    </div>
                    <div className="flex w-full items-end sm:w-auto">
                        <button
                            onClick={() => { setFiltros({ desde: '', hasta: '', tipo_comprobante: '' }); setTimeout(fetchReportes, 0); }}
                            className="w-full px-4 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-600 sm:w-auto"
                        >
                            Limpiar
                        </button>
                    </div>
                </div>

                {/* Tabla */}
                {activeTab === 'ventas' ? (
                    <ReporteVentas ventas={ventas} total={totalVentas} loading={loadingReporte} onViewDetail={setViewingSale} onVoid={anularVenta} />
                ) : (
                    <ReporteCompras compras={compras} total={totalCompras} loading={loadingReporte} onViewDetail={setViewingPurchase} />
                )}
            </div>

            {/* Modals for Details */}
            {viewingSale && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card relative w-full max-w-2xl border border-white p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:p-8">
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
                                <p className="font-bold text-slate-800">{viewingSale.cliente?.nombre_razon_social || 'PÚBLICO GENERAL'}</p>
                                <p className="text-xs text-slate-500 font-mono">{viewingSale.cliente?.numero_documento || '-'}</p>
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

                        <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-end sm:justify-between">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Condición Pago</p>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${viewingSale.condicion_pago === 'CONTADO' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {viewingSale.condicion_pago}
                                </span>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Venta</p>
                                <p className="text-3xl font-black text-indigo-600 font-mono tracking-tighter">
                                    S/ {parseFloat(viewingSale.total).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {viewingPurchase && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card relative w-full max-w-2xl border border-white p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:p-8">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                    <Truck className="text-indigo-600" /> Detalle de Compra
                                </h2>
                                <p className="text-sm text-slate-500 mt-1 uppercase font-bold tracking-wider">
                                    {viewingPurchase.tipo_comprobante} {viewingPurchase.numero}
                                </p>
                            </div>
                            <button onClick={() => setViewingPurchase(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="mb-6 grid grid-cols-1 gap-6 rounded-2xl border border-slate-100 bg-slate-50 p-6 text-sm sm:grid-cols-2">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <Truck size={12} /> Proveedor
                                </p>
                                <p className="font-bold text-slate-800">{viewingPurchase.proveedore?.razon_social}</p>
                                <p className="text-xs text-slate-500 font-mono">{viewingPurchase.proveedore?.ruc}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <Calendar size={12} /> Fecha de Emisión
                                </p>
                                <p className="font-bold text-slate-800">
                                    {new Date(viewingPurchase.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE')}
                                </p>
                            </div>
                        </div>

                        <div className="responsive-table rounded-2xl border border-slate-100 shadow-sm max-h-64 overflow-y-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100 sticky top-0 z-10">
                                    <tr>
                                        <th className="p-4">Producto</th>
                                        <th className="p-4 text-right">Cant.</th>
                                        <th className="p-4 text-right">Costo Unit.</th>
                                        <th className="p-4 text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {viewingPurchase.detalle_compras?.map((d, i) => (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-800">{d.producto?.nombre}</div>
                                                <div className="text-[10px] text-slate-400 font-bold uppercase">{d.producto?.unidad_medida}</div>
                                            </td>
                                            <td className="p-4 text-right text-slate-600 font-mono">{d.cantidad}</td>
                                            <td className="p-4 text-right text-slate-600 font-mono">S/ {parseFloat(d.costo_unitario).toFixed(2)}</td>
                                            <td className="p-4 text-right font-bold text-slate-900 font-mono">S/ {parseFloat(d.subtotal).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="pt-6 mt-6 border-t border-slate-100 flex justify-end">
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Compra</p>
                                <p className="text-3xl font-black text-indigo-600 font-mono tracking-tighter">
                                    S/ {parseFloat(viewingPurchase.total_compra).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Sub-componentes

const KPICard = ({ title, value, sub, icon, color, bg }) => (
    <div className="glass-panel p-5 flex flex-col gap-3 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start">
            <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{title}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                <p className="text-xs text-slate-500 mt-1">{sub}</p>
            </div>
            <div className={`p-3 rounded-xl ${bg} ${color}`}>{icon}</div>
        </div>
    </div>
);

const TabButton = ({ active, onClick, label }) => (
    <button
        onClick={onClick}
        className={`flex-1 rounded-lg px-5 py-2 text-sm font-bold transition-all sm:flex-none ${active
            ? 'bg-white text-indigo-600 shadow-sm'
            : 'text-slate-500 hover:text-slate-700'
        }`}
    >
        {label}
    </button>
);

const ReporteVentas = ({ ventas, total, loading, onViewDetail, onVoid }) => (
    <div className="responsive-table">
        <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold border-y border-slate-100">
                <tr>
                    <th className="p-4">Fecha</th>
                    <th className="p-4">Comprobante</th>
                    <th className="p-4">Cliente</th>
                    <th className="p-4">Cond. Pago</th>
                    <th className="p-4 text-right">Total</th>
                    <th className="p-4 text-center">Acciones</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {loading ? (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Cargando...</td></tr>
                ) : ventas.length === 0 ? (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Sin ventas en el período seleccionado</td></tr>
                ) : ventas.map(v => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 text-slate-600">{v.fecha_emision ? new Date(v.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE') : '-'}</td>
                        <td className="p-4 text-slate-900 font-bold font-mono">{v.tipo_comprobante} {v.serie}-{v.numero}</td>
                        <td className="p-4 text-slate-600">{v.cliente?.nombre_razon_social || 'PÚBLICO GENERAL'}</td>
                        <td className="p-4">
                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${v.condicion_pago === 'CONTADO' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {v.condicion_pago}
                            </span>
                        </td>
                        <td className={`p-4 text-right font-mono font-bold ${v.estado === 'ANULADO' ? 'text-slate-400 line-through' : 'text-emerald-600'}`}>S/ {fmt(v.total)}</td>
                        <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                                <button onClick={() => onViewDetail(v)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"><Eye size={18} /></button>
                                {v.estado === 'EMITIDO' ? <button onClick={() => onVoid(v)} className="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50">Anular</button> : <span className="text-[10px] font-bold text-rose-600">ANULADO</span>}
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
            {ventas.length > 0 && (
                <tfoot className="bg-slate-50 border-t-2 border-slate-100">
                    <tr>
                        <td colSpan="4" className="p-4 text-right text-slate-500 font-bold uppercase tracking-wider">Total ({ventas.length} registros):</td>
                        <td className="p-4 text-right font-mono font-bold text-slate-900 text-lg">S/ {fmt(total)}</td>
                        <td />
                    </tr>
                </tfoot>
            )}
        </table>
    </div>
);

const ReporteCompras = ({ compras, total, loading, onViewDetail }) => (
    <div className="responsive-table">
        <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold border-y border-slate-100">
                <tr>
                    <th className="p-4">Fecha</th>
                    <th className="p-4">Comprobante</th>
                    <th className="p-4">Proveedor</th>
                    <th className="p-4">Cond. Pago</th>
                    <th className="p-4 text-right">Total</th>
                    <th className="p-4 text-center">Acciones</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {loading ? (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Cargando...</td></tr>
                ) : compras.length === 0 ? (
                    <tr><td colSpan="6" className="p-8 text-center text-slate-400">Sin compras registradas</td></tr>
                ) : compras.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 text-slate-600">{c.fecha_emision ? new Date(c.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE') : '-'}</td>
                        <td className="p-4 text-slate-900 font-bold font-mono">{c.tipo_comprobante} {c.serie ? `${c.serie}-` : ''}{c.numero}</td>
                        <td className="p-4 text-slate-600">{c.proveedore?.razon_social || '-'}</td>
                        <td className="p-4">
                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${c.condicion_pago === 'CONTADO' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {c.condicion_pago}
                            </span>
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-orange-600">S/ {fmt(c.total_compra)}</td>
                        <td className="p-4 text-center">
                            <button onClick={() => onViewDetail(c)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"><Eye size={18} /></button>
                        </td>
                    </tr>
                ))}
            </tbody>
            {compras.length > 0 && (
                <tfoot className="bg-slate-50 border-t-2 border-slate-100">
                    <tr>
                        <td colSpan="4" className="p-4 text-right text-slate-500 font-bold uppercase tracking-wider">Total ({compras.length} registros):</td>
                        <td className="p-4 text-right font-mono font-bold text-slate-900 text-lg">S/ {fmt(total)}</td>
                        <td />
                    </tr>
                </tfoot>
            )}
        </table>
    </div>
);
