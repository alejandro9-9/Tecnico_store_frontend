import { useEffect, useMemo, useState } from 'react'
import { api } from '../../services/api.js'
import PageHeading from '../../components/common/PageHeading.jsx'
import Loading from '../../components/common/LoadingState.jsx'
import Empty from '../../components/common/EmptyState.jsx'

const FAQ_ITEMS = [
  {
    id: 'cotizacion',
    question: '¿El precio que aparece en el sistema es definitivo o referencial?',
    answer:
      'La cotización inicial es orientativa según el modelo y el tipo de falla. El costo final se confirma tras el diagnóstico físico en el taller.',
  },
  {
    id: 'citas',
    question: '¿Cómo solicito y sigo el estado de mi cita?',
    answer:
      'Puedes solicitar una cita eligiendo fecha y hora disponible dentro del horario de atención. Si inicias sesión o creas una cuenta, verás tus citas y avisos vinculados en «Mis citas».',
  },
  {
    id: 'horarios',
    question: '¿Cuál es el horario de atención y cuánto dura cada cita?',
    answer:
      'La atención es de lunes a sábado de 9:00 a 21:00 y domingos de 11:00 a 13:00, con bloques de una hora sujetos a disponibilidad y bloqueos del taller.',
  },
  {
    id: 'datos',
    question: '¿Debo enviar contraseñas o patrón de desbloqueo?',
    answer:
      'No. Por seguridad, nunca envíes contraseñas, códigos PIN, patrones de bloqueo ni información personal sensible a través del chat ni de formularios.',
  },
  {
    id: 'seguimiento',
    question: '¿Cómo sé cuándo mi equipo ya fue revisado o reparado?',
    answer:
      'Cada solicitud cuenta con un código de seguimiento y estados de atención que el técnico actualiza en el sistema conforme avanza la revisión y el cierre del servicio.',
  },
]

export default function FaqView() {
  const [services, setServices] = useState([])
  const [models, setModels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([api('/api/services'), api('/api/models')])
      .then(([servicesData, modelsData]) => {
        if (!active) return
        setServices(Array.isArray(servicesData) ? servicesData : [])
        setModels(Array.isArray(modelsData) ? modelsData : [])
        setError('')
      })
      .catch(err => {
        if (active) setError(err.message || 'No se pudo cargar la información del taller desde la base de datos.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const brandsCount = useMemo(() => {
    return new Set(models.map(m => m.brand).filter(Boolean)).size
  }, [models])

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es')
    if (!q) return FAQ_ITEMS
    return FAQ_ITEMS.filter(
      item =>
        item.question.toLocaleLowerCase('es').includes(q) ||
        item.answer.toLocaleLowerCase('es').includes(q)
    )
  }, [query])

  return (
    <section className="dashboard-view flex flex-col gap-5">
      <div className="dashboard-heading">
        <PageHeading
          eyebrow="AYUDA AL CLIENTE"
          title="Preguntas frecuentes"
          description="Indicadores actualizados desde la base de datos del taller y guía rápida sobre cotizaciones, citas y seguimiento."
          icon="?"
        />
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <Loading />
      ) : (
        <>
          {/* Contadores conectados en vivo a la base de datos */}
          <section className="card flex flex-col gap-4" style={{ padding: '22px 24px' }}>
            <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.02]" style={{ padding: '14px 18px' }}>
                <span className="block text-xs uppercase tracking-wider opacity-60">Servicios en BD</span>
                <strong className="text-lg">{services.length} tipos de reparación</strong>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02]" style={{ padding: '14px 18px' }}>
                <span className="block text-xs uppercase tracking-wider opacity-60">Modelos registrados</span>
                <strong className="text-lg">{models.length} equipos ({brandsCount} marcas)</strong>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02]" style={{ padding: '14px 18px' }}>
                <span className="block text-xs uppercase tracking-wider opacity-60">Atención</span>
                <strong className="text-lg">Lun–Sáb 9:00–21:00 · Dom 11:00–13:00</strong>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-sm">
              <span>Buscar en preguntas frecuentes</span>
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Ej.: cita, horario, precio, seguimiento..."
              />
            </label>
          </section>

          {/* Listado informativo de preguntas frecuentes */}
          <section className="card flex flex-col gap-3" style={{ padding: '22px 24px' }}>
            <span className="eyebrow">GUÍA INFORMATIVA</span>
            <h2 className="text-lg font-semibold">Dudas frecuentes del cliente</h2>

            {filteredFaqs.length === 0 ? (
              <Empty text="No hay preguntas que coincidan con tu búsqueda." />
            ) : (
              <div className="flex flex-col gap-3">
                {filteredFaqs.map(item => {
                  const isOpen = openId === item.id
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-white/[0.02]"
                      style={{ padding: '16px 20px' }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        className="flex w-full items-center justify-between gap-4 text-left"
                      >
                        <strong className="text-base">{item.question}</strong>
                        <span className="text-sm opacity-75">{isOpen ? '−' : '+'}</span>
                      </button>
                      {isOpen && (
                        <p className="mt-3 border-t border-white/10 pt-3 text-sm opacity-80">
                          {item.answer}
                        </p>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  )
}