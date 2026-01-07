import React from 'react';

const Creditos = () => {
    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">
                Gestión de Abonos y Créditos
            </h1>
            <div className="glass-panel p-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/10 text-gray-400">
                                <th className="p-3">Cliente</th>
                                <th className="p-3">Comprobante</th>
                                <th className="p-3">Total Deuda</th>
                                <th className="p-3">Abonado</th>
                                <th className="p-3">Saldo</th>
                                <th className="p-3">Estado</th>
                                <th className="p-3">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="hover:bg-white/5 transition-all">
                                <td className="p-3">Juan Perez</td>
                                <td className="p-3">F001-0000045</td>
                                <td className="p-3">S/ 1,500.00</td>
                                <td className="p-3 text-emerald-400">S/ 500.00</td>
                                <td className="p-3 text-red-400">S/ 1,000.00</td>
                                <td className="p-3"><span className="bg-orange-500/20 text-orange-400 px-2 py-1 rounded text-xs">PENDIENTE</span></td>
                                <td className="p-3">
                                    <button className="btn-primary text-sm py-1 px-3">Abonar</button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Creditos;
