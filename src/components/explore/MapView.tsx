import L from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { figurePinHtml, workPinHtml } from '../../lib/icons.tsx'
import type { InfluenceMarker } from '../../lib/influence.ts'
import { offsetCoincidentPoints } from '../../lib/timeline.ts'

export interface FigurePin {
  id: string
  name: string
  lat: number
  lng: number
  color: string
  icon: string
  selected: boolean
}

interface Point {
  lat: number
  lng: number
}

const workIcon = L.divIcon({
  className: 'arda-work',
  html: workPinHtml(),
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})

function pinIcon(pin: FigurePin): L.DivIcon {
  const size = pin.selected ? 40 : 32
  return L.divIcon({
    className: 'arda-pin',
    html: figurePinHtml(pin.icon, pin.color, pin.selected),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function separateWork(figure: Point | null, work: Point): Point {
  if (!figure) return work
  const dLat = work.lat - figure.lat
  const dLng = work.lng - figure.lng
  if (dLat * dLat + dLng * dLng > 0.0004) return work
  return { lat: work.lat + 0.028, lng: work.lng + 0.028 }
}

function MapCamera({
  figure,
  work,
  token,
  drawerOpen,
  active,
}: {
  figure: Point | null
  work: Point | null
  token: number
  drawerOpen: boolean
  active: boolean
}) {
  const map = useMap()
  const figureRef = useRef(figure)
  const workRef = useRef(work)
  const drawerRef = useRef(drawerOpen)
  figureRef.current = figure
  workRef.current = work
  drawerRef.current = drawerOpen

  useEffect(() => {
    if (!active) return
    const id = window.setTimeout(() => map.invalidateSize(), 80)
    return () => window.clearTimeout(id)
  }, [active, drawerOpen, map])

  useEffect(() => {
    if (token === 0) return
    const id = window.setTimeout(() => {
      map.invalidateSize()
      const figurePoint = figureRef.current
      const workPoint = workRef.current
      const mobileSheet = window.innerWidth < 768 && drawerRef.current
      const padBottom = mobileSheet ? Math.round(window.innerHeight * 0.55) : 36
      if (figurePoint && workPoint) {
        const distance = map.distance([figurePoint.lat, figurePoint.lng], [workPoint.lat, workPoint.lng])
        if (distance < 8000) {
          map.flyTo(
            [(figurePoint.lat + workPoint.lat) / 2, (figurePoint.lng + workPoint.lng) / 2],
            8,
            { duration: 0.85 },
          )
        } else {
          map.flyToBounds(L.latLngBounds([figurePoint, workPoint]), {
            paddingTopLeft: [36, 36],
            paddingBottomRight: [36, padBottom],
            maxZoom: 7,
            duration: 0.85,
          })
        }
        return
      }
      const target = figurePoint ?? workPoint
      if (target) map.flyTo([target.lat, target.lng], 6, { duration: 0.8 })
    }, 90)
    return () => window.clearTimeout(id)
  }, [token, map])

  return null
}

export function MapView({
  pins,
  circles,
  focusId,
  work,
  drawerOpen,
  flyToken,
  active,
  onSelect,
  onSelectCircle,
  onHover,
  onLinkHover,
}: {
  pins: FigurePin[]
  circles: InfluenceMarker[]
  focusId: string | null
  work: Point | null
  drawerOpen: boolean
  flyToken: number
  active: boolean
  onSelect: (id: string) => void
  onSelectCircle: (id: string) => void
  onHover: (id: string | null) => void
  onLinkHover: () => void
}) {
  const placed = useMemo(() => {
    const shifted = offsetCoincidentPoints(pins.map((pin) => ({ id: pin.id, lat: pin.lat, lng: pin.lng })))
    const byId = new Map(shifted.map((point) => [point.id, point]))
    return pins.map((pin) => {
      const point = byId.get(pin.id)
      return point ? { ...pin, lat: point.lat, lng: point.lng } : pin
    })
  }, [pins])

  const selected = placed.find((pin) => pin.selected) ?? null
  const selectedPoint = selected ? { lat: selected.lat, lng: selected.lng } : null
  const workPoint = work ? separateWork(selectedPoint, work) : null
  const focus = placed.find((pin) => pin.id === focusId) ?? null
  const linked = new Map(circles.map((circle) => [circle.id, circle]))
  const showLinks = focus != null && circles.length > 0

  return (
    <MapContainer center={[50, 10]} zoom={4} maxZoom={16} className="h-full w-full" scrollWheelZoom>
      <TileLayer
        attribution='Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />
      {showLinks &&
        circles.map((circle) => {
          if (!focus) return null
          const pin = placed.find((item) => item.id === circle.id)
          const end = pin ?? circle
          const mentor = circle.role === 'inspiredBy'
          return (
            <Polyline
              key={`link-${circle.role}-${circle.id}`}
              positions={[
                [focus.lat, focus.lng],
                [end.lat, end.lng],
              ]}
              pathOptions={{
                color: mentor ? '#0f766e' : '#78716c',
                weight: mentor ? 2.5 : 1.75,
                opacity: 0.9,
              }}
              eventHandlers={{
                click: () => onSelectCircle(circle.id),
                mouseover: () => onLinkHover(),
              }}
            >
              <Tooltip>{mentor ? `${circle.name} inspired this person` : `This person inspired ${circle.name}`}</Tooltip>
            </Polyline>
          )
        })}
      {placed.map((pin) => {
        const related = showLinks && (pin.id === focus.id || linked.has(pin.id))
        const faded = showLinks && !related
        return (
          <Marker
            key={pin.id}
            position={[pin.lat, pin.lng]}
            icon={pinIcon(pin)}
            title={pin.name}
            opacity={faded ? 0.18 : 1}
            zIndexOffset={pin.selected ? 800 : related ? 500 : 0}
            eventHandlers={{
              click: () => onSelect(pin.id),
              mouseover: () => onHover(pin.id),
              mouseout: () => onHover(null),
            }}
          />
        )
      })}
      {showLinks &&
        circles
          .filter((circle) => !placed.some((pin) => pin.id === circle.id))
          .map((circle) => (
            <CircleMarker
              key={`node-${circle.role}-${circle.id}`}
              center={[circle.lat, circle.lng]}
              radius={7}
              pathOptions={{
                color: '#fffaf3',
                weight: 2,
                fillColor: circle.role === 'inspiredBy' ? '#0f766e' : '#78716c',
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => onSelectCircle(circle.id),
                mouseover: () => onLinkHover(),
              }}
            >
              <Tooltip>{circle.name}</Tooltip>
            </CircleMarker>
          ))}
      {workPoint && (
        <Marker position={[workPoint.lat, workPoint.lng]} icon={workIcon} interactive={false} zIndexOffset={900} />
      )}
      {selectedPoint && workPoint && (
        <Polyline
          positions={[
            [selectedPoint.lat, selectedPoint.lng],
            [workPoint.lat, workPoint.lng],
          ]}
          pathOptions={{ color: '#0f766e', weight: 2, opacity: 0.8, dashArray: '7 10' }}
        />
      )}
      <MapCamera
        figure={selectedPoint}
        work={workPoint}
        token={flyToken}
        drawerOpen={drawerOpen}
        active={active}
      />
    </MapContainer>
  )
}
