const express = require('express');
const router = express.Router();
const { alarms, departments } = require('../data/mockData');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const { status, type, district, page = 1, pageSize = 10, userId } = req.query;
  
  let filtered = [...alarms];
  
  if (status) {
    filtered = filtered.filter(a => a.status === status);
  }
  if (type) {
    filtered = filtered.filter(a => a.type === type);
  }
  if (district) {
    filtered = filtered.filter(a => a.district === district);
  }
  if (userId) {
    filtered = filtered.filter(a => a.userId === userId);
  }
  
  const start = (page - 1) * pageSize;
  const end = start + parseInt(pageSize);
  const paginated = filtered.slice(start, end);
  
  res.json({
    success: true,
    data: {
      list: paginated,
      total: filtered.length,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    }
  });
});

router.get('/:id', (req, res) => {
  const alarm = alarms.find(a => a.id === req.params.id);
  if (!alarm) {
    return res.status(404).json({ success: false, message: '警情不存在' });
  }
  
  res.json({
    success: true,
    data: alarm
  });
});

router.post('/', (req, res) => {
  const { userId, userName, userPhone, type, typeName, description, address, district, location, photos, audioUrl } = req.body;
  
  const deptTypeMap = {
    'public_order': 'police',
    'fire': 'fire',
    'medical': 'medical',
    'traffic': 'traffic'
  };
  
  const deptType = deptTypeMap[type] || 'police';
  const dept = departments.find(d => d.type === deptType);
  
  const newAlarm = {
    id: 'alarm-' + uuidv4(),
    userId,
    userName,
    userPhone,
    type,
    typeName: typeName || '未知警情',
    deptType,
    description: description || '',
    address,
    district,
    location: location || { lat: 39.9042, lng: 116.4074 },
    status: 'pending',
    priority: 2,
    audioUrl: audioUrl || null,
    photos: photos || [],
    assignedDeptId: dept ? dept.id : null,
    assignedDeptName: dept ? dept.name : '',
    dispatchTime: null,
    responseTime: null,
    resolveTime: null,
    closeTime: null,
    handlerName: null,
    remark: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  alarms.unshift(newAlarm);
  
  setTimeout(() => {
    const alarm = alarms.find(a => a.id === newAlarm.id);
    if (alarm) {
      alarm.status = 'dispatched';
      alarm.dispatchTime = new Date().toISOString();
      alarm.handlerName = '值班警员001';
    }
  }, 2000);
  
  res.status(201).json({
    success: true,
    message: '报警成功，已自动分派至' + (dept ? dept.name : '相关部门'),
    data: newAlarm
  });
});

router.put('/:id/status', (req, res) => {
  const alarm = alarms.find(a => a.id === req.params.id);
  if (!alarm) {
    return res.status(404).json({ success: false, message: '警情不存在' });
  }
  
  const { status, remark, handlerName } = req.body;
  const now = new Date().toISOString();
  
  alarm.status = status;
  alarm.updatedAt = now;
  
  if (handlerName) alarm.handlerName = handlerName;
  if (remark) alarm.remark = remark;
  
  if (status === 'dispatched') {
    alarm.dispatchTime = now;
  } else if (status === 'processing') {
    alarm.responseTime = Math.floor(Math.random() * 10) + 3;
  } else if (status === 'resolved') {
    alarm.resolveTime = now;
  } else if (status === 'closed') {
    alarm.closeTime = now;
  }
  
  res.json({
    success: true,
    message: '状态更新成功',
    data: alarm
  });
});

router.get('/stats/summary', (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayAlarms = alarms.filter(a => new Date(a.createdAt) >= today);
  const pending = alarms.filter(a => a.status === 'pending' || a.status === 'dispatched').length;
  const processing = alarms.filter(a => a.status === 'processing').length;
  const resolved = alarms.filter(a => a.status === 'resolved' || a.status === 'closed').length;
  
  const typeStats = {};
  alarms.forEach(a => {
    if (!typeStats[a.typeName]) {
      typeStats[a.typeName] = 0;
    }
    typeStats[a.typeName]++;
  });
  
  res.json({
    success: true,
    data: {
      total: alarms.length,
      today: todayAlarms.length,
      pending,
      processing,
      resolved,
      typeStats
    }
  });
});

module.exports = router;
