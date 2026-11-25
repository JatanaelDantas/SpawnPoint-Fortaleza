import L from 'leaflet';
import './SpawnPin.css';

export const createSpawnPin = (color, svgPathD) => {
  return L.divIcon({
    className: 'custom-leaflet-icon',
    html: `
      <div class="spawn-pin" style="border-color: ${color};">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2">
            ${svgPathD}
        </svg>
      </div>
      <div class="spawn-pin-pointer" style="border-top-color: ${color};"></div>
    `,
    iconSize: [40, 50],
    iconAnchor: [20, 50],
    popupAnchor: [0, -50]
  });
};

// Dicionário de Ícones Úteis
export const PIN_ICONS = {
  GAMES: '<rect x="2" y="6" width="20" height="12" rx="2" ry="2"></rect><path d="M6 12h4m-2-2v4m8-2h.01M16 10h.01"></path>',
  STORE: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline>',
  FOOD: '<path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3"/>',
  EVENT: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>'
};
