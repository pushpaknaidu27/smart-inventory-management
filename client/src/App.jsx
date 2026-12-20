import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Check,
  CircleDollarSign,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react'
import {
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  createProduct,
  createSale,
  createSupplier,
  fetchDashboard,
  fetchLowStockProducts,
  fetchProducts,
  fetchSales,
  fetchSuppliers,
  getErrorMessage,
  removeProduct,
  removeSupplier,
  updateProduct,
  updateSupplier,
} from './api/client'
import { formatCurrency, formatDate, formatShortDate } from './utils/format'
import './App.css'

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Suppliers', to: '/suppliers', icon: Truck },
  { label: 'Sales', to: '/sales', icon: ShoppingCart },
  { label: 'Low Stock', to: '/low-stock', icon: AlertTriangle },
]

const emptyProduct = {
  name: '',
  sku: '',
  category: '',
  description: '',
  costPrice: '',
  sellingPrice: '',
  quantity: '',
  lowStockThreshold: 10,
  supplier: '',
}

const emptySupplier = {
  name: '',
  company: '',
  email: '',
  phone: '',
  address: '',
}

function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="page-title">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

function Notice({ tone = 'error', children, onDismiss }) {
  if (!children) return null
  const Icon = tone === 'success' ? Check : AlertTriangle
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={17} aria-hidden="true" />
      <span>{children}</span>
      {onDismiss && (
        <button className="notice-dismiss" onClick={onDismiss} aria-label="Dismiss message">
          <X size={16} />
        </button>
      )}
    </div>
  )
}

function Loading({ label = 'Loading data…' }) {
  return (
    <div className="state-box" role="status">
      <span className="spinner" />
      {label}
    </div>
  )
}

function EmptyState({ title, description }) {
  return (
    <div className="state-box empty-state">
      <Package size={28} aria-hidden="true" />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  )
}

function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

function StatusBadge({ quantity, threshold }) {
  if (quantity === 0) return <span className="badge badge-danger">Out of stock</span>
  if (quantity <= threshold) return <span className="badge badge-warning">Low stock</span>
  return <span className="badge badge-success">In stock</span>
}

function DataTable({ headers, children, emptyTitle, emptyDescription, isEmpty }) {
  if (isEmpty) {
    return <EmptyState title={emptyTitle || 'Nothing here yet'} description={emptyDescription || 'Records will appear here when available.'} />
  }
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  )
}

function Field({ label, name, value, onChange, required, type = 'text', min, step, placeholder, children, ...props }) {
  return (
    <label className="field">
      <span>{label}{required && <span className="required-mark"> *</span>}</span>
      {children || (
        <input
          name={name}
          value={value ?? ''}
          onChange={onChange}
          required={required}
          type={type}
          min={min}
          step={step}
          placeholder={placeholder}
          {...props}
        />
      )}
    </label>
  )
}

function ProductForm({ product, suppliers, onSubmit, onCancel, busy, error }) {
  const [form, setForm] = useState(() => ({
    ...emptyProduct,
    ...product,
    supplier: product?.supplier?._id || product?.supplier || '',
  }))
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }
  const submit = (event) => {
    event.preventDefault()
    onSubmit({
      ...form,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      quantity: Number(form.quantity),
      lowStockThreshold: Number(form.lowStockThreshold || 10),
      supplier: form.supplier || null,
    })
  }

  return (
    <form className="form" onSubmit={submit}>
      <Notice>{error}</Notice>
      <div className="form-grid">
        <Field label="Product name" name="name" value={form.name} onChange={handleChange} required placeholder="e.g. Wireless keyboard" />
        <Field label="SKU" name="sku" value={form.sku} onChange={handleChange} required placeholder="e.g. KEY-001" />
        <Field label="Category" name="category" value={form.category} onChange={handleChange} required placeholder="e.g. Accessories" />
        <Field label="Supplier" name="supplier" value={form.supplier} onChange={handleChange}>
          <select name="supplier" value={form.supplier} onChange={handleChange}>
            <option value="">No supplier</option>
            {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}{supplier.company ? ` · ${supplier.company}` : ''}</option>)}
          </select>
        </Field>
        <Field label="Cost price (₹)" name="costPrice" value={form.costPrice} onChange={handleChange} required type="number" min="0" step="0.01" />
        <Field label="Selling price (₹)" name="sellingPrice" value={form.sellingPrice} onChange={handleChange} required type="number" min="0" step="0.01" />
        <Field label="Quantity" name="quantity" value={form.quantity} onChange={handleChange} required type="number" min="0" step="1" />
        <Field label="Low stock threshold" name="lowStockThreshold" value={form.lowStockThreshold} onChange={handleChange} type="number" min="0" step="1" />
      </div>
      <Field label="Description" name="description" value={form.description} onChange={handleChange}>
        <textarea name="description" value={form.description} onChange={handleChange} rows="3" placeholder="Optional product details" />
      </Field>
      <div className="modal-actions">
        <button type="button" className="button button-secondary" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
      </div>
    </form>
  )
}

function SupplierForm({ supplier, onSubmit, onCancel, busy, error }) {
  const [form, setForm] = useState(() => ({ ...emptySupplier, ...supplier }))
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }
  const submit = (event) => {
    event.preventDefault()
    onSubmit(form)
  }
  return (
    <form className="form" onSubmit={submit}>
      <Notice>{error}</Notice>
      <div className="form-grid">
        <Field label="Supplier name" name="name" value={form.name} onChange={handleChange} required placeholder="e.g. Acme Supplies" />
        <Field label="Company" name="company" value={form.company} onChange={handleChange} placeholder="Company name" />
        <Field label="Email" name="email" value={form.email} onChange={handleChange} type="email" placeholder="name@company.com" />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} type="tel" placeholder="+91 98765 43210" />
      </div>
      <Field label="Address" name="address" value={form.address} onChange={handleChange}>
        <textarea name="address" value={form.address} onChange={handleChange} rows="3" placeholder="Street, city, postal code" />
      </Field>
      <div className="modal-actions">
        <button type="button" className="button button-secondary" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : supplier ? 'Save changes' : 'Add supplier'}</button>
      </div>
    </form>
  )
}

function DashboardPage({ refreshKey, onNavigate }) {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchDashboard()
      .then((data) => { if (active) { setDashboard(data); setError('') } })
      .catch((cause) => { if (active) setError(getErrorMessage(cause)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refreshKey])

  const cards = useMemo(() => dashboard ? [
    { label: 'Total products', value: dashboard.totalProducts, icon: Package, color: 'blue' },
    { label: 'Total suppliers', value: dashboard.totalSuppliers, icon: Truck, color: 'violet' },
    { label: 'Stock units', value: dashboard.totalStockUnits, icon: Boxes, color: 'teal' },
    { label: 'Sales revenue', value: formatCurrency(dashboard.totalSalesRevenue), icon: CircleDollarSign, color: 'orange' },
  ] : [], [dashboard])

  if (loading && !dashboard) return <Loading label="Loading your dashboard…" />
  return (
    <>
      <PageTitle eyebrow="OVERVIEW" title="Dashboard" description="Here’s what’s happening with your inventory today." />
      <Notice>{error}</Notice>
      {dashboard && (
        <>
          <div className="metric-grid">
            {cards.map(({ label, value, icon: Icon, color }) => (
              <article className="metric-card" key={label}>
                <div className={`metric-icon metric-${color}`}><Icon size={20} /></div>
                <div className="metric-label">{label}</div>
                <strong className="metric-value">{value}</strong>
                <span className="metric-footnote"><ArrowUpRight size={14} /> Live inventory data</span>
              </article>
            ))}
          </div>
          <div className="summary-strip">
            <div><span>Inventory value</span><strong>{formatCurrency(dashboard.totalInventoryValue)}</strong></div>
            <div><span>Low-stock products</span><strong className="text-warning">{dashboard.lowStockProductCount}</strong></div>
            <div><span>Out of stock</span><strong className="text-danger">{dashboard.outOfStockProductCount}</strong></div>
            <div><span>Completed sales</span><strong>{dashboard.totalSalesCount}</strong></div>
          </div>
          <div className="chart-grid">
            <Panel title="Sales overview" subtitle="Revenue over the last seven days" className="chart-panel">
              {dashboard.dailySales?.length ? (
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboard.dailySales} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#eef1f6" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={formatShortDate} axisLine={false} tickLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} tickFormatter={(value) => `₹${value}`} width={60} />
                      <Tooltip formatter={(value) => formatCurrency(value)} labelFormatter={formatShortDate} />
                      <Line type="monotone" dataKey="totalSalesRevenue" name="Revenue" stroke="#3478f6" strokeWidth={3} dot={{ r: 4, fill: '#3478f6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No sales yet" description="Sales data will appear here." />}
            </Panel>
            <Panel title="Stock by category" subtitle="Units available across categories" className="chart-panel">
              {dashboard.categoryStock?.length ? (
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.categoryStock} margin={{ top: 12, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="#eef1f6" vertical={false} />
                      <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="totalStockUnits" name="Stock units" fill="#70c6a5" radius={[5, 5, 0, 0]} maxBarSize={46} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No categories yet" description="Add products to see category stock." />}
            </Panel>
          </div>
          <div className="content-grid dashboard-bottom">
            <Panel title="Recent sales" subtitle="Latest recorded transactions" action={<button className="text-button" onClick={() => onNavigate('/sales')}>View sales <ArrowUpRight size={14} /></button>}>
              <DataTable headers={['Product', 'Date', 'Qty', 'Total']} isEmpty={!dashboard.recentSales?.length} emptyTitle="No recent sales" emptyDescription="Recorded sales will show up here.">
                {dashboard.recentSales?.map((sale) => (
                  <tr key={sale._id}>
                    <td><span className="table-primary">{sale.productName}</span><span className="table-secondary">{sale.sku}</span></td>
                    <td>{formatDate(sale.saleDate)}</td>
                    <td>{sale.quantity}</td>
                    <td className="table-strong">{formatCurrency(sale.totalAmount)}</td>
                  </tr>
                ))}
              </DataTable>
            </Panel>
            <Panel title="Low-stock alerts" subtitle="Products that need attention" action={<button className="text-button" onClick={() => onNavigate('/low-stock')}>View all <ArrowUpRight size={14} /></button>}>
              {dashboard.lowStockProducts?.length ? (
                <div className="alert-list">
                  {dashboard.lowStockProducts.slice(0, 5).map((product) => (
                    <button className="alert-row" key={product._id} onClick={() => onNavigate(`/products/${product._id}/edit`)}>
                      <span className={`alert-icon ${product.quantity === 0 ? 'alert-icon-danger' : ''}`}><AlertTriangle size={17} /></span>
                      <span className="alert-info"><strong>{product.name}</strong><small>{product.sku} · threshold {product.lowStockThreshold}</small></span>
                      <span className={`alert-qty ${product.quantity === 0 ? 'text-danger' : 'text-warning'}`}>{product.quantity} left</span>
                    </button>
                  ))}
                </div>
              ) : <EmptyState title="Stock levels look good" description="No products are at or below their threshold." />}
            </Panel>
          </div>
        </>
      )}
    </>
  )
}

function ProductsPage({ refreshKey, onMutation, lowStockOnly = false }) {
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [modalProduct, setModalProduct] = useState(undefined)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const params = useParams()
  const navigate = useNavigate()
  const pageLowStock = lowStockOnly || window.location.pathname === '/low-stock'

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [productData, supplierData] = await Promise.all([
        pageLowStock ? fetchLowStockProducts() : fetchProducts(search),
        fetchSuppliers(),
      ])
      setProducts(productData)
      setSuppliers(supplierData)
      if (params.id) {
        setModalProduct(productData.find((product) => product._id === params.id) || null)
      }
      setError('')
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [pageLowStock, params.id, search])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => active && load())
    return () => { active = false }
  }, [load, refreshKey])

  const closeModal = useCallback(() => {
    setModalProduct(undefined)
    if (params.id) navigate(pageLowStock ? '/low-stock' : '/products', { replace: true })
  }, [navigate, pageLowStock, params.id])

  const handleSave = async (data) => {
    setBusy(true)
    setFormError('')
    try {
      if (modalProduct?._id) await updateProduct(modalProduct._id, data)
      else await createProduct(data)
      setSuccess(modalProduct?._id ? 'Product updated successfully.' : 'Product added successfully.')
      closeModal()
      await load()
      onMutation()
    } catch (cause) {
      setFormError(getErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete “${product.name}” (${product.sku})? This cannot be undone.`)) return
    try {
      await removeProduct(product._id)
      setSuccess('Product deleted successfully.')
      await load()
      onMutation()
    } catch (cause) {
      setError(getErrorMessage(cause))
    }
  }

  if (modalProduct === null) {
    return <><PageTitle eyebrow="CATALOG" title="Product not found" description="This product may have been removed." action={<button className="button button-secondary" onClick={() => closeModal()}>Back to products</button>} /></>
  }

  return (
    <>
      <PageTitle
        eyebrow={pageLowStock ? 'INVENTORY ALERTS' : 'CATALOG'}
        title={pageLowStock ? 'Low Stock' : 'Products'}
        description={pageLowStock ? 'Products at or below their restock threshold.' : 'Manage products, pricing and stock levels.'}
        action={!pageLowStock && <button className="button button-primary" onClick={() => { setFormError(''); setModalProduct({ ...emptyProduct }) }}><Plus size={17} /> Add product</button>}
      />
      <Notice tone="success" onDismiss={() => setSuccess('')}>{success}</Notice>
      <Notice>{error}</Notice>
      {!pageLowStock && (
        <div className="toolbar">
          <label className="search-box">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Search products by name or SKU" placeholder="Search products by name or SKU…" value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <span className="result-count">{products.length} {products.length === 1 ? 'product' : 'products'}</span>
        </div>
      )}
      <Panel className="table-panel">
        {loading ? <Loading /> : (
          <DataTable headers={['Product', 'Category', 'Supplier', 'Cost price', 'Selling price', 'Stock', 'Status', ...(pageLowStock ? ['Threshold', 'Actions'] : ['Actions'])]} isEmpty={!products.length} emptyTitle={pageLowStock ? 'No low-stock products' : search ? 'No matches found' : 'No products yet'} emptyDescription={pageLowStock ? 'Your stock levels are in good shape.' : 'Add your first product to get started.'}>
            {products.map((product) => (
              <tr key={product._id}>
                <td><span className="table-primary">{product.name}</span><span className="table-secondary">{product.sku}</span></td>
                <td>{product.category}</td>
                <td>{product.supplier?.name || '—'}</td>
                <td>{formatCurrency(product.costPrice)}</td>
                <td>{formatCurrency(product.sellingPrice)}</td>
                <td className={product.quantity === 0 ? 'text-danger table-strong' : ''}>{product.quantity}</td>
                <td><StatusBadge quantity={product.quantity} threshold={product.lowStockThreshold} /></td>
                {pageLowStock && <td>{product.lowStockThreshold}</td>}
                {(
                  <td>
                    <div className="row-actions">
                      <button className="small-button" onClick={() => { setModalProduct(product); navigate(`/products/${product._id}/edit`) }}>Edit</button>
                      {!pageLowStock && <button className="small-button small-button-danger" onClick={() => handleDelete(product)}>Delete</button>}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
      {modalProduct && (
        <Modal title={modalProduct._id ? 'Edit product' : 'Add product'} onClose={closeModal} wide>
          <ProductForm product={modalProduct} suppliers={suppliers} onSubmit={handleSave} onCancel={closeModal} busy={busy} error={formError} />
        </Modal>
      )}
    </>
  )
}

function SuppliersPage({ refreshKey, onMutation }) {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalSupplier, setModalSupplier] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setSuppliers(await fetchSuppliers())
      setError('')
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => active && load())
    return () => { active = false }
  }, [load, refreshKey])

  const save = async (data) => {
    setBusy(true)
    setFormError('')
    try {
      if (modalSupplier?._id) await updateSupplier(modalSupplier._id, data)
      else await createSupplier(data)
      setModalSupplier(null)
      setSuccess(modalSupplier?._id ? 'Supplier updated successfully.' : 'Supplier added successfully.')
      await load()
      onMutation()
    } catch (cause) {
      setFormError(getErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const deleteSupplier = async (supplier) => {
    if (!window.confirm(`Delete supplier “${supplier.name}”?`)) return
    try {
      await removeSupplier(supplier._id)
      setSuccess('Supplier deleted successfully.')
      setError('')
      await load()
      onMutation()
    } catch (cause) {
      setError(getErrorMessage(cause))
    }
  }

  return (
    <>
      <PageTitle eyebrow="PARTNERS" title="Suppliers" description="Manage the people and companies behind your stock." action={<button className="button button-primary" onClick={() => { setFormError(''); setModalSupplier({ ...emptySupplier }) }}><Plus size={17} /> Add supplier</button>} />
      <Notice tone="success" onDismiss={() => setSuccess('')}>{success}</Notice>
      <Notice>{error}</Notice>
      <Panel className="table-panel">
        {loading ? <Loading /> : (
          <DataTable headers={['Supplier', 'Company', 'Email', 'Phone', 'Address', 'Actions']} isEmpty={!suppliers.length} emptyTitle="No suppliers yet" emptyDescription="Add your first supplier to connect them with products.">
            {suppliers.map((supplier) => (
              <tr key={supplier._id}>
                <td><span className="table-primary">{supplier.name}</span></td>
                <td>{supplier.company || '—'}</td>
                <td>{supplier.email ? <a href={`mailto:${supplier.email}`} className="table-link">{supplier.email}</a> : '—'}</td>
                <td>{supplier.phone ? <a href={`tel:${supplier.phone}`} className="table-link">{supplier.phone}</a> : '—'}</td>
                <td className="address-cell">{supplier.address || '—'}</td>
                <td><div className="row-actions">
                  <button className="small-button" onClick={() => { setFormError(''); setModalSupplier(supplier) }}>Edit</button>
                  <button className="small-button small-button-danger" onClick={() => deleteSupplier(supplier)}>Delete</button>
                </div></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
      {modalSupplier && (
        <Modal title={modalSupplier._id ? 'Edit supplier' : 'Add supplier'} onClose={() => setModalSupplier(null)}>
          <SupplierForm supplier={modalSupplier} onSubmit={save} onCancel={() => setModalSupplier(null)} busy={busy} error={formError} />
        </Modal>
      )}
    </>
  )
}

function SalesPage({ refreshKey, onMutation }) {
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [productData, salesData] = await Promise.all([fetchProducts(), fetchSales()])
      setProducts(productData)
      setSales(salesData)
      setError('')
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => active && load())
    return () => { active = false }
  }, [load, refreshKey])

  const selectedProduct = products.find((product) => product._id === productId)
  const requestedQuantity = Number(quantity)
  const estimatedTotal = selectedProduct && Number.isInteger(requestedQuantity) && requestedQuantity > 0
    ? selectedProduct.sellingPrice * requestedQuantity
    : 0

  const recordSale = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      await createSale({ product: productId, quantity: requestedQuantity })
      setSuccess('Sale recorded and stock updated successfully.')
      setQuantity('1')
      await load()
      onMutation()
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageTitle eyebrow="TRANSACTIONS" title="Sales" description="Record sales and keep track of your latest transactions." />
      <Notice tone="success" onDismiss={() => setSuccess('')}>{success}</Notice>
      <Notice>{error}</Notice>
      <Panel title="Record a sale" subtitle="Stock is checked and updated when the sale is submitted." className="sale-form-panel">
        <form className="sale-form" onSubmit={recordSale}>
          <Field label="Product" name="product" value={productId} onChange={(event) => setProductId(event.target.value)} required>
            <select name="product" value={productId} onChange={(event) => setProductId(event.target.value)} required>
              <option value="">Select a product</option>
              {products.map((product) => <option key={product._id} value={product._id} disabled={product.quantity < 1}>{product.name} · {product.sku} · {product.quantity} available</option>)}
            </select>
          </Field>
          <Field label="Quantity" name="quantity" value={quantity} onChange={(event) => setQuantity(event.target.value)} required type="number" min="1" step="1" />
          <div className="sale-estimate">
            <span>Available stock</span><strong>{selectedProduct?.quantity ?? '—'}</strong>
            <span>Estimated total</span><strong className="estimate-total">{formatCurrency(estimatedTotal)}</strong>
          </div>
          <button className="button button-primary" disabled={saving || !selectedProduct || requestedQuantity < 1 || requestedQuantity > (selectedProduct?.quantity || 0)}><ShoppingCart size={17} />{saving ? 'Recording…' : 'Complete sale'}</button>
        </form>
      </Panel>
      <Panel title="Sales history" subtitle="All recorded sales, newest first" className="table-panel sales-history-panel">
        {loading ? <Loading /> : (
          <DataTable headers={['Product', 'SKU', 'Date', 'Quantity', 'Unit price', 'Total']} isEmpty={!sales.length} emptyTitle="No sales recorded" emptyDescription="Complete your first sale to see it here.">
            {sales.map((sale) => (
              <tr key={sale._id}>
                <td><span className="table-primary">{sale.productName}</span></td>
                <td>{sale.sku}</td>
                <td>{formatDate(sale.saleDate)}</td>
                <td>{sale.quantity}</td>
                <td>{formatCurrency(sale.unitSellingPrice)}</td>
                <td className="table-strong">{formatCurrency(sale.totalAmount)}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </>
  )
}

function App() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const refresh = useCallback(() => setRefreshKey((key) => key + 1), [])
  const pageName = navigation.find((item) => item.to === location.pathname)?.label
    || (location.pathname.startsWith('/products/') ? 'Products' : 'Smart Inventory')

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Boxes size={22} strokeWidth={2.2} /></div>
          <div><strong>Smart Inventory</strong><span>MANAGEMENT</span></div>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}>
              <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
              {label === 'Low Stock' && <span className="nav-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="sidebar-note-icon"><Activity size={17} /></div>
            <div><strong>Inventory overview</strong><span>Live data from your store</span></div>
            <span className="live-dot" aria-label="Live" />
          </div>
          <div className="sidebar-foot">Smart Inventory <span>·</span> v1.0</div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{pageName}</strong></div>
          <div className="topbar-right">
            <span className="topbar-date">{new Intl.DateTimeFormat('en-IN', { dateStyle: 'full' }).format(new Date())}</span>
            <div className="user-avatar" aria-label="Store workspace">SI</div>
          </div>
        </header>
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage refreshKey={refreshKey} onNavigate={navigate} />} />
            <Route path="/products" element={<ProductsPage refreshKey={refreshKey} onMutation={refresh} />} />
            <Route path="/products/:id/edit" element={<ProductsPage refreshKey={refreshKey} onMutation={refresh} />} />
            <Route path="/suppliers" element={<SuppliersPage refreshKey={refreshKey} onMutation={refresh} />} />
            <Route path="/sales" element={<SalesPage refreshKey={refreshKey} onMutation={refresh} />} />
            <Route path="/low-stock" element={<ProductsPage refreshKey={refreshKey} onMutation={refresh} lowStockOnly />} />
            <Route path="*" element={<DashboardPage refreshKey={refreshKey} onNavigate={navigate} />} />
          </Routes>
          <footer className="app-footer"><span>Smart Inventory Management</span><span>Made for better stock decisions</span></footer>
        </main>
      </div>
    </div>
  )
}

export default App
