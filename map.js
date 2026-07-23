// map.js – fetches GeoJSON from /api/map-data and renders an interactive Leaflet geospatial map
document.addEventListener('DOMContentLoaded', () => {
    const mapElement = document.getElementById('map');
    if (!mapElement) return;

    // Center map on Gurgaon (Golf Course Road / Cyber City corridor)
    const map = L.map('map', {
        zoomControl: true,
        scrollWheelZoom: false
    }).setView([28.4450, 77.0750], 12);

    // Dark cartographic tiles matching dark glassmorphism theme
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    // Color rating function based on average sector price
    function getSectorColor(priceCr) {
        if (priceCr > 10.0) return '#ec4899'; // Pink/Purple (Ultra Luxury)
        if (priceCr > 6.0) return '#f59e0b';  // Amber/Orange (Luxury)
        if (priceCr > 3.0) return '#3b82f6';  // Blue (Premium)
        if (priceCr > 1.8) return '#10b981';  // Green (Mid-Premium)
        return '#06b6d4';                    // Cyan (Emerging Hub)
    }

    // Load GeoJSON sector boundaries
    fetch('/api/map-data')
        .then(res => {
            if (!res.ok) throw new Error('GeoJSON load failed');
            return res.json();
        })
        .then(geojson => {
            L.geoJSON(geojson, {
                style: feature => {
                    const priceCr = feature.properties.avg_price_cr || 2.0;
                    return {
                        color: getSectorColor(priceCr),
                        weight: 2,
                        opacity: 0.85,
                        fillColor: getSectorColor(priceCr),
                        fillOpacity: 0.35
                    };
                },
                onEachFeature: (feature, layer) => {
                    const p = feature.properties;
                    const popupHtml = `
                        <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px;">
                            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #a855f7; letter-spacing: 0.5px;">${p.tier || 'Sector Zone'}</div>
                            <h4 style="margin: 4px 0 8px 0; font-size: 14px; font-weight: 700; color: #f8fafc;">${p.name}</h4>
                            <div style="font-size: 12px; color: #94a3b8; display: flex; flex-direction: column; gap: 4px;">
                                <div>Avg Valuation: <strong style="color: #10b981;">₹${p.avg_price_cr} Cr</strong></div>
                                <div>Avg Rate: <strong style="color: #f8fafc;">₹${p.avg_rate?.toLocaleString('en-IN')} / Sq Ft</strong></div>
                                <div>Active Inventory: <strong style="color: #60a5fa;">${p.property_count} Properties</strong></div>
                            </div>
                        </div>
                    `;
                    layer.bindPopup(popupHtml);

                    layer.on({
                        mouseover: (e) => {
                            const l = e.target;
                            l.setStyle({ fillOpacity: 0.6, weight: 3 });
                        },
                        mouseout: (e) => {
                            const l = e.target;
                            l.setStyle({ fillOpacity: 0.35, weight: 2 });
                        },
                        click: (e) => {
                            const sectorName = p.name;
                            // Search filter dispatch event
                            const searchBox = document.getElementById('search-input');
                            if (searchBox) {
                                searchBox.value = p.id.replace('_', ' ');
                                searchBox.dispatchEvent(new Event('input'));
                            }
                        }
                    });
                }
            }).addTo(map);
        })
        .catch(err => {
            console.error('Failed to load map data:', err);
        });
});
