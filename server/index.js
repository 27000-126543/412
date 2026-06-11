const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const authRoutes = require('./routes/auth');
const alarmRoutes = require('./routes/alarms');
const hazardRoutes = require('./routes/hazards');
const drillRoutes = require('./routes/drills');
const dashboardRoutes = require('./routes/dashboard');
const reportRoutes = require('./routes/reports');
const departmentRoutes = require('./routes/departments');

app.use('/api/auth', authRoutes);
app.use('/api/alarms', alarmRoutes);
app.use('/api/hazards', hazardRoutes);
app.use('/api/drills', drillRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/departments', departmentRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '智慧城市公共安全系统运行正常' });
});

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});
