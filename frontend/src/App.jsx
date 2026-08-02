import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter as Router, Link, Route, Routes, useLocation } from 'react-router-dom';
import {
    CreditCard,
    Banknote,
    Layers,
    LayoutDashboard,
    LogOut,
    MessageCircle,
    Menu,
    Package,
    Settings,
    ShoppingCart,
    Store,
    Truck,
    UserRound,
    Users,
    UserPlus,
    X
} from 'lucide-react';
import { NotificationProvider } from './context/NotificationContext';
import { ConfigProvider, useConfig } from './context/ConfigContext';
import PwaControls from './components/PwaControls';
import Ventas from './pages/Ventas';
import Creditos from './pages/Creditos';
import Caja from './pages/Caja';
import Clientes from './pages/Clientes';
import Categorias from './pages/Categorias';
import Productos from './pages/Productos';
import Proveedores from './pages/Proveedores';
import Compras from './pages/Compras';
import Configuracion from './pages/Configuracion';
import Dashboard from './pages/Dashboard';
import Usuarios from './pages/Usuarios';
import Login from './pages/Login';
import SuperAdmin from './pages/SuperAdmin';
import { AuthProvider, useAuth } from './context/AuthContext';

const NAV_SECTIONS = [
    {
        title: 'Operaciones',
        items: [
            { to: '/', label: 'Punto de Venta', icon: Store },
            { to: '/compras', label: 'Compras', icon: ShoppingCart },
            { to: '/creditos', label: 'Creditos', icon: CreditCard }
        ]
    },
    {
        title: 'Administracion',
        items: [
            { to: '/productos', label: 'Productos', icon: Package },
            { to: '/categorias', label: 'Categorias', icon: Layers },
            { to: '/clientes', label: 'Clientes', icon: Users },
            { to: '/proveedores', label: 'Proveedores', icon: Truck },
            { to: '/usuarios', label: 'Usuarios', icon: UserPlus }
        ]
    },
    {
        title: 'Reportes',
        items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }, { to: '/caja', label: 'Caja', icon: Banknote }]
    }
];

const SETTINGS_ITEM = { to: '/configuracion', label: 'Configuracion', icon: Settings };
const ALL_ITEMS = [...NAV_SECTIONS.flatMap((section) => section.items), SETTINGS_ITEM];

const SidebarBrand = ({ compact = false }) => {
    const config = useConfig();
    const { user } = useAuth();

    return (
        <div className={`flex items-center gap-3 ${compact ? 'min-w-0' : 'w-full px-6'}`}>
            {config.logo_url ? (
                <img
                    src={config.logo_url}
                    alt="Logo del negocio"
                    className="h-10 w-10 shrink-0 rounded-xl bg-white/10 object-contain p-1"
                />
            ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-sm font-black text-white">
                    VE
                </div>
            )}

            <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-300">Venta Express</div>
                <div className="truncate text-base font-bold tracking-tight text-white">
                    {user?.negocio?.nombre || config.nombre_empresa || 'Mi negocio'}
                </div>
                {user?.negocio?.fecha_fin_suscripcion && (
                    <div className="mt-0.5 text-[10px] font-semibold text-amber-300">
                        Vence: {new Date(`${user.negocio.fecha_fin_suscripcion}T00:00:00`).toLocaleDateString('es-PE')}
                    </div>
                )}
            </div>
        </div>
    );
};

const NavItem = ({ item, onNavigate }) => {
    const location = useLocation();
    const isActive = location.pathname === item.to;
    const Icon = item.icon;

    return (
        <Link
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                isActive
                    ? 'bg-indigo-500/20 text-white shadow-inner shadow-indigo-950/20'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
        >
            <Icon size={18} className={isActive ? 'text-indigo-300' : 'text-slate-400'} />
            <span className="truncate">{item.label}</span>
        </Link>
    );
};

const SidebarNav = ({ onNavigate }) => {
    const { logout, user } = useAuth();

    const handleLogout = () => {
        onNavigate?.();
        logout();
    };

    return (
    <div className="flex h-full flex-col gap-6">
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3">
            {NAV_SECTIONS.map((section) => (
                <div key={section.title} className="space-y-2">
                    <div className="px-4 text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">
                        {section.title}
                    </div>
                    <div className="space-y-1.5">
                        {section.items.map((item) => (
                            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
                        ))}
                    </div>
                </div>
            ))}
        </div>

        <div className="space-y-3 border-t border-white/10 px-3 pt-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-slate-200">
                <UserRound size={18} className="shrink-0 text-indigo-300" />
                <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{user?.nombre_completo || user?.username}</div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{user?.rol}</div>
                </div>
            </div>
            <NavItem item={SETTINGS_ITEM} onNavigate={onNavigate} />
            <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-rose-300 transition-all hover:bg-rose-500/15 hover:text-white"
            >
                <LogOut size={18} />
                <span>Cerrar sesión</span>
            </button>
            <div className="px-1">
                <PwaControls />
            </div>
            <a
                href="https://wa.me/51947558061?text=Hola%2C%20deseo%20informaci%C3%B3n%20sobre%20renovaci%C3%B3n%20o%20creaci%C3%B3n%20de%20la%20aplicaci%C3%B3n."
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 transition-colors hover:bg-emerald-500/20"
            >
                <MessageCircle size={18} className="shrink-0 text-emerald-300" />
                <span>Soporte: luimudo@gmail.com<br />WhatsApp +51 947 558 061<br /><strong>Escríbenos para renovaciones o crear tu aplicación.</strong></span>
            </a>
        </div>
    </div>
    );
};

const MobileHeader = ({ title, onOpenMenu }) => (
    <div className="safe-top fixed inset-x-0 top-0 z-40 px-3 lg:hidden">
        <div className="glass-panel flex items-center justify-between gap-3 border border-white/70 px-3 py-3 shadow-lg">
            <button
                type="button"
                onClick={onOpenMenu}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm"
                aria-label="Abrir menu"
            >
                <Menu size={20} />
            </button>

            <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">Vista actual</div>
                <div className="truncate text-base font-bold text-slate-900">{title}</div>
            </div>

            <PwaControls compact />
        </div>
    </div>
);

const AppShell = () => {
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);

    const currentItem = useMemo(
        () => ALL_ITEMS.find((item) => item.to === location.pathname) || ALL_ITEMS[0],
        [location.pathname]
    );

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <MobileHeader title={currentItem.label} onOpenMenu={() => setMenuOpen(true)} />

            <aside className="fixed inset-y-4 left-4 z-50 hidden w-72 lg:flex">
                <div className="glass-panel-dark flex h-full w-full flex-col gap-6 py-6 shadow-2xl">
                    <SidebarBrand />
                    <SidebarNav />
                </div>
            </aside>

            {menuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMenuOpen(false)}
                        className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
                        aria-label="Cerrar menu"
                    />

                    <aside className="safe-top absolute inset-y-2 left-2 w-[min(85vw,22rem)]">
                        <div className="glass-panel-dark flex h-full flex-col gap-5 py-5 shadow-2xl">
                            <div className="flex items-center justify-between px-4">
                                <SidebarBrand compact />
                                <button
                                    type="button"
                                    onClick={() => setMenuOpen(false)}
                                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-slate-200"
                                    aria-label="Cerrar menu"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <SidebarNav onNavigate={() => setMenuOpen(false)} />
                        </div>
                    </aside>
                </div>
            )}

            <main className="min-w-0 px-3 pb-4 pt-24 lg:mr-4 lg:ml-[20rem] lg:px-0 lg:pt-4">
                <div className="safe-bottom">
                    <Routes>
                        <Route path="/" element={<Ventas />} />
                        <Route path="/compras" element={<Compras />} />
                        <Route path="/creditos" element={<Creditos />} />
                        <Route path="/productos" element={<Productos />} />
                        <Route path="/categorias" element={<Categorias />} />
                        <Route path="/clientes" element={<Clientes />} />
                        <Route path="/proveedores" element={<Proveedores />} />
                        <Route path="/usuarios" element={<Usuarios />} />
                        <Route path="/configuracion" element={<Configuracion />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/caja" element={<Caja />} />
                    </Routes>
                </div>
            </main>
        </div>
    );
};

function App() {
    return (
        <AuthProvider><AuthenticatedApp /></AuthProvider>
    );
}

function AuthenticatedApp() {
    const { user, isInitializing } = useAuth();
    if (isInitializing) return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm font-semibold text-slate-300">Validando sesiÃ³n...</div>;
    if (!user) return <Login />;
    if (user.rol === 'SUPERADMIN') return <SuperAdmin />;
    return <ConfigProvider><NotificationProvider><Router><AppShell /></Router></NotificationProvider></ConfigProvider>;
}

export default App;
