const { v4: uuidv4 } = require('uuid');

const users = [
  {
    id: 'user-001',
    name: '张三',
    idCard: '110101199001011234',
    phone: '13800138001',
    address: '朝阳区建国路88号',
    avatar: '',
    role: 'citizen',
    registerTime: '2024-01-15 10:30:00',
    isVerified: true
  },
  {
    id: 'user-002',
    name: '李四',
    idCard: '110102199205055678',
    phone: '13800138002',
    address: '海淀区中关村大街1号',
    avatar: '',
    role: 'citizen',
    registerTime: '2024-02-20 14:20:00',
    isVerified: true
  },
  {
    id: 'admin-001',
    name: '管理员',
    idCard: '110101198512120000',
    phone: '13900139000',
    address: '市政府办公大楼',
    avatar: '',
    role: 'admin',
    registerTime: '2023-06-01 09:00:00',
    isVerified: true
  }
];

const departments = [
  { id: 'dept-001', name: '市公安局', type: 'police', contact: '110', address: '东城区东长安街14号', responseCount: 1256, avgResponseTime: 8 },
  { id: 'dept-002', name: '市消防救援支队', type: 'fire', contact: '119', address: '西城区西直门南大街1号', responseCount: 328, avgResponseTime: 6 },
  { id: 'dept-003', name: '市急救中心', type: 'medical', contact: '120', address: '前门西大街1号', responseCount: 592, avgResponseTime: 10 },
  { id: 'dept-004', name: '市城市管理委员会', type: 'urban', contact: '12319', address: '西城区三里河北街甲3号', responseCount: 876, avgResponseTime: 24 },
  { id: 'dept-005', name: '市交通管理局', type: 'traffic', contact: '122', address: '丰台区南三环西路16号', responseCount: 654, avgResponseTime: 15 },
  { id: 'dept-006', name: '朝阳区街道办', type: 'street', contact: '010-65000000', address: '朝阳区日坛北街33号', responseCount: 234, avgResponseTime: 48 }
];

const generateAlarms = () => {
  const alarmTypes = [
    { type: 'public_order', name: '治安事件', deptType: 'police' },
    { type: 'fire', name: '火灾', deptType: 'fire' },
    { type: 'medical', name: '医疗急救', deptType: 'medical' },
    { type: 'traffic', name: '交通事故', deptType: 'traffic' }
  ];
  
  const statuses = ['pending', 'dispatched', 'processing', 'resolved', 'closed'];
  const districts = ['朝阳区', '海淀区', '东城区', '西城区', '丰台区', '石景山区', '通州区', '大兴区'];
  const addresses = [
    '朝阳区建国路88号SOHO现代城',
    '海淀区中关村大街27号中关村大厦',
    '东城区王府井大街138号新东安市场',
    '西城区西单北大街120号西单商场',
    '丰台区南三环西路16号搜宝商务中心',
    '石景山区石景山路22号万商大厦',
    '通州区新华西街58号万达广场',
    '大兴区兴丰大街15号'
  ];
  
  const alarms = [];
  const now = new Date();
  
  for (let i = 0; i < 60; i++) {
    const typeInfo = alarmTypes[Math.floor(Math.random() * alarmTypes.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const district = districts[Math.floor(Math.random() * districts.length)];
    const address = addresses[Math.floor(Math.random() * addresses.length)];
    const dateOffset = Math.floor(Math.random() * 30);
    const hourOffset = Math.floor(Math.random() * 24);
    const alarmTime = new Date(now.getTime() - dateOffset * 24 * 60 * 60 * 1000 - hourOffset * 60 * 60 * 1000);
    
    alarms.push({
      id: `alarm-${1000 + i}`,
      userId: i % 5 === 0 ? 'user-002' : 'user-001',
      userName: i % 5 === 0 ? '李四' : '张三',
      userPhone: i % 5 === 0 ? '13800138002' : '13800138001',
      type: typeInfo.type,
      typeName: typeInfo.name,
      deptType: typeInfo.deptType,
      description: `${typeInfo.name}警情，请尽快处理`,
      address: address,
      district: district,
      location: {
        lat: 39.9042 + (Math.random() - 0.5) * 0.1,
        lng: 116.4074 + (Math.random() - 0.5) * 0.15
      },
      status: status,
      priority: Math.floor(Math.random() * 3) + 1,
      audioUrl: i % 3 === 0 ? `/uploads/audios/alarm-${1000 + i}.mp3` : null,
      photos: i % 2 === 0 ? [
        `/uploads/photos/alarm-${1000 + i}-1.jpg`,
        `/uploads/photos/alarm-${1000 + i}-2.jpg`
      ] : [],
      assignedDeptId: `dept-00${Math.floor(Math.random() * 3) + 1}`,
      assignedDeptName: '',
      dispatchTime: status !== 'pending' ? new Date(alarmTime.getTime() + 2 * 60 * 1000).toISOString() : null,
      responseTime: status === 'processing' || status === 'resolved' || status === 'closed' 
        ? Math.floor(Math.random() * 15) + 3 : null,
      resolveTime: status === 'resolved' || status === 'closed' 
        ? new Date(alarmTime.getTime() + (Math.random() * 120 + 30) * 60 * 1000).toISOString() : null,
      closeTime: status === 'closed' 
        ? new Date(alarmTime.getTime() + (Math.random() * 180 + 60) * 60 * 1000).toISOString() : null,
      handlerName: status !== 'pending' ? `警员${100 + Math.floor(Math.random() * 50)}` : null,
      remark: status === 'closed' ? '已妥善处理' : '',
      createdAt: alarmTime.toISOString(),
      updatedAt: alarmTime.toISOString()
    });
  }
  
  return alarms.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const generateHazards = () => {
  const hazardTypes = [
    { type: 'road_collapse', name: '道路塌陷', deptType: 'urban' },
    { type: 'fire_blockage', name: '消防通道堵塞', deptType: 'fire' },
    { type: 'street_light', name: '路灯故障', deptType: 'urban' },
    { type: 'traffic_facility', name: '交通设施损坏', deptType: 'traffic' },
    { type: 'environmental', name: '环境污染', deptType: 'urban' },
    { type: 'building_safety', name: '建筑安全隐患', deptType: 'street' }
  ];
  
  const statuses = ['submitted', 'assigned', 'processing', 'completed', 'confirmed', 'overdue'];
  const districts = ['朝阳区', '海淀区', '东城区', '西城区', '丰台区', '石景山区'];
  
  const hazards = [];
  const now = new Date();
  
  for (let i = 0; i < 50; i++) {
    const typeInfo = hazardTypes[Math.floor(Math.random() * hazardTypes.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const district = districts[Math.floor(Math.random() * districts.length)];
    const dateOffset = Math.floor(Math.random() * 20);
    const submitTime = new Date(now.getTime() - dateOffset * 24 * 60 * 60 * 1000);
    const deadline = new Date(submitTime.getTime() + (3 + Math.floor(Math.random() * 4)) * 24 * 60 * 60 * 1000);
    
    const deptTypeToIds = {
      'urban': ['dept-004', 'dept-006'],
      'fire': ['dept-002'],
      'traffic': ['dept-005'],
      'street': ['dept-006']
    };
    const possibleDeptIds = deptTypeToIds[typeInfo.deptType] || ['dept-004'];
    const chosenDeptId = possibleDeptIds[Math.floor(Math.random() * possibleDeptIds.length)];
    const idToName = {
      'dept-001': '市公安局',
      'dept-002': '市消防救援支队',
      'dept-003': '市急救中心',
      'dept-004': '市城市管理委员会',
      'dept-005': '市交通管理局',
      'dept-006': '朝阳区街道办',
    };
    const assigned = status !== 'submitted';
    const chosenDeptName = assigned ? (idToName[chosenDeptId] || '') : '';
    
    hazards.push({
      id: `hazard-${2000 + i}`,
      userId: i % 4 === 0 ? 'user-002' : 'user-001',
      userName: i % 4 === 0 ? '李四' : '张三',
      userPhone: i % 4 === 0 ? '13800138002' : '13800138001',
      type: typeInfo.type,
      typeName: typeInfo.name,
      deptType: typeInfo.deptType,
      title: `${typeInfo.name}隐患上报`,
      description: `发现${typeInfo.name}，位置在${district}，请相关部门尽快处理。`,
      address: `${district}${['某某街道', '某某路', '某某小区'][Math.floor(Math.random() * 3)]}${Math.floor(Math.random() * 100)}号`,
      district: district,
      location: {
        lat: 39.9042 + (Math.random() - 0.5) * 0.1,
        lng: 116.4074 + (Math.random() - 0.5) * 0.15
      },
      photos: [
        `/uploads/hazards/hazard-${2000 + i}-1.jpg`,
        `/uploads/hazards/hazard-${2000 + i}-2.jpg`
      ],
      status: status,
      priority: Math.floor(Math.random() * 3) + 1,
      deadline: deadline.toISOString(),
      assignedDeptId: assigned ? chosenDeptId : '',
      assignedDeptName: chosenDeptName,
      workOrderNo: `WO${Date.now()}${i}`,
      assignTime: status !== 'submitted' ? new Date(submitTime.getTime() + 4 * 60 * 60 * 1000).toISOString() : null,
      processStartTime: status === 'processing' || status === 'completed' || status === 'confirmed'
        ? new Date(submitTime.getTime() + 8 * 60 * 60 * 1000).toISOString() : null,
      completeTime: status === 'completed' || status === 'confirmed'
        ? new Date(submitTime.getTime() + (24 + Math.random() * 48) * 60 * 60 * 1000).toISOString() : null,
      confirmTime: status === 'confirmed'
        ? new Date(submitTime.getTime() + (48 + Math.random() * 24) * 60 * 60 * 1000).toISOString() : null,
      satisfaction: status === 'confirmed' ? Math.floor(Math.random() * 2) + 4 : null,
      handlerName: status !== 'submitted' ? `工作人员${200 + Math.floor(Math.random() * 50)}` : null,
      processRemark: status === 'completed' || status === 'confirmed' ? '已完成隐患排查和整改工作' : '',
      createdAt: submitTime.toISOString(),
      updatedAt: submitTime.toISOString(),
      isOverdue: status === 'overdue' || (deadline < now && status !== 'confirmed'),
      upgradeLevel: status === 'overdue' ? Math.floor(Math.random() * 2) + 1 : 0
    });
  }
  
  return hazards.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const generateDrills = () => {
  const drillTypes = ['消防演练', '地震演练', '反恐演练', '医疗急救演练', '综合应急演练'];
  const statuses = ['draft', 'published', 'ongoing', 'completed'];
  
  const drills = [];
  const now = new Date();
  
  for (let i = 0; i < 12; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const type = drillTypes[Math.floor(Math.random() * drillTypes.length)];
    const dateOffset = Math.floor(Math.random() * 60) - 30;
    const startTime = new Date(now.getTime() + dateOffset * 24 * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + 3 * 60 * 60 * 1000);
    
    const signedP1 = status === 'completed' || Math.random() > 0.3;
    const signedP2 = status === 'completed' || Math.random() > 0.2;
    const signedP3 = status === 'completed' || Math.random() > 0.4;
    const submittedP1 = signedP1 && (status === 'completed' || Math.random() > 0.4);
    const submittedP2 = signedP2 && (status === 'completed' || Math.random() > 0.3);
    const submittedP3 = signedP3 && (status === 'completed' || Math.random() > 0.5);
    
    const startStr = startTime.toISOString();
    const submit1Str = submittedP1 ? new Date(startTime.getTime() + 30 * 60 * 1000).toISOString() : null;
    const submit2Str = submittedP2 ? new Date(startTime.getTime() + 45 * 60 * 1000).toISOString() : null;
    const submit3Str = submittedP3 ? new Date(startTime.getTime() + 60 * 60 * 1000).toISOString() : null;
    
    const participants = [
      { deptId: 'dept-001', deptName: '市公安局', signed: signedP1, signTime: signedP1 ? startStr : null, submitted: submittedP1, submitTime: submit1Str },
      { deptId: 'dept-002', deptName: '市消防救援支队', signed: signedP2, signTime: signedP2 ? startStr : null, submitted: submittedP2, submitTime: submit2Str },
      { deptId: 'dept-003', deptName: '市急救中心', signed: signedP3, signTime: signedP3 ? startStr : null, submitted: submittedP3, submitTime: submit3Str }
    ];
    
    const signedCount = participants.filter(p => p.signed).length;
    const submittedCount = participants.filter(p => p.submitted).length;
    
    drills.push({
      id: `drill-${3000 + i}`,
      title: `${type}演练 - ${['春季', '夏季', '秋季', '冬季'][Math.floor(Math.random() * 4)]}季专项`,
      type: type,
      description: `为提高${type}应急处置能力，特组织本次演练活动。请各参演单位按照预案要求，认真组织，确保演练取得实效。`,
      location: `${['朝阳区', '海淀区', '东城区'][Math.floor(Math.random() * 3)]}某某区域`,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      status: status,
      organizer: '市应急管理局',
      creator: 'admin-001',
      creatorName: '管理员',
      participants: participants,
      totalParticipants: participants.length,
      signedCount: signedCount,
      submittedCount: submittedCount,
      actionGuides: [
        { id: 'guide-1', title: '先期处置流程', content: '发现险情后第一时间上报...' },
        { id: 'guide-2', title: '人员疏散方案', content: '按照预定路线有序疏散...' },
        { id: 'guide-3', title: '现场救援要点', content: '确保人身安全前提下开展救援...' }
      ],
      summary: status === 'completed' ? {
        content: '本次演练取得圆满成功，各单位配合默契，达到了预期效果。通过演练，检验了应急预案的可行性，提高了各部门协同作战能力。',
        issues: '部分单位响应速度有待提高，通讯设备需要升级。',
        improvements: '建议增加演练频次，加强信息化建设。',
        completedAt: endTime.toISOString()
      } : null,
      createdAt: new Date(startTime.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  return drills.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
};

const alarms = generateAlarms();
const hazards = generateHazards();
const drills = generateDrills();

module.exports = {
  users,
  departments,
  alarms,
  hazards,
  drills
};
