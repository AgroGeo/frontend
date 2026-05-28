import { expect, test } from '@playwright/test';

const mockWeather = {
  current: {
    temperature: 32.4,
    humidity: 52,
    precipitation: 0,
    wind_speed: 11.8,
    soil_moisture: 21.2,
    ndvi: 0.55,
    description: 'Clear',
  },
  historical: {
    avg_temperature_30d: 30.4,
    total_precipitation_30d: 0,
    avg_ndvi_30d: 0.55,
  },
  forecast: [
    { day: 'Wed', date: '2026-05-27', temp_high: 32, temp_low: 24, precipitation: 0, humidity: 52, wind_speed: 10 },
    { day: 'Thu', date: '2026-05-28', temp_high: 33, temp_low: 25, precipitation: 1, humidity: 53, wind_speed: 11 },
  ],
  seasonal_forecast: [{ month: 'Jun', avg_high: 40, avg_low: 28, precipitation: 2 }],
  recommendations: [{ crop: 'Date Palm', suitability: 'High', reason: 'Arid tolerant', tips: ['Irrigate deeply'] }],
  alerts: [{ type: 'heat', severity: 'Moderate', message: 'Monitor heat stress.' }],
  activities: [{ activity: 'Irrigation', status: 'Recommended', description: 'Early morning window' }],
  data_source: 'test',
};

async function authenticateAsGuest(page) {
  await page.addInitScript(() => {
    localStorage.setItem('user', JSON.stringify({
      id: null,
      guestId: 'guest-e2e',
      username: 'Guest',
      first_name: 'Guest',
      last_name: 'User',
      type: 'guest',
    }));
    localStorage.setItem('userId', 'guest-e2e');
  });
}

async function mockApi(page) {
  await page.route('**/api/notifications/**', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      return route.fulfill({ json: { notifications: [], unread_count: 0, total_count: 0 } });
    }
    return route.fulfill({ json: { status: 'success', created: 0, notifications: [] } });
  });

  await page.route('**/api/chat/', async (route) => route.fulfill({
    json: { id: 101, title: 'E2E Chat', user_identifier: 'guest-e2e', messages: [] },
  }));

  await page.route('**/api/chat/*/send_message/', async (route) => route.fulfill({
    json: { ai_response: 'Mocked agricultural advisory response.' },
  }));

  await page.route('**/api/weather/**', async (route) => route.fulfill({ json: mockWeather }));

  await page.route('**/api/earth-engine/location-data/**', async (route) => route.fulfill({
    json: {
      temperature: 32.4,
      humidity: 52,
      precipitation: 0,
      ndvi: 0.55,
      evi: 0.3,
      soil_moisture: 21.2,
      solar_radiation: 904,
      wind_speed: 11.8,
    },
  }));

  await page.route('**/api/farms/**', async (route) => {
    const request = route.request();
    const url = request.url();
    if (request.method() === 'GET' && url.includes('/dashboard/')) {
      return route.fulfill({
        json: {
          farm: { id: 1, name: 'Farm - Masdar City', location_name: 'Masdar City', area_hectares: 58.11 },
          weather: { current: mockWeather.current, forecast_3day: mockWeather.forecast },
          crops: [{ id: 1, crop_name: 'Wheat', area_hectares: 12, current_stage: 'vegetative' }],
          today_actions: [],
          alerts: [],
          stats: { total_crops: 1, total_area: 12, avg_health: 'healthy' },
        },
      });
    }
    if (request.method() === 'GET' && url.includes('/activities/')) {
      return route.fulfill({ json: { farm_id: 1, activities: [] } });
    }
    if (request.method() === 'GET') {
      return route.fulfill({
        json: {
          farms: [{ id: 1, name: 'Farm - Masdar City', latitude: 24.427, longitude: 54.618, location_name: 'Masdar City', area_hectares: 58.11, is_primary: true }],
          count: 1,
        },
      });
    }
    return route.fulfill({ json: { status: 'success', farm: { id: 1, name: 'Farm - Masdar City' }, crop: { id: 1, crop_name: 'Wheat' } } });
  });

  await page.route('**/api/predict-yield/', async (route) => route.fulfill({
    json: {
      location_name: 'Masdar City',
      crop_type: 'Wheat',
      estimated_yield_kg_per_ha: 2786.69,
      selected_area_hectares: 58.11,
      total_area_yield_kg: 161953.55,
      confidence_level: 'Medium',
      yield_range: { min: 2380, max: 3190, expected: 2786.69 },
      ai_report: '## Yield Forecast Report\n\nMocked RandomForest report for wheat.\n\nExpected yield: 2786.69 kg/ha.',
      yield_model: { source: 'local_random_forest', algorithm: 'RandomForestRegressor' },
    },
  }));

  await page.route('**/api/agro-assistant/analyze/', async (route) => route.fulfill({
    json: { analysis: 'Mocked VLM crop disease advisory response.' },
  }));
}

test.beforeEach(async ({ page }) => {
  await authenticateAsGuest(page);
  await mockApi(page);
});

test('yield forecasting workflow renders a model-backed report', async ({ page }) => {
  await page.goto('/yield-forecasting');
  await expect(page.getByRole('heading', { name: /Yield Analysis/i })).toBeVisible();
  await page.getByRole('main').locator('select').first().selectOption('Wheat');
  await page.getByRole('button', { name: /Generate Yield Forecast/i }).click();
  await expect(page.getByRole('heading', { name: 'Yield Forecast Report', exact: true })).toBeVisible();
  await expect(page.getByText(/2786/i)).toBeVisible();
});

test('crop advisor workflow accepts an uploaded image and returns VLM advice', async ({ page }) => {
  await page.goto('/crop-advisor');
  await expect(page.getByText(/Crop Advisor AI/i)).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'leaf.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p94AAAAASUVORK5CYII=', 'base64'),
  });
  await page.getByPlaceholder(/Ask me anything/i).fill('What disease is visible?');
  await page.locator('button:has(.fa-paper-plane)').click();
  await expect(page.getByText(/Mocked VLM crop disease advisory response/i)).toBeVisible();
});

test('weather workflow displays current conditions and recommendations', async ({ page }) => {
  await page.goto('/weather-insights');
  await expect(page.getByText(/Current & Historical Conditions/i)).toBeVisible();
  await expect(page.getByText(/32.4°C/i)).toBeVisible();
  await expect(page.getByText(/Date Palm/i)).toBeVisible();
});

test('farm workflow loads dashboard crop state', async ({ page }) => {
  await page.goto('/farm-management');
  await expect(page.getByRole('heading', { level: 1, name: /Farm Management/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Farm - Masdar City' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Wheat' })).toBeVisible();
});
