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
type Report = typeof import('./natalReport');
type NatalView = ReturnType<Engine['buildNatalView']>;
type Action = 'calculate_chart' | 'change_setting' | 'move_time';

export interface NatalToolOptions {
  /** Sent to analytics as `tool_name`. */
  toolName: string;
  /** Path printed at the end of copied results. */
  sharePath: string;
  /** Adds the long written report. Its parts go to the elements marked `data-report`. */
  loadReport?: () => Promise<Report>;
}

const MAX_CHOICES = 8;

// Which element shows which part of the chart view. A page leaves out the elements it does not need.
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

/** Shift a wall-clock date and time. A month step keeps the day, or uses the last day of a shorter month. */
function shiftClock(day: string, time: string, unit: string, amount: number): { day: string; time: string } {
  const clock = new Date(`${day}T${time}:00Z`);
  if (unit === 'months') {
    const dayOfMonth = clock.getUTCDate();
    clock.setUTCDate(1);
    clock.setUTCMonth(clock.getUTCMonth() + amount);
    const lastDay = new Date(Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth() + 1, 0)).getUTCDate();
    clock.setUTCDate(Math.min(dayOfMonth, lastDay));
  } else {
    clock.setTime(clock.getTime() + amount * 60_000);
  }
  const iso = clock.toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** “2 hours 10 minutes later”, or an empty string when nothing moved. */
function describeShift(from: { day: string; time: string }, to: { day: string; time: string }): string {
  const minutes = (Date.parse(`${to.day}T${to.time}:00Z`) - Date.parse(`${from.day}T${from.time}:00Z`)) / 60_000;
  const size = Math.abs(minutes);
  const parts = ([[Math.floor(size / 1440), 'day'], [Math.floor((size % 1440) / 60), 'hour'], [size % 60, 'minute']] as const)
    .filter(([count]) => count)
    .map(([count, unit]) => `${count.toLocaleString('en-US')} ${unit}${count === 1 ? '' : 's'}`);
  return parts.length ? `${parts.join(' ')} ${minutes > 0 ? 'later' : 'earlier'}` : '';
}

export function initNatalTool(options: NatalToolOptions) {
  const form = document.getElementById('natal-form') as HTMLFormElement | null;
  if (!form) return;

  const loadReport = options.loadReport && lazy(options.loadReport);

  function track(eventName: 'tool_interaction' | 'result_share_copy', actionType: string, actionDetail?: string) {
    window.astriTrack?.(eventName, { tool_name: options.toolName, action_type: actionType, action_detail: actionDetail });
  }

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

  // Only on the full birth chart page.
  const rulershipSelect = document.getElementById('natal-rulership') as HTMLSelectElement | null;
  const stepFields = document.getElementById('natal-step') as HTMLFieldSetElement | null;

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
  // The birth time the visitor entered, so moving the time can always be undone.
  let origin = { day: dateInput.defaultValue, time: timeInput.defaultValue };
  let moveTracked = false;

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
    if (stepFields) stepFields.disabled = unknown;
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

  function render(view: NatalView, report?: Report) {
    const show = (id: string, visible: boolean) => {
      const element = document.getElementById(id);
      if (element) element.hidden = !visible;
    };
    for (const [key, id] of Object.entries(TEXT_SLOTS)) {
      const element = document.getElementById(id);
      if (element) element.textContent = view.text[key as keyof NatalView['text']];
    }
    for (const [key, id] of Object.entries(HTML_SLOTS)) {
      const element = document.getElementById(id);
      if (element) element.innerHTML = view.html[key as keyof NatalView['html']];
    }
    if (report) {
      const { text, html } = report.buildNatalReport(view.chart, rulershipSelect?.value as 'modern' | 'traditional' | undefined);
      for (const element of document.querySelectorAll<HTMLElement>('[data-report]')) {
        const key = element.dataset.report!;
        if (key in html) element.innerHTML = html[key as keyof typeof html];
        else element.textContent = text[key as keyof typeof text];
      }
    }

    show('natal-notes', Boolean(view.text.notes));
    for (const id of ['natal-th-house', 'natal-angles-card', 'natal-cusps-details', 'natal-houses-card']) show(id, view.hasHouses);
    show('chiron-sign-card', view.hasChiron);
    show('chiron-house-card', view.hasChiron && view.hasHouses);
    show('chiron-missing', !view.hasChiron);
    renderNotices(view.notices, view.chart.meta.unknownTime);
    renderShift();

    wheelSvg = view.html.wheel;
    copyText = view.copyText;
    fileName = `astrizodiac-birth-chart-${view.chart.meta.birthDate}`;
    exportStatus.textContent = '';
    copyFallback.hidden = true;
  }

  function renderShift() {
    if (!stepFields) return;
    const shift = describeShift(origin, { day: dateInput.value, time: timeInput.value });
    byId('natal-step-status').textContent = shift && !unknownToggle.checked ? `This chart is ${shift} than the birth time.` : '';
    byId('natal-step-reset').hidden = !shift || unknownToggle.checked;
  }

  /** Move the chart one step. Clock times that a daylight saving change skipped are stepped over. */
  async function moveTime(direction: 1 | -1) {
    const [unit, size] = byId<HTMLSelectElement>('natal-step-size').value.split(':');
    let engine: Engine;
    try {
      engine = await loadEngine();
    } catch {
      setError('The calculator did not load. Check your connection and try again.');
      return;
    }
    if (!dateInput.value || !timeInput.value) return;
    const zone = coordinatesByHand ? zoneInput.value : place?.zone ?? 'UTC';
    let next = { day: dateInput.value, time: timeInput.value };
    // 1,441 one-minute steps cross the longest gap there is: the day Samoa skipped in 2011.
    for (let tries = 0; tries < 1441; tries++) {
      next = shiftClock(next.day, next.time, unit, direction * Number(size));
      if (next.day < dateInput.min || next.day > dateInput.max) {
        byId('natal-step-status').textContent = 'Charts cover births from 1800 to 2100, so this is as far as it goes.';
        return;
      }
      try {
        engine.resolveBirthInstants(next.day, next.time, zone);
        break;
      } catch {
        // This clock time never happened. Take another step.
      }
    }
    setClock(next);
    await calculate(moveTracked ? undefined : 'move_time');
    moveTracked = true;
  }

  function setClock({ day, time }: { day: string; time: string }) {
    dateInput.value = day;
    timeInput.value = time;
  }

  async function calculate(action?: Action) {
    const run = ++latestRun;
    submitButton.classList.add('is-busy');
    await updateChart(run, action);
    if (run === latestRun) submitButton.classList.remove('is-busy');
  }

  async function updateChart(run: number, action?: Action) {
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
    let report: Report | undefined;
    try {
      [engine, report] = await Promise.all([loadEngine(), loadReport?.()]);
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
        sharePath: options.sharePath,
      });
      render(view, report);
      if (action) {
        track('tool_interaction', action, `${zodiacSystem} | ${view.chart.meta.houseSystem ?? 'unknown birth time'}`);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'We could not calculate this chart. Check the date, time, and place.');
    }
  }

  const setOrigin = () => {
    origin = { day: dateInput.value, time: timeInput.value };
  };
  for (const input of [dateInput, timeInput]) input.addEventListener('input', setOrigin);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setOrigin();
    void calculate('calculate_chart');
  });
  // Pressing the button must not end the edit in the city field first: the choices that would
  // appear push the button away from under the pointer, and the click would be lost.
  submitButton.addEventListener('mousedown', (event) => event.preventDefault());
  for (const select of [zodiacSelect, systemSelect, nodeSelect]) {
    select.addEventListener('change', () => void calculate('change_setting'));
  }
  dstSelect.addEventListener('change', () => void calculate());
  rulershipSelect?.addEventListener('change', () => void calculate('change_setting'));
  if (stepFields) {
    byId('natal-step-back').addEventListener('click', () => void moveTime(-1));
    byId('natal-step-forward').addEventListener('click', () => void moveTime(1));
    byId('natal-step-reset').addEventListener('click', () => {
      setClock(origin);
      void calculate();
      byId('natal-step-forward').focus();
    });
  }

  form.addEventListener('focusin', () => {
    void loadEngine().catch(() => {});
    void loadReport?.().catch(() => {});
  }, { once: true });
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
