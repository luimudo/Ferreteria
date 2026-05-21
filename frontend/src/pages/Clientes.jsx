import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Search, User } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API_URL = '/api/clientes';

export default function Clientes() {
    const { notify, confirm } = useNotification();
    const [clientes, setClientes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        tipo_documento: 'DNI',
        numero_documento: '',
        nombre_razon_social: '',
        direccion: '',
        telefono: '',
        email: ''
    });

    useEffect(() => {
        fetchClientes();
    }, []);

    const fetchClientes = async () => {
        try {
            const res = await axios.get(API_URL);
            setClientes(Array.isArray(res.data) ? res.data : []);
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
            fetchClientes();
            resetForm();
        } catch (error) {
            console.error(error);
            notify('Error al guardar', 'error');
        }
    };

    const handleEdit = (cliente) => {
        setFormData({
            tipo_documento: cliente.tipo_documento,
            numero_documento: cliente.numero_documento,
            nombre_razon_social: cliente.nombre_razon_social,
            direccion: cliente.direccion || '',
            telefono: cliente.telefono || '',
            email: cliente.email || ''
        });
        setEditingId(cliente.id);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        confirm('¿Eliminar cliente?', async () => {
            await axios.delete(`${API_URL}/${id}`);
            fetchClientes();
        });
    };

    const resetForm = () => {
        setFormData({
            tipo_documento: 'DNI',
            numero_documento: '',
            nombre_razon_social: '',
            direccion: '',
            telefono: '',
            email: ''
        });
        setEditingId(null);
    };

    const filteredClientes = clientes.filter(c =>
        c.nombre_razon_social.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.numero_documento.includes(searchTerm)
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 mb-1">Gestión de Clientes</h1>
                    <p className="text-slate-500">Administra tu cartera de clientes</p>
                </div>
                <button
                    onClick={() => { resetForm(); setShowModal(true); }}
                    className="btn-primary flex w-full items-center justify-center gap-2 sm:w-auto"
                >
                    <Plus size={20} />
                    Nuevo Cliente
                </button>
            </div>

            {/* Search & Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-panel p-4 col-span-2 flex items-center gap-3">
                    <Search className="text-slate-400" />
                    <input
                        type="text"
                        placeholder="Buscar por nombre o documento..."
                        className="bg-transparent border-none outline-none text-slate-800 w-full placeholder-slate-400"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="glass-panel p-4 flex items-center justify-between text-indigo-600">
                    <div className="flex items-center gap-2">
                        <User size={20} />
                        <span>Total Clientes</span>
                    </div>
                    <span className="text-2xl font-bold">{clientes.length}</span>
                </div>
            </div>

            {/* Table */}
            <div className="glass-panel responsive-table overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="p-4">Documento</th>
                            <th className="p-4">Nombre / Razón Social</th>
                            <th className="p-4">Contacto</th>
                            <th className="p-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan="4" className="p-8 text-center text-slate-400">Cargando...</td></tr>
                        ) : filteredClientes.map(cliente => (
                            <tr key={cliente.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4">
                                    <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded text-xs font-bold mr-2">
                                        {cliente.tipo_documento}
                                    </span>
                                    {cliente.numero_documento}
                                </td>
                                <td className="p-4 font-medium text-slate-800">{cliente.nombre_razon_social}</td>
                                <td className="p-4 text-sm text-slate-500">
                                    <div>{cliente.telefono || '-'}</div>
                                    <div className="text-xs text-slate-400">{cliente.email}</div>
                                </td>
                                <td className="p-4 flex gap-2 justify-center">
                                    <button onClick={() => handleEdit(cliente)} className="p-2 hover:bg-slate-100 rounded-lg text-blue-600 transition-colors">
                                        <Edit2 size={18} />
                                    </button>
                                    <button onClick={() => handleDelete(cliente.id)} className="p-2 hover:bg-slate-100 rounded-lg text-red-600 transition-colors">
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card w-full max-w-lg p-6 animate-in zoom-in-95 duration-200">
                        <h2 className="text-xl font-bold text-slate-900 mb-4">
                            {editingId ? 'Editar Cliente' : 'Nuevo Cliente'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Tipo Doc</label>
                                    <select
                                        className="glass-input w-full [&>option]:text-black"
                                        value={formData.tipo_documento}
                                        onChange={e => setFormData({ ...formData, tipo_documento: e.target.value })}
                                    >
                                        <option value="DNI">DNI</option>
                                        <option value="RUC">RUC</option>
                                        <option value="CE">CE</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Número</label>
                                    <input
                                        type="text"
                                        className="glass-input w-full"
                                        required
                                        value={formData.numero_documento}
                                        onChange={e => setFormData({ ...formData, numero_documento: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Nombre Completo / Razón Social</label>
                                <input
                                    type="text"
                                    className="glass-input w-full"
                                    required
                                    value={formData.nombre_razon_social}
                                    onChange={e => setFormData({ ...formData, nombre_razon_social: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Dirección</label>
                                <input
                                    type="text"
                                    className="glass-input w-full"
                                    value={formData.direccion}
                                    onChange={e => setFormData({ ...formData, direccion: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Teléfono</label>
                                    <input
                                        type="tel"
                                        className="glass-input w-full"
                                        value={formData.telefono}
                                        onChange={e => setFormData({ ...formData, telefono: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                                    <input
                                        type="email"
                                        className="glass-input w-full"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-slate-500 hover:text-slate-700 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-primary w-full sm:w-auto">
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
