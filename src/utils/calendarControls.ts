import { inZone, matches, months, motion, overview, type Transit } from './calendar2027';
import { calendarIcal } from './calendarIcal';

declare global {
  interface Window {
    astriTrack?: (eventName: string, params?: Record<string, unknown>) => void;
  }
}

interface ParsedRow {
  transit: Transit;
  row: HTMLTableRowElement;
  dateEl: HTMLElement;
  timeEl: HTMLElement;
}

function detectLocalZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function initCalendarControls() {
  const root = document.querySelector<HTMLElement>('.az-calendar');
  if (!root) return;

  const zoneFieldset = document.getElementById('cal-zone');
  const zoneInputs = [...root.querySelectorAll<HTMLInputElement>('input[name="calendar-zone"]')];
  const monthButtons = [...root.querySelectorAll<HTMLButtonElement>('.cal-months button[data-month]')];
  const headingEl = document.getElementById('cal-heading');
  const overviewEl = document.getElementById('cal-overview');
  const copyBtn = document.getElementById('cal-copy');
  const copyBtnSpan = copyBtn?.querySelector('span');
  const copyStatus = document.getElementById('cal-copy-status');
  const copyFallback = document.getElementById('cal-copy-fallback') as HTMLTextAreaElement | null;
  const eventsTitleEl = document.getElementById('cal-events-title');
  const downloadBtn = document.getElementById('cal-download');
  const groupSelect = document.getElementById('cal-group') as HTMLSelectElement | null;
  const bodySelect = document.getElementById('cal-body') as HTMLSelectElement | null;
  const countEl = document.getElementById('cal-count');
  const resetBtn = document.getElementById('cal-reset');
  const noticeEl = document.getElementById('cal-notice');
  const listEl = document.getElementById('cal-list');
  const emptyEl = document.getElementById('cal-empty');
  const motionPeriodEl = document.getElementById('motion-period');
  const motionRows = [...root.querySelectorAll<HTMLTableRowElement>('#planet-motion tbody tr')];
  const monthDetails = [...root.querySelectorAll<HTMLDetailsElement>('#cal-list details.cal-month')];

  if (!listEl || !overviewEl || !monthDetails.length) return;

  const localZone = detectLocalZone();
  const localLabel = zoneFieldset?.querySelector('input[value="local"]')?.parentElement;
  if (localLabel && localZone && localZone !== 'UTC') {
    const shortZone = localZone.split('/').pop()?.replace(/_/g, ' ') || localZone;
    localLabel.title = `Your Local Timezone (${localZone})`;
    const textNode = [...localLabel.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (textNode) textNode.textContent = `Local (${shortZone})`;
  }

  // Extract the canonical event catalog directly from SSR table rows (0 duplicate JSON payload).
  const parsed: ParsedRow[] = [];
  for (const details of monthDetails) {
    for (const row of details.querySelectorAll<HTMLTableRowElement>('tbody tr')) {
      const timeTag = row.querySelector('time');
      const dateEl = row.querySelector('time b') as HTMLElement | null;
      const timeEl = row.querySelector('time span') as HTMLElement | null;
      const titleEl = row.querySelector('td:nth-child(2) strong');
      const posEl = row.querySelector('td:nth-child(2) span');
      const utc = timeTag?.getAttribute('datetime') || '';
      if (!utc || !dateEl || !timeEl || !titleEl || !posEl) continue;
      const motionAttr = row.dataset.motion;
      parsed.push({
        row,
        dateEl,
        timeEl,
        transit: {
          utc,
          type: row.dataset.type || 'aspect',
          body: row.dataset.body || '',
          other: row.dataset.other || undefined,
          title: titleEl.textContent?.trim() || '',
          position: posEl.textContent?.trim() || '',
          retrograde: motionAttr === 'retrograde' ? true : motionAttr === 'direct' ? false : undefined,
        },
      });
    }
  }

  const monthTbodies = monthDetails.map((d) => d.querySelector('tbody')!);
  const monthCountSpans = monthDetails.map((d) => d.querySelector('summary span')!);

  let activeMonth = 1; // 1..12 or 0 for Annual Highlights
  let activeZone: 'utc' | 'local' = 'utc';
  let activeGroup = 'all';
  let activeBody = 'all';
  let lastOverviewText = '';
  let lastMatchedEntries: Transit[] = [];

  /** Period label for GA4 `action_detail`; the tracker drops any key it does not know. */
  function periodSlug(): string {
    return activeMonth === 0 ? 'annual' : months[activeMonth - 1].toLowerCase();
  }

  function zoneName(): string {
    return activeZone === 'local' ? localZone : 'UTC';
  }

  function zoneDisplay(): string {
    return activeZone === 'local' ? localZone : 'UTC / GMT';
  }

  function render() {
    const tz = zoneName();
    const localize = inZone(tz);
    const localized = parsed.map((item) => ({
      item,
      event: localize(item.transit),
    }));

    const allEvents = localized.map((l) => l.event);
    const periodLabel = activeMonth === 0 ? '2027' : `${months[activeMonth - 1]} 2027`;

    // Update active month button states
    for (const btn of monthButtons) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.month) === activeMonth));
    }

    // Update Overview card
    if (headingEl) {
      headingEl.textContent = activeMonth === 0
        ? '2027 · Annual Highlights'
        : `${periodLabel} · Monthly Quick Overview`;
    }
    if (copyBtnSpan) {
      copyBtnSpan.textContent = activeMonth === 0 ? 'Copy Annual Highlights' : 'Copy Monthly Overview';
    }
    const overviewRows = overview(allEvents, activeMonth);
    overviewEl!.innerHTML = overviewRows
      .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
      .join('');
    lastOverviewText = [
      `AstriZodiac — ${periodLabel} Astrology Overview (${zoneDisplay()})`,
      ...overviewRows.map(([label, value]) => `${label}: ${value}`),
      'https://astrizodiac.com/astrology-calendar-2027/',
    ].join('\n');

    // Update Events list (re-bucket rows when timezone shifts day/month boundaries)
    if (eventsTitleEl) {
      eventsTitleEl.textContent = activeMonth === 0
        ? 'All 2027 events'
        : `${months[activeMonth - 1]} events`;
    }

    const buckets: { item: ParsedRow; event: (typeof allEvents)[number]; visible: boolean }[][] =
      Array.from({ length: 12 }, () => []);
    const matched: Transit[] = [];

    for (const entry of localized) {
      const idx = Math.max(0, Math.min(11, entry.event.section - 1));
      const inPeriod = activeMonth === 0 || entry.event.section === activeMonth;
      const visible = inPeriod && matches(entry.event, activeGroup, activeBody);
      entry.item.dateEl.textContent = entry.event.date;
      entry.item.timeEl.textContent = entry.event.time;
      entry.item.row.hidden = !visible;
      buckets[idx].push({ ...entry, visible });
      if (visible) matched.push(entry.item.transit);
    }

    lastMatchedEntries = matched;

    buckets.forEach((list, idx) => {
      const tbody = monthTbodies[idx];
      const frag = document.createDocumentFragment();
      let visibleCount = 0;
      for (const entry of list) {
        frag.appendChild(entry.item.row);
        if (entry.visible) visibleCount++;
      }
      tbody.appendChild(frag);

      const details = monthDetails[idx];
      const showSection = activeMonth === 0 ? visibleCount > 0 : idx + 1 === activeMonth && visibleCount > 0;
      details.hidden = !showSection;
      if (activeMonth !== 0 && idx + 1 === activeMonth) {
        details.open = true;
      } else if (activeMonth === 0 && (activeGroup !== 'all' || activeBody !== 'all')) {
        details.open = visibleCount > 0;
      }
      monthCountSpans[idx].textContent = `${visibleCount} ${visibleCount === 1 ? 'event' : 'events'}`;
    });

    if (emptyEl) emptyEl.hidden = matched.length > 0;
    if (countEl) {
      countEl.textContent = `${matched.length} ${matched.length === 1 ? 'event' : 'events'} · ${zoneDisplay()}`;
    }
    if (resetBtn) {
      const hasFilter = activeGroup !== 'all' || activeBody !== 'all';
      resetBtn.toggleAttribute('disabled', !hasFilter);
      resetBtn.classList.toggle('opacity-50', !hasFilter);
    }

    // Update Planetary Motion table
    if (motionPeriodEl) {
      motionPeriodEl.textContent = `${periodLabel} · ${activeZone === 'local' ? localZone : 'UTC'}`;
    }
    for (const tr of motionRows) {
      const body = tr.dataset.body || '';
      const initialRx = tr.dataset.initial === 'retrograde';
      const state = motion(allEvents, activeMonth, body, initialRx);
      const startCell = tr.children[1] as HTMLElement | undefined;
      const changesCell = tr.children[2] as HTMLElement | undefined;
      if (startCell) {
        startCell.dataset.retrograde = state.retrograde ? 'yes' : 'no';
        startCell.textContent = state.retrograde ? 'Retrograde' : 'Direct';
      }
      if (changesCell) {
        changesCell.textContent = state.changes;
      }
    }

    if (copyStatus) copyStatus.textContent = '';
    if (copyFallback) copyFallback.hidden = true;
    if (noticeEl) noticeEl.textContent = '';
  }

  for (const input of zoneInputs) {
    input.addEventListener('change', () => {
      if (!input.checked) return;
      activeZone = input.value === 'local' ? 'local' : 'utc';
      render();
      window.astriTrack?.('tool_interaction', {
        tool_name: 'astrology_calendar_2027',
        action_type: 'toggle_timezone',
        action_detail: activeZone,
      });
    });
  }

  for (const btn of monthButtons) {
    btn.addEventListener('click', () => {
      activeMonth = Number(btn.dataset.month);
      if (activeMonth === 0) {
        monthDetails.forEach((d, i) => { d.open = i === 0; });
      }
      render();
      window.astriTrack?.('tool_interaction', {
        tool_name: 'astrology_calendar_2027',
        action_type: 'select_month',
        action_detail: periodSlug(),
      });
    });
  }

  groupSelect?.addEventListener('change', () => {
    activeGroup = groupSelect.value || 'all';
    render();
    window.astriTrack?.('tool_interaction', {
      tool_name: 'astrology_calendar_2027',
      action_type: 'filter_group',
      action_detail: activeGroup,
    });
  });

  bodySelect?.addEventListener('change', () => {
    activeBody = bodySelect.value || 'all';
    render();
    window.astriTrack?.('tool_interaction', {
      tool_name: 'astrology_calendar_2027',
      action_type: 'filter_planet',
      action_detail: activeBody,
    });
  });

  resetBtn?.addEventListener('click', () => {
    activeGroup = 'all';
    activeBody = 'all';
    if (groupSelect) groupSelect.value = 'all';
    if (bodySelect) bodySelect.value = 'all';
    render();
  });

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lastOverviewText);
      if (copyStatus) copyStatus.textContent = 'Overview copied to clipboard.';
      if (copyFallback) copyFallback.hidden = true;
    } catch {
      if (copyFallback) {
        copyFallback.value = lastOverviewText;
        copyFallback.hidden = false;
        copyFallback.select();
      }
      if (copyStatus) copyStatus.textContent = 'Clipboard unavailable — copy the text below.';
    }
    window.astriTrack?.('result_share_copy', {
      tool_name: 'astrology_calendar_2027',
      action_type: 'copy_overview',
      action_detail: periodSlug(),
    });
  });

  downloadBtn?.addEventListener('click', () => {
    if (!lastMatchedEntries.length) {
      if (noticeEl) noticeEl.textContent = 'No events match your current filters to export.';
      return;
    }
    const ics = calendarIcal(lastMatchedEntries);
    const slug = activeMonth === 0 ? '2027-annual' : `2027-${String(activeMonth).padStart(2, '0')}-${months[activeMonth - 1].toLowerCase()}`;
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astrizodiac-calendar-${slug}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    if (noticeEl) {
      noticeEl.textContent = `Downloaded ${lastMatchedEntries.length} ${lastMatchedEntries.length === 1 ? 'event' : 'events'} (.ics).`;
    }
    window.astriTrack?.('result_share_copy', {
      tool_name: 'astrology_calendar_2027',
      action_type: 'download_ics',
      action_detail: `${periodSlug()} | ${lastMatchedEntries.length} events`,
    });
  });

  render();
}

initCalendarControls();
