import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Settings, 
    Save, 
    Upload, 
    Building2, 
    MapPin, 
    Phone, 
    Printer, 
    Image as ImageIcon, 
    Receipt, 
    RefreshCw 
} from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const API_CONFIG = '/api/configuracion';
const API_CORRELATIVOS = '/api/correlativos';

export default function Configuracion() {
    const { notify } = useNotification();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    
    // Config State - Initialized with default empty values to prevent null errors
    const [config, setConfig] = useState({
        nombre_empresa: '',
        direccion: '',
        telefono: '',
        logo_url: '',
        tipo_impresora: 'IMPRESORA'
    });
    
    // Correlativos State
    const [correlativos, setCorrelativos] = useState([]);
    const [logoFile, setLogoFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [confRes, corrRes] = await Promise.all([
                axios.get(API_CONFIG),
                axios.get(API_CORRELATIVOS)
            ]);
            
            if (confRes.data) {
                setConfig(confRes.data);
                if (confRes.data.logo_url) {
                    setPreviewUrl(`${confRes.data.logo_url}`);
                }
            }
            
            if (corrRes.data) {
                setCorrelativos(corrRes.data);
            }
            
            setLoading(false);
        } catch (error) {
            console.error('Error fetching config data:', error);
            notify('Error al cargar la configuración', 'error');
            setLoading(false);
        }
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSaveConfig = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const formData = new FormData();
            formData.append('nombre_empresa', config.nombre_empresa || '');
            formData.append('direccion', config.direccion || '');
            formData.append('telefono', config.telefono || '');
            formData.append('tipo_impresora', config.tipo_impresora || 'IMPRESORA');
            
            if (logoFile) {
                formData.append('logo', logoFile);
            }

            const res = await axios.put(API_CONFIG, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            if (res.data) {
                setConfig(res.data);
                notify('Configuración de la empresa actualizada', 'success');
            }
        } catch (error) {
            console.error('Error saving config:', error);
            notify('Error al guardar la configuración: ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateCorrelativo = async (id, serie, numero) => {
        try {
            await axios.put(`${API_CORRELATIVOS}/${id}`, { serie, numero_actual: numero });
            notify('Correlativo actualizado', 'success');
            // Refresh local data
            const corrRes = await axios.get(API_CORRELATIVOS);
            setCorrelativos(corrRes.data);
        } catch (error) {
            notify('Error al actualizar correlativo', 'error');
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-20 text-slate-400">
            <RefreshCw className="animate-spin mb-4" size={32} />
            <p>Cargando configuración del sistema...</p>
        </div>
    );

    return (
        <div className="space-y-8 pb-20">
            <div>
                <h1 className="text-2xl font-bold text-slate-800 mb-1">Configuración</h1>
                <p className="text-slate-500">Gestione la identidad de su empresa y parámetros del sistema</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Datos de la Empresa */}
                <div className="lg:col-span-2 space-y-6">
                    <form onSubmit={handleSaveConfig} className="glass-panel space-y-6 border border-white p-5 shadow-xl sm:p-8">
                        <div className="flex items-center gap-3 mb-2 border-b border-slate-100 pb-4">
                            <Building2 className="text-indigo-600" size={24} />
                            <h2 className="text-xl font-bold text-slate-800">Datos del Negocio</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Nombre de la Empresa</label>
                                <div className="relative">
                                    <Building2 className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        className="glass-input w-full pl-10" 
                                        value={config.nombre_empresa || ''}
                                        onChange={e => setConfig({...config, nombre_empresa: e.target.value})}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Teléfono de Contacto</label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        className="glass-input w-full pl-10" 
                                        value={config.telefono || ''}
                                        onChange={e => setConfig({...config, telefono: e.target.value})}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Dirección Fiscal / Local</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                                <input 
                                    type="text" 
                                    className="glass-input w-full pl-10" 
                                    value={config.direccion || ''}
                                    onChange={e => setConfig({...config, direccion: e.target.value})}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                            {/* Logo Upload */}
                            <div className="space-y-4">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Logo de la Empresa</label>
                                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                                    <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden bg-slate-50 relative group">
                                        {previewUrl ? (
                                            <img src={previewUrl} alt="Logo preview" className="w-full h-full object-contain p-2" />
                                        ) : (
                                            <ImageIcon className="text-slate-300" size={40} />
                                        )}
                                        <label className="absolute inset-0 bg-indigo-600/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-[10px] font-bold">
                                            <Upload size={20} className="mb-1" />
                                            CAMBIAR LOGO
                                            <input type="file" className="hidden" accept="image/*" onChange={handleLogoChange} />
                                        </label>
                                    </div>
                                    <div className="text-xs text-slate-400 space-y-1">
                                        <p>• Formatos: PNG, JPG o SVG</p>
                                        <p>• Tamaño recomendado: 512x512px</p>
                                        <p>• Se usará en los comprobantes PDF</p>
                                    </div>
                                </div>
                            </div>

                            {/* Printer Type */}
                            <div className="space-y-4">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Formato de Impresión</label>
                                <div className="grid grid-cols-1 gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => setConfig({...config, tipo_impresora: 'IMPRESORA'})}
                                        className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${config.tipo_impresora === 'IMPRESORA' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'}`}
                                    >
                                        <Printer size={24} />
                                        <div className="text-left">
                                            <p className="font-bold text-sm leading-none mb-1">A4 / A5 Estándar</p>
                                            <p className="text-[10px] opacity-70">Impresora láser o inyección</p>
                                        </div>
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => setConfig({...config, tipo_impresora: 'ETIQUETERA'})}
                                        className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${config.tipo_impresora === 'ETIQUETERA' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'}`}
                                    >
                                        <Receipt size={24} />
                                        <div className="text-left">
                                            <p className="font-bold text-sm leading-none mb-1">Ticket / Térmica</p>
                                            <p className="text-[10px] opacity-70">Formato continuo 80mm</p>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-slate-100 pt-6">
                            <button 
                                type="submit" 
                                disabled={saving}
                                className="btn-primary flex w-full items-center justify-center gap-2 px-10 py-3 shadow-xl shadow-indigo-500/10 disabled:opacity-50 sm:w-auto"
                            >
                                {saving ? <RefreshCw className="animate-spin" size={20} /> : <Save size={20} />}
                                Guardar Cambios
                            </button>
                        </div>
                    </form>
                </div>

                {/* Correlativos */}
                <div className="space-y-6">
                    <div className="glass-panel border border-white p-5 shadow-lg sm:p-6">
                        <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                            <Settings className="text-indigo-600" size={20} />
                            <h2 className="text-lg font-bold text-slate-800">Correlativos</h2>
                        </div>
                        
                        <div className="space-y-6">
                            {correlativos.map(corr => (
                                <div key={corr.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">{corr.tipo_comprobante}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase">Serie</label>
                                            <input 
                                                type="text" 
                                                className="glass-input w-full text-sm py-1.5 px-2" 
                                                defaultValue={corr.serie}
                                                onBlur={(e) => handleUpdateCorrelativo(corr.id, e.target.value, corr.numero_actual)}
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase">Nro Actual</label>
                                            <input 
                                                type="number" 
                                                className="glass-input w-full text-sm py-1.5 px-2" 
                                                defaultValue={corr.numero_actual}
                                                onBlur={(e) => handleUpdateCorrelativo(corr.id, corr.serie, e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
