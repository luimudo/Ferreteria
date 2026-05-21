import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Plus, Search, ShoppingCart, Trash, Receipt, Truck, Package, Calendar, RefreshCw, Filter, Eye, X, ChevronDown } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API_URL = '/api/compras';

export default function Compras() {
    const { notify } = useNotification();
    
    // Obtener fecha actual en formato YYYY-MM-DD
    const getTodayStr = () => {
        const d = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Lima"}));
        return d.toISOString().split('T')[0];
    };

    const [compras, setCompras] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingCompras, setLoadingCompras] = useState(false);
    const [showModal, setShowModal] = useState(false);
    
    // View details state
    const [viewingPurchase, setViewingPurchase] = useState(null);

    // Filter state - Default to today
    const [filtros, setFiltros] = useState({
        desde: getTodayStr(),
        hasta: getTodayStr()
    });

    // New Purchase State
    const [cabecera, setCabecera] = useState({
        proveedor_id: '',
        proveedor_nombre: '',
        tipo_comprobante: 'FACTURA',
        numero: '',
        condicion_pago: 'CONTADO'
    });
    const [detalles, setDetalles] = useState([]);
    const [currentLine, setCurrentLine] = useState({
        producto_id: '',
        producto_nombre: '',
        cantidad: 1,
        costo_unitario: 0
    });

    useEffect(() => {
        fetchInitialData();
        fetchCompras();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [provRes, prodRes] = await Promise.all([
                axios.get('/api/proveedores'),
                axios.get('/api/productos')
            ]);
            setProveedores(Array.isArray(provRes.data) ? provRes.data : []);
            setProductos(Array.isArray(prodRes.data) ? prodRes.data : []);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const fetchCompras = async () => {
        setLoadingCompras(true);
        try {
            const params = {};
            if (filtros.desde) params.desde = filtros.desde;
            if (filtros.hasta) params.hasta = filtros.hasta;
            
            const res = await axios.get(API_URL, { params });
            setCompras(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error(error);
            notify('Error al cargar la lista de compras', 'error');
        } finally {
            setLoadingCompras(false);
        }
    };

    const handleApplyFilters = () => fetchCompras();

    const addLine = () => {
        if (!currentLine.producto_id) return notify('Seleccione un producto', 'warning');
        if (currentLine.cantidad <= 0) return notify('La cantidad debe ser mayor a 0', 'warning');
        if (currentLine.costo_unitario < 0) return notify('El costo no puede ser negativo', 'warning');

        const newLine = {
            ...currentLine,
            subtotal: currentLine.cantidad * currentLine.costo_unitario
        };
        setDetalles([...detalles, newLine]);
        setCurrentLine({ producto_id: '', producto_nombre: '', cantidad: 1, costo_unitario: 0 });
    };

    const removeLine = (index) => {
        const newDetalles = [...detalles];
        newDetalles.splice(index, 1);
        setDetalles(newDetalles);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (detalles.length === 0) return notify('Debe agregar al menos un producto a la compra', 'warning');
        if (!cabecera.proveedor_id) return notify('Debe seleccionar un proveedor', 'warning');
        if (!cabecera.numero) return notify('Debe ingresar el número de comprobante', 'warning');

        const total = detalles.reduce((acc, curr) => acc + curr.subtotal, 0);

        const payload = {
            proveedor_id: cabecera.proveedor_id,
            tipo_comprobante: cabecera.tipo_comprobante,
            numero: cabecera.numero,
            condicion_pago: cabecera.condicion_pago,
            usuario_id: 1, // Hardcoded for now
            total_compra: total,
            detalles: detalles.map(d => ({
                producto_id: d.producto_id,
                cantidad: d.cantidad,
                costo_unitario: d.costo_unitario,
                subtotal: d.subtotal
            }))
        };

        try {
            await axios.post(API_URL, payload);
            notify('Compra registrada exitosamente. El stock ha sido actualizado.', 'success');
            setShowModal(false);
            fetchCompras(); // Refresh list with current filters
            resetForm();
        } catch (error) {
            console.error(error);
            notify('Error al registrar la compra', 'error');
        }
    };

    const resetForm = () => {
        setCabecera({ proveedor_id: '', proveedor_nombre: '', tipo_comprobante: 'FACTURA', numero: '', condicion_pago: 'CONTADO' });
        setDetalles([]);
        setCurrentLine({ producto_id: '', producto_nombre: '', cantidad: 1, costo_unitario: 0 });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-1">Compras</h1>
                    <p className="text-slate-500">Gestión de abastecimiento e inventario</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex w-full items-center justify-center gap-2 sm:w-auto">
                    <Plus size={20} /> Nueva Compra
                </button>
            </div>

            {/* Panel de Filtros */}
            <div className="glass-panel flex flex-wrap items-end gap-4 border border-slate-100 p-4 shadow-sm">
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                        <Calendar size={12} className="text-indigo-500" /> Fecha Desde
                    </label>
                    <input 
                        type="date" 
                        className="glass-input h-10 w-full px-3 py-2 text-sm sm:w-44"
                        value={filtros.desde}
                        onChange={e => setFiltros({...filtros, desde: e.target.value})}
                    />
                </div>
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                        <Calendar size={12} className="text-indigo-500" /> Fecha Hasta
                    </label>
                    <input 
                        type="date" 
                        className="glass-input h-10 w-full px-3 py-2 text-sm sm:w-44"
                        value={filtros.hasta}
                        onChange={e => setFiltros({...filtros, hasta: e.target.value})}
                    />
                </div>
                <button 
                    onClick={handleApplyFilters}
                    disabled={loadingCompras}
                    className="btn-primary flex h-10 w-full items-center justify-center gap-2 px-6 text-sm font-bold shadow-indigo-500/10 transition-all active:scale-95 sm:w-auto"
                >
                    {loadingCompras ? <RefreshCw className="animate-spin" size={16} /> : <Filter size={16} />}
                    Aplicar Filtros
                </button>
                <div className="flex-1" />
                <div className="hidden md:flex flex-col items-end gap-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total del Periodo</span>
                    <span className="text-lg font-black text-indigo-600 font-mono">
                        S/ {compras.reduce((a, v) => a + parseFloat(v.total_compra), 0).toFixed(2)}
                    </span>
                </div>
            </div>

            <div className="glass-panel responsive-table overflow-hidden border border-slate-100 shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold border-b border-slate-100">
                        <tr>
                            <th className="p-4">Fecha</th>
                            <th className="p-4">Proveedor</th>
                            <th className="p-4">Comprobante</th>
                            <th className="p-4 text-right">Total</th>
                            <th className="p-4 text-center">Estado</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {loadingCompras ? (
                            <tr><td colSpan="6" className="p-16 text-center text-slate-400">
                                <RefreshCw className="animate-spin mx-auto mb-2 text-indigo-500" size={32} />
                                <p className="font-medium">Cargando compras...</p>
                            </td></tr>
                        ) : compras.length === 0 ? (
                            <tr><td colSpan="6" className="p-20 text-center text-slate-400">
                                <ShoppingCart size={48} className="mx-auto mb-4 opacity-10" />
                                <p className="font-bold">No se encontraron compras en este periodo.</p>
                                <p className="text-xs mt-1">Ajuste las fechas o registre una nueva compra.</p>
                            </td></tr>
                        ) : compras.map(c => (
                            <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4 text-slate-600 font-bold">
                                    {c.fecha_emision ? new Date(c.fecha_emision.toString().replace(' ', 'T')).toLocaleDateString('es-PE') : '-'}
                                </td>
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{c.proveedore ? c.proveedore.razon_social : '-'}</div>
                                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{c.proveedore?.ruc}</div>
                                </td>
                                <td className="p-4 font-mono text-slate-600 font-medium">
                                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded mr-2 uppercase font-bold text-slate-500">{c.tipo_comprobante}</span>
                                    {c.numero}
                                </td>
                                <td className="p-4 text-right font-mono font-bold text-indigo-600">S/ {parseFloat(c.total_compra).toFixed(2)}</td>
                                <td className="p-4 text-center">
                                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider">
                                        {c.estado}
                                    </span>
                                </td>
                                <td className="p-4 text-center">
                                    <button 
                                        onClick={() => setViewingPurchase(c)}
                                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                        title="Ver Detalle"
                                    >
                                        <Eye size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal: View Details */}
            {viewingPurchase && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card relative w-full max-w-2xl border border-white p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:p-8">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                    <Receipt className="text-indigo-600" /> Detalle de Compra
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

                        <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-end sm:justify-between">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estado</p>
                                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                                    {viewingPurchase.estado}
                                </span>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Compra</p>
                                <p className="text-3xl font-black text-indigo-600 font-mono tracking-tighter">
                                    S/ {parseFloat(viewingPurchase.total_compra).toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button 
                                onClick={() => setViewingPurchase(null)}
                                className="btn-primary w-full px-10 py-3 font-bold shadow-xl shadow-indigo-500/10 sm:w-auto"
                            >
                                Cerrar Detalle
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-2 sm:p-4">
                    <div className="glass-panel relative flex h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col border border-white p-4 shadow-2xl animate-in fade-in zoom-in duration-200 sm:h-[90vh] sm:p-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <Receipt className="text-indigo-600" /> Registrar Orden de Compra
                        </h2>

                        <div className="flex-1 space-y-6 overflow-y-auto pr-1 sm:space-y-8 sm:pr-2">
                            {/* Cabecera con Búsqueda tipo Select2 para Proveedor */}
                            <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-2 xl:grid-cols-4 sm:p-6">
                                <div className="space-y-2 relative md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                        <Truck size={14} /> Proveedor
                                    </label>
                                    <SearchableSelect 
                                        items={proveedores}
                                        placeholder="Escriba RUC o Razón Social..."
                                        onSelect={(p) => setCabecera({...cabecera, proveedor_id: p.id, proveedor_nombre: p.razon_social})}
                                        labelKey="razon_social"
                                        subLabelKey="ruc"
                                        initialValue={cabecera.proveedor_nombre}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo Doc</label>
                                    <select className="glass-input w-full" value={cabecera.tipo_comprobante} onChange={e => setCabecera({ ...cabecera, tipo_comprobante: e.target.value })}>
                                        <option value="FACTURA">FACTURA</option>
                                        <option value="BOLETA">BOLETA</option>
                                        <option value="GUIA">GUIA DE REMISIÓN</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nro Comprobante</label>
                                    <input type="text" className="glass-input w-full" value={cabecera.numero} onChange={e => setCabecera({ ...cabecera, numero: e.target.value })} placeholder="Ej: 001-00045" />
                                </div>
                            </div>

                            {/* Agregar Lineas con Búsqueda tipo Select2 para Producto */}
                            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                                <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                    <Package size={16} className="text-indigo-600" /> Agregar Productos
                                </h3>
                                <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
                                    <div className="space-y-1 relative xl:flex-1">
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Producto</label>
                                        <SearchableSelect 
                                            items={productos}
                                            placeholder="Nombre o Código..."
                                            onSelect={(p) => setCurrentLine({...currentLine, producto_id: p.id, producto_nombre: p.nombre, costo_unitario: parseFloat(p.precio_compra)})}
                                            labelKey="nombre"
                                            subLabelKey="codigo_barras"
                                            initialValue={currentLine.producto_nombre}
                                        />
                                    </div>
                                    <div className="w-full space-y-1 sm:w-28">
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cantidad</label>
                                        <input type="number" step="0.001" className="glass-input w-full" value={currentLine.cantidad} onChange={e => setCurrentLine({ ...currentLine, cantidad: parseFloat(e.target.value) })} />
                                    </div>
                                    <div className="w-full space-y-1 sm:w-32">
                                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Costo Unit</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-2 text-slate-400 font-mono text-xs">S/</span>
                                            <input type="number" step="0.01" className="glass-input w-full pl-8" value={currentLine.costo_unitario} onChange={e => setCurrentLine({ ...currentLine, costo_unitario: parseFloat(e.target.value) })} />
                                        </div>
                                    </div>
                                    <button type="button" onClick={addLine} className="btn-primary flex h-[42px] w-full items-center justify-center gap-2 px-6 font-bold xl:w-auto">
                                        <Plus size={18} /> Agregar
                                    </button>
                                </div>
                            </div>

                            {/* Tabla Detalles */}
                            <div className="responsive-table rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                                        <tr>
                                            <th className="p-4">Producto</th>
                                            <th className="p-4 text-right">Cantidad</th>
                                            <th className="p-4 text-right">Costo Unitario</th>
                                            <th className="p-4 text-right">Subtotal</th>
                                            <th className="p-4 text-center">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {detalles.length === 0 ? (
                                            <tr><td colSpan="5" className="p-8 text-center text-slate-400 italic">No hay productos en la lista.</td></tr>
                                        ) : detalles.map((d, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="p-4 text-slate-800 font-medium">{d.producto_nombre}</td>
                                                <td className="p-4 text-right text-slate-600 font-mono">{d.cantidad}</td>
                                                <td className="p-4 text-right text-slate-600 font-mono">S/ {d.costo_unitario.toFixed(2)}</td>
                                                <td className="p-4 text-right font-bold text-slate-900 font-mono">S/ {d.subtotal.toFixed(2)}</td>
                                                <td className="p-4 text-center">
                                                    <button onClick={() => removeLine(i)} className="p-2 text-rose-400 hover:bg-rose-50 rounded-lg transition-colors">
                                                        <Trash size={18} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 bg-white pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Total Compra</span>
                                <div className="text-3xl font-black text-slate-900 tracking-tighter font-mono">
                                    S/ {detalles.reduce((a, b) => a + b.subtotal, 0).toFixed(2)}
                                </div>
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
                                <button type="button" onClick={() => setShowModal(false)} className="px-8 py-3 text-slate-500 hover:text-slate-700 font-bold transition-colors">
                                    Cancelar
                                </button>
                                <button 
                                    type="button" 
                                    onClick={handleSubmit} 
                                    className="btn-primary flex w-full items-center justify-center gap-3 px-10 py-3 text-lg shadow-xl shadow-indigo-500/10 sm:w-auto"
                                >
                                    <ShoppingCart size={22} />
                                    Procesar Compra
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}

// Reusable SearchableSelect Component (Select2 Style)
function SearchableSelect({ items, placeholder, onSelect, labelKey, subLabelKey, initialValue }) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        setSearchTerm(initialValue || '');
    }, [initialValue]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    const filtered = items.filter(item => 
        String(item[labelKey]).toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(item[subLabelKey] || '').toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 10); // Limit to top 10 for performance

    return (
        <div ref={wrapperRef} className="relative w-full">
            <div className="relative group">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                <input
                    type="text"
                    className="glass-input w-full pl-10 pr-10 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder={placeholder}
                    value={searchTerm}
                    onFocus={() => setIsOpen(true)}
                    onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setIsOpen(true);
                    }}
                />
                <ChevronDown className={`absolute right-3 top-2.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} size={16} />
            </div>

            {isOpen && (
                <div className="absolute z-[70] w-full mt-2 glass-panel shadow-2xl border border-white max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                    {filtered.length > 0 ? (
                        filtered.map((item, idx) => (
                            <div
                                key={idx}
                                className="px-4 py-3 hover:bg-indigo-50 cursor-pointer border-b border-slate-50 last:border-none transition-colors"
                                onClick={() => {
                                    onSelect(item);
                                    setSearchTerm(item[labelKey]);
                                    setIsOpen(false);
                                }}
                            >
                                <div className="font-bold text-slate-800 text-sm">{item[labelKey]}</div>
                                {subLabelKey && item[subLabelKey] && (
                                    <div className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider mt-0.5">{item[subLabelKey]}</div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="px-4 py-6 text-center text-slate-400 text-xs italic">
                            No se encontraron resultados
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
