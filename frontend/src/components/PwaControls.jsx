import React, { useEffect, useMemo, useState } from 'react';
import { Download, Share2, Smartphone, Wifi, WifiOff, X } from 'lucide-react';

const isStandalone = () => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
};

const isIosDevice = () => {
    if (typeof navigator === 'undefined') {
        return false;
    }

    return /iphone|ipad|ipod/i.test(navigator.userAgent);
};

export default function PwaControls({ compact = false }) {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [installed, setInstalled] = useState(() => isStandalone());
    const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
    const [showIosHelp, setShowIosHelp] = useState(false);

    useEffect(() => {
        const handleBeforeInstallPrompt = (event) => {
            event.preventDefault();
            setDeferredPrompt(event);
        };

        const handleInstalled = () => {
            setInstalled(true);
            setDeferredPrompt(null);
            setShowIosHelp(false);
        };

        const handleOnline = () => setOnline(true);
        const handleOffline = () => setOnline(false);
        const mediaQuery = window.matchMedia('(display-mode: standalone)');
        const handleDisplayMode = (event) => setInstalled(event.matches || window.navigator.standalone === true);

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleInstalled);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleDisplayMode);
        } else {
            mediaQuery.addListener(handleDisplayMode);
        }

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleInstalled);
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener('change', handleDisplayMode);
            } else {
                mediaQuery.removeListener(handleDisplayMode);
            }
        };
    }, []);

    const showIosInstall = useMemo(() => isIosDevice() && !installed, [installed]);

    const handleInstall = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            setDeferredPrompt(null);
            return;
        }

        if (showIosInstall) {
            setShowIosHelp(true);
        }
    };

    const showInstallAction = !installed && (deferredPrompt || showIosInstall);

    return (
        <>
            <div className={`flex ${compact ? 'items-center gap-2' : 'flex-wrap items-center gap-2'} min-w-0`}>
                <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        online
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-200 bg-amber-50 text-amber-700'
                    }`}
                >
                    {online ? <Wifi size={14} /> : <WifiOff size={14} />}
                    {!compact && (online ? 'En linea' : 'Sin conexion')}
                </span>

                {showInstallAction && (
                    <button
                        type="button"
                        onClick={handleInstall}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50"
                    >
                        {deferredPrompt ? <Download size={14} /> : <Smartphone size={14} />}
                        {!compact && (deferredPrompt ? 'Instalar app' : 'Agregar a inicio')}
                    </button>
                )}
            </div>

            {showIosHelp && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
                    <div className="glass-panel modal-card w-full max-w-sm p-6 text-left shadow-2xl">
                        <div className="mb-5 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Instalar en iPhone o iPad</h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Safari no muestra un boton automatico. Instalala desde el menu de compartir.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowIosHelp(false)}
                                className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <ol className="space-y-3 text-sm text-slate-600">
                            <li className="flex gap-3">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700">1</span>
                                <span className="flex items-center gap-2">
                                    Toca el icono <Share2 size={15} className="text-indigo-600" /> Compartir en Safari.
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700">2</span>
                                <span>Selecciona "Agregar a pantalla de inicio".</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700">3</span>
                                <span>Confirma para abrir la app en modo pantalla completa.</span>
                            </li>
                        </ol>

                        <div className="mt-6 flex justify-end">
                            <button type="button" onClick={() => setShowIosHelp(false)} className="btn-primary px-6 py-2.5">
                                Entendido
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
