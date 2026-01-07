import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:4000/api/correlativos';

export default function Configuracion() {
    const [config, setConfig] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const res = await axios.get(API_URL);
            // Ensure we have the 3 main types at least, if database is empty this might be empty
            // The seed logic is in backend but might not have run.
            // For now we assume backend returns list.
            setConfig(res.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const handleUpdate = async (id, field, value) => {
        const newConfig = config.map(c => c.id === id ? { ...c, [field]: value } : c);
        setConfig(newConfig);
    };

    const saveConfig = async (item) => {
        try {
            await axios.put(`${API_URL}/${item.id}`, {
                serie: item.serie,
                numero_actual: item.numero_actual
            });
            alert(`Configuración guardada para ${item.tipo_comprobante}`);
        } catch (error) {
            console.error(error);
            alert('Error al guardar');
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white mb-1">Configuración del Sistema</h1>
            <p className="text-gray-400">Numeración de Comprobantes de Venta</p>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {loading ? <p className="text-gray-500">Cargando...</p> : config.map(c => (
                    <div key={c.id} className="glass-panel p-6 border-l-4 border-l-indigo-500">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-lg text-white">{c.tipo_comprobante}</h3>
                            <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                                <AlertCircle size={20} />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Serie</label>
                                <input
                                    type="text"
                                    className="glass-input w-full font-mono text-center tracking-widest uppercase"
                                    value={c.serie}
                                    maxLength={4}
                                    onChange={(e) => handleUpdate(c.id, 'serie', e.target.value)}
                                />
                                <p className="text-[10px] text-gray-500 mt-1">Ej: F001, B001, T001</p>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-400 mb-1">Número Actual</label>
                                <input
                                    type="number"
                                    className="glass-input w-full font-mono text-center text-lg font-bold text-emerald-400"
                                    value={c.numero_actual}
                                    onChange={(e) => handleUpdate(c.id, 'numero_actual', parseInt(e.target.value))}
                                />
                                <p className="text-[10px] text-gray-500 mt-1">Siguiente será: {c.numero_actual + 1}</p>
                            </div>

                            <button
                                onClick={() => saveConfig(c)}
                                className="w-full btn-primary flex items-center justify-center gap-2 mt-2"
                            >
                                <Save size={16} /> Guardar Cambios
                            </button>
                        </div>
                    </div>
                ))}

                {config.length === 0 && !loading && (
                    <div className="text-gray-500 italic col-span-full text-center">
                        No hay correlativos configurados. Contacte a soporte o reinicie el servidor para inicializar.
                    </div>
                )}
            </div>
        </div>
    );
}
