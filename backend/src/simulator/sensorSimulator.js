const mqtt = require('mqtt');

const MQTT_BROKER = 'mqtt://localhost:1883';
const STATIONS = ['station-001', 'station-002', 'station-003', 'station-004', 'station-005'];

function generateSensorData(stationId) {
  const basePm25 = {
    'station-001': 25,
    'station-002': 35,
    'station-003': 45,
    'station-004': 30,
    'station-005': 55
  };

  const base = basePm25[stationId] || 30;
  const variation = (Math.random() - 0.5) * 30;

  return {
    device_id: stationId,
    pm25: Math.round((base + variation) * 10) / 10,
    pm10: Math.round((base * 1.5 + variation * 0.8) * 10) / 10,
    co2: Math.round(400 + Math.random() * 200),
    timestamp: new Date().toISOString()
  };
}

function startSimulator() {
  const client = mqtt.connect(MQTT_BROKER);

  client.on('connect', () => {
    console.log('Sensor simulator connected to MQTT broker');
    
    STATIONS.forEach(stationId => {
      const data = generateSensorData(stationId);
      client.publish(`sensors/air-quality/${stationId}`, JSON.stringify(data));
      console.log(`Published initial data for ${stationId}:`, data);
    });

    setInterval(() => {
      STATIONS.forEach(stationId => {
        const data = generateSensorData(stationId);
        client.publish(`sensors/air-quality/${stationId}`, JSON.stringify(data));
        console.log(`Published data for ${stationId}: PM2.5=${data.pm25}`);
      });
    }, 5000);
  });

  client.on('error', (error) => {
    console.error('MQTT client error:', error);
  });
}

if (require.main === module) {
  startSimulator();
}

module.exports = { startSimulator, generateSensorData };
