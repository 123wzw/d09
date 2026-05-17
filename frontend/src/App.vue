<template>
  <div class="app-container">
    <header class="app-header">
      <h1>🏙️ 城市空气质量监测平台</h1>
      <div class="station-selector">
        <label>选择监测站：</label>
        <select v-model="selectedStation" @change="onStationChange">
          <option value="">-- 请选择 --</option>
          <option v-for="station in stations" :key="station.id" :value="station.id">
            {{ station.name }}
          </option>
        </select>
      </div>
      <div class="legend">
        <span class="legend-item"><span class="dot green"></span> 优</span>
        <span class="legend-item"><span class="dot yellow"></span> 良</span>
        <span class="legend-item"><span class="dot orange"></span> 轻度污染</span>
      </div>
    </header>

    <main class="main-content">
      <div class="map-section">
        <div ref="mapRef" class="map-container"></div>
      </div>

      <div class="chart-section" v-if="selectedStation">
        <div class="chart-header">
          <h2>{{ currentStationName }}, PM2.5 24小时变化趋势</h2>
        </div>
        <canvas ref="chartRef" class="chart-container"></canvas>
      </div>

      <div class="chart-section" v-else>
        <div class="empty-state">
          <p>请从下拉菜单选择一个监测站查看详细数据</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import L from 'leaflet';
import Chart from 'chart.js/auto';

const mapRef = ref(null);
const chartRef = ref(null);
const stations = ref([]);
const selectedStation = ref('');
const currentStationName = ref('');

let map = null;
let chart = null;
let markers = {};
let openPopupStationId = null;

const API_BASE = '/api/v1';

function getIconColor(icon) {
  const colors = {
    green: '#00e400',
    yellow: '#ffff00',
    orange: '#ff7e00'
  };
  return colors[icon] || colors.green;
}

function createCustomMarker(color) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="width: 30px; height: 30px; background: ${color}; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; color: #333;">📍</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

async function fetchStations() {
  try {
    const response = await fetch(`${API_BASE}/stations`);
    stations.value = await response.json();
    updateMarkers();
  } catch (error) {
    console.error('Error fetching stations:', error);
    const mockData = [
      { id: 'station-001', name: '东城区监测站', lat: 39.9042, lng: 116.4074, pm25: 25, pm10: 38, level: '优', color: '#00e400', icon: 'green' },
      { id: 'station-002', name: '西城区监测站', lat: 39.9128, lng: 116.3634, pm25: 42, pm10: 65, level: '良', color: '#ffff00', icon: 'yellow' },
      { id: 'station-003', name: '朝阳区监测站', lat: 39.9219, lng: 116.4435, pm25: 58, pm10: 88, level: '良', color: '#ffff00', icon: 'yellow' },
      { id: 'station-004', name: '海淀区监测站', lat: 39.9599, lng: 116.2985, pm25: 32, pm10: 48, level: '优', color: '#00e400', icon: 'green' },
      { id: 'station-005', name: '丰台区监测站', lat: 39.8586, lng: 116.2869, pm25: 78, pm10: 118, level: '轻度污染', color: '#ff7e00', icon: 'orange' }
    ];
    stations.value = mockData;
    updateMarkers();
  }
}

function updateMarkers() {
  if (!map) return;

  Object.keys(markers).forEach(stationId => {
    const marker = markers[stationId];
    if (marker.getPopup() && marker.getPopup().isOpen()) {
      openPopupStationId = stationId;
    }
  });

  stations.value.forEach(station => {
    const popupContent = `
      <div class="station-popup">
        <h3>${station.name}</h3>
        <p><strong>空气质量：</strong><span style="color:${station.color}">${station.level}</span></p>
        <p><strong>PM2.5：</strong>${station.pm25} μg/m³</p>
        <p><strong>PM10：</strong>${station.pm10} μg/m³</p>
        <p><strong>CO₂：</strong>${station.co2 || 0} ppm</p>
        <button class="export-csv-btn" data-station-id="${station.id}" style="
          margin-top: 12px;
          padding: 8px 16px;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          width: 100%;
        ">📥 导出CSV (24小时)</button>
      </div>
    `;

    if (markers[station.id]) {
      const marker = markers[station.id];
      marker.setIcon(createCustomMarker(station.color));
      marker.setPopupContent(popupContent);
    } else {
      const marker = L.marker([station.lat, station.lng], {
        icon: createCustomMarker(station.color)
      }).addTo(map);

      marker.bindPopup(popupContent, {
        autoClose: false,
        closeOnClick: false,
        closeOnEscapeKey: true
      });

      marker.on('popupopen', () => {
        openPopupStationId = station.id;
        setTimeout(() => {
          const exportBtn = document.querySelector(`.export-csv-btn[data-station-id="${station.id}"]`);
          if (exportBtn) {
            exportBtn.onclick = (e) => {
              e.stopPropagation();
              exportStationData(station.id);
            };
          }
        }, 100);
      });

      marker.on('popupclose', () => {
        if (openPopupStationId === station.id) {
          openPopupStationId = null;
        }
      });

      markers[station.id] = marker;
    }
  });

  if (openPopupStationId && markers[openPopupStationId]) {
    markers[openPopupStationId].openPopup();
  }
}

async function fetchStationData(stationId) {
  try {
    const response = await fetch(`${API_BASE}/stations/${stationId}/data?range=24h`);
    const data = await response.json();
    currentStationName.value = data.stationName;
    updateChart(data.data);
  } catch (error) {
    console.error('Error fetching station data:', error);
    const mockChartData = generateMockChartData();
    const station = stations.value.find(s => s.id === stationId);
    currentStationName.value = station ? station.name : stationId;
    updateChart(mockChartData);
  }
}

function generateMockChartData() {
  const data = [];
  const now = new Date();
  for (let i = 24; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 60 * 1000);
    data.push({
      timestamp: time.toISOString(),
      pm25: 30 + Math.sin(i / 4) * 20 + Math.random() * 10
    });
  }
  return data;
}

function updateChart(data) {
  if (!chartRef.value) return;

  if (chart) {
    chart.destroy();
  }

  const labels = data.map(d => {
    const date = new Date(d.timestamp);
    return `${date.getHours()}:00`;
  });
  const values = data.map(d => d.pm25);

  chart = new Chart(chartRef.value, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'PM2.5 (μg/m³)',
        data: values,
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          }
        },
        y: {
          beginAtZero: false,
          grid: {
            color: 'rgba(0, 0, 0, 0.1)'
          }
        }
      }
    }
  });
}

async function exportStationData(stationId) {
  try {
    const response = await fetch(`${API_BASE}/stations/${stationId}/data/export`);
    if (!response.ok) throw new Error('Export failed');
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = response.headers.get('Content-Disposition')?.match(/filename="(.+)"/)?.[1] || `air-quality-${stationId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export failed:', error);
    alert('导出失败，请重试');
  }
}

function onStationChange() {
  if (selectedStation.value) {
    fetchStationData(selectedStation.value);
  }
}

function initMap() {
  if (!mapRef.value) return;

  map = L.map(mapRef.value).setView([39.9042, 116.4074], 11);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
}

onMounted(() => {
  initMap();
  fetchStations();
  
  const interval = setInterval(fetchStations, 30000);
  onUnmounted(() => clearInterval(interval));
});

onUnmounted(() => {
  if (chart) {
    chart.destroy();
  }
});
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}

.app-header h1 {
  font-size: 24px;
  font-weight: 600;
}

.station-selector {
  display: flex;
  align-items: center;
  gap: 10px;
}

.station-selector label {
  font-size: 14px;
}

.station-selector select {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  cursor: pointer;
  min-width: 180px;
}

.legend {
  display: flex;
  gap: 15px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
}

.dot.green { background: #00e400; }
.dot.yellow { background: #ffff00; }
.dot.orange { background: #ff7e00; }

.main-content {
  flex: 1;
  padding: 20px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.map-section,
.chart-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.map-container {
  height: 500px;
  width: 100%;
}

.chart-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
}

.chart-header h2 {
  font-size: 18px;
  color: #333;
}

.chart-container {
  padding: 20px;
  height: 400px;
}

.empty-state {
  height: 460px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 16px;
}

.station-popup h3 {
  margin: 0 0 10px 0;
  font-size: 16px;
  color: #333;
}

.station-popup p {
  margin: 5px 0;
  font-size: 14px;
}

.export-csv-btn:hover {
  background: #5a67d8 !important;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
}

.export-csv-btn:active {
  transform: translateY(0);
}

@media (max-width: 900px) {
  .main-content {
    grid-template-columns: 1fr;
  }
}
</style>
