import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingCart, Search, Trash2, Save, Filter, UserPlus, Receipt, Download, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotification } from '../context/NotificationContext';

const API_PRODUCTOS = '/api/productos';
const API_CATEGORIAS = '/api/categorias';
const API_VENTAS = '/api/ventas';
const API_CLIENTES = '/api/clientes';

const Ventas = () => {
    const { notify } = useNotification();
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
    const [ventaResultado, setVentaResultado] = useState(null);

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
            const productosData = Array.isArray(prodRes.data) ? prodRes.data : [];
            const categoriasData = Array.isArray(catRes.data) ? catRes.data : [];
            const clientesData = Array.isArray(cliRes.data) ? cliRes.data : [];
            setProductos(productosData);
            setCategorias(categoriasData);
            setClientes(clientesData);
            // Default select "Publico General" or first client
            if (clientesData.length > 0) setSelectedCliente(clientesData[0].id);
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
                notify(`No hay suficiente stock. Disponible: ${stockDisponible}`, 'warning');
                return;
            }
            setItems(items.map(i => i.id === prod.id ? {
                ...i,
                cantidad: i.cantidad + 1,
                subtotal: (i.cantidad + 1) * parseFloat(prod.precio_venta)
            } : i));
        } else {
            if (stockDisponible < 1) {
                notify("Producto sin stock", 'warning');
                return;
            }
            setItems([...items, {
                id: prod.id,
                nombre: prod.nombre,
                precio_venta: parseFloat(prod.precio_venta),
                stock_disponible: stockDisponible,
                cantidad: 1,
                subtotal: parseFloat(prod.precio_venta)
            }]);
        }
    };

    const removeFromCart = (id) => {
        setItems(items.filter(i => i.id !== id));
    };

    const updateQuantity = (id, value) => {
        const cantidad = Number(value);
        if (!Number.isFinite(cantidad) || cantidad < 1) return;

        const item = items.find((current) => current.id === id);
        if (!item) return;

        if (cantidad > item.stock_disponible) {
            notify(`No hay suficiente stock. Disponible: ${item.stock_disponible}`, 'warning');
            return;
        }

        setItems(items.map((current) => current.id === id
            ? { ...current, cantidad, subtotal: cantidad * current.precio_venta }
            : current
        ));
    };

    const handleProcessSale = async (e) => {
        e.preventDefault();
        setProcessing(true);
        try {
            const payload = {
                cliente_id: selectedCliente,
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
                notify('Venta procesada exitosamente!', 'success');
                setVentaResultado(response.data.data);
                setItems([]);
                setShowModal(false);
                fetchData(); // Refresh stock
            }
        } catch (error) {
            const detail = error.response?.data?.message || error.message;
            console.error('Error al procesar la venta:', detail, error.response?.data);
            notify('Error al procesar la venta: ' + detail, 'error');
        } finally {
            setProcessing(false);
        }
    };

    const handleDownloadComprobante = async () => {
        if (!ventaResultado?.pdfUrl) return;

        try {
            const response = await axios.get(ventaResultado.pdfUrl, { responseType: 'blob' });
            const url = URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${ventaResultado.tipo_comprobante}-${ventaResultado.serie}-${ventaResultado.numero}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            notify('No se pudo descargar el comprobante', 'error');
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
        <div className="flex min-h-[calc(100dvh-7rem)] flex-col gap-4 lg:gap-6 xl:flex-row">
            {/* Left Panel: Catalog */}
            <div className="flex w-full min-w-0 flex-col gap-4 lg:gap-6 xl:w-2/3">
                {/* Header & Filters */}
                <header className="glass-panel sticky top-[calc(5.5rem+env(safe-area-inset-top))] z-10 flex flex-col gap-4 p-4 lg:top-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-slate-800 bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-emerald-600">
                                Punto de Venta
                            </h1>
                        </div>
                        <div className="relative w-full group lg:max-w-sm">
                            <Search className="absolute left-3 top-2.5 text-slate-400 h-5 w-5 group-focus-within:text-indigo-500 transition-colors" />
                            <input
                                type="text"
                                placeholder="Buscar (Nombre, Código)..."
                                className="glass-input w-full pl-10 focus:ring-2 focus:ring-indigo-500/20"
                                value={busqueda}
                                onChange={e => setBusqueda(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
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
                <div className="grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {loading ? (
                        <div className="col-span-full text-center text-slate-400 py-20 text-lg">Cargando catálogo...</div>
                    ) : productosFiltrados.length === 0 ? (
                        <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-400">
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
            <div className="glass-panel relative flex w-full flex-col border-l-4 border-l-indigo-500/20 p-5 shadow-xl sm:p-6 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:w-1/3">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <ShoppingCart className="text-indigo-600" /> Carrito
                    </h2>
                    <span className="text-xs font-mono bg-indigo-50 px-2 py-1 rounded text-indigo-600 font-bold">
                        {items.length} Items
                    </span>
                </div>

                <div className="max-h-[22rem] space-y-3 overflow-y-auto pr-2 xl:flex-1 xl:max-h-none">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl mx-4">
                            <ShoppingCart size={48} className="mb-4 opacity-20" />
                            <p className="font-medium">Su carrito está vacío</p>
                            <p className="text-sm opacity-60 mt-2 text-center px-8">Seleccione productos del catálogo para comenzar una venta.</p>
                        </div>
                    ) : (
                        items.map(item => (
                            <CartItem
                                key={item.id}
                                item={item}
                                onRemove={() => removeFromCart(item.id)}
                                onQuantityChange={(value) => updateQuantity(item.id, value)}
                            />
                        ))
                    )}
                </div>

                <div className="mt-4 space-y-4 border-t border-slate-100 pt-6">
                    <div className="flex items-end justify-between gap-4 px-2">
                        <span className="text-slate-500 font-medium">Total a Pagar</span>
                        <span className="text-right text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                            <span className="mr-1 text-xl text-indigo-600 sm:text-2xl">S/</span>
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
                        className="w-full btn-primary flex justify-center items-center gap-3 py-4 text-lg shadow-xl shadow-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98] transition-all"
                    >
                        <Save size={22} strokeWidth={2.5} />
                        Procesar Venta
                    </button>
                </div>
            </div>

            {/* Modal: Comprobante listo */}
            {ventaResultado && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card relative w-full max-w-md border border-white p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:p-8">
                        <div className="flex flex-col items-center text-center gap-4">
                            <CheckCircle className="text-emerald-500" size={56} strokeWidth={1.5} />
                            <h2 className="text-2xl font-bold text-slate-800">Venta Registrada</h2>
                            <p className="text-slate-500 text-sm">
                                {ventaResultado.tipo_comprobante} {ventaResultado.serie}-{ventaResultado.numero} generado correctamente.
                            </p>

                            <div className="bg-slate-50 rounded-xl p-4 w-full text-left border border-slate-200 space-y-1">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Total</span>
                                    <span className="font-bold text-slate-900">S/ {parseFloat(ventaResultado.total).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Condición</span>
                                    <span className="font-medium text-slate-700">{ventaResultado.condicion_pago}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Estado</span>
                                    <span className={`font-bold ${ventaResultado.estado_deuda === 'PAGADO' ? 'text-emerald-600' : 'text-orange-500'}`}>
                                        {ventaResultado.estado_deuda}
                                    </span>
                                </div>
                            </div>

                            <div className="flex w-full flex-col gap-3 pt-2 sm:flex-row">
                                <button
                                    onClick={() => setVentaResultado(null)}
                                    className="flex-1 rounded-xl bg-slate-100 px-6 py-3 font-medium text-slate-700 transition-colors hover:bg-slate-200"
                                >
                                    Cerrar
                                </button>
                                {ventaResultado.pdfUrl && (
                                    <button
                                        type="button"
                                        onClick={handleDownloadComprobante}
                                        className="btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl py-3"
                                    >
                                        <Download size={18} />
                                        Descargar
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Process Sale */}
            {showModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="glass-panel modal-card relative w-full max-w-lg border border-white p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:p-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <Receipt className="text-indigo-600" /> Finalizar Venta
                        </h2>

                        <form onSubmit={handleProcessSale} className="space-y-6">
                            {/* Client Selection */}
                            <div className="space-y-2">
                                <label className="flex justify-between text-sm font-medium text-slate-700">
                                    Cliente
                                    <Link to="/clientes" className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-bold">
                                        <UserPlus size={12} /> Nuevo Cliente
                                    </Link>
                                </label>
                                <select
                                    className="glass-input w-full"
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
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-slate-700">Tipo Comprobante</label>
                                    <select
                                        className="glass-input w-full"
                                        value={tipoComprobante}
                                        onChange={e => setTipoComprobante(e.target.value)}
                                    >
                                        <option value="BOLETA">BOLETA</option>
                                        <option value="FACTURA">FACTURA</option>
                                        <option value="TICKET">TICKET</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-slate-700">Método Pago</label>
                                    <select
                                        className="glass-input w-full"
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
                            <div className="bg-slate-50 rounded-xl p-4 space-y-2 border border-slate-200">
                                <div className="flex justify-between text-sm text-slate-500">
                                    <span>Subtotal</span>
                                    <span>S/ {(total / 1.18).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-slate-500">
                                    <span>IGV (18%)</span>
                                    <span>S/ {(total - (total / 1.18)).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xl font-bold text-slate-900 pt-2 border-t border-slate-200">
                                    <span>Total a Pagar</span>
                                    <span className="text-indigo-600">S/ {total.toFixed(2)}</span>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-xl transition-colors font-medium"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="btn-primary flex w-full items-center justify-center gap-2 px-8 py-3 disabled:cursor-wait disabled:opacity-50 sm:w-auto"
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
            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-700 shadow-sm'
            }`}
    >
        {label}
    </button>
);

const PaymentTypeButton = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`p-3 rounded-xl border text-sm font-bold transition-all duration-200 uppercase tracking-wide ${active
            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-inner'
            : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'
            }`}
    >
        {label}
    </button>
);

const ProductCard = ({ product, onClick }) => (
    <div
        onClick={onClick}
        className="glass-panel group relative flex min-h-[10rem] cursor-pointer flex-col justify-between overflow-hidden border border-slate-200/50 p-4 transition-all duration-200 hover:border-indigo-300 hover:bg-white hover:shadow-xl active:scale-[0.97] sm:h-44"
    >
        <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-x-2 group-hover:translate-x-0">
            <div className="bg-indigo-600 p-2 rounded-lg shadow-lg">
                <ShoppingCart size={18} className="text-white" />
            </div>
        </div>

        <div>
            <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-600 uppercase tracking-wider">
                    {product.categoria?.nombre || 'General'}
                </span>
            </div>
            <div className="font-bold text-slate-800 leading-tight line-clamp-2 text-sm mb-1 group-hover:text-indigo-600 transition-colors">
                {product.nombre}
            </div>
            <div className="text-xs text-slate-400 font-mono">{product.codigo_barras || 'S/C'}</div>
        </div>

        <div className="mt-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between items-end">
                <div className="text-xs text-slate-500 flex flex-col">
                    <span>Stock</span>
                    <span className={`font-mono font-bold ${parseFloat(product.stock_actual) < 10 ? "text-orange-500" : "text-slate-600"}`}>
                        {parseFloat(product.stock_actual).toFixed(2)}
                    </span>
                </div>
                <div className="text-lg font-bold text-indigo-600 font-mono tracking-tight">
                    S/ {parseFloat(product.precio_venta).toFixed(2)}
                </div>
            </div>
        </div>
    </div>
);

const CartItem = ({ item, onRemove, onQuantityChange }) => (
    <div className="group flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm transition-colors hover:border-slate-200">
        <div className="min-w-0 flex-1">
            <div className="line-clamp-1 text-sm font-bold text-slate-800">{item.nombre}</div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 font-mono">
                <label className="font-medium" htmlFor={`cantidad-${item.id}`}>Cant.</label>
                <input
                    id={`cantidad-${item.id}`}
                    type="number"
                    min="1"
                    max={item.stock_disponible}
                    step="1"
                    value={item.cantidad}
                    onChange={(event) => onQuantityChange(event.target.value)}
                    className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center font-bold text-indigo-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    aria-label={`Cantidad de ${item.nombre}`}
                />
                <span>x S/ {item.precio_venta.toFixed(2)}</span>
            </div>
        </div>
        <div className="flex items-center gap-3 text-right">
            <div className="font-bold text-slate-900 font-mono">S/ {item.subtotal.toFixed(2)}</div>
            <button
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-all"
            >
                <Trash2 size={16} />
            </button>
        </div>
    </div>
);

export default Ventas;
