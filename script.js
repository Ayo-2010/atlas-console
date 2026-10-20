const lineCanvas = document.getElementById('lineChart');
const barCanvas = document.getElementById('barChart');
const lineTip = document.getElementById('lineTip');
const rangeEl = document.getElementById('range');
const fleetBody = document.getElementById('fleetBody');
const fleetFilters = document.getElementById('fleetFilters');
const fleetSearch = document.getElementById('fleetSearch');
const detail = document.getElementById('vehicleDetail');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const feedEl = document.getElementById('feed');
const eventCount = document.getElementById('eventCount');
const liveBtn = document.getElementById('liveBtn');
const liveLabel = document.getElementById('liveLabel');
const liveState = document.getElementById('liveState');
const clock = document.getElementById('clock');
const toast = document.getElementById('toast');
const chartSummary = document.getElementById('chartSummary');
const statActive = document.getElementById('statActive');
const statOnTime = document.getElementById('statOnTime');
const statDeliveries = document.getElementById('statDeliveries');
const statSpeed = document.getElementById('statSpeed');
const statActiveDelta = document.getElementById('statActiveDelta');
const statOnTimeDelta = document.getElementById('statOnTimeDelta');
const statDeliveriesDelta = document.getElementById('statDeliveriesDelta');
const statSpeedDelta = document.getElementById('statSpeedDelta');
const hubAvg = document.getElementById('hubAvg');
const hubPeak = document.getElementById('hubPeak');

const RANGE_DEFAULT = 60;
const TICK_MS = 3000;
const MAX_POINTS = 120;

let rangeMinutes = RANGE_DEFAULT;
let series = seedSeries();
let trucks = seedFleet();
let hubs = seedHubs();
let events = seedEvents();
let selectedId = null;
let activeStatus = 'all';
let query = '';
let isLive = true;
let timerId = null;
let tickCount = 0;
let toastTimer = null;
let lineGeom = null;
let onTime = 96.4;
let deliveries = 1284;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function seedSeries() {
  const values = [];
  for (let i = 0; i < MAX_POINTS; i += 1) {
    const wave = 14 + Math.sin(i / 9) * 4.6 + Math.sin(i / 3.4) * 1.8;
    values.push(Math.round(clamp(wave + rand(-2.2, 2.2), 5, 26)));
  }
  return values;
}

function seedFleet() {
  return [
    { id: 'AT-104', driver: 'M. Okafor', route: 'Lagos → Ibadan', status: 'Moving', load: 78, eta: '14:20', speed: 62, cargo: 'Dry goods', progress: 64, lastPing: 4 },
    { id: 'AT-118', driver: 'T. Bello', route: 'Lagos → Abeokuta', status: 'Moving', load: 54, eta: '14:45', speed: 48, cargo: 'Pharmacy', progress: 41, lastPing: 2 },
    { id: 'AT-203', driver: 'N. Eze', route: 'Abuja → Kaduna', status: 'Delayed', load: 91, eta: '15:35', speed: 21, cargo: 'Cold chain', progress: 58, lastPing: 6 },
    { id: 'AT-207', driver: 'S. Adeyemi', route: 'Ibadan → Osogbo', status: 'Loading', load: 36, eta: '16:10', speed: 0, cargo: 'Packaging', progress: 8, lastPing: 3 },
    { id: 'AT-311', driver: 'K. Musa', route: 'Port Harcourt → Uyo', status: 'Moving', load: 67, eta: '14:52', speed: 55, cargo: 'Electronics', progress: 72, lastPing: 5 },
    { id: 'AT-316', driver: 'A. Nwosu', route: 'Kano → Zaria', status: 'Moving', load: 83, eta: '15:08', speed: 44, cargo: 'Textiles', progress: 33, lastPing: 1 },
    { id: 'AT-402', driver: 'F. Balogun', route: 'Lagos → Ilorin', status: 'Delayed', load: 62, eta: '17:05', speed: 18, cargo: 'Furniture', progress: 46, lastPing: 8 },
    { id: 'AT-410', driver: 'J. Etim', route: 'Abuja → Lokoja', status: 'Loading', load: 48, eta: '16:40', speed: 0, cargo: 'Medical', progress: 12, lastPing: 4 },
    { id: 'AT-512', driver: 'R. Sanni', route: 'Benin → Warri', status: 'Moving', load: 71, eta: '14:28', speed: 58, cargo: 'FMCG', progress: 81, lastPing: 2 }
  ];
}

function seedHubs() {
  return [
    { name: 'Lagos', value: 82 },
    { name: 'Ibadan', value: 64 },
    { name: 'Abuja', value: 71 },
    { name: 'Port Harcourt', value: 58 },
    { name: 'Kano', value: 44 }
  ];
}

function seedEvents() {
  return [
    { text: 'AT-203 reported a delay at the Abuja bypass checkpoint.', type: 'warn', time: Date.now() - 2 * 60000 },
    { text: 'Dock 4 at Lagos hub reopened after a short maintenance stop.', type: 'good', time: Date.now() - 7 * 60000 },
    { text: 'AT-512 cleared the Benin ring road and is back on schedule.', type: 'good', time: Date.now() - 13 * 60000 },
    { text: 'Heavy rain warning issued for the Port Harcourt corridor.', type: 'warn', time: Date.now() - 24 * 60000 },
    { text: 'Night shift handover completed with 18 vehicles active.', type: 'info', time: Date.now() - 41 * 60000 }
  ];
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(value);
}

function formatClock(date) {
  return date.toLocaleTimeString('en-GB', { hour12: false });
}

function formatAgo(minutes) {
  const date = new Date(Date.now() - minutes * 60000);
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 2600);
}

function sizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawLineChart() {
  const sized = sizeCanvas(lineCanvas);
  if (!sized) return;
  const { ctx, width, height } = sized;
  const data = series.slice(-rangeMinutes);
  const pad = { left: 38, right: 12, top: 16, bottom: 26 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxValue = Math.max(24, Math.ceil(Math.max(...data) / 4) * 4 + 4);
  const xAt = (index) => pad.left + (index / Math.max(1, data.length - 1)) * plotW;
  const yAt = (value) => pad.top + plotH - (value / maxValue) * plotH;

  ctx.clearRect(0, 0, width, height);
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(85, 224, 192, 0.07)';
  ctx.fillRect(pad.left, yAt(18), plotW, yAt(10) - yAt(18));
  ctx.strokeStyle = 'rgba(85, 224, 192, 0.16)';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(pad.left, yAt(18));
  ctx.lineTo(pad.left + plotW, yAt(18));
  ctx.moveTo(pad.left, yAt(10));
  ctx.lineTo(pad.left + plotW, yAt(10));
  ctx.stroke();
  ctx.setLineDash([]);

  const steps = 4;
  for (let i = 0; i <= steps; i += 1) {
    const value = (maxValue / steps) * i;
    const y = yAt(value);
    ctx.strokeStyle = 'rgba(29, 44, 48, 0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();
    ctx.fillStyle = '#7f9992';
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(value)), pad.left - 9, y);
  }

  const points = data.map((value, index) => ({ x: xAt(index), y: yAt(value), value }));
  const linePath = new Path2D();
  linePath.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const current = points[i];
    const midX = (prev.x + current.x) / 2;
    linePath.bezierCurveTo(midX, prev.y, midX, current.y, current.x, current.y);
  }

  const fillPath = new Path2D(linePath);
  fillPath.lineTo(points[points.length - 1].x, pad.top + plotH);
  fillPath.lineTo(points[0].x, pad.top + plotH);
  fillPath.closePath();

  const fill = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
  fill.addColorStop(0, 'rgba(201, 255, 79, 0.26)');
  fill.addColorStop(1, 'rgba(201, 255, 79, 0.01)');
  ctx.fillStyle = fill;
  ctx.fill(fillPath);

  ctx.strokeStyle = '#c9ff4f';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(linePath);

  const last = points[points.length - 1];
  ctx.fillStyle = 'rgba(201, 255, 79, 0.16)';
  ctx.beginPath();
  ctx.arc(last.x, last.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9ff4f';
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3.5, 0, Math.PI * 2);
  ctx.fill();

  const labelIndexes = [0, Math.floor((data.length - 1) / 3), Math.floor(((data.length - 1) * 2) / 3), data.length - 1];
  ctx.fillStyle = '#7f9992';
  ctx.font = '10px "IBM Plex Mono", monospace';
  labelIndexes.forEach((index, position) => {
    const minutesAgo = data.length - 1 - index;
    const text = formatAgo(minutesAgo);
    const x = points[index].x;
    ctx.textAlign = position === 0 ? 'left' : position === labelIndexes.length - 1 ? 'right' : 'center';
    ctx.fillText(text, x, height - 8);
  });

  const labels = data.map((value, index) => formatAgo(data.length - 1 - index));
  lineGeom = { left: pad.left, top: pad.top, width: plotW, height: plotH, points, labels, values: data };

  const average = data.reduce((sum, value) => sum + value, 0) / data.length;
  chartSummary.textContent = `${data.length} points · avg ${average.toFixed(1)}/min`;
}

function drawBarChart() {
  const sized = sizeCanvas(barCanvas);
  if (!sized) return;
  const { ctx, width, height } = sized;
  ctx.clearRect(0, 0, width, height);
  const pad = { left: 92, right: 42, top: 6, bottom: 6 };
  const rowHeight = (height - pad.top - pad.bottom) / hubs.length;
  const barHeight = Math.min(12, rowHeight * 0.34);
  const trackWidth = width - pad.left - pad.right;

  hubs.forEach((hub, index) => {
    const centerY = pad.top + rowHeight * index + rowHeight / 2;
    const top = centerY - barHeight / 2;
    ctx.fillStyle = '#7f9992';
    ctx.font = '11px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(hub.name, 0, centerY);
    ctx.fillStyle = '#152226';
    roundedRect(ctx, pad.left, top, trackWidth, barHeight, barHeight / 2);
    ctx.fill();
    const valueWidth = Math.max(barHeight, (hub.value / 100) * trackWidth);
    const fill = ctx.createLinearGradient(pad.left, 0, pad.left + trackWidth, 0);
    fill.addColorStop(0, '#55e0c0');
    fill.addColorStop(1, '#c9ff4f');
    ctx.fillStyle = fill;
    roundedRect(ctx, pad.left, top, valueWidth, barHeight, barHeight / 2);
    ctx.fill();
    ctx.fillStyle = '#e7f1eb';
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(hub.value)}%`, width, centerY);
  });
}

function drawAll() {
  drawLineChart();
  drawBarChart();
}

function renderFleet() {
  const visible = trucks.filter((truck) => {
    const statusMatch = activeStatus === 'all' || truck.status === activeStatus;
    const searchMatch = !query || `${truck.id} ${truck.driver} ${truck.route} ${truck.cargo}`.toLowerCase().includes(query);
    return statusMatch && searchMatch;
  });

  if (!visible.length) {
    fleetBody.innerHTML = '<tr><td class="empty" colspan="6">No vehicles match this view.</td></tr>';
    return;
  }

  fleetBody.innerHTML = visible.map((truck) => `
    <tr data-id="${truck.id}" tabindex="0" class="${truck.id === selectedId ? 'is-selected' : ''}">
      <td><span class="vehicle is-${truck.status.toLowerCase()}"><i></i>${truck.id}</span></td>
      <td class="driver">${truck.driver}</td>
      <td class="route">${truck.route}</td>
      <td><span class="badge ${truck.status}">${truck.status}</span></td>
      <td><div class="load"><span class="load-bar"><i style="width:${truck.load}%"></i></span><span>${Math.round(truck.load)}%</span></div></td>
      <td class="num mono">${truck.eta}</td>
    </tr>`).join('');
}

function updateDetail() {
  if (!selectedId) {
    detail.hidden = true;
    return;
  }
  const truck = trucks.find((item) => item.id === selectedId);
  if (!truck) {
    detail.hidden = true;
    return;
  }
  detail.hidden = false;
  detailTitle.textContent = `${truck.id} · ${truck.route}`;
  detailMeta.textContent = `${truck.driver} · ${truck.cargo} · ${Math.round(truck.load)}% load · ${Math.round(truck.speed)} km/h · last ping ${truck.lastPing}s ago`;
}

function selectTruck(id) {
  selectedId = id;
  renderFleet();
  updateDetail();
}

function renderFeed() {
  feedEl.innerHTML = events.slice(0, 12).map((event) => {
    const dotClass = event.type === 'warn' ? 'warn' : event.type === 'bad' ? 'bad' : event.type === 'good' ? 'good' : '';
    const time = new Date(event.time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `<li><span class="dot ${dotClass}" aria-hidden="true"></span><p>${event.text}</p><time datetime="${new Date(event.time).toISOString()}">${time}</time></li>`;
  }).join('');
  eventCount.textContent = String(events.length);
}

function updateStats() {
  const active = trucks.filter((truck) => truck.status !== 'Loading').length + 9;
  const averageSpeed = Math.round(trucks.filter((truck) => truck.status === 'Moving').reduce((sum, truck) => sum + truck.speed, 0) / Math.max(1, trucks.filter((truck) => truck.status === 'Moving').length));
  statActive.innerHTML = `${active}<span>/24</span>`;
  statOnTime.innerHTML = `${onTime.toFixed(1)}<span>%</span>`;
  statDeliveries.textContent = formatNumber(deliveries);
  statSpeed.innerHTML = `${averageSpeed}<span>km/h</span>`;
  statActiveDelta.textContent = `${trucks.filter((truck) => truck.status === 'Moving').length + 9} moving`;
  statOnTimeDelta.textContent = onTime >= 95 ? `+${(onTime - 95).toFixed(1)} pts` : `${(onTime - 95).toFixed(1)} pts`;
  statOnTimeDelta.className = 'delta ' + (onTime >= 95 ? 'up' : 'down');
  statDeliveriesDelta.textContent = `+${Math.max(12, Math.round(deliveries / 30))} in 2h`;
  statSpeedDelta.textContent = `${averageSpeed >= 50 ? '+' : ''}${averageSpeed - 54} km/h vs avg`;
  statSpeedDelta.className = 'delta ' + (averageSpeed >= 54 ? 'up' : 'down');
  const averageLoad = Math.round(hubs.reduce((sum, hub) => sum + hub.value, 0) / hubs.length);
  const peak = hubs.reduce((best, hub) => (hub.value > best.value ? hub : best), hubs[0]);
  hubAvg.textContent = `${averageLoad}%`;
  hubPeak.textContent = peak.name;
}

function updateLiveState() {
  document.body.classList.toggle('is-paused', !isLive);
  liveState.classList.toggle('is-paused', !isLive);
  liveBtn.textContent = isLive ? 'Pause feed' : 'Resume feed';
  liveLabel.textContent = isLive ? 'Live telemetry' : 'Feed paused';
}

function tick() {
  if (!isLive) return;
  tickCount += 1;
  const last = series[series.length - 1];
  series.push(Math.round(clamp(last + rand(-3.2, 3.2), 5, 26)));
  series.shift();

  onTime = clamp(onTime + rand(-0.22, 0.26), 93.2, 99.1);
  deliveries += Math.floor(rand(0, 3));
  hubs = hubs.map((hub) => ({ name: hub.name, value: clamp(hub.value + rand(-2.2, 2.2), 24, 97) }));

  trucks.forEach((truck) => {
    truck.lastPing = Math.floor(rand(1, 10));
    if (truck.status === 'Moving') {
      truck.speed = clamp(truck.speed + rand(-4, 4), 28, 86);
      truck.load = clamp(truck.load - rand(0, 0.7), 4, 100);
      truck.progress = clamp(truck.progress + rand(0.2, 1.1), 0, 98);
    }
    if (truck.status === 'Delayed') {
      truck.speed = clamp(truck.speed + rand(-2, 2.4), 8, 36);
    }
    if (truck.status === 'Loading') {
      truck.load = clamp(truck.load + rand(0.2, 1.1), 0, 100);
    }
  });

  if (tickCount % 4 === 0) {
    const moving = trucks.filter((truck) => truck.status === 'Moving');
    const delayed = trucks.filter((truck) => truck.status === 'Delayed');
    if (delayed.length && Math.random() < 0.5) {
      const truck = delayed[Math.floor(Math.random() * delayed.length)];
      truck.status = 'Moving';
      truck.speed = 42;
      events.unshift({ text: `${truck.id} cleared the hold and is moving again on ${truck.route}.`, type: 'good', time: Date.now() });
    } else if (moving.length && Math.random() < 0.45) {
      const truck = moving[Math.floor(Math.random() * moving.length)];
      truck.status = 'Delayed';
      truck.speed = 18;
      events.unshift({ text: `${truck.id} slowed near a checkpoint on ${truck.route}.`, type: 'warn', time: Date.now() });
    } else {
      const messages = [
        { text: 'Lagos hub cleared its inbound queue ahead of schedule.', type: 'good' },
        { text: 'A route advisory was issued for the Kano corridor.', type: 'warn' },
        { text: 'Two extra vans were released from the Ibadan depot.', type: 'info' },
        { text: 'Dock 2 at Port Harcourt is running at full capacity.', type: 'info' }
      ];
      const message = messages[Math.floor(Math.random() * messages.length)];
      events.unshift({ ...message, time: Date.now() });
    }
    if (events.length > 24) events.pop();
    renderFeed();
  }

  updateStats();
  drawAll();
  updateDetail();
  if (tickCount % 3 === 0) renderFleet();
}

function startLive() {
  isLive = true;
  updateLiveState();
  window.clearInterval(timerId);
  timerId = window.setInterval(tick, TICK_MS);
}

function stopLive() {
  isLive = false;
  window.clearInterval(timerId);
  timerId = null;
  updateLiveState();
}

rangeEl.addEventListener('click', (event) => {
  const button = event.target.closest('.range-btn');
  if (!button) return;
  rangeMinutes = Number(button.dataset.range);
  rangeEl.querySelectorAll('.range-btn').forEach((item) => item.classList.toggle('is-active', item === button));
  drawLineChart();
});

fleetFilters.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  activeStatus = chip.dataset.status;
  fleetFilters.querySelectorAll('.chip').forEach((item) => item.classList.toggle('is-active', item === chip));
  renderFleet();
});

fleetSearch.addEventListener('input', () => {
  query = fleetSearch.value.trim().toLowerCase();
  renderFleet();
});

fleetBody.addEventListener('click', (event) => {
  const row = event.target.closest('tr[data-id]');
  if (row) selectTruck(row.dataset.id);
});

fleetBody.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const row = event.target.closest('tr[data-id]');
  if (!row) return;
  event.preventDefault();
  selectTruck(row.dataset.id);
});

document.getElementById('pingBtn').addEventListener('click', () => {
  const truck = trucks.find((item) => item.id === selectedId);
  if (!truck) return;
  showToast(`Ping sent to ${truck.driver} (${truck.id}).`);
});

document.getElementById('closeDetail').addEventListener('click', () => {
  selectedId = null;
  detail.hidden = true;
  renderFleet();
});

liveBtn.addEventListener('click', () => {
  if (isLive) stopLive();
  else startLive();
});

lineCanvas.addEventListener('pointermove', (event) => {
  if (!lineGeom) return;
  const rect = lineCanvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const ratio = clamp((x - lineGeom.left) / lineGeom.width, 0, 1);
  const index = Math.round(ratio * (lineGeom.points.length - 1));
  const point = lineGeom.points[index];
  lineTip.textContent = `${lineGeom.labels[index]} · ${lineGeom.values[index]}/min`;
  lineTip.style.left = `${point.x}px`;
  lineTip.style.top = `${point.y}px`;
  lineTip.hidden = false;
});

lineCanvas.addEventListener('pointerleave', () => {
  lineTip.hidden = true;
});

window.addEventListener('resize', () => {
  window.requestAnimationFrame(drawAll);
});

clock.textContent = formatClock(new Date());
window.setInterval(() => {
  clock.textContent = formatClock(new Date());
}, 1000);

updateStats();
renderFleet();
renderFeed();
updateLiveState();
drawAll();
startLive();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(drawAll);
}
