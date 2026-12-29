import type { BirthCity } from '../data/natalCities';
import { createCityFinder } from './cityMatch';
import type { HouseSystem, NodeMode, ResolvedInstant, ZodiacSystem } from './natalChartEngine';
import type { ChartNotice } from './natalReading';

declare global {
  interface Window {
    astriTrack?: (eventName: string, params?: Record<string, unknown>) => void;
  }
}

interface Place {
  label: string;
  lat: number;
  lon: number;
  zone: string;
}

type Engine = typeof import('./natalReading');
type NatalView = ReturnType<Engine['buildNatalView']>;

const TOOL_NAME = 'chiron_birth_chart_calculator';
const MAX_CHOICES = 8;

// Which element shows which part of the chart view.
const TEXT_SLOTS: Partial<Record<keyof NatalView['text'], string>> = {
  metaLine: 'natal-meta-line',
  placement: 'natal-chiron-placement',
  systemBadge: 'natal-system-badge',
  notes: 'natal-notes',
  sunVal: 'big3-sun-val',
  sunMeta: 'big3-sun-meta',
  moonVal: 'big3-moon-val',
  moonMeta: 'big3-moon-meta',
  risingVal: 'big3-rising-val',
  risingMeta: 'big3-rising-meta',
  rulerDetail: 'natal-ruler-detail',
  asc: 'natal-asc',
  dsc: 'natal-dsc',
  mc: 'natal-mc',
  ic: 'natal-ic',
  moonPhaseName: 'natal-moon-name',
  moonIllum: 'natal-moon-illum',
  aspectCount: 'natal-aspect-count',
  sunBrief: 'reading-sun-brief',
  moonBrief: 'reading-moon-brief',
  risingBrief: 'reading-rising-brief',
  signTitle: 'chiron-sign-title',
  signWound: 'chiron-sign-wound',
  signShadow: 'chiron-sign-shadow',
  signGift: 'chiron-sign-gift',
  houseTitle: 'chiron-house-title',
  houseWound: 'chiron-house-wound',
  houseShadow: 'chiron-house-shadow',
  houseGift: 'chiron-house-gift',
};

const HTML_SLOTS: Record<keyof NatalView['html'], string> = {
  wheel: 'natal-wheel-wrap',
  moonDisk: 'natal-moon-disk',
  quickList: 'natal-quick-list',
  tableRows: 'natal-table-body',
  aspectGrid: 'natal-aspect-grid-wrap',
  aspectRows: 'natal-aspect-rows',
  balance: 'natal-balance-wrap',
  cusps: 'natal-cusps-list',
};

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function track(eventName: 'tool_interaction' | 'result_share_copy', actionType: string, actionDetail?: string) {
  window.astriTrack?.(eventName, { tool_name: TOOL_NAME, action_type: actionType, action_detail: actionDetail });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Load once, on demand, and allow another try if the network fails. */
function lazy<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () => {
    pending ??= load().catch((error) => {
      pending = null;
      throw error;
    });
    return pending;
  };
}

// The sample chart is already in the HTML, so the ephemeris and the city list
// (about 135 KB compressed together) wait until someone uses the form.
const loadEngine = lazy<Engine>(() => import('./natalReading'));
const loadCities = lazy(async () => {
  const { natalCities } = await import('../data/natalCities');
  byId('natal-cities-list').replaceChildren(
    ...natalCities.map(([name]) => {
      const option = document.createElement('option');
      option.value = name;
      return option;
    })
  );
  return createCityFinder(natalCities);
});

function initChironCalculator() {
  const form = document.getElementById('natal-form') as HTMLFormElement | null;
  if (!form) return;

  const submitButton = byId<HTMLButtonElement>('natal-submit');
  const dateInput = byId<HTMLInputElement>('natal-date');
  const timeInput = byId<HTMLInputElement>('natal-time');
  const unknownToggle = byId<HTMLInputElement>('natal-unknown-time');
  const cityInput = byId<HTMLInputElement>('natal-city');
  const zodiacSelect = byId<HTMLSelectElement>('natal-zodiac');
  const systemSelect = byId<HTMLSelectElement>('natal-system');
  const nodeSelect = byId<HTMLSelectElement>('natal-node-mode');
  const manualToggle = byId<HTMLButtonElement>('natal-manual-toggle');
  const manualFields = byId('natal-manual-fields');
  const latInput = byId<HTMLInputElement>('natal-lat');
  const lonInput = byId<HTMLInputElement>('natal-lon');
  const zoneInput = byId<HTMLInputElement>('natal-tz');
  const errorBox = byId('natal-error');
  const cityHelp = byId('natal-city-help');
  const cityChoices = byId('natal-city-choices');
  const dstRow = byId('natal-dst-row');
  const dstSelect = byId<HTMLSelectElement>('natal-dst-choice');
  const noticeBox = byId('natal-notice');
  const noticeList = byId('natal-notice-list');
  const addTimeButton = byId<HTMLButtonElement>('natal-add-time');
  const copyButton = byId<HTMLButtonElement>('natal-copy-btn');
  const exportStatus = byId('natal-copy-status');
  const copyFallback = byId<HTMLTextAreaElement>('natal-copy-fallback');

  // The page is rendered with a sample chart, so the default field values describe a known place.
  let place: Place | null = {
    label: cityInput.defaultValue,
    lat: Number(latInput.defaultValue),
    lon: Number(lonInput.defaultValue),
    zone: zoneInput.defaultValue,
  };
  let syncedCity: string | null = cityInput.defaultValue;
  let coordinatesByHand = false;
  let timeLeftBlank = false;
  let calculateAfterChoice = false;
  let latestRun = 0;

  let copyText = copyButton.dataset.initialSummary || '';
  let wheelSvg = byId('natal-wheel-wrap').innerHTML;
  let fileName = `astrizodiac-birth-chart-${dateInput.defaultValue}`;

  function setError(message: string, field?: HTMLElement) {
    errorBox.textContent = message && `${message} The chart below has not changed.`;
    errorBox.hidden = !message;
    field?.focus();
  }

  function showCityHelp(message: string, options: BirthCity[] = []) {
    cityHelp.textContent = message;
    cityChoices.hidden = !options.length;
    cityChoices.replaceChildren(
      ...options.slice(0, MAX_CHOICES).map((city) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'natal-action-btn';
        button.textContent = city[0];
        button.addEventListener('click', () => {
          useCity(city);
          cityInput.focus();
          if (calculateAfterChoice) void calculate('calculate_chart');
        });
        return button;
      })
    );
  }

  function useCity([label, lat, lon, zone]: BirthCity) {
    place = { label, lat, lon, zone };
    syncedCity = label;
    coordinatesByHand = false;
    cityInput.value = label;
    latInput.value = String(lat);
    lonInput.value = String(lon);
    zoneInput.value = zone;
    showCityHelp('');
  }

  /** Bring `place` in line with the city field, or tell the visitor what is still missing. */
  async function syncCity() {
    const text = cityInput.value.trim();
    if (text === syncedCity) return;

    let find: Awaited<ReturnType<typeof loadCities>>;
    try {
      find = await loadCities();
    } catch {
      place = null;
      showCityHelp('The city list did not load. Check your connection and try again, or enter coordinates by hand.');
      return;
    }
    if (text !== cityInput.value.trim()) return;

    const match = find(text);
    if (match.city) {
      useCity(match.city);
      return;
    }
    syncedCity = text;
    if (coordinatesByHand) {
      showCityHelp('');
      return;
    }

    // Never keep the previous city's coordinates under a new name.
    place = null;
    for (const input of [latInput, lonInput, zoneInput]) input.value = '';
    if (match.options.length > MAX_CHOICES) {
      showCityHelp(`${match.options.length} cities match “${text}”. Type more letters or choose one:`, match.options);
    } else if (match.options.length > 1) {
      showCityHelp(`${match.options.length} cities match “${text}”. Choose the one you were born in:`, match.options);
    } else if (match.options.length) {
      showCityHelp(`We don’t list “${text}”. Did you mean this city?`, match.options);
    } else if (text) {
      showCityHelp(
        `We don’t list “${text}”. Try the nearest larger city in the same time zone, or enter coordinates by hand.`
      );
    } else {
      showCityHelp('');
    }
  }

  function toggleManualFields(open: boolean) {
    manualFields.hidden = !open;
    manualToggle.setAttribute('aria-expanded', String(open));
    manualToggle.textContent = open ? 'Hide coordinates & node settings' : 'Enter coordinates manually / Node settings';
  }

  function readCoordinates(): Place | null {
    const blank = [latInput, lonInput, zoneInput].find((input) => !input.value.trim());
    if (blank) {
      toggleManualFields(true);
      setError('Enter the latitude, longitude, and time zone.', blank);
      return null;
    }
    return {
      label: cityInput.value.trim() || 'Custom coordinates',
      lat: Number(latInput.value),
      lon: Number(lonInput.value),
      zone: zoneInput.value.trim(),
    };
  }

  function syncTimeFields() {
    const unknown = unknownToggle.checked;
    for (const input of [timeInput, systemSelect]) {
      input.disabled = unknown;
      input.closest('.natal-field')?.classList.toggle('opacity-55', unknown);
    }
    if (unknown) dstRow.hidden = true;
  }

  function enterBirthTime() {
    unknownToggle.checked = false;
    timeLeftBlank = false;
    syncTimeFields();
    timeInput.focus();
  }

  /** When clocks go back, one wall-clock time happens twice. Offer both and keep the visitor's pick. */
  function pickInstant(candidates: ResolvedInstant[]): number {
    const key = candidates.map(({ date }) => date.getTime()).join();
    if (candidates.length < 2) {
      dstRow.hidden = true;
      return 0;
    }
    if (dstSelect.dataset.instants !== key) {
      dstSelect.dataset.instants = key;
      dstSelect.replaceChildren(
        ...candidates.map(
          ({ tzOffsetLabel, dstApplied }, i) =>
            new Option(`${i ? 'Second' : 'First'} time, ${dstApplied ? 'daylight' : 'standard'} time (UTC${tzOffsetLabel})`, String(i))
        )
      );
    }
    dstRow.hidden = false;
    return Math.max(0, dstSelect.selectedIndex);
  }

  function renderNotices(notices: ChartNotice[], unknownTime: boolean) {
    noticeBox.hidden = !notices.length;
    addTimeButton.hidden = !unknownTime;
    noticeList.replaceChildren(
      ...notices.map(({ title, text }) => {
        const item = document.createElement('li');
        const heading = document.createElement('strong');
        heading.textContent = `${title}. `;
        item.append(heading, text);
        return item;
      })
    );
  }

  function render(view: NatalView) {
    for (const [key, id] of Object.entries(TEXT_SLOTS)) byId(id).textContent = view.text[key as keyof NatalView['text']];
    for (const [key, id] of Object.entries(HTML_SLOTS)) byId(id).innerHTML = view.html[key as keyof NatalView['html']];

    byId('natal-notes').hidden = !view.text.notes;
    for (const id of ['natal-th-house', 'natal-angles-card', 'natal-cusps-details']) byId(id).hidden = !view.hasHouses;
    byId('chiron-sign-card').hidden = !view.hasChiron;
    byId('chiron-house-card').hidden = !view.hasChiron || !view.hasHouses;
    byId('chiron-missing').hidden = view.hasChiron;
    renderNotices(view.notices, view.chart.meta.unknownTime);

    wheelSvg = view.html.wheel;
    copyText = view.copyText;
    fileName = `astrizodiac-birth-chart-${view.chart.meta.birthDate}`;
    exportStatus.textContent = '';
    copyFallback.hidden = true;
  }

  async function calculate(action?: 'calculate_chart' | 'change_setting') {
    const run = ++latestRun;
    submitButton.classList.add('is-busy');
    await updateChart(run, action);
    if (run === latestRun) submitButton.classList.remove('is-busy');
  }

  async function updateChart(run: number, action?: string) {
    setError('');
    calculateAfterChoice = false;

    const birthDate = dateInput.value;
    if (!birthDate) {
      setError(dateInput.validity.badInput ? 'Finish the birth date: month, day, and year.' : 'Enter your birth date.', dateInput);
      return;
    }

    // A blank time is never read as noon. The chart switches to "unknown" and says so.
    if (!unknownToggle.checked && !timeInput.value) {
      if (timeInput.validity.badInput) {
        setError('Finish the birth time, or tick “Unknown birth time”.', timeInput);
        return;
      }
      unknownToggle.checked = true;
      timeLeftBlank = true;
      syncTimeFields();
    }
    const unknownTime = unknownToggle.checked;

    await syncCity();
    if (run !== latestRun) return;

    const cityMissing = !coordinatesByHand && !cityInput.value.trim();
    let where = coordinatesByHand ? readCoordinates() : place;
    if (cityMissing && unknownTime) where = { label: 'No birth city', lat: 0, lon: 0, zone: 'UTC' };
    if (!where) {
      if (coordinatesByHand) return;
      calculateAfterChoice = true;
      const firstChoice = cityChoices.querySelector('button');
      if (firstChoice) firstChoice.focus();
      else setError(cityMissing ? 'Enter your birth city, or enter coordinates by hand.' : cityHelp.textContent || 'Choose your birth city.', cityInput);
      return;
    }

    let engine: Engine;
    try {
      engine = await loadEngine();
    } catch {
      if (run === latestRun) setError('The calculator did not load. Check your connection and try again.');
      return;
    }
    if (run !== latestRun) return;

    try {
      const birthTime = unknownTime ? '12:00' : timeInput.value;
      const zodiacSystem = zodiacSelect.value as ZodiacSystem;
      const view = engine.buildNatalView({
        birthDate,
        birthTime,
        unknownTime,
        timeLeftBlank,
        cityMissing,
        locationName: where.label,
        lat: where.lat,
        lon: where.lon,
        timeZone: where.zone,
        dstChoiceIndex: unknownTime ? 0 : pickInstant(engine.resolveBirthInstants(birthDate, birthTime, where.zone)),
        zodiacSystem,
        houseSystem: systemSelect.value as HouseSystem,
        nodeMode: nodeSelect.value as NodeMode,
      });
      render(view);
      if (action) {
        track('tool_interaction', action, `${zodiacSystem} | ${view.chart.meta.houseSystem ?? 'unknown birth time'}`);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'We could not calculate this chart. Check the date, time, and place.');
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void calculate('calculate_chart');
  });
  // Pressing the button must not end the edit in the city field first: the choices that would
  // appear push the button away from under the pointer, and the click would be lost.
  submitButton.addEventListener('mousedown', (event) => event.preventDefault());
  for (const select of [zodiacSelect, systemSelect, nodeSelect]) {
    select.addEventListener('change', () => void calculate('change_setting'));
  }
  dstSelect.addEventListener('change', () => void calculate());

  form.addEventListener('focusin', () => void loadEngine().catch(() => {}), { once: true });
  cityInput.addEventListener('focus', () => void loadCities().catch(() => {}), { once: true });
  cityInput.addEventListener('change', () => void syncCity());
  for (const input of [latInput, lonInput, zoneInput]) {
    input.addEventListener('input', () => {
      coordinatesByHand = true;
      showCityHelp('');
    });
  }

  unknownToggle.addEventListener('change', () => {
    timeLeftBlank = false;
    if (!unknownToggle.checked && !timeInput.value) {
      enterBirthTime();
      return;
    }
    syncTimeFields();
    void calculate();
  });
  addTimeButton.addEventListener('click', enterBirthTime);
  manualToggle.addEventListener('click', () => toggleManualFields(manualFields.hidden));

  // The tabs work without JavaScript; this only reports which one was opened.
  for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="natal-detail-tab"]')) {
    radio.addEventListener('change', () => track('tool_interaction', 'switch_tab', radio.value));
  }

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      exportStatus.textContent = 'Positions, chart details, balance, and aspects copied.';
      copyFallback.hidden = true;
    } catch {
      copyFallback.value = copyText;
      copyFallback.hidden = false;
      copyFallback.select();
      exportStatus.textContent = 'Your browser blocked copying. Copy the selected text below.';
    }
    track('result_share_copy', 'copy_positions');
  });

  const wheelBlob = () => new Blob([wheelSvg], { type: 'image/svg+xml;charset=utf-8' });

  byId('natal-download-svg').addEventListener('click', () => {
    downloadBlob(wheelBlob(), `${fileName}.svg`);
    track('result_share_copy', 'download_svg');
  });

  byId('natal-download-png').addEventListener('click', () => {
    const url = URL.createObjectURL(wheelBlob());
    const pngName = `${fileName}.png`;
    const fail = () => {
      exportStatus.textContent = 'The PNG could not be created. Download the SVG instead.';
    };
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1520;
      canvas.height = 1612;
      const context = canvas.getContext('2d');
      if (context) {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((png) => (png ? downloadBlob(png, pngName) : fail()), 'image/png');
      } else {
        fail();
      }
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      fail();
    };
    image.src = url;
    track('result_share_copy', 'download_png');
  });

  syncTimeFields();
}

initChironCalculator();
