const express = require('express');
const router = express.Router();
const { alarms, hazards, departments, drills, users } = require('../data/mockData');

router.get('/monthly', (req, res) => {
  const { month } = req.query;
  
  const now = new Date();
  const year = now.getFullYear();
  const monthNum = month ? parseInt(month) : now.getMonth() + 1;
  
  const monthStart = new Date(year, monthNum - 1, 1);
  const monthEnd = new Date(year, monthNum, 0, 23, 59, 59);
  
  const monthAlarms = alarms.filter(a => {
    const date = new Date(a.createdAt);
    return date >= monthStart && date <= monthEnd;
  });
  
  const monthHazards = hazards.filter(h => {
    const date = new Date(h.createdAt);
    return date >= monthStart && date <= monthEnd;
  });
  
  const monthDrills = drills.filter(d => {
    const date = new Date(d.startTime);
    return date >= monthStart && date <= monthEnd;
  });
  
  const alarmByType = {};
  monthAlarms.forEach(a => {
    if (!alarmByType[a.typeName]) {
      alarmByType[a.typeName] = { name: a.typeName, count: 0, resolved: 0 };
    }
    alarmByType[a.typeName].count++;
    if (a.status === 'resolved' || a.status === 'closed') {
      alarmByType[a.typeName].resolved++;
    }
  });
  
  const hazardByType = {};
  monthHazards.forEach(h => {
    if (!hazardByType[h.typeName]) {
      hazardByType[h.typeName] = { name: h.typeName, count: 0, completed: 0 };
    }
    hazardByType[h.typeName].count++;
    if (h.status === 'completed' || h.status === 'confirmed') {
      hazardByType[h.typeName].completed++;
    }
  });
  
  const deptPerformance = departments.map(dept => {
    const deptAlarms = monthAlarms.filter(a => a.assignedDeptId === dept.id);
    const deptHazards = monthHazards.filter(h => h.assignedDeptId === dept.id);
    const resolvedAlarms = deptAlarms.filter(a => a.status === 'resolved' || a.status === 'closed');
    
    const withResponse = deptAlarms.filter(a => a.responseTime);
    const avgResponse = withResponse.length > 0 
      ? (withResponse.reduce((sum, a) => sum + a.responseTime, 0) / withResponse.length).toFixed(1)
      : 0;
    
    const resolveRate = deptAlarms.length > 0 
      ? ((resolvedAlarms.length / deptAlarms.length) * 100).toFixed(1)
      : '0.0';
    
    const hazardCompleted = deptHazards.filter(h => h.status === 'completed' || h.status === 'confirmed');
    const hazardFinishRate = deptHazards.length > 0
      ? ((hazardCompleted.length / deptHazards.length) * 100).toFixed(1)
      : '0.0';
    
    return {
      id: dept.id,
      name: dept.name,
      type: dept.type,
      alarmCount: deptAlarms.length,
      alarmResolveRate: parseFloat(resolveRate),
      avgResponseTime: parseFloat(avgResponse),
      hazardCount: deptHazards.length,
      hazardFinishRate: parseFloat(hazardFinishRate),
      totalHandled: deptAlarms.length + deptHazards.length
    };
  });
  
  deptPerformance.sort((a, b) => b.totalHandled - a.totalHandled);
  
  const confirmedHazards = monthHazards.filter(h => h.status === 'confirmed');
  const totalSatisfaction = confirmedHazards.reduce((sum, h) => sum + (h.satisfaction || 0), 0);
  const avgSatisfaction = confirmedHazards.length > 0 
    ? (totalSatisfaction / confirmedHazards.length).toFixed(1)
    : '0.0';
  
  const districtStats = {};
  monthAlarms.forEach(a => {
    if (!districtStats[a.district]) {
      districtStats[a.district] = { name: a.district, alarmCount: 0, hazardCount: 0 };
    }
    districtStats[a.district].alarmCount++;
  });
  monthHazards.forEach(h => {
    if (!districtStats[h.district]) {
      districtStats[h.district] = { name: h.district, alarmCount: 0, hazardCount: 0 };
    }
    districtStats[h.district].hazardCount++;
  });
  
  const districtList = Object.values(districtStats).sort((a, b) => b.alarmCount - a.alarmCount);
  
  const closedAlarms = monthAlarms.filter(a => a.status === 'closed' || a.status === 'resolved');
  const alarmCloseRate = monthAlarms.length > 0 
    ? ((closedAlarms.length / monthAlarms.length) * 100).toFixed(1)
    : '0.0';
  
  const completedHazards = monthHazards.filter(h => h.status === 'completed' || h.status === 'confirmed');
  const hazardCompleteRate = monthHazards.length > 0
    ? ((completedHazards.length / monthHazards.length) * 100).toFixed(1)
    : '0.0';
  
  const registeredUsers = users.filter(u => {
    const date = new Date(u.registerTime);
    return date >= monthStart && date <= monthEnd;
  }).length;
  
  res.json({
    success: true,
    data: {
      month: `${year}年${monthNum}月`,
      summary: {
        totalAlarms: monthAlarms.length,
        totalHazards: monthHazards.length,
        totalDrills: monthDrills.length,
        newUsers: registeredUsers,
        alarmCloseRate: parseFloat(alarmCloseRate),
        hazardCompleteRate: parseFloat(hazardCompleteRate),
        avgSatisfaction: parseFloat(avgSatisfaction),
        avgResponseTime: 8.5
      },
      alarmByType: Object.values(alarmByType),
      hazardByType: Object.values(hazardByType),
      deptPerformance,
      districtStats: districtList,
      drills: monthDrills,
      generatedAt: new Date().toISOString()
    }
  });
});

router.get('/export/monthly', (req, res) => {
  const { month, format = 'json' } = req.query;
  
  const now = new Date();
  const year = now.getFullYear();
  const monthNum = month ? parseInt(month) : now.getMonth() + 1;
  
  const monthStart = new Date(year, monthNum - 1, 1);
  const monthEnd = new Date(year, monthNum, 0, 23, 59, 59);
  
  const monthAlarms = alarms.filter(a => {
    const date = new Date(a.createdAt);
    return date >= monthStart && date <= monthEnd;
  });
  
  const monthHazards = hazards.filter(h => {
    const date = new Date(h.createdAt);
    return date >= monthStart && date <= monthEnd;
  });
  
  const monthDrills = drills.filter(d => {
    const date = new Date(d.startTime);
    return date >= monthStart && date <= monthEnd;
  });
  
  const alarmStats = {};
  monthAlarms.forEach(a => {
    if (!alarmStats[a.typeName]) {
      alarmStats[a.typeName] = { count: 0, resolved: 0, pending: 0 };
    }
    alarmStats[a.typeName].count++;
    if (a.status === 'resolved' || a.status === 'closed') {
      alarmStats[a.typeName].resolved++;
    } else {
      alarmStats[a.typeName].pending++;
    }
  });
  
  const hazardStats = {};
  monthHazards.forEach(h => {
    if (!hazardStats[h.typeName]) {
      hazardStats[h.typeName] = { count: 0, completed: 0, pending: 0 };
    }
    hazardStats[h.typeName].count++;
    if (h.status === 'completed' || h.status === 'confirmed') {
      hazardStats[h.typeName].completed++;
    } else {
      hazardStats[h.typeName].pending++;
    }
  });
  
  const confirmedHazards = monthHazards.filter(h => h.status === 'confirmed');
  const totalSatisfaction = confirmedHazards.reduce((sum, h) => sum + (h.satisfaction || 0), 0);
  const avgSatisfaction = confirmedHazards.length > 0 
    ? parseFloat((totalSatisfaction / confirmedHazards.length).toFixed(1))
    : 0;
  const satisfactionDetail = confirmedHazards.map(h => ({
    workOrderNo: h.workOrderNo,
    title: h.title,
    satisfaction: h.satisfaction,
    confirmedAt: h.confirmTime
  }));
  
  const completedHazards = monthHazards.filter(h => h.status === 'completed' || h.status === 'confirmed');
  const hazardCompletionRate = monthHazards.length > 0
    ? parseFloat(((completedHazards.length / monthHazards.length) * 100).toFixed(1))
    : 0;
  
  const closedAlarms = monthAlarms.filter(a => a.status === 'closed' || a.status === 'resolved');
  const alarmCloseRate = monthAlarms.length > 0
    ? parseFloat(((closedAlarms.length / monthAlarms.length) * 100).toFixed(1))
    : 0;
  
  const deptPerformance = departments.map(dept => {
    const deptAlarms = monthAlarms.filter(a => a.assignedDeptId === dept.id);
    const deptHazards = monthHazards.filter(h => h.assignedDeptId === dept.id);
    const resolvedAlarms = deptAlarms.filter(a => a.status === 'resolved' || a.status === 'closed');
    const completedHazardsDept = deptHazards.filter(h => h.status === 'completed' || h.status === 'confirmed');
    
    const withResponse = deptAlarms.filter(a => a.responseTime);
    const avgResponse = withResponse.length > 0 
      ? parseFloat((withResponse.reduce((sum, a) => sum + a.responseTime, 0) / withResponse.length).toFixed(1))
      : 0;
    
    const alarmResolveRate = deptAlarms.length > 0 
      ? parseFloat(((resolvedAlarms.length / deptAlarms.length) * 100).toFixed(1))
      : 0;
    
    const hazardFinishRate = deptHazards.length > 0
      ? parseFloat(((completedHazardsDept.length / deptHazards.length) * 100).toFixed(1))
      : 0;
    
    const deptConfirmed = deptHazards.filter(h => h.status === 'confirmed');
    const deptSatTotal = deptConfirmed.reduce((sum, h) => sum + (h.satisfaction || 0), 0);
    const deptSatisfaction = deptConfirmed.length > 0
      ? parseFloat((deptSatTotal / deptConfirmed.length).toFixed(1))
      : 0;
    
    const score = parseFloat((
      alarmResolveRate * 0.3 + 
      hazardFinishRate * 0.3 + 
      (avgResponse > 0 ? Math.max(0, 100 - avgResponse * 2) : 80) * 0.2 +
      deptSatisfaction * 20 * 0.2
    ).toFixed(1));
    
    return {
      deptId: dept.id,
      deptName: dept.name,
      deptType: dept.type,
      alarmCount: deptAlarms.length,
      alarmResolveRate,
      hazardCount: deptHazards.length,
      hazardFinishRate,
      avgResponseTime: avgResponse,
      avgSatisfaction: deptSatisfaction,
      totalHandled: deptAlarms.length + deptHazards.length,
      performanceScore: score
    };
  });
  
  deptPerformance.sort((a, b) => b.performanceScore - a.performanceScore);
  deptPerformance.forEach((item, idx) => {
    item.rank = idx + 1;
  });
  
  const districtStats = {};
  monthAlarms.forEach(a => {
    if (!districtStats[a.district]) {
      districtStats[a.district] = { district: a.district, alarmCount: 0, hazardCount: 0, total: 0 };
    }
    districtStats[a.district].alarmCount++;
    districtStats[a.district].total++;
  });
  monthHazards.forEach(h => {
    if (!districtStats[h.district]) {
      districtStats[h.district] = { district: h.district, alarmCount: 0, hazardCount: 0, total: 0 };
    }
    districtStats[h.district].hazardCount++;
    districtStats[h.district].total++;
  });
  const districtList = Object.values(districtStats).sort((a, b) => b.total - a.total);
  
  const data = {
    reportName: `${year}年${monthNum}月安全运营报表`,
    reportPeriod: {
      year,
      month: monthNum,
      startDate: monthStart.toISOString(),
      endDate: monthEnd.toISOString()
    },
    generatedAt: new Date().toISOString(),
    summary: {
      totalAlarms: monthAlarms.length,
      totalHazards: monthHazards.length,
      totalDrills: monthDrills.length,
      alarmCloseRate,
      hazardCompletionRate,
      avgSatisfaction
    },
    alarmStatistics: {
      total: monthAlarms.length,
      closed: closedAlarms.length,
      pending: monthAlarms.length - closedAlarms.length,
      closeRate: alarmCloseRate,
      byType: Object.keys(alarmStats).map(type => ({
        type,
        ...alarmStats[type],
        resolveRate: alarmStats[type].count > 0 
          ? parseFloat(((alarmStats[type].resolved / alarmStats[type].count) * 100).toFixed(1))
          : 0
      })),
      recentAlarms: [...monthAlarms].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 20)
    },
    hazardStatistics: {
      total: monthHazards.length,
      completed: completedHazards.length,
      pending: monthHazards.length - completedHazards.length,
      completionRate: hazardCompletionRate,
      overdue: monthHazards.filter(h => h.isOverdue).length,
      byType: Object.keys(hazardStats).map(type => ({
        type,
        ...hazardStats[type],
        completeRate: hazardStats[type].count > 0
          ? parseFloat(((hazardStats[type].completed / hazardStats[type].count) * 100).toFixed(1))
          : 0
      })),
      satisfaction: {
        avg: avgSatisfaction,
        totalEvaluations: confirmedHazards.length,
        details: satisfactionDetail
      },
      recentHazards: [...monthHazards].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 20)
    },
    departmentPerformance: {
      rankingMethod: '综合评分 = 警情办结率×30% + 隐患办结率×30% + 响应效率×20% + 满意度×20%',
      rankings: deptPerformance
    },
    districtStatistics: districtList,
    drills: monthDrills.map(d => ({
      id: d.id,
      title: d.title,
      type: d.type,
      location: d.location,
      startTime: d.startTime,
      status: d.status,
      participants: d.totalParticipants,
      signed: d.signedCount
    }))
  };
  
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="monthly-report-${year}-${String(monthNum).padStart(2, '0')}.json"`);
  res.setHeader('Cache-Control', 'no-store');
  
  res.send(JSON.stringify(data, null, 2));
});

module.exports = router;
