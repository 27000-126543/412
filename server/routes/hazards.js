const express = require('express');
const router = express.Router();
const { hazards, departments } = require('../data/mockData');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const { status, type, district, page = 1, pageSize = 10, userId, isOverdue, assignedDeptId } = req.query;
  
  let filtered = [...hazards];
  
  if (status) {
    filtered = filtered.filter(h => h.status === status);
  }
  if (type) {
    filtered = filtered.filter(h => h.type === type);
  }
  if (district) {
    filtered = filtered.filter(h => h.district === district);
  }
  if (userId) {
    filtered = filtered.filter(h => h.userId === userId);
  }
  if (isOverdue === 'true') {
    filtered = filtered.filter(h => h.isOverdue);
  }
  if (assignedDeptId) {
    filtered = filtered.filter(h => h.assignedDeptId === assignedDeptId);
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
  const hazard = hazards.find(h => h.id === req.params.id);
  if (!hazard) {
    return res.status(404).json({ success: false, message: '隐患不存在' });
  }
  
  res.json({
    success: true,
    data: hazard
  });
});

router.post('/', (req, res) => {
  const { userId, userName, userPhone, type, typeName, title, description, address, district, location, photos } = req.body;
  
  const deptTypeMap = {
    'road_collapse': 'urban',
    'fire_blockage': 'fire',
    'street_light': 'urban',
    'traffic_facility': 'traffic',
    'environmental': 'urban',
    'building_safety': 'street'
  };
  
  const deptType = deptTypeMap[type] || 'urban';
  const dept = departments.find(d => d.type === deptType);
  
  const createdAt = new Date();
  const deadline = new Date(createdAt.getTime() + 3 * 24 * 60 * 60 * 1000);
  
  const newHazard = {
    id: 'hazard-' + uuidv4(),
    userId,
    userName,
    userPhone,
    type,
    typeName: typeName || '隐患',
    deptType,
    title,
    description,
    address,
    district,
    location: location || { lat: 39.9042, lng: 116.4074 },
    photos: photos || [],
    status: 'submitted',
    priority: 2,
    deadline: deadline.toISOString(),
    assignedDeptId: dept ? dept.id : null,
    assignedDeptName: dept ? dept.name : '',
    workOrderNo: 'WO' + Date.now(),
    assignTime: null,
    processStartTime: null,
    completeTime: null,
    confirmTime: null,
    satisfaction: null,
    handlerName: null,
    processRemark: '',
    createdAt: createdAt.toISOString(),
    updatedAt: createdAt.toISOString(),
    isOverdue: false,
    upgradeLevel: 0
  };
  
  hazards.unshift(newHazard);
  
  setTimeout(() => {
    const hazard = hazards.find(h => h.id === newHazard.id);
    if (hazard && hazard.status === 'submitted') {
      hazard.status = 'assigned';
      hazard.assignTime = new Date().toISOString();
      hazard.handlerName = '工单处理员001';
    }
  }, 3000);
  
  res.status(201).json({
    success: true,
    message: '隐患上报成功，系统已自动生成工单并分派至' + (dept ? dept.name : '相关部门'),
    data: newHazard
  });
});

router.put('/:id/status', (req, res) => {
  const hazard = hazards.find(h => h.id === req.params.id);
  if (!hazard) {
    return res.status(404).json({ success: false, message: '隐患不存在' });
  }
  
  const { status, remark, satisfaction, assignedDeptId, assignedDeptName, handlerName } = req.body;
  const now = new Date().toISOString();
  
  hazard.status = status;
  hazard.updatedAt = now;
  
  if (remark) hazard.processRemark = remark;
  if (satisfaction) hazard.satisfaction = satisfaction;
  if (assignedDeptId) hazard.assignedDeptId = assignedDeptId;
  if (assignedDeptName) hazard.assignedDeptName = assignedDeptName;
  if (handlerName) hazard.handlerName = handlerName;
  
  if (status === 'assigned') {
    hazard.assignTime = now;
  } else if (status === 'processing') {
    hazard.processStartTime = now;
  } else if (status === 'completed') {
    hazard.completeTime = now;
  } else if (status === 'confirmed') {
    hazard.confirmTime = now;
  }
  
  res.json({
    success: true,
    message: '状态更新成功',
    data: hazard
  });
});

router.put('/:id/confirm', (req, res) => {
  const hazard = hazards.find(h => h.id === req.params.id);
  if (!hazard) {
    return res.status(404).json({ success: false, message: '隐患不存在' });
  }
  
  const { satisfaction, comment } = req.body;
  const now = new Date().toISOString();
  
  hazard.status = 'confirmed';
  hazard.confirmTime = now;
  hazard.satisfaction = satisfaction;
  hazard.updatedAt = now;
  
  res.json({
    success: true,
    message: '确认完成，感谢您的反馈',
    data: hazard
  });
});

router.get('/stats/summary', (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayHazards = hazards.filter(h => new Date(h.createdAt) >= today);
  const pending = hazards.filter(h => h.status === 'submitted' || h.status === 'assigned').length;
  const processing = hazards.filter(h => h.status === 'processing').length;
  const completed = hazards.filter(h => h.status === 'completed' || h.status === 'confirmed').length;
  const overdue = hazards.filter(h => h.isOverdue).length;
  
  const typeStats = {};
  hazards.forEach(h => {
    if (!typeStats[h.typeName]) {
      typeStats[h.typeName] = 0;
    }
    typeStats[h.typeName]++;
  });
  
  const confirmedCount = hazards.filter(h => h.status === 'confirmed').length;
  const totalSatisfaction = hazards.filter(h => h.satisfaction).reduce((sum, h) => sum + h.satisfaction, 0);
  const avgSatisfaction = confirmedCount > 0 ? (totalSatisfaction / confirmedCount).toFixed(1) : '0.0';
  
  res.json({
    success: true,
    data: {
      total: hazards.length,
      today: todayHazards.length,
      pending,
      processing,
      completed,
      overdue,
      typeStats,
      avgSatisfaction
    }
  });
});

module.exports = router;
