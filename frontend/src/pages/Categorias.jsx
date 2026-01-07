import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Layers } from 'lucide-react';

const API_URL = 'http://localhost:4000/api/categorias';

export default function Categorias() {
    const [categorias, setCategorias] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        nombre: '',
        descripcion: ''
    });

    useEffect(() => {
        fetchCategorias();
    }, []);

    const fetchCategorias = async () => {
        try {
            const res = await axios.get(API_URL);
            setCategorias(res.data);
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
            fetchCategorias();
            resetForm();
        } catch (error) {
            console.error(error);
            alert('Error al guardar');
        }
    };

    const handleEdit = (categoria) => {
        setFormData({
            nombre: categoria.nombre,
            descripcion: categoria.descripcion || ''
        });
        setEditingId(categoria.id);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('¿Eliminar categoría?')) {
            await axios.delete(`${API_URL}/${id}`);
            fetchCategorias();
        }
    };

    const resetForm = () => {
        setFormData({ nombre: '', descripcion: '' });
        setEditingId(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-1">Categorías de Productos</h1>
                    <p className="text-gray-400">Organiza tu inventario</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-2">
                    <Plus size={20} /> Nueva Categoría
                </button>
            </div>

            <div className="glass-panel overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-black/20 text-gray-400 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">Nombre</th>
                            <th className="p-4">Descripción</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {loading ? (
                            <tr><td colSpan="3" className="p-8 text-center text-gray-500">Cargando...</td></tr>
                        ) : categorias.map(cat => (
                            <tr key={cat.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4 font-medium text-white">{cat.nombre}</td>
                                <td className="p-4 text-gray-400">{cat.descripcion}</td>
                                <td className="p-4 flex gap-2 justify-center">
                                    <button onClick={() => handleEdit(cat)} className="p-2 text-blue-400 hover:bg-white/10 rounded-lg"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(cat.id)} className="p-2 text-red-400 hover:bg-white/10 rounded-lg"><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel w-full max-w-md p-6">
                        <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar' : 'Nueva'} Categoría</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Nombre</label>
                                <input type="text" className="glass-input w-full" required value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Descripción</label>
                                <textarea className="glass-input w-full" rows="3" value={formData.descripcion} onChange={e => setFormData({ ...formData, descripcion: e.target.value })}></textarea>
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
