const { InfluxDB, Point } = require('@influxdata/influxdb-client');

const INFLUXDB_URL = process.env.INFLUXDB_URL || 'http://localhost:8086';
const INFLUXDB_TOKEN = process.env.INFLUXDB_TOKEN || 'air-quality-token';
const INFLUXDB_ORG = process.env.INFLUXDB_ORG || 'air-quality-org';
const INFLUXDB_BUCKET = process.env.INFLUXDB_BUCKET || 'air-quality';

const influxDB = new InfluxDB({
  url: INFLUXDB_URL,
  token: INFLUXDB_TOKEN
});

const writeApi = influxDB.getWriteApi(INFLUXDB_ORG, INFLUXDB_BUCKET);
writeApi.useDefaultTags({ source: 'mqtt' });

const queryApi = influxDB.getQueryApi(INFLUXDB_ORG);

module.exports = {
  influxDB,
  writeApi,
  queryApi,
  Point,
  INFLUXDB_ORG,
  INFLUXDB_BUCKET
};
