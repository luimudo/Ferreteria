import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, Truck } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API_URL = '/api/proveedores';

export default function Proveedores() {
    const { notify, confirm } = useNotification();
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
            setProveedores(Array.isArray(res.data) ? res.data : []);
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
                notify('Proveedor actualizado exitosamente', 'success');
            } else {
                await axios.post(API_URL, formData);
                notify('Proveedor registrado exitosamente', 'success');
            }
            setShowModal(false);
            fetchProveedores();
            resetForm();
        } catch (error) {
            console.error(error);
            notify('Error al guardar el proveedor', 'error');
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
        confirm('¿Estás seguro de eliminar este proveedor? Esta acción no se puede deshacer.', async () => {
            try {
                await axios.delete(`${API_URL}/${id}`);
                notify('Proveedor eliminado correctamente', 'success');
                fetchProveedores();
            } catch (error) {
                notify('Error al eliminar el proveedor', 'error');
            }
        });
    };

    const resetForm = () => {
        setFormData({ ruc: '', razon_social: '', direccion: '', telefono: '', email: '', contacto: '' });
        setEditingId(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 mb-1">Proveedores</h1>
                    <p className="text-slate-500">Gestión de abastecimiento</p>
                </div>
                <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex w-full items-center justify-center gap-2 sm:w-auto">
                    <Plus size={20} /> Nuevo Proveedor
                </button>
            </div>

            <div className="glass-panel responsive-table overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">RUC / Empresa</th>
                            <th className="p-4">Contacto</th>
                            <th className="p-4">Detalles</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan="4" className="p-8 text-center text-slate-400">Cargando...</td></tr>
                        ) : proveedores.map(p => (
                            <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{p.razon_social}</div>
                                    <div className="text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded w-fit mt-1">{p.ruc}</div>
                                </td>
                                <td className="p-4 text-slate-600">{p.contacto || '-'}</td>
                                <td className="p-4 text-sm text-slate-500">
                                    <div>{p.telefono}</div>
                                    <div className="text-xs text-slate-400">{p.email}</div>
                                </td>
                                <td className="p-4 flex gap-2 justify-center">
                                    <button onClick={() => handleEdit(p)} className="p-2 text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"><Edit2 size={18} /></button>
                                    <button onClick={() => handleDelete(p.id)} className="p-2 text-red-600 hover:bg-slate-100 rounded-lg transition-colors"><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card w-full max-w-lg border border-white p-5 shadow-2xl relative animate-in fade-in zoom-in duration-200 sm:p-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <Truck className="text-indigo-600" /> {editingId ? 'Editar' : 'Nuevo'} Proveedor
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">RUC</label>
                                    <input type="text" className="glass-input w-full" required value={formData.ruc} onChange={e => setFormData({ ...formData, ruc: e.target.value })} placeholder="Ej: 206..." />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Razón Social</label>
                                    <input type="text" className="glass-input w-full" required value={formData.razon_social} onChange={e => setFormData({ ...formData, razon_social: e.target.value })} placeholder="Ej: Ferros S.A.C." />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Dirección</label>
                                <input type="text" className="glass-input w-full" value={formData.direccion} onChange={e => setFormData({ ...formData, direccion: e.target.value })} placeholder="Av. Principal 123..." />
                            </div>
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Teléfono</label>
                                    <input type="text" className="glass-input w-full" value={formData.telefono} onChange={e => setFormData({ ...formData, telefono: e.target.value })} placeholder="999..." />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email</label>
                                    <input type="email" className="glass-input w-full" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="contacto@empresa.com" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Contacto Principal</label>
                                <input type="text" className="glass-input w-full" value={formData.contacto} onChange={e => setFormData({ ...formData, contacto: e.target.value })} placeholder="Nombre del asesor..." />
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                                <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 text-slate-500 hover:text-slate-700 font-medium transition-colors">Cancelar</button>
                                <button type="submit" className="btn-primary w-full px-8 sm:w-auto">Guardar Proveedor</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
