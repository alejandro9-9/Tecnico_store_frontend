
import '../../styles/reports.css'

export default function ReportsView() {

  const metrics = [
    { title: 'Total de citas', value: '128', icon: '📅' },
    { title: 'Reparaciones completadas', value: '86', icon: '✅' },
    { title: 'Reparaciones pendientes', value: '24', icon: '⏳' },
    { title: 'Ingresos estimados', value: 'S/ 8,450', icon: '💰' }
  ]

  const months = [
    { name: 'Jul', value: 25 },
    { name: 'Ago', value: 40 },
    { name: 'Sep', value: 35 },
    { name: 'Oct', value: 60 },
    { name: 'Nov', value: 50 },
    { name: 'Dic', value: 75 }
  ]

  const services = [
    { name: 'Cambio de pantalla', value: 80 },
    { name: 'Cambio de batería', value: 60 },
    { name: 'Puerto de carga', value: 35 },
    { name: 'Otros servicios', value: 20 }
  ]

  return (
    <section className="reports-page">

      <div className="reports-header">
        <div>
          <h1>Reportes y estadísticas</h1>
          <p>Resumen de operaciones del taller TecFast</p>
        </div>

        <button
          className="reports-button"
          onClick={() => window.print()}
        >
          Imprimir reporte
        </button>
      </div>

      <p className="reports-demo">
        Vista demostrativa · Datos de ejemplo
      </p>

      <div className="reports-metrics">
        {metrics.map(item => (
          <article className="reports-card" key={item.title}>
            <span className="reports-icon">{item.icon}</span>
            <p>{item.title}</p>
            <h2>{item.value}</h2>
          </article>
        ))}
      </div>

      <div className="reports-charts">

        <article className="reports-card">
          <h3>Reparaciones por mes</h3>

          <div className="reports-bars">
            {months.map(month => (
              <div className="reports-column" key={month.name}>
                <span>{month.value}</span>
                <div
                  className="reports-bar"
                  style={{ height: `${month.value * 2}px` }}
                />
                <small>{month.name}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="reports-card">
          <h3>Servicios más solicitados</h3>

          {services.map(service => (
            <div className="reports-service" key={service.name}>
              <div className="reports-service-label">
                <span>{service.name}</span>
                <strong>{service.value}</strong>
              </div>

              <div className="reports-track">
                <div
                  className="reports-progress"
                  style={{ width: `${service.value}%` }}
                />
              </div>
            </div>
          ))}
        </article>

      </div>

      <article className="reports-card reports-summary">
        <h3>Resumen general</h3>
        <p>
          Consulta los indicadores del taller, identifica los
          servicios más solicitados y analiza el rendimiento
          de las reparaciones.
        </p>
      </article>

    </section>
  )
}
