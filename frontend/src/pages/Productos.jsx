import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Package } from 'lucide-react';

const API_URL = 'http://localhost:4000/api/productos';

export default function Productos() {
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
                axios.get('http://localhost:4000/api/categorias')
            ]);
            setProductos(prodRes.data);
            setCategorias(catRes.data);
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
            fetchData();
            resetForm();
        } catch (error) {
            console.error(error);
            alert('Error al guardar');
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
        if (window.confirm('¿Eliminar producto?')) {
            await axios.delete(`${API_URL}/${id}`);
            fetchData();
        }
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
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-1">Productos</h1>
                    <p className="text-gray-400">Catálogo e Inventario</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-2">
                    <Plus size={20} /> Nuevo Producto
                </button>
            </div>

            <div className="glass-panel overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-black/20 text-gray-400 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">Producto</th>
                            <th className="p-4">Categoría</th>
                            <th className="p-4 text-right">Precio Venta</th>
                            <th className="p-4 text-right">Stock</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {loading ? (
                            <tr><td colSpan="5" className="p-8 text-center text-gray-500">Cargando...</td></tr>
                        ) : filtered.map(p => (
                            <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-white">{p.nombre}</div>
                                    <div className="text-xs text-gray-500">{p.codigo_barras} | {p.unidad_medida}</div>
                                </td>
                                <td className="p-4 text-gray-300">{p.categoria ? p.categoria.nombre : '-'}</td>
                                <td className="p-4 text-right text-green-400 font-mono font-bold">S/ {p.precio_venta}</td>
                                <td className="p-4 text-right text-white font-mono">
                                    {parseFloat(p.stock_actual).toFixed(2)}
                                </td>
                                <td className="p-4 flex gap-2 justify-center">
                                    <button onClick={() => handleEdit(p)} className="p-2 text-blue-400 hover:bg-white/10 rounded-lg"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(p.id)} className="p-2 text-red-400 hover:bg-white/10 rounded-lg"><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel w-full max-w-2xl p-6">
                        <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar' : 'Nuevo'} Producto</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Código Barras</label>
                                    <input type="text" className="glass-input w-full" value={formData.codigo_barras} onChange={e => setFormData({ ...formData, codigo_barras: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Categoría</label>
                                    <select className="glass-input w-full [&>option]:text-black" value={formData.categoria_id} onChange={e => setFormData({ ...formData, categoria_id: e.target.value })}>
                                        <option value="">Seleccione...</option>
                                        {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Nombre Producto</label>
                                <input type="text" className="glass-input w-full" required value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Unidad</label>
                                    <select className="glass-input w-full [&>option]:text-black" value={formData.unidad_medida} onChange={e => setFormData({ ...formData, unidad_medida: e.target.value })}>
                                        <option value="UND">UND</option>
                                        <option value="KG">KG</option>
                                        <option value="M">M</option>
                                        <option value="LT">LT</option>
                                        <option value="CAJA">CAJA</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Precio Compra</label>
                                    <input type="number" step="0.01" className="glass-input w-full" value={formData.precio_compra} onChange={e => setFormData({ ...formData, precio_compra: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Precio Venta</label>
                                    <input type="number" step="0.01" className="glass-input w-full" required value={formData.precio_venta} onChange={e => setFormData({ ...formData, precio_venta: e.target.value })} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Stock Actual</label>
                                    <input type="number" step="0.001" className="glass-input w-full" value={formData.stock_actual} onChange={e => setFormData({ ...formData, stock_actual: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Stock Mínimo</label>
                                    <input type="number" className="glass-input w-full" value={formData.stock_minimo} onChange={e => setFormData({ ...formData, stock_minimo: e.target.value })} />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="text-gray-300 px-4 py-2">Cancelar</button>
                                <button type="submit" className="btn-primary">Guardar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
