const express = require('express');
const cors = require('cors');
const { initMQTTService } = require('./services/mqttService');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/v1', apiRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

initMQTTService(1883);

app.listen(PORT, () => {
  console.log(`Express server running on port ${PORT}`);
  console.log(`API endpoint: http://localhost:${PORT}/api/v1`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
