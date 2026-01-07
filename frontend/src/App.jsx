import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Ventas from './pages/Ventas';
import Creditos from './pages/Creditos';
import Clientes from './pages/Clientes';
import Categorias from './pages/Categorias';
import Productos from './pages/Productos';
import Proveedores from './pages/Proveedores';
import Compras from './pages/Compras';
import Configuracion from './pages/Configuracion';
import { Store, CreditCard, LayoutDashboard, Users, Layers, Package, Truck, ShoppingCart, Settings } from 'lucide-react';

function App() {
  return (
    <Router>
      <div className="flex min-h-screen bg-slate-900 text-gray-100 font-sans selection:bg-indigo-500/30">
        {/* Sidebar */}
        <aside className="w-20 lg:w-64 glass-panel m-4 flex flex-col items-center lg:items-start py-8 gap-2 border-r border-white/10 fixed h-[calc(100vh-2rem)] z-50 overflow-y-auto">
          <div className="mb-8 px-6 w-full flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-pink-500 rounded-lg shrink-0"></div>
            <span className="text-xl font-bold hidden lg:block tracking-tight text-white">Ferreteria<span className="text-indigo-400">PRO</span></span>
          </div>

          <nav className="w-full flex flex-col gap-2 px-3">
            <div className="text-xs font-semibold text-gray-500 px-4 mt-2 mb-1 hidden lg:block">OPERACIONES</div>
            <NavLink to="/" icon={<Store size={20} />} label="Punto de Venta" />
            <NavLink to="/compras" icon={<ShoppingCart size={20} />} label="Compras" />
            <NavLink to="/creditos" icon={<CreditCard size={20} />} label="Créditos" />

            <div className="text-xs font-semibold text-gray-500 px-4 mt-6 mb-1 hidden lg:block">ADMINISTRACIÓN</div>
            <NavLink to="/productos" icon={<Package size={20} />} label="Productos" />
            <NavLink to="/categorias" icon={<Layers size={20} />} label="Categorías" />
            <NavLink to="/clientes" icon={<Users size={20} />} label="Clientes" />
            <NavLink to="/proveedores" icon={<Truck size={20} />} label="Proveedores" />

            <div className="text-xs font-semibold text-gray-500 px-4 mt-6 mb-1 hidden lg:block">REPORTES</div>
            <NavLink to="/dashboard" icon={<LayoutDashboard size={20} />} label="Dashboard" />

            <div className="mt-auto border-t border-white/10 pt-4">
              <NavLink to="/configuracion" icon={<Settings size={20} />} label="Configuración" />
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 ml-28 lg:ml-72 mr-4 my-4">
          <Routes>
            <Route path="/" element={<Ventas />} />
            <Route path="/compras" element={<Compras />} />
            <Route path="/creditos" element={<Creditos />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/categorias" element={<Categorias />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/proveedores" element={<Proveedores />} />
            <Route path="/configuracion" element={<Configuracion />} />
            <Route path="/dashboard" element={<div className="p-10 text-2xl font-bold text-gray-500">Dashboard en construcción...</div>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

const NavLink = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link to={to} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all group ${isActive ? 'bg-indigo-600/20 text-indigo-300' : 'hover:bg-white/10 text-gray-400 hover:text-white'}`}>
      <span className={`transition-colors ${isActive ? 'text-indigo-400' : 'group-hover:text-indigo-400'}`}>{icon}</span>
      <span className="hidden lg:block font-medium">{label}</span>
    </Link>
  );
};

export default App;
