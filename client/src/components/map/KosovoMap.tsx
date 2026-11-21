import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import { useNavigate } from 'react-router-dom';
import { formatPrice } from '@/lib/utils';
import { IVehicle } from '@/types';
import { vehicleService } from '@/services/vehicleService';

// Fix Leaflet default icon paths when bundled.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const priceIcon = (price: number) =>
  L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:#0F172A;color:#fff;border-radius:999px;padding:4px 10px;font:700 12px 'Plus Jakarta Sans',sans-serif;box-shadow:0 4px 12px rgba(15,23,42,.25);border:2px solid #fff;white-space:nowrap;transform:translate(-50%,-50%);display:inline-block">${formatPrice(price)}</div>`,
    iconSize: [0, 0],
  });

interface KosovoMapProps {
  vehicles?: IVehicle[];
  height?: string;
  /** Search query carried to the vehicle page (e.g. selected dates). */
  linkSearch?: string;
}

function MarkerCluster({ vehicles, onNavigate }: { vehicles: IVehicle[]; onNavigate: (id: string) => void }) {
  const map = useMap();
  const navigateRef = useRef(onNavigate);
  navigateRef.current = onNavigate;

  useEffect(() => {
    const group = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 50,
      iconCreateFunction: (cluster) =>
        L.divIcon({
          html: `<div style="background:#2563EB;color:#fff;border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.2)">${cluster.getChildCount()}</div>`,
          className: 'custom-marker-cluster',
          iconSize: L.point(40, 40),
        }),
    });

    const withCoords = vehicles.filter((v) => Number.isFinite(v.coordinates?.lat) && Number.isFinite(v.coordinates?.lng));

    withCoords.forEach((vehicle) => {
      const marker = L.marker([vehicle.coordinates.lat, vehicle.coordinates.lng], { icon: priceIcon(vehicle.dailyPrice) });

      // Built with DOM APIs (textContent), never innerHTML, so user-entered titles cannot inject HTML.
      const popup = document.createElement('div');
      popup.className = 'vehicle-marker';
      popup.style.cursor = 'pointer';
      popup.style.display = 'flex';
      popup.style.gap = '10px';
      if (vehicle.images?.[0]) {
        const img = document.createElement('img');
        img.src = vehicle.images[0];
        img.alt = '';
        img.style.cssText = 'width:84px;height:64px;border-radius:10px;object-fit:cover;flex-shrink:0';
        popup.appendChild(img);
      }
      const info = document.createElement('div');
      info.style.minWidth = '0';
      const title = document.createElement('div');
      title.textContent = vehicle.title;
      title.style.cssText = 'font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px';
      const loc = document.createElement('div');
      loc.textContent = vehicle.location;
      loc.style.cssText = 'font-size:11px;color:#64748B;margin-top:2px';
      const price = document.createElement('div');
      price.textContent = `${formatPrice(vehicle.dailyPrice)} / ditë`;
      price.style.cssText = 'font-weight:800;font-size:13px;color:#2563EB;margin-top:6px';
      info.append(title, loc, price);
      popup.appendChild(info);
      popup.addEventListener('click', () => navigateRef.current(vehicle._id));

      marker.bindPopup(popup, { maxWidth: 280 });
      group.addLayer(marker);
    });

    map.addLayer(group);
    if (withCoords.length > 1) {
      map.fitBounds(group.getBounds(), { padding: [40, 40], maxZoom: 12 });
    }

    return () => {
      map.removeLayer(group);
    };
  }, [map, vehicles]);

  return null;
}

export default function KosovoMap({ vehicles: propVehicles, height = '500px', linkSearch = '' }: KosovoMapProps) {
  const [loaded, setLoaded] = useState<IVehicle[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (propVehicles) return;
    let alive = true;
    vehicleService
      .getAll({ limit: 100 })
      .then(({ data }) => alive && setLoaded(data.vehicles || []))
      .catch(() => {});
    return () => { alive = false; };
  }, [propVehicles]);

  const vehicles = propVehicles || loaded;

  return (
    <div style={{ height, width: '100%' }} className="rounded-2xl overflow-hidden isolate">
      <MapContainer center={[42.6026, 20.9029]} zoom={8} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MarkerCluster vehicles={vehicles} onNavigate={(id) => navigate(`/vehicles/${id}${linkSearch}`)} />
      </MapContainer>
    </div>
  );
}
