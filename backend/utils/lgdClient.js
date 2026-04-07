const DATA_GOV_API_KEY =
  process.env.DATA_GOV_API_KEY || '579b464db66ec23bdd000001cdc3b564546246a772a26393094f5645';

const DATA_GOV_BASE = 'https://api.data.gov.in/resource';

const LGD_RESOURCES = {
  states: 'a71e60f0-a21d-43de-a6c5-fa5d21600cdb',
  districts: '37231365-78ba-44d5-ac22-3deec40b9197',
  subdistricts: '6be51a29-876a-403a-a6da-42fde795e751',
  villages: 'c967fe8f-69c4-42df-8afc-8a2c98057437',
  localBodies: '1a6c26ed-d67c-40ea-aa20-d38d35f341a5'
};

function cleanText(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!text || text.toUpperCase() === 'NA') return null;
  return text;
}

function toInt(value) {
  const text = cleanText(value);
  if (!text) return null;
  const parsed = Number.parseInt(text, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildUrl(resourceId, { offset = 0, limit = 5000, filters = {} } = {}) {
  const url = new URL(`${DATA_GOV_BASE}/${resourceId}`);
  url.searchParams.set('api-key', DATA_GOV_API_KEY);
  url.searchParams.set('format', 'json');
  url.searchParams.set('offset', String(offset));
  url.searchParams.set('limit', String(limit));

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      url.searchParams.set(`filters[${key}]`, String(value));
    }
  });

  return url;
}

async function fetchResource(resourceName, options = {}) {
  const resourceId = LGD_RESOURCES[resourceName];
  if (!resourceId) throw new Error(`Unknown LGD resource: ${resourceName}`);

  const response = await fetch(buildUrl(resourceId, options));
  if (!response.ok) {
    throw new Error(`LGD ${resourceName} request failed with status ${response.status}`);
  }

  const data = await response.json();
  if (data.status && data.status !== 'ok') {
    throw new Error(data.message || `LGD ${resourceName} request failed`);
  }
  return data;
}

async function fetchAllRecords(resourceName, { filters = {}, pageSize = 5000 } = {}) {
  let offset = 0;
  let total = null;
  const records = [];

  while (total === null || records.length < total) {
    const data = await fetchResource(resourceName, { offset, limit: pageSize, filters });
    const batch = Array.isArray(data.records) ? data.records : [];
    total = Number(data.total || batch.length || records.length);
    records.push(...batch);

    if (batch.length === 0) break;
    offset += batch.length;
  }

  return records;
}

function isUrbanLocalBody(record) {
  const type = cleanText(record.localBodyTypeName) || '';
  return /municipal|municipality|corporation|nagar|town|cantonment|notified area|city/i.test(type);
}

module.exports = {
  LGD_RESOURCES,
  fetchAllRecords,
  cleanText,
  toInt,
  isUrbanLocalBody
};
