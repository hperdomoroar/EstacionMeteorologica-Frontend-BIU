import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CContainer,
  CFormInput,
  CFormLabel,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { CChartLine } from '@coreui/react-chartjs'
import { fetchDailyAverages, fetchLatestReading, fetchReadings } from './api/weatherApi'
import './scss/style.scss'

const DEFAULT_SENSOR_ID = 'SENSOR_001'
const TABLE_PAGE_SIZE = 20
const REFRESH_INTERVAL_MS = 30_000

const numberFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
const dateTimeFormat = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'UTC',
})
const dateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' })

const formatNumber = (value) => (Number.isFinite(Number(value)) ? numberFormat.format(value) : '—')
const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value.endsWith('Z') ? value : `${value}Z`)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormat.format(date)
}
const formatDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date)
}

function MetricCard({ title, value, unit, description, accent }) {
  return (
    <CCard className={`metric-card h-100 border-0 shadow-sm metric-card-${accent}`}>
      <CCardBody>
        <div className="text-body-secondary small text-uppercase fw-semibold">{title}</div>
        <div className="metric-value mt-2">
          {value === null ? '—' : formatNumber(value)} <span>{unit}</span>
        </div>
        <div className="small text-body-secondary mt-2">{description}</div>
      </CCardBody>
    </CCard>
  )
}

function WeatherChart({ title, subtitle, labels, datasets, unit, empty }) {
  const computedStyles = getComputedStyle(document.documentElement)
  const petroleum = computedStyles.getPropertyValue('--weather-petroleum').trim()
  const lightTurquoise = computedStyles.getPropertyValue('--weather-turquoise-light').trim()

  return (
    <CCard className="h-100 border-0 shadow-sm">
      <CCardHeader className="bg-transparent border-0 pt-4 px-4">
        <h2 className="h5 mb-1">{title}</h2>
        <div className="small text-body-secondary">{subtitle}</div>
      </CCardHeader>
      <CCardBody className="pt-1 px-3 px-md-4">
        {empty ? (
          <div className="chart-empty text-body-secondary">
            No hay mediciones para graficar en este rango.
          </div>
        ) : (
          <CChartLine
            style={{ height: '260px' }}
            data={{ labels, datasets }}
            options={{
              maintainAspectRatio: false,
              interaction: { intersect: false, mode: 'index' },
              plugins: {
                legend: { display: datasets.length > 1, position: 'bottom' },
                tooltip: {
                  callbacks: {
                    label: (context) =>
                      `${context.dataset.label}: ${formatNumber(context.parsed.y)} ${unit}`,
                  },
                },
              },
              scales: {
                x: {
                  title: { display: true, text: 'Fecha y hora (UTC)', color: petroleum },
                  ticks: { maxTicksLimit: 7, maxRotation: 0, color: petroleum },
                  grid: { color: lightTurquoise },
                },
                y: {
                  title: { display: true, text: unit, color: petroleum },
                  ticks: { color: petroleum },
                  grid: { color: lightTurquoise },
                  beginAtZero: false,
                },
              },
            }}
          />
        )}
      </CCardBody>
    </CCard>
  )
}

function ChartSection({ readings, averages, loading }) {
  const chartColors = {
    temperature: getComputedStyle(document.documentElement)
      .getPropertyValue('--weather-temperature')
      .trim(),
    humidity: getComputedStyle(document.documentElement)
      .getPropertyValue('--weather-turquoise')
      .trim(),
  }
  const chronologicalReadings = useMemo(
    () =>
      [...readings].sort((a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora) || a.id - b.id),
    [readings],
  )
  const readingLabels = chronologicalReadings.map((reading) => formatDateTime(reading.fecha_hora))
  const dailyLabels = averages.map((average) => formatDate(average.fecha))

  if (loading && !readings.length && !averages.length) {
    return (
      <div className="section-loading">
        <CSpinner size="sm" /> Cargando gráficos…
      </div>
    )
  }

  return (
    <CRow className="g-4">
      <CCol xs={12} xl={6}>
        <WeatherChart
          title="Evolución de temperatura"
          subtitle="Lecturas del rango consultado"
          labels={readingLabels}
          unit="°C"
          empty={!chronologicalReadings.length}
          datasets={[
            {
              label: 'Temperatura',
              data: chronologicalReadings.map((reading) => reading.temperatura),
              borderColor: chartColors.temperature,
              backgroundColor: 'rgba(233, 173, 36, 0.16)',
              pointRadius: 2,
              tension: 0.25,
              fill: true,
            },
          ]}
        />
      </CCol>
      <CCol xs={12} xl={6}>
        <WeatherChart
          title="Evolución de humedad"
          subtitle="Lecturas del rango consultado"
          labels={readingLabels}
          unit="%"
          empty={!chronologicalReadings.length}
          datasets={[
            {
              label: 'Humedad relativa',
              data: chronologicalReadings.map((reading) => reading.humedad),
              borderColor: chartColors.humidity,
              backgroundColor: 'rgba(0, 139, 159, 0.14)',
              pointRadius: 2,
              tension: 0.25,
              fill: true,
            },
          ]}
        />
      </CCol>
      <CCol xs={12} xl={6}>
        <WeatherChart
          title="Promedio diario de temperatura"
          subtitle="Promedios diarios de la API, filtrados por el rango consultado"
          labels={dailyLabels}
          unit="°C"
          empty={!averages.length}
          datasets={[
            {
              label: 'Temperatura promedio',
              data: averages.map((average) => average.temperatura_promedio),
              borderColor: chartColors.temperature,
              backgroundColor: 'rgba(233, 173, 36, 0.16)',
              pointRadius: 3,
              tension: 0.25,
              fill: true,
            },
          ]}
        />
      </CCol>
      <CCol xs={12} xl={6}>
        <WeatherChart
          title="Promedio diario de humedad"
          subtitle="Promedios diarios de la API, filtrados por el rango consultado"
          labels={dailyLabels}
          unit="%"
          empty={!averages.length}
          datasets={[
            {
              label: 'Humedad promedio',
              data: averages.map((average) => average.humedad_promedio),
              borderColor: chartColors.humidity,
              backgroundColor: 'rgba(0, 139, 159, 0.14)',
              pointRadius: 3,
              tension: 0.25,
              fill: true,
            },
          ]}
        />
      </CCol>
    </CRow>
  )
}

function HistoryTable({ readings, page, onPageChange, loading }) {
  const pageCount = Math.max(1, Math.ceil(readings.length / TABLE_PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visibleReadings = readings.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  )

  return (
    <CCard className="border-0 shadow-sm">
      <CCardHeader className="bg-transparent border-0 px-4 pt-4 d-flex flex-wrap align-items-start justify-content-between gap-2">
        <div>
          <h2 className="h5 mb-1">Historial de mediciones</h2>
          <div className="small text-body-secondary">
            {loading
              ? 'Actualizando historial…'
              : `${readings.length} registros en el rango consultado`}
          </div>
        </div>
        <CBadge color="secondary" className="rounded-pill">
          {TABLE_PAGE_SIZE} por página
        </CBadge>
      </CCardHeader>
      <CCardBody className="px-0 pt-2">
        <div className="table-responsive">
          <CTable hover align="middle" className="mb-0 history-table">
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell>ID de lectura</CTableHeaderCell>
                <CTableHeaderCell>Dispositivo</CTableHeaderCell>
                <CTableHeaderCell>Fecha y hora (UTC)</CTableHeaderCell>
                <CTableHeaderCell className="text-end">Temperatura</CTableHeaderCell>
                <CTableHeaderCell className="text-end">Humedad relativa</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {visibleReadings.length ? (
                visibleReadings.map((reading) => (
                  <CTableRow key={reading.id}>
                    <CTableDataCell>{reading.id}</CTableDataCell>
                    <CTableDataCell>{reading.sensor_id}</CTableDataCell>
                    <CTableDataCell>{formatDateTime(reading.fecha_hora)}</CTableDataCell>
                    <CTableDataCell className="text-end">
                      {formatNumber(reading.temperatura)} °C
                    </CTableDataCell>
                    <CTableDataCell className="text-end">
                      {formatNumber(reading.humedad)} %
                    </CTableDataCell>
                  </CTableRow>
                ))
              ) : (
                <CTableRow>
                  <CTableDataCell colSpan={5} className="text-center text-body-secondary py-5">
                    {loading ? 'Cargando lecturas…' : 'No hay mediciones para mostrar.'}
                  </CTableDataCell>
                </CTableRow>
              )}
            </CTableBody>
          </CTable>
        </div>
        <div className="d-flex flex-wrap justify-content-between align-items-center px-4 pt-3 gap-2">
          <span className="small text-body-secondary">
            Página {currentPage} de {pageCount}
          </span>
          <div className="d-flex gap-2">
            <CButton
              color="light"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              Anterior
            </CButton>
            <CButton
              color="light"
              size="sm"
              disabled={currentPage >= pageCount}
              onClick={() => onPageChange(currentPage + 1)}
            >
              Siguiente
            </CButton>
          </div>
        </div>
      </CCardBody>
    </CCard>
  )
}

function WeatherDashboard() {
  const [sensorDraft, setSensorDraft] = useState(DEFAULT_SENSOR_ID)
  const [sensorId, setSensorId] = useState(DEFAULT_SENSOR_ID)
  const [dateFromDraft, setDateFromDraft] = useState('')
  const [dateToDraft, setDateToDraft] = useState('')
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const [latest, setLatest] = useState(null)
  const [readings, setReadings] = useState([])
  const [averages, setAverages] = useState([])
  const [errorState, setErrorState] = useState({ signature: '', errors: [] })
  const [settledSignature, setSettledSignature] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [page, setPage] = useState(1)
  const requestSignature = JSON.stringify([sensorId, dateRange.from, dateRange.to, refreshKey])
  const loading = settledSignature !== requestSignature
  const errors = errorState.signature === requestSignature ? errorState.errors : []

  const refresh = useCallback(() => setRefreshKey((current) => current + 1), [])

  useEffect(() => {
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    let active = true
    const [querySensorId, dateFrom, dateTo] = JSON.parse(requestSignature)

    Promise.allSettled([
      fetchLatestReading(querySensorId),
      fetchReadings(querySensorId, dateFrom, dateTo),
      fetchDailyAverages(querySensorId),
    ]).then(([latestResult, readingsResult, averagesResult]) => {
      if (!active) return
      const nextErrors = []
      if (latestResult.status === 'fulfilled') setLatest(latestResult.value)
      else if (latestResult.reason.status === 404) setLatest(null)
      else nextErrors.push(`Última medición: ${latestResult.reason.message}`)
      if (readingsResult.status === 'fulfilled') setReadings(readingsResult.value)
      else nextErrors.push(`Historial: ${readingsResult.reason.message}`)
      if (averagesResult.status === 'fulfilled') setAverages(averagesResult.value)
      else nextErrors.push(`Promedios diarios: ${averagesResult.reason.message}`)
      setErrorState({ signature: requestSignature, errors: nextErrors })
      setLastUpdated(new Date())
      setSettledSignature(requestSignature)
    })

    return () => {
      active = false
    }
  }, [requestSignature])

  const filteredAverages = useMemo(
    () =>
      averages
        .filter(
          (average) =>
            (!dateRange.from || average.fecha >= dateRange.from) &&
            (!dateRange.to || average.fecha <= dateRange.to),
        )
        .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    [averages, dateRange],
  )

  const submitFilters = (event) => {
    event.preventDefault()
    const nextSensorId = sensorDraft.trim()
    if (!nextSensorId) return
    setPage(1)
    setSensorId(nextSensorId)
    setDateRange({ from: dateFromDraft, to: dateToDraft })
  }

  const clearFilters = () => {
    setPage(1)
    setSensorDraft(DEFAULT_SENSOR_ID)
    setSensorId(DEFAULT_SENSOR_ID)
    setDateFromDraft('')
    setDateToDraft('')
    setDateRange({ from: '', to: '' })
  }

  const rangeLabel =
    dateRange.from || dateRange.to
      ? `${dateRange.from ? formatDate(dateRange.from) : 'Inicio'} — ${dateRange.to ? formatDate(dateRange.to) : 'Hoy'}`
      : 'Todo el historial disponible'

  return (
    <div className="app-shell">
      <header className="dashboard-header shadow-sm">
        <CContainer fluid="xxl" className="d-flex align-items-center justify-content-between py-3">
          <div className="d-flex align-items-center gap-3">
            <div className="brand-mark" aria-hidden="true">
              °
            </div>
            <div>
              <div className="fw-bold">Estación Meteorológica</div>
              <div className="small text-body-secondary">
                Broward International University (BIU)
              </div>
            </div>
          </div>
          <CBadge color="success" shape="rounded-pill" className="d-none d-sm-inline-flex">
            Panel público
          </CBadge>
        </CContainer>
      </header>

      <main>
        <CContainer fluid="xxl" className="dashboard-content py-4 py-lg-5">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
            <div>
              <div className="eyebrow mb-2">MONITOREO AMBIENTAL</div>
              <h1 className="display-title mb-1">Dashboard meteorológico</h1>
              <p className="text-body-secondary mb-0">
                Condiciones actuales e historial de mediciones.
              </p>
            </div>
            <CButton
              color="primary"
              className="refresh-button"
              onClick={refresh}
              disabled={loading}
            >
              {loading ? <CSpinner size="sm" className="me-2" /> : null}Actualizar ahora
            </CButton>
          </div>

          <CCard className="border-0 shadow-sm mb-4">
            <CCardBody className="p-3 p-lg-4">
              <form onSubmit={submitFilters}>
                <CRow className="align-items-end g-3">
                  <CCol xs={12} sm={6} lg={3}>
                    <CFormLabel htmlFor="sensor-id">Dispositivo</CFormLabel>
                    <CFormInput
                      id="sensor-id"
                      value={sensorDraft}
                      onChange={(event) => setSensorDraft(event.target.value)}
                      maxLength={50}
                      required
                    />
                  </CCol>
                  <CCol xs={6} sm={3} lg={2}>
                    <CFormLabel htmlFor="date-from">Fecha inicial</CFormLabel>
                    <CFormInput
                      id="date-from"
                      type="date"
                      value={dateFromDraft}
                      onChange={(event) => setDateFromDraft(event.target.value)}
                      max={dateToDraft || undefined}
                    />
                  </CCol>
                  <CCol xs={6} sm={3} lg={2}>
                    <CFormLabel htmlFor="date-to">Fecha final</CFormLabel>
                    <CFormInput
                      id="date-to"
                      type="date"
                      value={dateToDraft}
                      onChange={(event) => setDateToDraft(event.target.value)}
                      min={dateFromDraft || undefined}
                    />
                  </CCol>
                  <CCol xs={12} lg="auto" className="d-flex gap-2">
                    <CButton type="submit" color="primary" disabled={loading}>
                      Consultar
                    </CButton>
                    <CButton type="button" color="light" onClick={clearFilters}>
                      Limpiar filtros
                    </CButton>
                  </CCol>
                </CRow>
              </form>
              <div className="d-flex flex-wrap align-items-center gap-2 mt-3 small text-body-secondary">
                <span>Rango compartido: {rangeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Actualización automática cada 30 segundos</span>
                {lastUpdated ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Consultado {dateTimeFormat.format(lastUpdated)}</span>
                  </>
                ) : null}
              </div>
            </CCardBody>
          </CCard>

          {errors.map((error) => (
            <CAlert key={error} color="danger" className="mb-3">
              {error}
            </CAlert>
          ))}

          <section aria-labelledby="current-heading" className="mb-4">
            <div className="section-heading d-flex align-items-center justify-content-between mb-3">
              <div>
                <h2 id="current-heading" className="h5 mb-1">
                  Condiciones actuales
                </h2>
                <div className="small text-body-secondary">
                  Dispositivo {sensorId} · última medición recibida
                </div>
              </div>
              {loading && latest === null ? (
                <CSpinner size="sm" aria-label="Cargando medición" />
              ) : null}
            </div>
            {latest ? (
              <CRow className="g-3">
                <CCol xs={12} md={6}>
                  <MetricCard
                    title="Temperatura"
                    value={latest.temperatura}
                    unit="°C"
                    description="Último valor registrado"
                    accent="temperature"
                  />
                </CCol>
                <CCol xs={12} md={6}>
                  <MetricCard
                    title="Humedad relativa"
                    value={latest.humedad}
                    unit="%"
                    description="Último valor registrado"
                    accent="humidity"
                  />
                </CCol>
                <CCol xs={12}>
                  <CCard className="border-0 shadow-sm">
                    <CCardBody className="d-flex flex-wrap gap-3 gap-lg-5 align-items-center py-3">
                      <div>
                        <div className="small text-body-secondary">Dispositivo</div>
                        <strong>{latest.sensor_id}</strong>
                      </div>
                      <div>
                        <div className="small text-body-secondary">
                          Fecha y hora de la medición (UTC)
                        </div>
                        <strong>{formatDateTime(latest.fecha_hora)}</strong>
                      </div>
                    </CCardBody>
                  </CCard>
                </CCol>
              </CRow>
            ) : !loading && !errors.some((error) => error.startsWith('Última medición:')) ? (
              <CAlert color="info" className="mb-0">
                El dispositivo {sensorId} todavía no tiene mediciones.
              </CAlert>
            ) : null}
          </section>

          <section aria-labelledby="charts-heading" className="mb-4">
            <div className="section-heading mb-3">
              <h2 id="charts-heading" className="h5 mb-1">
                Tendencias meteorológicas
              </h2>
              <div className="small text-body-secondary">{rangeLabel}</div>
            </div>
            <ChartSection readings={readings} averages={filteredAverages} loading={loading} />
          </section>

          <HistoryTable readings={readings} page={page} onPageChange={setPage} loading={loading} />

          <footer className="dashboard-footer text-center small text-body-secondary pt-4">
            <span>Estación Meteorológica · CoreUI Free React Admin Template 5.7.1</span>
          </footer>
        </CContainer>
      </main>
    </div>
  )
}

export default WeatherDashboard
