import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS } from '../../constants/colors';

function buildMapHtml(initialLat, initialLng) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F7F8F5; }
    .leaflet-control-attribution { font-size: 9px; opacity: 0.7; }
    .crowd-pin {
      width: 22px; height: 22px; border-radius: 50%;
      border: 2.5px solid #FFFFFF; box-shadow: 0 1px 4px rgba(0,0,0,0.28);
      display: flex; align-items: center; justify-content: center;
      box-sizing: border-box;
    }
    .crowd-pin.selected { width: 28px; height: 28px; border-color: #1E231D; border-width: 3px; }
    .crowd-dot { width: 6px; height: 6px; border-radius: 50%; background: #FFFFFF; }
    .user-dot {
      width: 14px; height: 14px; border-radius: 50%;
      background: #2563EB; border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 0 5px rgba(37, 99, 235, 0.22);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map', { zoomControl: false }).setView([${initialLat}, ${initialLng}], 14);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 17,
      maxZoom: 19,
      attribution: '&copy; Esri &copy; OpenStreetMap contributors'
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    let userMarker = null;
    let suppressNextMapClick = false;

    function post(payload) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }

    map.on('click', function () {
      if (suppressNextMapClick) { suppressNextMapClick = false; return; }
      post({ type: 'mapPress' });
    });

    map.on('contextmenu', function (e) {
      post({ type: 'longPress', latitude: e.latlng.lat, longitude: e.latlng.lng });
    });

    map.on('moveend', function () {
      const c = map.getCenter();
      post({ type: 'regionChange', latitude: c.lat, longitude: c.lng });
    });

    window.setMapState = function (places, selectedId, userLoc, showUser) {
      markersLayer.clearLayers();
      (places || []).forEach(function (p) {
        const isSel = p.id === selectedId;
        const size = isSel ? 28 : 22;
        const icon = L.divIcon({
          className: '',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: '<div class="crowd-pin' + (isSel ? ' selected' : '') + '" style="background:' + p.color + ';"><div class="crowd-dot"></div></div>'
        });
        const marker = L.marker([p.latitude, p.longitude], { icon: icon });
        marker.on('click', function () {
          suppressNextMapClick = true;
          post({ type: 'markerPress', id: p.id });
        });
        marker.addTo(markersLayer);
      });

      if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
      if (showUser && userLoc) {
        const uIcon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="user-dot"></div>' });
        userMarker = L.marker([userLoc.latitude, userLoc.longitude], { icon: uIcon, interactive: false }).addTo(map);
      }
    };

    window.centerMap = function (lat, lng, zoom) {
      map.setView([lat, lng], zoom || map.getZoom(), { animate: true });
    };
  </script>
</body>
</html>`;
}

// Interactive OpenStreetMap + Leaflet WebView wrapper (works in Expo Go & standalone APK with zero API keys).
const LeafletMap = forwardRef(function LeafletMap(
  {
    initialRegion,
    places = [],
    selectedPlaceId = null,
    showUserLocation = false,
    userLocation = null,
    onMarkerPress,
    onMapPress,
    onLongPress,
    onRegionChangeComplete,
  },
  ref
) {
  const webViewRef = useRef(null);
  const initialCoordsRef = useRef({
    lat: initialRegion?.latitude ?? 12.9784,
    lng: initialRegion?.longitude ?? 77.6408,
  });
  const [isReady, setIsReady] = useState(false);

  const html = useMemo(
    () => buildMapHtml(initialCoordsRef.current.lat, initialCoordsRef.current.lng),
    []
  );

  useImperativeHandle(ref, () => ({
    animateToRegion: ({ latitude, longitude, latitudeDelta }) => {
      const zoom = latitudeDelta && latitudeDelta <= 0.02 ? 15 : 14;
      webViewRef.current?.injectJavaScript(`window.centerMap(${latitude}, ${longitude}, ${zoom}); true;`);
    },
  }));

  useEffect(() => {
    if (!isReady) return;
    const payload = JSON.stringify(places);
    const sel = JSON.stringify(selectedPlaceId);
    const uLoc = JSON.stringify(userLocation);
    webViewRef.current?.injectJavaScript(
      `window.setMapState(${payload}, ${sel}, ${uLoc}, ${Boolean(showUserLocation)}); true;`
    );
  }, [isReady, places, selectedPlaceId, userLocation, showUserLocation]);

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'markerPress') onMarkerPress?.(msg.id);
      else if (msg.type === 'mapPress') onMapPress?.();
      else if (msg.type === 'longPress') onLongPress?.({ latitude: msg.latitude, longitude: msg.longitude });
      else if (msg.type === 'regionChange') onRegionChangeComplete?.({ latitude: msg.latitude, longitude: msg.longitude });
    } catch {
      // Ignore unexpected messages
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => setIsReady(true)}
        onMessage={handleMessage}
      />
      {!isReady ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="small" color={COLORS.accent} />
        </View>
      ) : null}
    </View>
  );
});

export default LeafletMap;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  webview: { flex: 1, backgroundColor: COLORS.background },
  loaderOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
