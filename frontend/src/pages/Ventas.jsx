import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingCart, Search, Trash2, Save, Filter, UserPlus, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';

const API_PRODUCTOS = 'http://localhost:4000/api/productos';
const API_CATEGORIAS = 'http://localhost:4000/api/categorias';
const API_VENTAS = 'http://localhost:4000/api/ventas';
const API_CLIENTES = 'http://localhost:4000/api/clientes';

const Ventas = () => {
    // Data State
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters & Search
    const [busqueda, setBusqueda] = useState('');
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('TODOS');

    // Cart State
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [condicionPago, setCondicionPago] = useState('CONTADO');

    // Checksum/Processing State
    const [showModal, setShowModal] = useState(false);
    const [selectedCliente, setSelectedCliente] = useState('');
    const [tipoComprobante, setTipoComprobante] = useState('BOLETA');
    const [metodoPago, setMetodoPago] = useState('EFECTIVO');
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        setTotal(items.reduce((acc, curr) => acc + curr.subtotal, 0));
    }, [items]);

    const fetchData = async () => {
        try {
            const [prodRes, catRes, cliRes] = await Promise.all([
                axios.get(API_PRODUCTOS),
                axios.get(API_CATEGORIAS),
                axios.get(API_CLIENTES)
            ]);
            setProductos(prodRes.data);
            setCategorias(catRes.data);
            setClientes(cliRes.data);
            // Default select "Publico General" or first client
            if (cliRes.data.length > 0) setSelectedCliente(cliRes.data[0].id);
            setLoading(false);
        } catch (error) {
            console.error("Error cargando datos:", error);
            setLoading(false);
        }
    };

    const addToCart = (prod) => {
        const existe = items.find(i => i.id === prod.id);
        const stockDisponible = parseFloat(prod.stock_actual);

        if (existe) {
            if (existe.cantidad + 1 > stockDisponible) {
                alert(`No hay suficiente stock. Disponible: ${stockDisponible}`);
                return;
            }
            setItems(items.map(i => i.id === prod.id ? {
                ...i,
                cantidad: i.cantidad + 1,
                subtotal: (i.cantidad + 1) * parseFloat(prod.precio_venta)
            } : i));
        } else {
            if (stockDisponible < 1) {
                alert("Producto sin stock");
                return;
            }
            setItems([...items, {
                id: prod.id,
                nombre: prod.nombre,
                precio_venta: parseFloat(prod.precio_venta),
                cantidad: 1,
                subtotal: parseFloat(prod.precio_venta)
            }]);
        }
    };

    const removeFromCart = (id) => {
        setItems(items.filter(i => i.id !== id));
    };

    const handleProcessSale = async (e) => {
        e.preventDefault();
        setProcessing(true);
        try {
            const payload = {
                cliente_id: selectedCliente,
                usuario_id: 1, // Hardcoded for now, auth later
                tipo_comprobante: tipoComprobante,
                condicion_pago: condicionPago,
                metodo_pago: metodoPago,
                items: items.map(i => ({
                    producto_id: i.id,
                    cantidad: i.cantidad,
                    precio_unitario: i.precio_venta
                }))
            };

            const response = await axios.post(API_VENTAS, payload);

            if (response.data.ok) {
                alert('Venta procesada exitosamente!');

                // Open PDF if available
                if (response.data.data?.pdfUrl) {
                    const pdfUrl = `http://localhost:4000${response.data.data.pdfUrl}`;
                    window.open(pdfUrl, '_blank');
                }

                setItems([]);
                setShowModal(false);
                fetchData(); // Refresh stock
            }
        } catch (error) {
            console.error(error);
            alert('Error al procesar la venta: ' + (error.response?.data?.message || error.message));
        } finally {
            setProcessing(false);
        }
    };

    const productosFiltrados = productos.filter(p => {
        const conStock = parseFloat(p.stock_actual) > 0;
        const term = busqueda.toLowerCase();
        const coincideBusqueda = p.nombre.toLowerCase().includes(term) ||
            (p.codigo_barras && p.codigo_barras.includes(term));
        const coincideCategoria = categoriaSeleccionada === 'TODOS' || p.categoria_id == categoriaSeleccionada;

        return conStock && coincideBusqueda && coincideCategoria;
    });

    return (
        <div className="flex h-screen p-6 gap-6 relative">
            {/* Left Panel: Catalog */}
            <div className="w-2/3 flex flex-col gap-6">
                {/* Header & Filters */}
                <header className="glass-panel p-4 flex flex-col gap-4 sticky top-0 z-10">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-white bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
                                Punto de Venta
                            </h1>
                        </div>
                        <div className="relative group">
                            <Search className="absolute left-3 top-2.5 text-gray-400 h-5 w-5 group-focus-within:text-blue-400 transition-colors" />
                            <input
                                type="text"
                                placeholder="Buscar (Nombre, Código)..."
                                className="glass-input pl-10 w-80 focus:ring-2 focus:ring-blue-500/50"
                                value={busqueda}
                                onChange={e => setBusqueda(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/20">
                        <CategoryButton
                            label="Todos"
                            active={categoriaSeleccionada === 'TODOS'}
                            onClick={() => setCategoriaSeleccionada('TODOS')}
                        />
                        {categorias.map(cat => (
                            <CategoryButton
                                key={cat.id}
                                label={cat.nombre}
                                active={categoriaSeleccionada == cat.id}
                                onClick={() => setCategoriaSeleccionada(cat.id)}
                            />
                        ))}
                    </div>
                </header>

                {/* Product Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-y-auto pb-20 pr-2">
                    {loading ? (
                        <div className="col-span-full text-center text-gray-500 py-20 text-lg">Cargando catálogo...</div>
                    ) : productosFiltrados.length === 0 ? (
                        <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-500">
                            <div className="text-6xl mb-4">🔍</div>
                            <p className="text-lg">No se encontraron productos disponibles.</p>
                        </div>
                    ) : (
                        productosFiltrados.map(p => (
                            <ProductCard key={p.id} product={p} onClick={() => addToCart(p)} />
                        ))
                    )}
                </div>
            </div>

            {/* Right Panel: Cart */}
            <div className="w-1/3 glass-panel p-6 flex flex-col h-full border-l-4 border-l-indigo-500/20 shadow-2xl relative">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <ShoppingCart className="text-indigo-400" /> Carrito
                    </h2>
                    <span className="text-xs font-mono bg-white/10 px-2 py-1 rounded text-gray-400">
                        {items.length} Items
                    </span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500 border-2 border-dashed border-white/5 rounded-2xl mx-4">
                            <ShoppingCart size={48} className="mb-4 opacity-20" />
                            <p className="font-medium">Su carrito está vacío</p>
                            <p className="text-sm opacity-60 mt-2 text-center px-8">Seleccione productos del catálogo para comenzar una venta.</p>
                        </div>
                    ) : (
                        items.map(item => (
                            <CartItem key={item.id} item={item} onRemove={() => removeFromCart(item.id)} />
                        ))
                    )}
                </div>

                <div className="mt-4 space-y-4 border-t border-white/10 pt-6">
                    <div className="flex justify-between items-center px-2">
                        <span className="text-gray-400 font-medium">Total a Pagar</span>
                        <span className="text-4xl font-bold text-white tracking-tight">
                            <span className="text-2xl text-emerald-500 mr-1">S/</span>
                            {total.toFixed(2)}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <PaymentTypeButton
                            label="Contado"
                            active={condicionPago === 'CONTADO'}
                            onClick={() => setCondicionPago('CONTADO')}
                        />
                        <PaymentTypeButton
                            label="Crédito"
                            active={condicionPago === 'CREDITO'}
                            onClick={() => setCondicionPago('CREDITO')}
                        />
                    </div>

                    <button
                        onClick={() => setShowModal(true)}
                        disabled={items.length === 0}
                        className="w-full btn-primary flex justify-center items-center gap-3 py-4 text-lg shadow-xl shadow-indigo-500/20 hover:shadow-indigo-500/40 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98] transition-all"
                    >
                        <Save size={22} strokeWidth={2.5} />
                        Procesar Venta
                    </button>
                </div>
            </div>

            {/* Modal: Process Sale */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel w-full max-w-lg p-8 border border-white/10 shadow-2xl relative animate-in fade-in zoom-in duration-200">
                        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3 border-b border-white/10 pb-4">
                            <Receipt className="text-indigo-400" /> Finalizar Venta
                        </h2>

                        <form onSubmit={handleProcessSale} className="space-y-6">
                            {/* Client Selection */}
                            <div className="space-y-2">
                                <label className="flex justify-between text-sm font-medium text-gray-300">
                                    Cliente
                                    <Link to="/clientes" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                                        <UserPlus size={12} /> Nuevo Cliente
                                    </Link>
                                </label>
                                <select
                                    className="glass-input w-full [&>option]:text-black"
                                    value={selectedCliente}
                                    onChange={e => setSelectedCliente(e.target.value)}
                                    required
                                >
                                    <option value="">Seleccione Cliente...</option>
                                    {clientes.map(c => (
                                        <option key={c.id} value={c.id}>
                                            {c.nombre_razon_social} ({c.numero_documento})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Document Type */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-300">Tipo Comprobante</label>
                                    <select
                                        className="glass-input w-full [&>option]:text-black"
                                        value={tipoComprobante}
                                        onChange={e => setTipoComprobante(e.target.value)}
                                    >
                                        <option value="BOLETA">BOLETA</option>
                                        <option value="FACTURA">FACTURA</option>
                                        <option value="TICKET">TICKET</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-300">Método Pago</label>
                                    <select
                                        className="glass-input w-full [&>option]:text-black"
                                        value={metodoPago}
                                        onChange={e => setMetodoPago(e.target.value)}
                                        disabled={condicionPago === 'CREDITO'}
                                    >
                                        <option value="EFECTIVO">EFECTIVO</option>
                                        <option value="YAPE">YAPE / PLIN</option>
                                        <option value="TARJETA">TARJETA</option>
                                        <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                                    </select>
                                </div>
                            </div>

                            {/* Summary */}
                            <div className="bg-black/30 rounded-xl p-4 space-y-2 border border-white/5">
                                <div className="flex justify-between text-sm text-gray-400">
                                    <span>Subtotal</span>
                                    <span>S/ {(total / 1.18).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-gray-400">
                                    <span>IGV (18%)</span>
                                    <span>S/ {(total - (total / 1.18)).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xl font-bold text-white pt-2 border-t border-white/10">
                                    <span>Total a Pagar</span>
                                    <span className="text-emerald-400">S/ {total.toFixed(2)}</span>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl transition-colors font-medium"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="btn-primary px-8 py-3 flex items-center gap-2 disabled:opacity-50 disabled:cursor-wait"
                                >
                                    {processing ? 'Procesando...' : 'Confirmar Venta'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

// Sub-components for cleaner code
const CategoryButton = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 border ${active
            ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20 scale-105'
            : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:border-white/10 hover:text-white'
            }`}
    >
        {label}
    </button>
);

const PaymentTypeButton = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`p-3 rounded-xl border text-sm font-bold transition-all duration-200 uppercase tracking-wide ${active
            ? 'bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border-indigo-500 text-white shadow-inner'
            : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
    >
        {label}
    </button>
);

const ProductCard = ({ product, onClick }) => (
    <div
        onClick={onClick}
        className="glass-panel p-4 cursor-pointer hover:bg-white/10 transition-all duration-200 flex flex-col justify-between h-44 group relative overflow-hidden active:scale-[0.97] border border-transparent hover:border-white/20 hover:shadow-xl"
    >
        <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-x-2 group-hover:translate-x-0">
            <div className="bg-indigo-500 p-2 rounded-lg shadow-lg">
                <ShoppingCart size={18} className="text-white" />
            </div>
        </div>

        <div>
            <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-indigo-300 uppercase tracking-wider">
                    {product.categoria?.nombre || 'General'}
                </span>
            </div>
            <div className="font-bold text-gray-100 leading-tight line-clamp-2 text-sm mb-1 group-hover:text-indigo-300 transition-colors">
                {product.nombre}
            </div>
            <div className="text-xs text-gray-500 font-mono">{product.codigo_barras || 'S/C'}</div>
        </div>

        <div className="mt-2 border-t border-white/5 pt-3">
            <div className="flex justify-between items-end">
                <div className="text-xs text-gray-500 flex flex-col">
                    <span>Stock</span>
                    <span className={`font-mono font-bold ${parseFloat(product.stock_actual) < 10 ? "text-orange-400" : "text-gray-300"}`}>
                        {parseFloat(product.stock_actual).toFixed(2)}
                    </span>
                </div>
                <div className="text-lg font-bold text-emerald-400 font-mono tracking-tight">
                    S/ {parseFloat(product.precio_venta).toFixed(2)}
                </div>
            </div>
        </div>
    </div>
);

const CartItem = ({ item, onRemove }) => (
    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors group animate-in slide-in-from-right-4 duration-200">
        <div>
            <div className="font-bold text-gray-200 text-sm line-clamp-1 w-40">{item.nombre}</div>
            <div className="text-xs text-gray-400 mt-1 font-mono">
                <span className="text-indigo-300 font-bold">{item.cantidad}</span> x S/ {item.precio_venta.toFixed(2)}
            </div>
        </div>
        <div className="text-right flex items-center gap-4">
            <div className="font-bold text-emerald-400 font-mono">S/ {item.subtotal.toFixed(2)}</div>
            <button
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                className="text-gray-600 hover:text-red-400 hover:bg-red-400/10 p-2 rounded-lg transition-all"
            >
                <Trash2 size={16} />
            </button>
        </div>
    </div>
);

export default Ventas;
