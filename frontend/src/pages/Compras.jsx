import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, ShoppingCart, Trash } from 'lucide-react';

const API_URL = 'http://localhost:4000/api/compras';

export default function Compras() {
    const [compras, setCompras] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // New Purchase State
    const [cabecera, setCabecera] = useState({
        proveedor_id: '',
        tipo_comprobante: 'FACTURA',
        numero: '',
        condicion_pago: 'CONTADO'
    });
    const [detalles, setDetalles] = useState([]);
    const [currentLine, setCurrentLine] = useState({
        producto_id: '',
        cantidad: 1,
        costo_unitario: 0
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [compRes, provRes, prodRes] = await Promise.all([
                axios.get(API_URL),
                axios.get('http://localhost:4000/api/proveedores'),
                axios.get('http://localhost:4000/api/productos')
            ]);
            setCompras(compRes.data);
            setProveedores(provRes.data);
            setProductos(prodRes.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const addLine = () => {
        if (!currentLine.producto_id || currentLine.cantidad <= 0) return;
        const prod = productos.find(p => p.id == currentLine.producto_id);
        const newLine = {
            ...currentLine,
            producto_nombre: prod.nombre,
            subtotal: currentLine.cantidad * currentLine.costo_unitario
        };
        setDetalles([...detalles, newLine]);
        setCurrentLine({ producto_id: '', cantidad: 1, costo_unitario: 0 });
    };

    const removeLine = (index) => {
        const newDetalles = [...detalles];
        newDetalles.splice(index, 1);
        setDetalles(newDetalles);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (detalles.length === 0) return alert('Agregue productos');
        if (!cabecera.proveedor_id) return alert('Seleccione proveedor');

        const total = detalles.reduce((acc, curr) => acc + curr.subtotal, 0);

        const payload = {
            ...cabecera,
            usuario_id: 1, // Hardcoded for now
            total_compra: total,
            detalles
        };

        try {
            await axios.post(API_URL, payload);
            setShowModal(false);
            fetchData();
            resetForm();
        } catch (error) {
            console.error(error);
            alert('Error al registrar compra');
        }
    };

    const resetForm = () => {
        setCabecera({ proveedor_id: '', tipo_comprobante: 'FACTURA', numero: '', condicion_pago: 'CONTADO' });
        setDetalles([]);
        setCurrentLine({ producto_id: '', cantidad: 1, costo_unitario: 0 });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-1">Compras</h1>
                    <p className="text-gray-400">Registro de ingresos de mercadería</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-2">
                    <Plus size={20} /> Nueva Compra
                </button>
            </div>

            <div className="glass-panel overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-black/20 text-gray-400 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">Fecha</th>
                            <th className="p-4">Proveedor</th>
                            <th className="p-4">Comprobante</th>
                            <th className="p-4 text-right">Total</th>
                            <th className="p-4 text-center">Estado</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {loading ? (
                            <tr><td colSpan="5" className="p-8 text-center text-gray-500">Cargando...</td></tr>
                        ) : compras.map(c => (
                            <tr key={c.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4 text-white">{new Date(c.fecha_emision).toLocaleDateString()}</td>
                                <td className="p-4 text-gray-300">{c.proveedore ? c.proveedore.razon_social : '-'}</td>
                                <td className="p-4 text-gray-400">{c.tipo_comprobante} {c.numero}</td>
                                <td className="p-4 text-right font-mono font-bold text-green-400">S/ {c.total_compra}</td>
                                <td className="p-4 text-center">
                                    <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded text-xs font-bold">{c.estado}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel w-full max-w-4xl p-6 h-[90vh] flex flex-col">
                        <h2 className="text-xl font-bold text-white mb-4">Registrar Orden de Compra</h2>

                        <div className="flex-1 overflow-y-auto space-y-6">
                            {/* Cabecera */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white/5 rounded-xl">
                                <div className="col-span-2">
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Proveedor</label>
                                    <select className="glass-input w-full [&>option]:text-black" value={cabecera.proveedor_id} onChange={e => setCabecera({ ...cabecera, proveedor_id: e.target.value })}>
                                        <option value="">Seleccione...</option>
                                        {proveedores.map(p => <option key={p.id} value={p.id}>{p.razon_social}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Tipo Doc</label>
                                    <select className="glass-input w-full [&>option]:text-black" value={cabecera.tipo_comprobante} onChange={e => setCabecera({ ...cabecera, tipo_comprobante: e.target.value })}>
                                        <option value="FACTURA">FACTURA</option>
                                        <option value="BOLETA">BOLETA</option>
                                        <option value="GUIA">GUIA</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Nro Doc</label>
                                    <input type="text" className="glass-input w-full" value={cabecera.numero} onChange={e => setCabecera({ ...cabecera, numero: e.target.value })} />
                                </div>
                            </div>

                            {/* Agregar Lineas */}
                            <div className="flex items-end gap-2 p-4 bg-white/5 rounded-xl border border-dashed border-white/10">
                                <div className="flex-1">
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Producto</label>
                                    <select className="glass-input w-full [&>option]:text-black" value={currentLine.producto_id} onChange={e => setCurrentLine({ ...currentLine, producto_id: e.target.value })}>
                                        <option value="">Buscar producto...</option>
                                        {productos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                    </select>
                                </div>
                                <div className="w-24">
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Cantidad</label>
                                    <input type="number" className="glass-input w-full" value={currentLine.cantidad} onChange={e => setCurrentLine({ ...currentLine, cantidad: parseFloat(e.target.value) })} />
                                </div>
                                <div className="w-32">
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Costo Unit</label>
                                    <input type="number" className="glass-input w-full" value={currentLine.costo_unitario} onChange={e => setCurrentLine({ ...currentLine, costo_unitario: parseFloat(e.target.value) })} />
                                </div>
                                <button type="button" onClick={addLine} className="btn-primary h-[42px] px-4">
                                    <Plus size={20} />
                                </button>
                            </div>

                            {/* Tabla Detalles */}
                            <table className="w-full text-left text-sm">
                                <thead className="text-gray-400 border-b border-white/10">
                                    <tr>
                                        <th className="py-2">Producto</th>
                                        <th className="py-2 text-right">Cant.</th>
                                        <th className="py-2 text-right">Costo</th>
                                        <th className="py-2 text-right">Subtotal</th>
                                        <th className="py-2"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {detalles.map((d, i) => (
                                        <tr key={i}>
                                            <td className="py-2">{d.producto_nombre}</td>
                                            <td className="py-2 text-right">{d.cantidad}</td>
                                            <td className="py-2 text-right">{d.costo_unitario.toFixed(2)}</td>
                                            <td className="py-2 text-right font-bold text-white">{d.subtotal.toFixed(2)}</td>
                                            <td className="py-2 text-center text-red-400 cursor-pointer" onClick={() => removeLine(i)}><Trash size={16} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="pt-4 mt-4 border-t border-white/10 flex justify-between items-center">
                            <div className="text-xl font-bold text-white">
                                Total: <span className="text-green-400">S/ {detalles.reduce((a, b) => a + b.subtotal, 0).toFixed(2)}</span>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 text-gray-300">Cancelar</button>
                                <button type="button" onClick={handleSubmit} className="btn-primary px-8">Procesar Compra</button>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}
