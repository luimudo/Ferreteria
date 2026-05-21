import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, HelpCircle, Info, XCircle } from 'lucide-react';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const [config, setConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
        onCancel: null
    });

    const close = useCallback(() => {
        setConfig((prev) => ({ ...prev, isOpen: false }));
    }, []);

    const notify = useCallback((message, type = 'info', title = '') => {
        const defaultTitles = {
            success: 'Exito',
            error: 'Error',
            warning: 'Atencion',
            info: 'Informacion',
            confirm: 'Confirmar'
        };

        setConfig({
            isOpen: true,
            title: title || defaultTitles[type],
            message,
            type,
            onConfirm: null,
            onCancel: null
        });
    }, []);

    const confirm = useCallback(
        (message, onConfirm, title = 'Estas seguro?') => {
            setConfig({
                isOpen: true,
                title,
                message,
                type: 'confirm',
                onConfirm: () => {
                    onConfirm();
                    close();
                },
                onCancel: close
            });
        },
        [close]
    );

    return (
        <NotificationContext.Provider value={{ notify, confirm }}>
            {children}
            <AlertModal config={config} onClose={close} />
        </NotificationContext.Provider>
    );
};

export const useNotification = () => {
    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error('useNotification debe usarse dentro de NotificationProvider');
    }

    return context;
};

const AlertModal = ({ config, onClose }) => {
    if (!config.isOpen) {
        return null;
    }

    const icons = {
        success: <CheckCircle2 className="text-emerald-500" size={48} />,
        error: <XCircle className="text-rose-500" size={48} />,
        warning: <AlertCircle className="text-amber-500" size={48} />,
        info: <Info className="text-indigo-500" size={48} />,
        confirm: <HelpCircle className="text-indigo-500" size={48} />
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="glass-panel modal-card w-full max-w-sm border border-white p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200 sm:p-8">
                <div className="mb-6 flex justify-center">
                    <div className="rounded-full border border-slate-100 bg-slate-50 p-4 shadow-inner">
                        {icons[config.type]}
                    </div>
                </div>

                <h2 className="mb-2 text-2xl font-bold text-slate-800">{config.title}</h2>
                <p className="mb-8 leading-relaxed text-slate-500">{config.message}</p>

                <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
                    {config.type === 'confirm' ? (
                        <>
                            <button
                                onClick={config.onCancel}
                                className="w-full rounded-xl border border-slate-200 px-6 py-2.5 font-bold text-slate-500 transition-colors hover:text-slate-700 sm:w-auto"
                            >
                                Cancelar
                            </button>
                            <button onClick={config.onConfirm} className="btn-primary w-full px-8 py-2.5 sm:w-auto">
                                Confirmar
                            </button>
                        </>
                    ) : (
                        <button onClick={onClose} className="btn-primary w-full px-12 py-2.5 shadow-indigo-500/20 sm:w-auto">
                            Entendido
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
