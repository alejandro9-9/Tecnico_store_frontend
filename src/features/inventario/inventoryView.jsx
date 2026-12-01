
import { useState, useEffect } from 'react'
import '../../styles/inventario.css'

const initialProducts = [
  { id: 1, name: 'Pantalla iPhone 13', brand: 'Apple', stock: 15, cost: 180 },
  { id: 2, name: 'Batería iPhone 12', brand: 'Apple', stock: 8, cost: 85 },
  { id: 3, name: 'Puerto de carga USB-C', brand: 'Universal', stock: 3, cost: 25 },
  { id: 4, name: 'Pantalla Samsung A54', brand: 'Samsung', stock: 0, cost: 150 },
  { id: 5, name: 'Batería Samsung A31', brand: 'Samsung', stock: 12, cost: 65 }
]

const emptyForm = {
  name: '',
  brand: '',
  stock: '',
  cost: ''
}

export default function InventoryView() {
  const [products, setProducts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tecfast_inventory')) || initialProducts
    } catch {
      return initialProducts
    }
  })

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    localStorage.setItem('tecfast_inventory', JSON.stringify(products))
  }, [products])

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0)
  const lowStock = products.filter(p => p.stock > 0 && p.stock < 5).length
  const outOfStock = products.filter(p => p.stock === 0).length
  const totalValue = products.reduce((sum, p) => sum + p.stock * p.cost, 0)

  const money = value => `S/ ${value.toFixed(2)}`

  const filteredProducts = products.filter(p => {
    const matchesSearch = `${p.name} ${p.brand}`
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      filter === 'all' ||
      (filter === 'available' && p.stock >= 5) ||
      (filter === 'low' && p.stock > 0 && p.stock < 5) ||
      (filter === 'empty' && p.stock === 0)

    return matchesSearch && matchesFilter
  })

  function openNew() {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function editProduct(product) {
    setEditing(product.id)
    setForm({ ...product })
    setShowForm(true)
  }

  function saveProduct(event) {
    event.preventDefault()

    if (!form.name.trim() || !form.brand.trim()) return

    const stock = Number(form.stock)
    const cost = Number(form.cost)

    if (!Number.isInteger(stock) || stock < 0 ||
        !Number.isFinite(cost) || cost < 0) return

    const product = {
      id: editing ?? crypto.randomUUID(),
      name: form.name.trim(),
      brand: form.brand.trim(),
      stock,
      cost
    }

    setProducts(current =>
      editing !== null
        ? current.map(p => p.id === editing ? product : p)
        : [...current, product]
    )

    setShowForm(false)
    setForm(emptyForm)
    setEditing(null)
  }

  function deleteProduct(id) {
    if (window.confirm('¿Deseas eliminar este repuesto?')) {
      setProducts(current => current.filter(p => p.id !== id))
    }
  }

  function changeStock(id, amount) {
    setProducts(current =>
      current.map(p =>
        p.id === id
          ? { ...p, stock: Math.max(0, p.stock + amount) }
          : p
      )
    )
  }

  function exportCSV() {
    const escape = value => {
      let text = String(value)
      if (/^[=+\-@\t\r]/.test(text)) text = "'" + text
      return '"' + text.replace(/"/g, '""') + '"'
    }

    const rows = [
      ['Repuesto', 'Marca', 'Stock', 'Costo unitario', 'Valor total'],
      ...products.map(p => [
        p.name,
        p.brand,
        p.stock,
        p.cost.toFixed(2),
        (p.stock * p.cost).toFixed(2)
      ])
    ]

    const csv = '\uFEFF' + rows.map(row =>
      row.map(escape).join(';')
    ).join('\r\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'Inventario_TecFast.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const metrics = [
    { label: 'Tipos de repuestos', value: products.length, icon: '▦' },
    { label: 'Unidades disponibles', value: totalStock, icon: '▤' },
    { label: 'Stock bajo', value: lowStock, icon: '⚠' },
    { label: 'Agotados', value: outOfStock, icon: '✕' },
    { label: 'Valor del inventario', value: money(totalValue), icon: 'S/' }
  ]

  return (
    <section className="inventory-page">

      <div className="inventory-header">
        <div>
          <small>CONTROL DEL TALLER</small>
          <h1>Gestión de inventario</h1>
          <p>Administra los repuestos y componentes de TecFast.</p>
        </div>

        <div className="inventory-actions">
          <button onClick={exportCSV}>Exportar CSV</button>
          <button className="inventory-primary" onClick={openNew}>
            + Nuevo repuesto
          </button>
        </div>
      </div>

      <p className="inventory-note">
        Inventario local · Datos iniciales de demostración
      </p>

      <div className="inventory-metrics">
        {metrics.map(m => (
          <article className="inventory-card" key={m.label}>
            <span className="inventory-icon">{m.icon}</span>
            <div>
              <h2>{m.value}</h2>
              <p>{m.label}</p>
            </div>
          </article>
        ))}
      </div>

      {(lowStock > 0 || outOfStock > 0) && (
        <div className="inventory-alert">
          ⚠ Atención: {lowStock} repuestos con stock bajo y
          {' '}{outOfStock} agotados.
        </div>
      )}

      {showForm && (
        <form className="inventory-panel" onSubmit={saveProduct}>
          <h3>{editing !== null ? 'Editar repuesto' : 'Registrar repuesto'}</h3>

          <div className="inventory-form">
            <label>
              Nombre del repuesto
              <input required value={form.name}
                placeholder="Ej. Pantalla iPhone 15"
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label>
              Marca
              <input required value={form.brand}
                placeholder="Ej. Apple"
                onChange={e => setForm({ ...form, brand: e.target.value })}
              />
            </label>

            <label>
              Cantidad
              <input required type="number" min="0" step="1"
                value={form.stock}
                onChange={e => setForm({ ...form, stock: e.target.value })}
              />
            </label>

            <label>
              Costo unitario (S/)
              <input required type="number" min="0" step="0.01"
                value={form.cost}
                onChange={e => setForm({ ...form, cost: e.target.value })}
              />
            </label>
          </div>

          <div className="inventory-actions">
            <button type="submit" className="inventory-primary">
              Guardar repuesto
            </button>
            <button type="button" onClick={() => setShowForm(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="inventory-panel">
        <h3>Repuestos registrados</h3>

        <div className="inventory-filters">
          <input
            placeholder="Buscar por repuesto o marca..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="available">Disponible</option>
            <option value="low">Stock bajo</option>
            <option value="empty">Agotado</option>
          </select>
        </div>

        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Repuesto</th>
                <th>Marca</th>
                <th>Stock</th>
                <th>Costo unitario</th>
                <th>Valor total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map(p => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.brand}</td>

                  <td>
                    <div className="inventory-stock">
                      <button disabled={p.stock === 0}
                        onClick={() => changeStock(p.id, -1)}>−</button>
                      <strong>{p.stock}</strong>
                      <button onClick={() => changeStock(p.id, 1)}>+</button>
                    </div>
                  </td>

                  <td>{money(p.cost)}</td>
                  <td>{money(p.stock * p.cost)}</td>

                  <td>
                    <span className={`inventory-status ${
                      p.stock === 0 ? 'empty' : p.stock < 5 ? 'low' : 'available'
                    }`}>
                      {p.stock === 0 ? 'Agotado' : p.stock < 5 ? 'Stock bajo' : 'Disponible'}
                    </span>
                  </td>

                  <td>
                    <div className="inventory-actions">
                      <button onClick={() => editProduct(p)}>Editar</button>
                      <button className="inventory-delete"
                        onClick={() => deleteProduct(p.id)}>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="7">No se encontraron repuestos.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
