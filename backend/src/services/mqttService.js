const aedes = require('aedes')();
const { createServer } = require('net');
const { writeApi, Point } = require('../config/influxdb');

const stations = {
  'station-001': { name: '东城区监测站', lat: 39.9042, lng: 116.4074 },
  'station-002': { name: '西城区监测站', lat: 39.9128, lng: 116.3634 },
  'station-003': { name: '朝阳区监测站', lat: 39.9219, lng: 116.4435 },
  'station-004': { name: '海淀区监测站', lat: 39.9599, lng: 116.2985 },
  'station-005': { name: '丰台区监测站', lat: 39.8586, lng: 116.2869 }
};

const latestData = {};

function initMQTTService(port = 1883) {
  const server = createServer(aedes.handle);
  
  server.listen(port, () => {
    console.log(`MQTT Broker running on port ${port}`);
  });

  aedes.on('client', (client) => {
    console.log(`Client connected: ${client.id}`);
  });

  aedes.on('clientDisconnect', (client) => {
    console.log(`Client disconnected: ${client.id}`);
  });

  aedes.on('publish', async (packet, client) => {
    if (client && packet.topic.startsWith('sensors/air-quality/')) {
      try {
        const data = JSON.parse(packet.payload.toString());
        console.log('Received sensor data:', data);
        await saveToInfluxDB(data);
        updateLatestData(data);
      } catch (error) {
        console.error('Error processing MQTT message:', error);
      }
    }
  });

  return { server, aedes };
}

async function saveToInfluxDB(data) {
  const point = new Point('air_quality')
    .tag('device_id', data.device_id)
    .floatField('pm25', data.pm25)
    .floatField('pm10', data.pm10)
    .floatField('co2', data.co2)
    .timestamp(new Date(data.timestamp));

  writeApi.writePoint(point);
  await writeApi.flush();
  console.log('Data saved to InfluxDB:', data.device_id);
}

function updateLatestData(data) {
  latestData[data.device_id] = {
    ...data,
    ...stations[data.device_id]
  };
}

function getStations() {
  return Object.keys(stations).map(id => ({
    id,
    ...stations[id],
    ...latestData[id]
  }));
}

function getLatestData() {
  return latestData;
}

module.exports = {
  initMQTTService,
  getStations,
  getLatestData,
  stations
};
