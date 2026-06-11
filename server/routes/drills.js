const express = require('express');
const router = express.Router();
const { drills } = require('../data/mockData');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
  const { status, type, page = 1, pageSize = 10 } = req.query;
  
  let filtered = [...drills];
  
  if (status) {
    filtered = filtered.filter(d => d.status === status);
  }
  if (type) {
    filtered = filtered.filter(d => d.type === type);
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
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  res.json({
    success: true,
    data: drill
  });
});

router.post('/', (req, res) => {
  const { title, type, description, location, startTime, endTime, participants, actionGuides } = req.body;

  const normalizedParticipants = (participants || []).map(p => ({
    deptId: p.deptId,
    deptName: p.deptName,
    signed: !!p.signed,
    signTime: p.signTime || null,
    submitted: !!p.submitted,
    submitTime: p.submitTime || null,
    recordContent: p.recordContent || null,
    recordAttachments: p.recordAttachments || []
  }));
  
  const newDrill = {
    id: 'drill-' + uuidv4(),
    title,
    type: type || '综合应急演练',
    description: description || '',
    location,
    startTime,
    endTime,
    status: 'draft',
    organizer: '市应急管理局',
    creator: 'admin-001',
    creatorName: '管理员',
    participants: normalizedParticipants,
    totalParticipants: normalizedParticipants.length,
    signedCount: normalizedParticipants.filter(p => p.signed).length,
    submittedCount: normalizedParticipants.filter(p => p.submitted).length,
    actionGuides: actionGuides || [],
    summary: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  drills.unshift(newDrill);
  
  res.status(201).json({
    success: true,
    message: '演练创建成功',
    data: newDrill
  });
});

router.put('/:id', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  const { title, type, description, location, startTime, endTime, participants, actionGuides, status } = req.body;
  
  if (title) drill.title = title;
  if (type) drill.type = type;
  if (description) drill.description = description;
  if (location) drill.location = location;
  if (startTime) drill.startTime = startTime;
  if (endTime) drill.endTime = endTime;
  if (participants) {
    drill.participants = participants.map(p => ({
      deptId: p.deptId,
      deptName: p.deptName,
      signed: !!p.signed,
      signTime: p.signTime || null,
      submitted: !!p.submitted,
      submitTime: p.submitTime || null,
      recordContent: p.recordContent || null,
      recordAttachments: p.recordAttachments || []
    }));
    drill.totalParticipants = drill.participants.length;
    drill.signedCount = drill.participants.filter(p => p.signed).length;
    drill.submittedCount = drill.participants.filter(p => p.submitted).length;
  }
  if (actionGuides) drill.actionGuides = actionGuides;
  if (status) drill.status = status;
  
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '更新成功',
    data: drill
  });
});

router.post('/:id/publish', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  drill.status = 'published';
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '演练已发布，通知已推送至各参演单位',
    data: drill
  });
});

router.post('/:id/start', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  if (drill.status !== 'published') {
    return res.status(400).json({ success: false, message: '只有已发布的演练才能开始' });
  }
  
  drill.status = 'ongoing';
  drill.startedAt = new Date().toISOString();
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '演练已开始',
    data: drill
  });
});

router.post('/:id/signin', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  const { deptId } = req.body;
  const participant = drill.participants.find(p => p.deptId === deptId);
  
  if (!participant) {
    return res.status(400).json({ success: false, message: '该部门未参与此次演练' });
  }
  
  if (participant.signed) {
    return res.json({ success: true, message: '已签到', data: drill });
  }
  
  participant.signed = true;
  participant.signTime = new Date().toISOString();
  drill.signedCount = drill.participants.filter(p => p.signed).length;
  drill.submittedCount = drill.participants.filter(p => p.submitted).length;
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '签到成功',
    data: drill
  });
});

router.post('/:id/record', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  const { deptId, deptName, content, attachments } = req.body;
  let participant = drill.participants.find(p => p.deptId === deptId);
  
  if (!participant) {
    participant = {
      deptId,
      deptName: deptName || '',
      signed: false,
      signTime: null,
      submitted: false,
      submitTime: null,
      recordContent: null,
      recordAttachments: []
    };
    drill.participants.push(participant);
  }
  
  if (!participant.signed) {
    participant.signed = true;
    participant.signTime = new Date().toISOString();
  }
  
  participant.submitted = true;
  participant.submitTime = new Date().toISOString();
  participant.recordContent = content || '';
  participant.recordAttachments = attachments || [];
  
  drill.totalParticipants = drill.participants.length;
  drill.signedCount = drill.participants.filter(p => p.signed).length;
  drill.submittedCount = drill.participants.filter(p => p.submitted).length;
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '演练记录已提交',
    data: drill
  });
});

router.post('/:id/summary', (req, res) => {
  const drill = drills.find(d => d.id === req.params.id);
  if (!drill) {
    return res.status(404).json({ success: false, message: '演练不存在' });
  }
  
  const { content, issues, improvements } = req.body;
  
  drill.status = 'completed';
  drill.summary = {
    content,
    issues,
    improvements,
    completedAt: new Date().toISOString()
  };
  drill.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '演练总结已生成',
    data: drill
  });
});

module.exports = router;
