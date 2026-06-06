const form = document.getElementById('route-form');
const originInput = document.getElementById('origin');
const destinationInput = document.getElementById('destination');
const resultSection = document.getElementById('result');
const status = document.getElementById('status');
const distanceEl = document.getElementById('distance');
const locationInfo = document.getElementById('location-info');
const mapLink = document.getElementById('map-link');

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';

async function geocode(query) {
  const url = new URL(NOMINATIM_BASE);
  url.searchParams.set('format', 'json');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '1');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'ko');

  const response = await fetch(url.toString(), {
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('위치 조회 중 오류가 발생했습니다.');
  }

  const results = await response.json();
  if (!results.length) {
    return null;
  }
  return results[0];
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371.0088; // 지구 평균 반경 (km)
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function buildMapUrl(origin, destination) {
  const from = `${origin.lat},${origin.lon}`;
  const to = `${destination.lat},${destination.lon}`;
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from};${to}`;
}

function displayResult(origin, destination, totalKm) {
  status.textContent = `출발지: ${origin.display_name}`;
  distanceEl.textContent = `총 거리: ${totalKm.toFixed(2)} km`;
  locationInfo.innerHTML = `
    <strong>출발 위치</strong>: ${origin.display_name}<br />
    <strong>도착 위치</strong>: ${destination.display_name}
  `;
  mapLink.href = buildMapUrl(origin, destination);
  mapLink.textContent = '지도에서 보기';
  resultSection.classList.remove('hidden');
}

function showError(message) {
  status.textContent = message;
  distanceEl.textContent = '';
  locationInfo.textContent = '';
  mapLink.href = '#';
  resultSection.classList.remove('hidden');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  resultSection.classList.add('hidden');
  status.textContent = '위치를 조회하는 중입니다...';
  distanceEl.textContent = '';
  locationInfo.textContent = '';
  mapLink.href = '#';
  resultSection.classList.remove('hidden');

  const originQuery = originInput.value.trim();
  const destinationQuery = destinationInput.value.trim();

  if (!originQuery || !destinationQuery) {
    showError('출발지와 도착지를 모두 입력해주세요.');
    return;
  }

  try {
    const [origin, destination] = await Promise.all([
      geocode(originQuery),
      geocode(destinationQuery)
    ]);

    if (!origin || !destination) {
      showError('출발지 또는 도착지를 찾을 수 없습니다. 정확한 지명을 입력해주세요.');
      return;
    }

    const totalKm = haversineDistance(
      Number(origin.lat),
      Number(origin.lon),
      Number(destination.lat),
      Number(destination.lon)
    );

    displayResult(origin, destination, totalKm);
  } catch (error) {
    showError(error.message || '알 수 없는 오류가 발생했습니다.');
  }
});
