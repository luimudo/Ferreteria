import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Truck } from 'lucide-react';

const API_URL = 'http://localhost:4000/api/proveedores';

export default function Proveedores() {
    const [proveedores, setProveedores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        ruc: '',
        razon_social: '',
        direccion: '',
        telefono: '',
        email: '',
        contacto: ''
    });

    useEffect(() => {
        fetchProveedores();
    }, []);

    const fetchProveedores = async () => {
        try {
            const res = await axios.get(API_URL);
            setProveedores(res.data);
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
            fetchProveedores();
            resetForm();
        } catch (error) {
            console.error(error);
            alert('Error al guardar');
        }
    };

    const handleEdit = (p) => {
        setFormData({
            ruc: p.ruc,
            razon_social: p.razon_social,
            direccion: p.direccion || '',
            telefono: p.telefono || '',
            email: p.email || '',
            contacto: p.contacto || ''
        });
        setEditingId(p.id);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('¿Eliminar proveedor?')) {
            await axios.delete(`${API_URL}/${id}`);
            fetchProveedores();
        }
    };

    const resetForm = () => {
        setFormData({ ruc: '', razon_social: '', direccion: '', telefono: '', email: '', contacto: '' });
        setEditingId(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-1">Proveedores</h1>
                    <p className="text-gray-400">Gestión de abastecimiento</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-2">
                    <Plus size={20} /> Nuevo Proveedor
                </button>
            </div>

            <div className="glass-panel overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-black/20 text-gray-400 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">RUC / Empresa</th>
                            <th className="p-4">Contacto</th>
                            <th className="p-4">Detalles</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {loading ? (
                            <tr><td colSpan="4" className="p-8 text-center text-gray-500">Cargando...</td></tr>
                        ) : proveedores.map(p => (
                            <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-white">{p.razon_social}</div>
                                    <div className="text-xs text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded w-fit mt-1">{p.ruc}</div>
                                </td>
                                <td className="p-4 text-gray-300">{p.contacto || '-'}</td>
                                <td className="p-4 text-sm text-gray-400">
                                    <div>{p.telefono}</div>
                                    <div className="text-xs">{p.email}</div>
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
                    <div className="glass-panel w-full max-w-lg p-6">
                        <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar' : 'Nuevo'} Proveedor</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">RUC</label>
                                    <input type="text" className="glass-input w-full" required value={formData.ruc} onChange={e => setFormData({ ...formData, ruc: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Razón Social</label>
                                    <input type="text" className="glass-input w-full" required value={formData.razon_social} onChange={e => setFormData({ ...formData, razon_social: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Dirección</label>
                                <input type="text" className="glass-input w-full" value={formData.direccion} onChange={e => setFormData({ ...formData, direccion: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Teléfono</label>
                                    <input type="text" className="glass-input w-full" value={formData.telefono} onChange={e => setFormData({ ...formData, telefono: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                                    <input type="email" className="glass-input w-full" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Contacto Principal</label>
                                <input type="text" className="glass-input w-full" value={formData.contacto} onChange={e => setFormData({ ...formData, contacto: e.target.value })} />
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
