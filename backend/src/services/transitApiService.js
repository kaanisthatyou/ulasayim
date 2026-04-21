// Node 18+ native fetch kullanılıyor — node-fetch bağımlılığı kaldırıldı

// === IZMIR ESHOT (REST API) ===
const IZMIR_BASE_URL = 'https://acikveri.bizizmir.com/en/api/3/action/datastore_search';
const IZMIR_RESOURCES = {
  announcements: 'aeafda53-3db8-46fa-abe3-47b773fc8b90',
  lines:         'bd6c84f8-49ba-4cf4-81f8-81a0fbb5caa3',
  stops:         '0c791266-a2e4-4f14-82b8-9a9b102fbf94',
  departures:    'c6fa6046-f755-47d7-b69e-db6bb06a8b5a'
};

export async function getIzmirData(resourceKey, limit = 100, filters = {}) {
  const resourceId = IZMIR_RESOURCES[resourceKey];
  if (!resourceId) throw new Error(`Invalid Izmir resource: ${resourceKey}`);

  let url = `${IZMIR_BASE_URL}?resource_id=${resourceId}&limit=${limit}`;
  if (Object.keys(filters).length > 0) {
    url += `&filters=${encodeURIComponent(JSON.stringify(filters))}`;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Izmir API Error: ${res.status}`);
    const data = await res.json();
    return data.result?.records || [];
  } catch (error) {
    console.error('getIzmirData failed:', error);
    return [];
  }
}

// === ISTANBUL IETT (ASMX Web Services) ===
const IETT_URLS = {
  liveLocations: 'https://api.ibb.gov.tr/iett/FiloDurum/SeferGerceklesme.asmx/GetFiloAracKonum_json',
  stops:         'https://api.ibb.gov.tr/iett/UlasimAnaVeri/HatDurakGuzergah.asmx/GetDurak_json',
  lines:         'https://api.ibb.gov.tr/iett/UlasimAnaVeri/HatDurakGuzergah.asmx/GetHat_json',
  departures:    'https://api.ibb.gov.tr/iett/UlasimAnaVeri/PlanlananSeferSaati.asmx/GetPlanlananSeferSaati_json'
};

async function fetchIettJson(url, bodyParams = {}) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(bodyParams)
    });

    if (!res.ok) throw new Error(`IETT API Error: ${res.status}`);

    const text = await res.text();
    try {
      const parsed = JSON.parse(text);
      // ASP.NET ASMX servisleri genellikle {"d": "stringified_json"} wrapper kullanır
      if (parsed.d) return JSON.parse(parsed.d);
      return parsed;
    } catch {
      // XML veya ham metin dönerse olduğu gibi ilet
      return text;
    }
  } catch (error) {
    console.error('fetchIettJson failed for', url, error);
    return null;
  }
}

export async function getIettLiveLocations() {
  return await fetchIettJson(IETT_URLS.liveLocations);
}

export async function getIettLines(HatKodu = '') {
  return await fetchIettJson(IETT_URLS.lines, { HatKodu });
}

export async function getIettStops(HatKodu = '') {
  return await fetchIettJson(IETT_URLS.stops, { HatKodu });
}

// IETT_URLS'de tanımlıydı ama export edilmemişti — eklendi
export async function getIettDepartures(HatKodu = '') {
  return await fetchIettJson(IETT_URLS.departures, { HatKodu });
}
