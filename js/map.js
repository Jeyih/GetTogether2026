(function () {
  var C = window.APP_CONFIG;
  var map, markers = {}, userMarker, routeLine, current = C.events[0];

  document.getElementById('churchName').textContent = C.churchName;

  function hasLocation(ev) {
    return Number.isFinite(ev.lat) && Number.isFinite(ev.lng);
  }

  function tiles() {
    var key = C.mapTilerKey;
    if (key && key.indexOf('YOUR') !== 0) {
      return L.tileLayer('https://api.maptiler.com/maps/hybrid/{z}/{x}/{y}.jpg?key=' + key, {
        minZoom: 1,
        maxZoom: 20,
        crossOrigin: true,
        attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      });
    }
    return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
  }

  function pin() {
    return L.divIcon({
      className: 'pin',
      html: '<svg viewBox="0 0 36 46" width="36" height="46"><path d="M18 1C9 1 2 8 2 17c0 12 16 28 16 28s16-16 16-28C34 8 27 1 18 1z" fill="#9f4036" stroke="#b58a4a" stroke-width="2.5"/><circle cx="18" cy="17" r="6" fill="#b58a4a"/></svg>',
      iconSize: [36, 46],
      iconAnchor: [18, 44],
      popupAnchor: [0, -40]
    });
  }

  function seg() {
    var box = document.getElementById('mapSeg');
    if (C.events.length < 2) {
      box.classList.add('hide');
      return;
    }
    C.events.forEach(function (ev) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = ev.month;
      b.dataset.id = ev.id;
      b.addEventListener('click', function () { select(ev.id); });
      box.appendChild(b);
    });
  }

  function select(id) {
    current = C.events.filter(function (e) { return e.id === id; })[0] || C.events[0];
    document.querySelectorAll('#mapSeg button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.id === current.id ? 'true' : 'false');
    });
    document.getElementById('mapTitle').textContent = current.mapTitle || 'Lokasyon ng Pagtitipon';
    document.getElementById('mapAddr').textContent = current.mapAddress
      ? current.mapAddress
      : (current.address ? current.venue + ', ' + current.address : current.venue);
    var mapElement = document.getElementById('map');
    var unavailable = document.getElementById('mapUnavailable');
    var locateButton = document.getElementById('locate');
    mapElement.classList.toggle('hide', !hasLocation(current));
    unavailable.classList.toggle('hide', hasLocation(current));
    locateButton.disabled = !hasLocation(current);
    document.getElementById('mapErr').textContent = '';
    if (map && hasLocation(current)) {
      if (routeLine) {
        map.removeLayer(routeLine);
        routeLine = null;
      }
      map.flyTo([current.lat, current.lng], 16, { duration: 1.2 });
    }
  }

  function init() {
    if (map || !hasLocation(current)) return;
    map = L.map('map', { scrollWheelZoom: false }).setView([current.lat, current.lng], 16);
    tiles().addTo(map);
    C.events.forEach(function (ev) {
      if (!hasLocation(ev)) return;
      markers[ev.id] = L.marker([ev.lat, ev.lng], { icon: pin(), title: ev.title })
        .addTo(map);
      markers[ev.id].on('click', function () { select(ev.id); });
    });
  }

  function refresh() {
    if (!hasLocation(current)) return;
    init();
    setTimeout(function () { map.invalidateSize(); map.setView([current.lat, current.lng], map.getZoom()); }, 420);
  }

  function locate() {
    var err = document.getElementById('mapErr');
    var locateButton = document.getElementById('locate');
    err.textContent = '';
    if (!hasLocation(current)) { err.textContent = 'Hindi pa naidaragdag ang lokasyon ng pagtitipon.'; return; }
    if (!navigator.geolocation) { err.textContent = 'Hindi suportado ng device na ito ang location.'; return; }
    locateButton.disabled = true;
    err.textContent = 'Hinahanap ang iyong lokasyon...';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var ll = [pos.coords.latitude, pos.coords.longitude];
      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#1d6fe0', fillOpacity: 1 }).addTo(map);
      if (routeLine) {
        map.removeLayer(routeLine);
        routeLine = null;
      }
      var bounds = L.latLngBounds([ll, [current.lat, current.lng]]);
      map.fitBounds(bounds, { padding: [40, 40] });
      err.textContent = 'Nakuha ang lokasyon; kinukuha ang ruta...';

      var url = 'https://router.project-osrm.org/route/v1/driving/' +
        pos.coords.longitude + ',' + pos.coords.latitude + ';' +
        current.lng + ',' + current.lat +
        '?overview=full&geometries=geojson';
      fetch(url).then(function (response) {
        if (!response.ok) {
          err.textContent = 'Hindi makuha ang ruta (HTTP ' + response.status + '). Ipinapakita pa rin ang iyong lokasyon.';
          return null;
        }
        return response.json().then(function (data) {
          return data;
        }, function () {
          err.textContent = 'Hindi mabasa ang datos ng ruta. Ipinapakita pa rin ang iyong lokasyon.';
          return null;
        });
      }, function () {
        err.textContent = 'Hindi makakonekta sa serbisyo ng ruta. Ipinapakita pa rin ang iyong lokasyon at ang lugar.';
        return null;
      }).then(function (data) {
        if (!data) return;
        if (data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes.length) {
          err.textContent = 'Walang makuhang ruta papunta sa lugar. Ipinapakita pa rin ang iyong lokasyon.';
          return;
        }
        var route = data.routes[0];
        if (!route.geometry || !Array.isArray(route.geometry.coordinates)) {
          err.textContent = 'Hindi kumpleto ang datos ng ruta. Ipinapakita pa rin ang iyong lokasyon.';
          return;
        }
        if (route.geometry.coordinates.some(function (coordinate) {
          return !Array.isArray(coordinate) || coordinate.length < 2;
        })) {
          err.textContent = 'Hindi kumpleto ang datos ng ruta. Ipinapakita pa rin ang iyong lokasyon.';
          return;
        }
        var coordinates = route.geometry.coordinates.map(function (coordinate) {
          return [coordinate[1], coordinate[0]];
        });
        if (coordinates.length < 2 || coordinates.some(function (coordinate) {
          return !Number.isFinite(coordinate[0]) || !Number.isFinite(coordinate[1]);
        }) || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
          err.textContent = 'Hindi kumpleto ang datos ng ruta. Ipinapakita pa rin ang iyong lokasyon.';
          return;
        }
        routeLine = L.polyline(coordinates, { color: '#9f4036', weight: 4 }).addTo(map);
        map.fitBounds(routeLine.getBounds(), { padding: [24, 24] });
        err.textContent = (route.distance / 1000).toFixed(1) +
          ' km ang biyahe; humigit-kumulang ' + Math.round(route.duration / 60) + ' minuto.';
      }).then(function () {
        locateButton.disabled = !hasLocation(current);
      });
    }, function (error) {
      if (error.code === error.PERMISSION_DENIED) {
        err.textContent = 'Hindi pinayagan ang lokasyon. Payagan ang location access sa browser para makita ang ruta.';
      } else if (error.code === error.TIMEOUT) {
        err.textContent = 'Nag-timeout ang pagkuha ng lokasyon. Subukan muli.';
      } else {
        err.textContent = 'Hindi makuha ang iyong lokasyon. Tingnan ang location settings at subukan muli.';
      }
      locateButton.disabled = !hasLocation(current);
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  seg();
  select(C.events[0].id);
  document.getElementById('locate').addEventListener('click', locate);
  refresh();
})();
