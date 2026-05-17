# 城市空气质量监测平台

一个完整的全栈空气质量监测系统，包含后端服务（MQTT + Express + InfluxDB）和前端仪表板（Vue 3 + Leaflet + Chart.js）。

## 项目结构

```
d09/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── routes/         # API路由
│   │   ├── services/       # 业务服务
│   │   ├── simulator/      # 传感器模拟器
│   │   └── index.js        # 入口文件
│   ├── package.json
│   └── .env.example
└── frontend/               # 前端应用
    ├── src/
    │   ├── App.vue
    │   ├── main.js
    │   └── style.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 功能特性

### 后端
- **MQTT Broker**: 接收来自LoRaWAN网关的传感器数据
- **时序数据存储**: 使用InfluxDB存储PM2.5、PM10、CO2等空气质量数据
- **RESTful API**: 提供监测站列表和历史数据查询接口

### 前端
- **Leaflet地图**: 展示所有监测站位置，不同颜色表示空气质量等级
- **信息窗口**: 点击监测站查看最新PM2.5、PM10数值
- **Chart.js图表**: 展示指定监测站24小时PM2.5变化趋势
- **下拉选择器**: 切换不同监测站查看数据

## 快速开始

### 环境要求
- Node.js >= 16
- InfluxDB 2.x (可选，后端自带模拟数据)

### 启动后端服务

```bash
cd backend
npm install
npm start
```

后端服务将在以下端口运行：
- Express API: http://localhost:3001
- MQTT Broker: mqtt://localhost:1883

### 启动传感器模拟器（另一个终端）

```bash
cd backend
node src/simulator/sensorSimulator.js
```

### 启动前端应用

```bash
cd frontend
npm install
npm run dev
```

前端应用将在 http://localhost:5173 运行

## API 文档

### 获取所有监测站
```
GET /api/v1/stations
```

### 获取指定监测站数据
```
GET /api/v1/stations/:id/data?range=24h
```

### 获取指定监测站最新数据
```
GET /api/v1/stations/:id/latest
```

### 导出监测站历史数据 (CSV)
```
GET /api/v1/stations/:id/data/export?start=2024-01-01T00:00:00Z&end=2024-01-02T00:00:00Z
```

**参数说明:**
- `start`: 开始时间 (ISO 8601格式，可选，默认24小时前)
- `end`: 结束时间 (ISO 8601格式，可选，默认当前时间)

**返回CSV文件包含字段:**
- Timestamp: 时间戳
- Station ID: 监测站ID
- Station Name: 监测站名称
- PM2.5 (μg/m³): PM2.5浓度
- PM10 (μg/m³): PM10浓度
- CO2 (ppm): 二氧化碳浓度

## 空气质量等级

| 等级 | 颜色 | PM2.5 范围 |
|------|------|------------|
| 优 | 绿色 | <= 35 μg/m³ |
| 良 | 黄色 | 35 - 75 μg/m³ |
| 轻度污染 | 橙色 | > 75 μg/m³ |

## 监测站配置

系统包含5个模拟监测站：
- 东城区监测站 (station-001)
- 西城区监测站 (station-002)
- 朝阳区监测站 (station-003)
- 海淀区监测站 (station-004)
- 丰台区监测站 (station-005)

## 技术栈

**后端:**
- Node.js + Express
- Aedes (MQTT Broker)
- InfluxDB Client

**前端:**
- Vue 3 (Composition API)
- Vite
- Leaflet (地图)
- Chart.js (图表)
