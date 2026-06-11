const express = require('express');
const router = express.Router();
const { alarms, hazards, departments, drills } = require('../data/mockData');

function applyFilters(dataList, req, dateField = 'createdAt') {
  const { district, startDate, endDate, days } = req.query;
  let result = [...dataList];

  if (district) {
    result = result.filter(item => item.district === district);
  }

  if (days) {
    const numDays = parseInt(days);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - numDays + 1);
    cutoff.setHours(0, 0, 0, 0);
    result = result.filter(item => new Date(item[dateField]) >= cutoff);
  }

  if (startDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    result = result.filter(item => new Date(item[dateField]) >= start);
  }

  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    result = result.filter(item => new Date(item[dateField]) <= end);
  }

  return result;
}

router.get('/overview', (req, res) => {
  const { district } = req.query;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allAlarms = applyFilters(alarms, req);
  const allHazards = applyFilters(hazards, req);

  const todayAlarms = allAlarms.filter(a => new Date(a.createdAt) >= today);
  const todayHazards = allHazards.filter(h => new Date(h.createdAt) >= today);

  const pendingAlarms = allAlarms.filter(a => a.status === 'pending' || a.status === 'dispatched').length;
  const pendingHazards = allHazards.filter(h => h.status === 'submitted' || h.status === 'assigned').length;
  const overdueHazards = allHazards.filter(h => h.isOverdue).length;

  const closedAlarms = allAlarms.filter(a => a.status === 'closed' || a.status === 'resolved').length;
  const alarmCloseRate = allAlarms.length > 0 ? ((closedAlarms / allAlarms.length) * 100).toFixed(1) : '0.0';

  const confirmedHazards = allHazards.filter(h => h.status === 'confirmed').length;
  const hazardCloseRate = allHazards.length > 0 ? ((confirmedHazards / allHazards.length) * 100).toFixed(1) : '0.0';

  const avgResponseTime = (() => {
    const withResponse = allAlarms.filter(a => a.responseTime);
    if (withResponse.length === 0) return 0;
    return (withResponse.reduce((sum, a) => sum + a.responseTime, 0) / withResponse.length).toFixed(1);
  })();

  const ongoingDrills = drills.filter(d => d.status === 'ongoing').length;

  res.json({
    success: true,
    data: {
      todayAlarms: todayAlarms.length,
      todayHazards: todayHazards.length,
      pendingAlarms,
      pendingHazards,
      overdueHazards,
      alarmCloseRate: parseFloat(alarmCloseRate),
      hazardCloseRate: parseFloat(hazardCloseRate),
      avgResponseTime: parseFloat(avgResponseTime),
      ongoingDrills,
      totalDepartments: departments.length,
      totalAlarms: allAlarms.length,
      totalHazards: allHazards.length,
      appliedFilters: {
        district: district || null
      }
    }
  });
});

router.get('/alarm-trend', (req, res) => {
  const { days = 7, district, startDate, endDate } = req.query;
  const numDays = parseInt(days);
  const result = [];

  const filteredAlarms = applyFilters(alarms, req);

  let dates = [];
  if (startDate && endDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    const cursor = new Date(start);
    while (cursor <= end) {
      dates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    for (let i = numDays - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      dates.push(date);
    }
  }

  dates.forEach((date) => {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const dayAlarms = filteredAlarms.filter(a => {
      const alarmDate = new Date(a.createdAt);
      return alarmDate >= date && alarmDate < nextDate;
    });

    const publicOrder = dayAlarms.filter(a => a.type === 'public_order').length;
    const fire = dayAlarms.filter(a => a.type === 'fire').length;
    const medical = dayAlarms.filter(a => a.type === 'medical').length;
    const traffic = dayAlarms.filter(a => a.type === 'traffic').length;

    result.push({
      date: date.toISOString().split('T')[0],
      total: dayAlarms.length,
      publicOrder,
      fire,
      medical,
      traffic
    });
  });

  res.json({
    success: true,
    data: result,
    appliedFilters: { district: district || null, days: numDays, startDate: startDate || null, endDate: endDate || null }
  });
});

router.get('/hazard-trend', (req, res) => {
  const { days = 7, district, startDate, endDate } = req.query;
  const numDays = parseInt(days);
  const result = [];

  const filteredHazards = applyFilters(hazards, req);

  let dates = [];
  if (startDate && endDate) {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    const cursor = new Date(start);
    while (cursor <= end) {
      dates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    for (let i = numDays - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      dates.push(date);
    }
  }

  dates.forEach((date) => {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const dayHazards = filteredHazards.filter(h => {
      const hazardDate = new Date(h.createdAt);
      return hazardDate >= date && hazardDate < nextDate;
    });

    result.push({
      date: date.toISOString().split('T')[0],
      total: dayHazards.length,
      submitted: dayHazards.filter(h => h.status === 'submitted').length,
      processing: dayHazards.filter(h => h.status === 'processing' || h.status === 'assigned').length,
      completed: dayHazards.filter(h => h.status === 'completed' || h.status === 'confirmed').length
    });
  });

  res.json({
    success: true,
    data: result,
    appliedFilters: { district: district || null, days: numDays }
  });
});

router.get('/heatmap', (req, res) => {
  const { district } = req.query;
  const districts = [
    { name: '朝阳区', value: 0, lat: 39.9219, lng: 116.4436 },
    { name: '海淀区', value: 0, lat: 39.9599, lng: 116.2983 },
    { name: '东城区', value: 0, lat: 39.9284, lng: 116.4165 },
    { name: '西城区', value: 0, lat: 39.9128, lng: 116.3654 },
    { name: '丰台区', value: 0, lat: 39.8571, lng: 116.2871 },
    { name: '石景山区', value: 0, lat: 39.9056, lng: 116.2229 },
    { name: '通州区', value: 0, lat: 39.9092, lng: 116.6579 },
    { name: '大兴区', value: 0, lat: 39.7289, lng: 116.3381 }
  ];

  const filteredAlarms = applyFilters(alarms, req);

  filteredAlarms.forEach(a => {
    const district = districts.find(d => d.name === a.district);
    if (district) {
      district.value++;
    }
  });

  let result = districts;
  if (district) {
    result = districts.filter(d => d.name === district);
  }

  res.json({
    success: true,
    data: result,
    appliedFilters: { district: district || null }
  });
});

router.get('/department-ranking', (req, res) => {
  const { district } = req.query;

  const filteredAlarms = applyFilters(alarms, req);
  const filteredHazards = applyFilters(hazards, req);

  const deptStats = departments.map(dept => {
    const deptAlarms = filteredAlarms.filter(a => a.assignedDeptId === dept.id);
    const deptHazards = filteredHazards.filter(h => h.assignedDeptId === dept.id);
    const resolvedAlarms = deptAlarms.filter(a => a.status === 'resolved' || a.status === 'closed');

    const withResponse = deptAlarms.filter(a => a.responseTime);
    const avgResponse = withResponse.length > 0 
      ? (withResponse.reduce((sum, a) => sum + a.responseTime, 0) / withResponse.length).toFixed(1)
      : 0;

    const resolveRate = deptAlarms.length > 0 
      ? ((resolvedAlarms.length / deptAlarms.length) * 100).toFixed(1)
      : '0.0';

    return {
      id: dept.id,
      name: dept.name,
      type: dept.type,
      totalCount: deptAlarms.length + deptHazards.length,
      alarmCount: deptAlarms.length,
      hazardCount: deptHazards.length,
      resolvedCount: resolvedAlarms.length,
      resolveRate: parseFloat(resolveRate),
      avgResponseTime: parseFloat(avgResponse),
      contact: dept.contact
    };
  });

  deptStats.sort((a, b) => b.resolveRate - a.resolveRate);

  res.json({
    success: true,
    data: deptStats,
    appliedFilters: { district: district || null }
  });
});

router.get('/alarm-types', (req, res) => {
  const typeStats = {};
  const filteredAlarms = applyFilters(alarms, req);

  filteredAlarms.forEach(a => {
    if (!typeStats[a.typeName]) {
      typeStats[a.typeName] = {
        name: a.typeName,
        type: a.type,
        count: 0,
        resolved: 0,
        pending: 0
      };
    }
    typeStats[a.typeName].count++;
    if (a.status === 'resolved' || a.status === 'closed') {
      typeStats[a.typeName].resolved++;
    } else {
      typeStats[a.typeName].pending++;
    }
  });

  const result = Object.values(typeStats).sort((a, b) => b.count - a.count);

  res.json({
    success: true,
    data: result
  });
});

router.get('/prediction', (req, res) => {
  const { days = 7, district } = req.query;
  const numDays = parseInt(days);
  const result = [];

  const holidayEffect = {
    '2025-01-01': 1.3,
    '2025-01-28': 1.5,
    '2025-01-29': 1.5,
    '2025-01-30': 1.4,
    '2025-04-04': 1.2,
    '2025-05-01': 1.4,
    '2025-06-22': 1.15,
    '2025-10-01': 1.5,
    '2025-10-02': 1.5,
    '2025-10-03': 1.4,
    '2025-10-04': 1.3,
    '2025-10-05': 1.3,
    '2025-10-06': 1.2,
    '2025-10-07': 1.2,
    '2026-01-01': 1.3,
    '2026-02-16': 1.5,
    '2026-02-17': 1.5,
    '2026-02-18': 1.4,
    '2026-04-05': 1.2,
    '2026-05-01': 1.4,
    '2026-06-21': 1.15,
    '2026-10-01': 1.5,
    '2026-10-02': 1.5,
    '2026-10-03': 1.4,
    '2026-10-04': 1.3,
    '2026-10-05': 1.3,
    '2026-10-06': 1.2,
    '2026-10-07': 1.2
  };

  const filteredAlarms = applyFilters(alarms, req);
  const baseDaily = Math.round(filteredAlarms.length / 30) || 3;

  for (let i = 0; i < numDays; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];
    const dayOfWeek = date.getDay();

    let multiplier = 1;

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      multiplier = 1.15;
    }

    if (holidayEffect[dateStr]) {
      multiplier = holidayEffect[dateStr];
    }

    const variation = 0.9 + Math.random() * 0.2;
    const predicted = Math.round(baseDaily * multiplier * variation);

    result.push({
      date: dateStr,
      predicted,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      isHoliday: !!holidayEffect[dateStr]
    });
  }

  const suggestions = [
    { type: 'police_deployment', content: `预测${district || '全市'}未来一周警情${district ? '区域' : ''}态势，建议增加巡逻警力15%` },
    { type: 'hazard_check', content: '夏季高温期间，建议加强消防通道堵塞隐患排查，重点检查餐饮密集区域' },
    { type: 'traffic', content: '工作日早高峰预计交通事故上升10%，建议增派交警值守主要路口' },
    { type: 'holiday', content: '临近节假日，建议加强商圈、景区等重点区域安保力量' }
  ];

  const totalPredicted = result.reduce((sum, d) => sum + d.predicted, 0);

  res.json({
    success: true,
    data: {
      daily: result,
      totalPredicted,
      avgDaily: Math.round(totalPredicted / numDays),
      suggestions,
      confidence: 0.85,
      appliedFilters: { district: district || null, days: numDays }
    }
  });
});

function computeOverviewStats(dataAlarms, dataHazards) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allAlarms = [...dataAlarms];
  const allHazards = [...dataHazards];

  const todayAlarms = allAlarms.filter(a => new Date(a.createdAt) >= today);
  const todayHazards = allHazards.filter(h => new Date(h.createdAt) >= today);

  const pendingAlarms = allAlarms.filter(a => a.status === 'pending' || a.status === 'dispatched').length;
  const pendingHazards = allHazards.filter(h => h.status === 'submitted' || h.status === 'assigned').length;
  const overdueHazards = allHazards.filter(h => h.isOverdue).length;

  const closedAlarms = allAlarms.filter(a => a.status === 'closed' || a.status === 'resolved').length;
  const alarmCloseRate = allAlarms.length > 0 ? ((closedAlarms / allAlarms.length) * 100).toFixed(1) : '0.0';

  const confirmedHazards = allHazards.filter(h => h.status === 'confirmed').length;
  const hazardCloseRate = allHazards.length > 0 ? ((confirmedHazards / allHazards.length) * 100).toFixed(1) : '0.0';

  const avgResponseTime = (() => {
    const withResponse = allAlarms.filter(a => a.responseTime);
    if (withResponse.length === 0) return 0;
    return (withResponse.reduce((sum, a) => sum + a.responseTime, 0) / withResponse.length).toFixed(1);
  })();

  const avgSatisfaction = (() => {
    const withSat = [...allAlarms, ...allHazards].filter(x => x.satisfaction);
    if (withSat.length === 0) return 0;
    return (withSat.reduce((sum, x) => sum + x.satisfaction, 0) / withSat.length).toFixed(1);
  })();

  return {
    totalAlarms: allAlarms.length,
    totalHazards: allHazards.length,
    todayAlarms: todayAlarms.length,
    todayHazards: todayHazards.length,
    pendingAlarms,
    pendingHazards,
    overdueHazards,
    alarmCloseRate,
    hazardCloseRate,
    avgResponseTime: parseFloat(avgResponseTime),
    avgSatisfaction: parseFloat(avgSatisfaction)
  };
}

function getDateRangeBoundary(req) {
  const { startDate, endDate, days } = req.query;
  if (startDate && endDate) {
    const s = new Date(startDate); s.setHours(0, 0, 0, 0);
    const e = new Date(endDate); e.setHours(23, 59, 59, 999);
    return { start: s, end: e };
  }
  const num = parseInt(days) || 7;
  const e = new Date(); e.setHours(23, 59, 59, 999);
  const s = new Date();
  s.setDate(s.getDate() - num + 1);
  s.setHours(0, 0, 0, 0);
  return { start: s, end: e };
}

function computeAlarmTypes(dataAlarms) {
  const typeStats = {};
  dataAlarms.forEach(a => {
    if (!typeStats[a.typeName]) {
      typeStats[a.typeName] = { name: a.typeName, type: a.type, count: 0, resolved: 0, pending: 0 };
    }
    typeStats[a.typeName].count++;
    if (a.status === 'resolved' || a.status === 'closed') {
      typeStats[a.typeName].resolved++;
    } else {
      typeStats[a.typeName].pending++;
    }
  });
  return Object.values(typeStats).sort((a, b) => b.count - a.count);
}

function computeHazardStats(dataHazards) {
  const typeStats = {};
  dataHazards.forEach(h => {
    if (!typeStats[h.typeName]) {
      typeStats[h.typeName] = { name: h.typeName, type: h.type, count: 0, completed: 0, pending: 0 };
    }
    typeStats[h.typeName].count++;
    if (h.status === 'completed' || h.status === 'confirmed') {
      typeStats[h.typeName].completed++;
    } else {
      typeStats[h.typeName].pending++;
    }
  });
  const list = Object.values(typeStats).sort((a, b) => b.count - a.count);
  const total = list.reduce((s, x) => s + x.count, 0);
  const completed = list.reduce((s, x) => s + x.completed, 0);
  const completeRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';
  return { list, total, completed, completeRate };
}

function computeDeptRanking(dataAlarms, dataHazards) {
  const { departments: deptList } = require('../data/mockData');
  const deptMap = {};
  deptList.forEach(dept => {
    deptMap[dept.id] = {
      deptId: dept.id,
      deptName: dept.name,
      resolved: 0,
      total: 0,
      avgResponse: 0,
      responseCount: 0
    };
  });

  dataAlarms.forEach(a => {
    if (!a.handlerDeptId || !deptMap[a.handlerDeptId]) return;
    deptMap[a.handlerDeptId].total++;
    if (a.status === 'resolved' || a.status === 'closed') {
      deptMap[a.handlerDeptId].resolved++;
    }
    if (a.responseTime) {
      deptMap[a.handlerDeptId].avgResponse += a.responseTime;
      deptMap[a.handlerDeptId].responseCount++;
    }
  });

  dataHazards.forEach(h => {
    if (!h.assignedDeptId || !deptMap[h.assignedDeptId]) return;
    deptMap[h.assignedDeptId].total++;
    if (h.status === 'completed' || h.status === 'confirmed') {
      deptMap[h.assignedDeptId].resolved++;
    }
  });

  return Object.values(deptMap).filter(d => d.total > 0).map(dept => ({
    ...dept,
    resolveRate: dept.total > 0 ? ((dept.resolved / dept.total) * 100).toFixed(1) : '0.0',
    avgResponse: dept.responseCount > 0 ? parseFloat((dept.avgResponse / dept.responseCount).toFixed(1)) : 0
  })).sort((a, b) => parseFloat(b.resolveRate) - parseFloat(a.resolveRate));
}

router.get('/comparison', (req, res) => {
  const { district } = req.query;

  const { start: curStart, end: curEnd } = getDateRangeBoundary(req);
  const curRangeDays = Math.ceil((curEnd - curStart) / (24 * 60 * 60 * 1000)) || 1;

  const prevEnd = new Date(curStart);
  prevEnd.setDate(prevEnd.getDate() - 1);
  prevEnd.setHours(23, 59, 59, 999);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - curRangeDays + 1);
  prevStart.setHours(0, 0, 0, 0);

  function filterByRange(list, s, e, dateField = 'createdAt') {
    return list.filter(item => {
      const d = new Date(item[dateField]);
      return d >= s && d <= e;
    });
  }

  function filterByDistrict(list) {
    if (!district) return list;
    return list.filter(item => item.district === district);
  }

  const districtAlarms = filterByDistrict(alarms);
  const districtHazards = filterByDistrict(hazards);

  const curAlarms = filterByRange(districtAlarms, curStart, curEnd);
  const curHazards = filterByRange(districtHazards, curStart, curEnd);
  const prevAlarms = filterByRange(districtAlarms, prevStart, prevEnd);
  const prevHazards = filterByRange(districtHazards, prevStart, prevEnd);

  const curOverview = computeOverviewStats(curAlarms, curHazards);
  const prevOverview = computeOverviewStats(prevAlarms, prevHazards);

  const curAlarmTypes = computeAlarmTypes(curAlarms);
  const prevAlarmTypes = computeAlarmTypes(prevAlarms);
  const alarmTypesMap = {};
  [...curAlarmTypes, ...prevAlarmTypes].forEach(t => {
    if (!alarmTypesMap[t.type]) {
      alarmTypesMap[t.type] = { name: t.name, type: t.type, current: 0, previous: 0 };
    }
  });
  curAlarmTypes.forEach(t => { if (alarmTypesMap[t.type]) alarmTypesMap[t.type].current = t.count; });
  prevAlarmTypes.forEach(t => { if (alarmTypesMap[t.type]) alarmTypesMap[t.type].previous = t.count; });

  const curHazard = computeHazardStats(curHazards);
  const prevHazard = computeHazardStats(prevHazards);

  const curDept = computeDeptRanking(curAlarms, curHazards);
  const prevDept = computeDeptRanking(prevAlarms, prevHazards);
  const deptMap = {};
  [...curDept, ...prevDept].forEach(d => {
    if (!deptMap[d.deptId]) {
      deptMap[d.deptId] = { deptId: d.deptId, deptName: d.deptName, currentRate: 0, currentTotal: 0, previousRate: 0, previousTotal: 0 };
    }
  });
  curDept.forEach(d => { if (deptMap[d.deptId]) { deptMap[d.deptId].currentRate = parseFloat(d.resolveRate); deptMap[d.deptId].currentTotal = d.total; } });
  prevDept.forEach(d => { if (deptMap[d.deptId]) { deptMap[d.deptId].previousRate = parseFloat(d.resolveRate); deptMap[d.deptId].previousTotal = d.total; } });

  function diff(cur, prev) {
    const c = Number(cur) || 0;
    const p = Number(prev) || 0;
    if (p === 0 && c === 0) return 0;
    if (p === 0) return 100;
    return parseFloat(((c - p) / p * 100).toFixed(1));
  }

  res.json({
    success: true,
    data: {
      currentRange: {
        start: curStart.toISOString().split('T')[0],
        end: curEnd.toISOString().split('T')[0],
        days: curRangeDays
      },
      previousRange: {
        start: prevStart.toISOString().split('T')[0],
        end: prevEnd.toISOString().split('T')[0],
        days: curRangeDays
      },
      overview: {
        current: curOverview,
        previous: prevOverview,
        diff: {
          totalAlarms: diff(curOverview.totalAlarms, prevOverview.totalAlarms),
          totalHazards: diff(curOverview.totalHazards, prevOverview.totalHazards),
          pendingAlarms: diff(curOverview.pendingAlarms, prevOverview.pendingAlarms),
          pendingHazards: diff(curOverview.pendingHazards, prevOverview.pendingHazards),
          alarmCloseRate: diff(curOverview.alarmCloseRate, prevOverview.alarmCloseRate),
          hazardCloseRate: diff(curOverview.hazardCloseRate, prevOverview.hazardCloseRate),
          avgResponseTime: diff(curOverview.avgResponseTime, prevOverview.avgResponseTime),
          avgSatisfaction: diff(curOverview.avgSatisfaction, prevOverview.avgSatisfaction)
        }
      },
      alarmTypes: Object.values(alarmTypesMap).sort((a, b) => b.current - a.current).map(t => ({
        ...t,
        diff: diff(t.current, t.previous)
      })),
      hazard: {
        current: curHazard,
        previous: prevHazard,
        diff: {
          total: diff(curHazard.total, prevHazard.total),
          completed: diff(curHazard.completed, prevHazard.completed),
          completeRate: diff(curHazard.completeRate, prevHazard.completeRate)
        }
      },
      departments: Object.values(deptMap).sort((a, b) => b.currentRate - a.currentRate).map(d => ({
        ...d,
        rateDiff: parseFloat((d.currentRate - d.previousRate).toFixed(1))
      }))
    }
  });
});

module.exports = router;
