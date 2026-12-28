import { natalCities } from '../data/natalCities';
import { localBirthTimes, type HouseSystem } from './natalChart';
import { natalReading } from './natalReading';

declare global {
  interface Window {
    astriTrack?: (eventName: string, params?: Record<string, unknown>) => void;
  }
}

const byName = new Map(natalCities.map((c) => [c[0].toLowerCase(), c]));

function findCity(query: string) {
  const clean = query.trim().toLowerCase();
  if (!clean) return null;
  const exact = byName.get(clean);
  if (exact) return exact;
  return natalCities.find((c) => c[0].toLowerCase().includes(clean)) ?? null;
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

export function initChironCalculator() {
  const form = document.getElementById('natal-form') as HTMLFormElement | null;
  if (!form) return;

  const dateInput = document.getElementById('natal-date') as HTMLInputElement;
  const timeInput = document.getElementById('natal-time') as HTMLInputElement;
  const unknownToggle = document.getElementById('natal-unknown-time') as HTMLInputElement;
  const cityInput = document.getElementById('natal-city') as HTMLInputElement;
  const manualToggle = document.getElementById('natal-manual-toggle') as HTMLButtonElement;
  const manualFields = document.getElementById('natal-manual-fields') as HTMLElement;
  const latInput = document.getElementById('natal-lat') as HTMLInputElement;
  const lonInput = document.getElementById('natal-lon') as HTMLInputElement;
  const tzInput = document.getElementById('natal-tz') as HTMLInputElement;
  const systemSelect = document.getElementById('natal-system') as HTMLSelectElement;
  const errorBox = document.getElementById('natal-error') as HTMLElement;
  const dstRow = document.getElementById('natal-dst-row') as HTMLElement;
  const dstSelect = document.getElementById('natal-dst-choice') as HTMLSelectElement;

  const summaryBadge = document.getElementById('natal-summary-label') as HTMLElement;
  const placementHeading = document.getElementById('natal-chiron-placement') as HTMLElement;
  const systemBadge = document.getElementById('natal-system-badge') as HTMLElement;
  const notesEl = document.getElementById('natal-notes') as HTMLElement;
  const wheelWrap = document.getElementById('natal-wheel-wrap') as HTMLElement;
  const tableHeadHouse = document.getElementById('natal-th-house') as HTMLElement;
  const tableBody = document.getElementById('natal-table-body') as HTMLElement;
  const anglesCard = document.getElementById('natal-angles-card') as HTMLElement;
  const ascEl = document.getElementById('natal-asc') as HTMLElement;
  const mcEl = document.getElementById('natal-mc') as HTMLElement;
  const cuspsList = document.getElementById('natal-cusps-list') as HTMLElement;
  const moonDiskWrap = document.getElementById('natal-moon-disk') as HTMLElement;
  const moonNameEl = document.getElementById('natal-moon-name') as HTMLElement;
  const moonIllumEl = document.getElementById('natal-moon-illum') as HTMLElement;
  const aspectCountEl = document.getElementById('natal-aspect-count') as HTMLElement;
  const aspectsList = document.getElementById('natal-aspects-list') as HTMLElement;

  const signTitle = document.getElementById('chiron-sign-title') as HTMLElement;
  const signWound = document.getElementById('chiron-sign-wound') as HTMLElement;
  const signShadow = document.getElementById('chiron-sign-shadow') as HTMLElement;
  const signGift = document.getElementById('chiron-sign-gift') as HTMLElement;
  const houseCard = document.getElementById('chiron-house-card') as HTMLElement;
  const houseTitle = document.getElementById('chiron-house-title') as HTMLElement;
  const houseWound = document.getElementById('chiron-house-wound') as HTMLElement;
  const houseShadow = document.getElementById('chiron-house-shadow') as HTMLElement;
  const houseGift = document.getElementById('chiron-house-gift') as HTMLElement;

  const copyBtn = document.getElementById('natal-copy-btn') as HTMLButtonElement;
  const copyStatus = document.getElementById('natal-copy-status') as HTMLElement;
  const copyFallback = document.getElementById('natal-copy-fallback') as HTMLTextAreaElement;
  const downloadSvgBtn = document.getElementById('natal-download-svg') as HTMLButtonElement;
  const downloadPngBtn = document.getElementById('natal-download-png') as HTMLButtonElement;

  let manualMode = false;
  let currentSummary = copyBtn?.dataset.initialSummary || '';
  let currentSvg = wheelWrap?.innerHTML || '';
  let currentFilenameBase = 'astrizodiac-natal-chart-1995-08-15';

  function syncUnknownTimeState() {
    const unknown = unknownToggle.checked;
    timeInput.disabled = unknown;
    systemSelect.disabled = unknown;
    timeInput.closest('.natal-field')?.classList.toggle('opacity-55', unknown);
    systemSelect.closest('.natal-field')?.classList.toggle('opacity-55', unknown);
    if (unknown) {
      dstRow.hidden = true;
    }
  }

  function syncCityCoords() {
    const match = findCity(cityInput.value);
    if (!match) return;
    latInput.value = String(match[1]);
    lonInput.value = String(match[2]);
    tzInput.value = match[3];
  }

  cityInput.addEventListener('change', syncCityCoords);
  cityInput.addEventListener('blur', syncCityCoords);

  unknownToggle.addEventListener('change', () => {
    syncUnknownTimeState();
    calculate(false);
  });

  manualToggle.addEventListener('click', () => {
    manualMode = !manualMode;
    manualFields.hidden = !manualMode;
    manualToggle.setAttribute('aria-expanded', String(manualMode));
    manualToggle.textContent = manualMode ? 'Hide manual coordinates' : 'Enter coordinates manually';
    if (manualMode) syncCityCoords();
  });

  function setError(message: string) {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  }

  function calculate(trackEvent: boolean) {
    setError('');
    const day = dateInput.value.trim();
    const unknown = unknownToggle.checked;
    const time = unknown ? '12:00' : (timeInput.value.trim() || '12:00');
    const system = (systemSelect.value === 'Whole Sign' ? 'Whole Sign' : 'Placidus') as HouseSystem;

    let lat = Number(latInput.value);
    let lon = Number(lonInput.value);
    let zone = tzInput.value.trim() || 'UTC';
    let locationLabel = cityInput.value.trim();

    if (!manualMode) {
      const matched = findCity(cityInput.value);
      if (matched) {
        lat = matched[1];
        lon = matched[2];
        zone = matched[3];
        latInput.value = String(lat);
        lonInput.value = String(lon);
        tzInput.value = zone;
        locationLabel = matched[0];
      } else if (!unknown) {
        setError('Select a city from the list or click “Enter coordinates manually” to type latitude, longitude, and time zone.');
        return;
      } else {
        lat = 0;
        lon = 0;
        zone = 'UTC';
        locationLabel = 'UTC Noon Estimate';
      }
    } else if (!locationLabel) {
      locationLabel = `${lat.toFixed(2)}°, ${lon.toFixed(2)}° (${zone})`;
    }

    try {
      const candidates = localBirthTimes(day, time, zone);
      let chosenDate = candidates[0];
      if (!unknown && candidates.length > 1) {
        if (dstRow.hidden) {
          dstSelect.innerHTML = candidates
            .map((d, i) => `<option value="${i}">${i === 0 ? 'Earlier (DST)' : 'Later (Standard)'} — ${d.toISOString().slice(0, 16).replace('T', ' ')} UTC</option>`)
            .join('');
          dstRow.hidden = false;
        }
        const idx = Number(dstSelect.value) || 0;
        chosenDate = candidates[idx] ?? candidates[0];
      } else {
        dstRow.hidden = true;
      }

      const reading = natalReading(chosenDate, lat, lon, unknown ? null : system);

      summaryBadge.textContent = unknown
        ? `${day} · Birth time unknown (noon UTC estimate)`
        : `${day} · ${time} (${zone}) · ${locationLabel}`;
      placementHeading.textContent = reading.text.placement;
      systemBadge.textContent = reading.text.system;
      notesEl.textContent = reading.text.notes;
      notesEl.hidden = !reading.text.notes;

      wheelWrap.innerHTML = reading.html.wheel;
      currentSvg = reading.html.wheel;
      currentSummary = `${summaryBadge.textContent}\n${reading.summary}`;
      currentFilenameBase = `astrizodiac-natal-chart-${day}`;

      tableHeadHouse.hidden = !reading.hasHouses;
      tableBody.innerHTML = reading.html.rows;

      anglesCard.hidden = !reading.hasHouses;
      const cuspsDetails = document.getElementById('natal-cusps-details');
      if (cuspsDetails) cuspsDetails.hidden = !reading.hasHouses;
      ascEl.textContent = reading.text.asc;
      mcEl.textContent = reading.text.mc;
      cuspsList.innerHTML = reading.html.cusps;

      moonDiskWrap.innerHTML = reading.html.moonDisk;
      moonNameEl.textContent = reading.text.moon;
      moonIllumEl.textContent = reading.text.illumination;

      aspectCountEl.textContent = reading.text.aspectCount;
      aspectsList.innerHTML = reading.html.aspects;

      signTitle.textContent = reading.text.signTitle;
      signWound.textContent = reading.text.signWound;
      signShadow.textContent = reading.text.signShadow;
      signGift.textContent = reading.text.signGift;

      houseCard.hidden = !reading.hasHouses;
      if (reading.hasHouses) {
        houseTitle.textContent = reading.text.houseTitle;
        houseWound.textContent = reading.text.houseWound;
        houseShadow.textContent = reading.text.houseShadow;
        houseGift.textContent = reading.text.houseGift;
      }

      copyStatus.textContent = '';
      copyFallback.hidden = true;

      if (trackEvent) {
        window.astriTrack?.('tool_interaction', {
          tool_name: 'chiron_birth_chart_calculator',
          action: 'calculate_chart',
          house_system: unknown ? 'unknown_time' : system,
          chiron_sign: reading.text.signTitle,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate chart. Please check your date, time, and location.');
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    calculate(true);
  });

  systemSelect.addEventListener('change', () => calculate(true));
  dstSelect.addEventListener('change', () => calculate(false));

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentSummary);
      copyStatus.textContent = 'Chart positions copied to clipboard.';
      copyFallback.hidden = true;
    } catch {
      copyFallback.value = currentSummary;
      copyFallback.hidden = false;
      copyFallback.select();
      copyStatus.textContent = 'Clipboard unavailable — copy the selected text below.';
    }
    window.astriTrack?.('result_share_copy', {
      tool_name: 'chiron_birth_chart_calculator',
      action: 'copy_positions',
    });
  });

  downloadSvgBtn.addEventListener('click', () => {
    const blob = new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, `${currentFilenameBase}.svg`);
    window.astriTrack?.('result_share_copy', {
      tool_name: 'chiron_birth_chart_calculator',
      action: 'download_svg',
    });
  });

  downloadPngBtn.addEventListener('click', () => {
    const svgBlob = new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 1360;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) downloadBlob(pngBlob, `${currentFilenameBase}.png`);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
    window.astriTrack?.('result_share_copy', {
      tool_name: 'chiron_birth_chart_calculator',
      action: 'download_png',
    });
  });

  syncUnknownTimeState();
}

initChironCalculator();
