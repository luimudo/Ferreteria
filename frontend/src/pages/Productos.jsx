import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Package } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API_URL = '/api/productos';

export default function Productos() {
    const { notify, confirm } = useNotification();
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        codigo_barras: '',
        nombre: '',
        unidad_medida: 'UND',
        categoria_id: '',
        precio_compra: 0,
        precio_venta: 0,
        stock_actual: 0,
        stock_minimo: 5
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [prodRes, catRes] = await Promise.all([
                axios.get(API_URL),
                axios.get('/api/categorias')
            ]);
            setProductos(Array.isArray(prodRes.data) ? prodRes.data : []);
            setCategorias(Array.isArray(catRes.data) ? catRes.data : []);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await axios.put(`${API_URL}/${editingId}`, formData);
            } else {
                await axios.post(API_URL, formData);
            }
            setShowModal(false);
            await fetchData();
            resetForm();
            notify(editingId ? 'Producto actualizado correctamente' : 'Producto creado correctamente', 'success');
        } catch (error) {
            console.error(error);
            notify(error.response?.data?.error || 'Error al guardar el producto', 'error');
        }
    };

    const handleEdit = (p) => {
        setFormData({
            codigo_barras: p.codigo_barras || '',
            nombre: p.nombre,
            unidad_medida: p.unidad_medida,
            categoria_id: p.categoria_id || '',
            precio_compra: p.precio_compra,
            precio_venta: p.precio_venta,
            stock_actual: p.stock_actual,
            stock_minimo: p.stock_minimo
        });
        setEditingId(p.id);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        confirm('¿Eliminar producto?', async () => {
            await axios.delete(`${API_URL}/${id}`);
            await fetchData();
            notify('Producto eliminado correctamente', 'success');
        });
    };

    const resetForm = () => {
        setFormData({
            codigo_barras: '',
            nombre: '',
            unidad_medida: 'UND',
            categoria_id: '',
            precio_compra: 0,
            precio_venta: 0,
            stock_actual: 0,
            stock_minimo: 5
        });
        setEditingId(null);
    };

    const filtered = productos.filter(p => p.nombre.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-1">Productos</h1>
                    <p className="text-slate-500">Catálogo e Inventario</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex w-full items-center justify-center gap-2 sm:w-auto">
                    <Plus size={20} /> Nuevo Producto
                </button>
            </div>

            <div className="glass-panel flex max-w-full items-center gap-2 p-3 md:max-w-md">
                <Search size={20} className="text-slate-400" />
                <input 
                    type="text" 
                    placeholder="Buscar producto..." 
                    className="bg-transparent border-none focus:ring-0 text-slate-700 w-full outline-none"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="glass-panel responsive-table overflow-hidden border border-slate-100 shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold border-b border-slate-100">
                        <tr>
                            <th className="p-4">Producto</th>
                            <th className="p-4">Categoría</th>
                            <th className="p-4 text-right">Precio Venta</th>
                            <th className="p-4 text-right">Stock</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan="5" className="p-8 text-center text-slate-400">Cargando...</td></tr>
                        ) : filtered.map(p => (
                            <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{p.nombre}</div>
                                    <div className="text-xs text-slate-500 font-mono uppercase">{p.codigo_barras || 'S/C'} | {p.unidad_medida}</div>
                                </td>
                                <td className="p-4">
                                    <span className="bg-indigo-50 text-indigo-600 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
                                        {p.categoria ? p.categoria.nombre : 'General'}
                                    </span>
                                </td>
                                <td className="p-4 text-right text-indigo-600 font-mono font-bold">S/ {parseFloat(p.precio_venta).toFixed(2)}</td>
                                <td className="p-4 text-right">
                                    <span className={`font-mono font-bold ${parseFloat(p.stock_actual) <= parseFloat(p.stock_minimo) ? 'text-red-500' : 'text-slate-700'}`}>
                                        {parseFloat(p.stock_actual).toFixed(2)}
                                    </span>
                                </td>
                                <td className="p-4 flex gap-2 justify-center">
                                    <button onClick={() => handleEdit(p)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(p.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card w-full max-w-2xl border border-white p-5 shadow-2xl relative animate-in fade-in zoom-in duration-200 sm:p-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                             <Package className="text-indigo-600" /> {editingId ? 'Editar' : 'Nuevo'} Producto
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Código de Barras</label>
                                    <input type="text" className="glass-input w-full" value={formData.codigo_barras} onChange={e => setFormData({ ...formData, codigo_barras: e.target.value })} placeholder="Ej: 775..." />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Categoría</label>
                                    <select className="glass-input w-full" value={formData.categoria_id} onChange={e => setFormData({ ...formData, categoria_id: e.target.value })}>
                                        <option value="">Seleccione Categoría...</option>
                                        {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nombre del Producto</label>
                                <input type="text" className="glass-input w-full" required value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} placeholder="Ej: Martillo de uña 16oz" />
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Unidad Medida</label>
                                    <select className="glass-input w-full" value={formData.unidad_medida} onChange={e => setFormData({ ...formData, unidad_medida: e.target.value })}>
                                        <option value="UND">UNIDAD (UND)</option>
                                        <option value="KG">KILOGRAMOS (KG)</option>
                                        <option value="M">METROS (M)</option>
                                        <option value="LT">LITROS (LT)</option>
                                        <option value="CAJA">CAJA</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Precio Compra</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2 text-slate-400 font-mono">S/</span>
                                        <input type="number" step="0.01" className="glass-input w-full pl-8" value={formData.precio_compra} onChange={e => setFormData({ ...formData, precio_compra: e.target.value })} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Precio Venta</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2 text-indigo-600 font-bold font-mono">S/</span>
                                        <input type="number" step="0.01" className="glass-input w-full pl-8 font-bold text-indigo-600 border-indigo-100" required value={formData.precio_venta} onChange={e => setFormData({ ...formData, precio_venta: e.target.value })} />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Stock Actual</label>
                                    <input type="number" step="0.001" className="glass-input w-full" value={formData.stock_actual} onChange={e => setFormData({ ...formData, stock_actual: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Stock Mínimo (Alerta)</label>
                                    <input type="number" className="glass-input w-full" value={formData.stock_minimo} onChange={e => setFormData({ ...formData, stock_minimo: e.target.value })} />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 text-slate-500 hover:text-slate-700 font-medium transition-colors">
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-primary w-full px-8 sm:w-auto">
                                    {editingId ? 'Actualizar Producto' : 'Crear Producto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
