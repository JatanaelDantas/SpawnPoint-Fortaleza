import { useEffect } from 'react';
import { useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

export function MapClickHandler({ aoClicarFora }) {
  useMapEvents({
    click() {
      aoClicarFora();
    },
  });
  return null;
}

export function MapController({ centro, rotaCoordenadas }) {
  const map = useMap();

  useEffect(() => {
    if (centro) {
      map.flyTo(centro, 15, { duration: 0.8 });
    }
  }, [centro, map]);

  useEffect(() => {
    if (rotaCoordenadas && rotaCoordenadas.length > 1) {
      map.fitBounds(rotaCoordenadas, { padding: [60, 60] });
    }
  }, [rotaCoordenadas, map]);

  return null;
}

export const iconeUsuario = L.divIcon({
  className: 'custom-leaflet-icon',
  html: '<div class="user-location-pin"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});