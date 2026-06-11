import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Spin, message, DatePicker, Select, Space, Button } from 'antd';
import { 
  BellOutlined, 
  WarningOutlined, 
  ClockCircleOutlined, 
  SafetyOutlined,
  TeamOutlined,
  RiseOutlined,
  FallOutlined,
  FireOutlined,
  FilterOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { dashboardAPI } from '../../services/api';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

const DISTRICT_OPTIONS = [
  { value: 'all', label: '全部区域' },
  { value: '朝阳区', label: '朝阳区' },
  { value: '海淀区', label: '海淀区' },
  { value: '东城区', label: '东城区' },
  { value: '西城区', label: '西城区' },
  { value: '丰台区', label: '丰台区' },
];

const DAYS_OPTIONS = [
  { value: 7, label: '近7天' },
  { value: 14, label: '近14天' },
  { value: 30, label: '近30天' },
];

function Dashboard() {
  const [overview, setOverview] = useState({});
  const [alarmTrend, setAlarmTrend] = useState([]);
  const [hazardTrend, setHazardTrend] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [deptRanking, setDeptRanking] = useState([]);
  const [alarmTypes, setAlarmTypes] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);

  const [district, setDistrict] = useState('all');
  const [days, setDays] = useState(7);
  const [dateRange, setDateRange] = useState(null);

  const hasDateRange = dateRange && dateRange.length === 2;

  const trendDays = useMemo(() => {
    if (hasDateRange) {
      const diff = dateRange[1].diff(dateRange[0], 'day') + 1;
      return Math.max(diff, 1);
    }
    return days;
  }, [days, dateRange, hasDateRange]);

  const timeLabel = useMemo(() => {
    if (hasDateRange) {
      return `${dateRange[0].format('YYYY-MM-DD')} ~ ${dateRange[1].format('MM-DD')}`;
    }
    return `近${days}天`;
  }, [days, dateRange, hasDateRange]);

  const shortTimeLabel = useMemo(() => {
    if (hasDateRange) {
      return `${dateRange[0].format('MM-DD')} ~ ${dateRange[1].format('MM-DD')}`;
    }
    return `近${days}日`;
  }, [days, dateRange, hasDateRange]);

  const buildCommonParams = useCallback(() => {
    const params = {};
    if (district && district !== 'all') {
      params.district = district;
    }
    if (hasDateRange) {
      params.startDate = dateRange[0].format('YYYY-MM-DD');
      params.endDate = dateRange[1].format('YYYY-MM-DD');
    } else {
      params.days = days;
    }
    return params;
  }, [district, days, dateRange, hasDateRange]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const commonParams = buildCommonParams();
      const trendParams = { ...commonParams };
      if (!hasDateRange) {
        trendParams.days = days;
      }
      const [overviewRes, alarmTrendRes, hazardTrendRes, heatmapRes, deptRes, typesRes, comparisonRes] = await Promise.all([
        dashboardAPI.getOverview(commonParams),
        dashboardAPI.getAlarmTrend(trendDays, trendParams),
        dashboardAPI.getHazardTrend(trendDays, trendParams),
        dashboardAPI.getHeatmap(commonParams),
        dashboardAPI.getDeptRanking(commonParams),
        dashboardAPI.getAlarmTypes(commonParams),
        dashboardAPI.getComparison(commonParams),
      ]);
      
      if (overviewRes.success) setOverview(overviewRes.data);
      if (alarmTrendRes.success) setAlarmTrend(alarmTrendRes.data);
      if (hazardTrendRes.success) setHazardTrend(hazardTrendRes.data);
      if (heatmapRes.success) setHeatmap(heatmapRes.data);
      if (deptRes.success) setDeptRanking(deptRes.data);
      if (typesRes.success) setAlarmTypes(typesRes.data);
      if (comparisonRes.success) setComparison(comparisonRes.data);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  }, [buildCommonParams, trendDays, days, hasDateRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDistrictChange = (value) => {
    setDistrict(value);
  };

  const handleDaysChange = (value) => {
    setDays(value);
    if (dateRange) {
      setDateRange(null);
    }
  };

  const handleDateChange = (dates) => {
    setDateRange(dates);
  };

  const handleReset = () => {
    setDistrict('all');
    setDays(7);
    setDateRange(null);
  };

  const filterLabel = useMemo(() => {
    const parts = [];
    parts.push(district === 'all' ? '全市' : district);
    parts.push(timeLabel);
    return parts.join(' · ');
  }, [district, timeLabel]);

  const hasActiveFilter = (district && district !== 'all') || hasDateRange || days !== 7;

  const renderDiffTag = (diffValue) => {
    if (diffValue === undefined || diffValue === null) return null;
    const isPositive = diffValue >= 0;
    return (
      <Tag
        color={isPositive ? 'green' : 'red'}
        style={{ marginTop: 4, border: 'none', padding: '2px 8px', borderRadius: 4 }}
      >
        {isPositive ? '↑' : '↓'} {Math.abs(diffValue).toFixed(2)}%
      </Tag>
    );
  };

  const trendOption = useMemo(() => {
    const safeTrend = alarmTrend || [];
    return {
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: ['治安事件', '火灾', '医疗急救', '交通事故'],
        bottom: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: safeTrend.map(item => item.date.slice(5)),
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '治安事件',
          type: 'line',
          smooth: true,
          data: safeTrend.map(item => item.publicOrder),
          itemStyle: { color: '#1677ff' },
          areaStyle: { opacity: 0.1 }
        },
        {
          name: '火灾',
          type: 'line',
          smooth: true,
          data: safeTrend.map(item => item.fire),
          itemStyle: { color: '#ff4d4f' },
          areaStyle: { opacity: 0.1 }
        },
        {
          name: '医疗急救',
          type: 'line',
          smooth: true,
          data: safeTrend.map(item => item.medical),
          itemStyle: { color: '#52c41a' },
          areaStyle: { opacity: 0.1 }
        },
        {
          name: '交通事故',
          type: 'line',
          smooth: true,
          data: safeTrend.map(item => item.traffic),
          itemStyle: { color: '#faad14' },
          areaStyle: { opacity: 0.1 }
        }
      ]
    };
  }, [alarmTrend]);

  const hazardTrendOption = useMemo(() => {
    const safeTrend = hazardTrend || [];
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      legend: {
        data: ['已提交', '处理中', '已完成'],
        bottom: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: safeTrend.map(item => item.date.slice(5)),
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '已提交',
          type: 'bar',
          stack: 'total',
          data: safeTrend.map(item => item.submitted),
          itemStyle: { color: '#faad14' }
        },
        {
          name: '处理中',
          type: 'bar',
          stack: 'total',
          data: safeTrend.map(item => item.processing),
          itemStyle: { color: '#1677ff' }
        },
        {
          name: '已完成',
          type: 'bar',
          stack: 'total',
          data: safeTrend.map(item => item.completed),
          itemStyle: { color: '#52c41a' }
        }
      ]
    };
  }, [hazardTrend]);

  const typePieOption = useMemo(() => {
    const safeTypes = alarmTypes || [];
    return {
      tooltip: {
        trigger: 'item'
      },
      legend: {
        orient: 'vertical',
        right: 10,
        top: 'center'
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: false
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold'
            }
          },
          data: safeTypes.map(item => ({
            value: item.count,
            name: item.name
          }))
        }
      ],
      color: ['#1677ff', '#ff4d4f', '#52c41a', '#faad14']
    };
  }, [alarmTypes]);

  const deptTableColumns = [
    {
      title: '排名',
      dataIndex: 'rank',
      width: 60,
      render: (_, __, index) => (
        <span style={{ 
          fontWeight: index < 3 ? 600 : 400,
          color: index === 0 ? '#faad14' : index === 1 ? '#8c8c8c' : index === 2 ? '#d48806' : 'inherit'
        }}>
          {index + 1}
        </span>
      )
    },
    {
      title: '部门名称',
      dataIndex: 'name',
    },
    {
      title: '警情数',
      dataIndex: 'alarmCount',
      sorter: (a, b) => a.alarmCount - b.alarmCount
    },
    {
      title: '隐患数',
      dataIndex: 'hazardCount',
      sorter: (a, b) => a.hazardCount - b.hazardCount
    },
    {
      title: '处置数量',
      dataIndex: 'totalCount',
      sorter: (a, b) => a.totalCount - b.totalCount
    },
    {
      title: '办结率',
      dataIndex: 'resolveRate',
      render: (rate) => (
        <span>{rate || 0}%</span>
      ),
      sorter: (a, b) => a.resolveRate - b.resolveRate
    },
    {
      title: '平均响应时间',
      dataIndex: 'avgResponseTime',
      render: (time) => (
        <span>{time || 0} 分钟</span>
      ),
      sorter: (a, b) => a.avgResponseTime - b.avgResponseTime
    }
  ];

  const alarmTypeCompareColumns = [
    {
      title: '类型名称',
      dataIndex: 'name',
    },
    {
      title: '当前数量',
      dataIndex: 'current',
      render: (val) => val || 0,
    },
    {
      title: '上一周期',
      dataIndex: 'previous',
      render: (val) => val || 0,
    },
    {
      title: '差值',
      dataIndex: 'diff',
      render: (val) => {
        if (val === undefined || val === null) return <span>0</span>;
        const isPositive = val >= 0;
        return (
          <Tag color={isPositive ? 'green' : 'red'} style={{ border: 'none' }}>
            {isPositive ? '+' : ''}{val}
          </Tag>
        );
      }
    }
  ];

  const deptCompareColumns = [
    {
      title: '部门名称',
      dataIndex: 'deptName',
    },
    {
      title: '当前办结率',
      dataIndex: 'currentRate',
      render: (val) => `${val || 0}%`,
    },
    {
      title: '上一周期办结率',
      dataIndex: 'previousRate',
      render: (val) => `${val || 0}%`,
    },
    {
      title: '差值',
      dataIndex: 'rateDiff',
      render: (val) => {
        if (val === undefined || val === null) return <span>0</span>;
        const isPositive = val >= 0;
        return (
          <Tag color={isPositive ? 'green' : 'red'} style={{ border: 'none' }}>
            {isPositive ? '+' : ''}{val}%
          </Tag>
        );
      }
    }
  ];

  const statCards = [
    { 
      title: '警情总数', 
      value: overview.totalAlarms, 
      icon: <BellOutlined />, 
      color: '#ff4d4f',
      bg: '#fff1f0',
      diffKey: 'totalAlarms'
    },
    { 
      title: '隐患总数', 
      value: overview.totalHazards, 
      icon: <WarningOutlined />, 
      color: '#faad14',
      bg: '#fffbe6',
      diffKey: 'totalHazards'
    },
    { 
      title: '待处理报警', 
      value: overview.pendingAlarms, 
      icon: <ClockCircleOutlined />, 
      color: '#1677ff',
      bg: '#e6f4ff',
      diffKey: 'pendingAlarms'
    },
    { 
      title: '待处理隐患', 
      value: overview.pendingHazards, 
      icon: <FireOutlined />, 
      color: '#ff4d4f',
      bg: '#fff1f0',
      diffKey: 'pendingHazards'
    },
    { 
      title: '警情办结率', 
      value: `${overview.alarmCloseRate || 0}%`, 
      icon: <SafetyOutlined />, 
      color: '#52c41a',
      bg: '#f6ffed',
      diffKey: 'alarmCloseRate'
    },
    { 
      title: '隐患办结率', 
      value: `${overview.hazardCloseRate || 0}%`, 
      icon: <RiseOutlined />, 
      color: '#722ed1',
      bg: '#f9f0ff',
      diffKey: 'hazardCloseRate'
    },
  ];

  const safeAlarmTypes = comparison?.alarmTypes || [];
  const safeHazard = comparison?.hazard || { current: {}, previous: {}, diff: {} };
  const safeDepartments = comparison?.departments || [];
  const safeOverviewDiff = comparison?.overview?.diff || {};

  return (
    <div>
      <div className="dashboard-header" style={{ 
        background: 'linear-gradient(135deg, #002766 0%, #0050b3 50%, #096dd9 100%)',
        borderRadius: 12,
        padding: '24px 32px',
        marginBottom: 24,
        color: 'white'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <h1 style={{ color: 'white', margin: 0, fontSize: 28, fontWeight: 600 }}>
              智慧城市公共安全指挥中心
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.75)', marginTop: 8, marginBottom: 0 }}>
              实时监控全市安全状况，保障人民群众生命财产安全
            </p>
            <div style={{ 
              marginTop: 12, 
              display: 'inline-flex', 
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.12)',
              padding: '6px 14px',
              borderRadius: 16,
              fontSize: 13
            }}>
              <FilterOutlined />
              <span>当前范围：{filterLabel}</span>
              {hasActiveFilter && (
                <Tag color="orange" style={{ margin: 0, border: 'none' }}>
                  已筛选
                </Tag>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-end' }}>
            <Space wrap size={12}>
              <Select
                size="large"
                value={days}
                onChange={handleDaysChange}
                style={{ width: 130 }}
                disabled={hasDateRange}
                options={DAYS_OPTIONS}
              />
              <RangePicker 
                size="large" 
                value={dateRange}
                onChange={handleDateChange}
                allowClear
                placeholder={['开始日期', '结束日期']}
              />
              <Select
                size="large"
                value={district}
                onChange={handleDistrictChange}
                style={{ width: 150 }}
                options={DISTRICT_OPTIONS}
              />
              <Button
                type="default"
                size="large"
                icon={<ReloadOutlined />}
                onClick={handleReset}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: 'white'
                }}
              >
                重置
              </Button>
            </Space>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
              选择区域或时间后，所有数据会按条件自动刷新
            </div>
          </div>
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statCards.map((card, index) => (
          <Col xs={12} sm={12} md={8} lg={4} key={index}>
            <Card 
              style={{ borderRadius: 12, border: 'none' }}
              bodyStyle={{ padding: 20 }}
              loading={loading}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 600, color: card.color, marginBottom: 4 }}>
                    {card.value || 0}
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)' }}>
                    {card.title}
                  </div>
                  {renderDiffTag(safeOverviewDiff[card.diffKey])}
                </div>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: card.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  color: card.color
                }}>
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card 
            title={`${district === 'all' ? '全市' : district} ${shortTimeLabel}警情趋势`} 
            style={{ borderRadius: 12 }}
            loading={loading}
          >
            <ReactECharts 
              option={trendOption} 
              style={{ height: 320 }}
              notMerge={true}
              lazyUpdate={true}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card 
            title={`${district === 'all' ? '全市' : district} ${shortTimeLabel}警情类型分布`} 
            style={{ borderRadius: 12 }}
            loading={loading}
          >
            <ReactECharts 
              option={typePieOption} 
              style={{ height: 320 }}
              notMerge={true}
              lazyUpdate={true}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card 
            title={`${district === 'all' ? '全市' : district} ${shortTimeLabel}隐患处理趋势`} 
            style={{ borderRadius: 12 }}
            loading={loading}
          >
            <ReactECharts 
              option={hazardTrendOption} 
              style={{ height: 320 }}
              notMerge={true}
              lazyUpdate={true}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card 
            title={`${district === 'all' ? '全市各区域' : district} ${shortTimeLabel}警情热力分布`} 
            style={{ borderRadius: 12 }}
            loading={loading}
          >
            <div className="heatmap-container" style={{ 
              height: 320, 
              position: 'relative',
              background: 'linear-gradient(180deg, #e6f4ff 0%, #bae0ff 100%)',
              borderRadius: 8
            }}>
              {heatmap.length > 0 ? heatmap.map((d, index) => {
                const maxValue = Math.max(...heatmap.map(item => item.value), 1);
                const size = 30 + (d.value / maxValue) * 50;
                const opacity = 0.4 + (d.value / maxValue) * 0.6;
                
                const leftPercent = 15 + (index * 13 + 7) % 70;
                const topPercent = 15 + (index * 17 + 11) % 70;
                
                return (
                  <div 
                    key={d.name}
                    className="heatmap-dot"
                    style={{
                      left: `${leftPercent}%`,
                      top: `${topPercent}%`,
                      width: size,
                      height: size,
                      background: `rgba(255, 77, 79, ${opacity})`,
                      boxShadow: `0 0 ${size/2}px rgba(255, 77, 79, ${opacity})`
                    }}
                    title={`${d.name}: ${d.value} 起`}
                  >
                    <div style={{ 
                      position: 'absolute', 
                      top: '50%', 
                      left: '50%', 
                      transform: 'translate(-50%, -50%)',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: 12,
                      whiteSpace: 'nowrap'
                    }}>
                      {d.name}
                    </div>
                  </div>
                );
              }) : (
                <div style={{ 
                  position: 'absolute', 
                  top: '50%', 
                  left: '50%', 
                  transform: 'translate(-50%, -50%)',
                  color: 'rgba(0,0,0,0.45)'
                }}>
                  暂无数据
                </div>
              )}
              <div style={{ 
                position: 'absolute', 
                bottom: 12, 
                right: 12, 
                fontSize: 12, 
                color: 'rgba(0,0,0,0.45)',
                background: 'rgba(255,255,255,0.8)',
                padding: '4px 8px',
                borderRadius: 4
              }}>
                注：热力图仅示意，实际需接入地图服务
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card 
        title={`${district === 'all' ? '全市' : district} ${shortTimeLabel}部门响应排名`} 
        style={{ borderRadius: 12, marginBottom: 24 }}
        loading={loading}
      >
        <Table
          columns={deptTableColumns}
          dataSource={deptRanking}
          rowKey="id"
          pagination={false}
          size="middle"
        />
      </Card>

      <Card 
        title={`${district === 'all' ? '全市' : district} 对比分析（环比上一周期）`} 
        style={{ borderRadius: 12, marginBottom: 24 }}
        loading={loading}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card 
              title="警情类型对比" 
              size="small" 
              style={{ borderRadius: 8, height: '100%' }}
            >
              <Table
                columns={alarmTypeCompareColumns}
                dataSource={safeAlarmTypes}
                rowKey="type"
                pagination={false}
                size="small"
              />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card 
              title="隐患办结对比" 
              size="small" 
              style={{ borderRadius: 8, height: '100%' }}
            >
              <Row gutter={[16, 16]}>
                <Col span={8}>
                  <Statistic 
                    title="隐患总数" 
                    value={safeHazard.current?.total || 0} 
                    suffix={` / ${safeHazard.previous?.total || 0}`}
                  />
                  {renderDiffTag(safeHazard.diff?.total)}
                </Col>
                <Col span={8}>
                  <Statistic 
                    title="已办结" 
                    value={safeHazard.current?.completed || 0} 
                    suffix={` / ${safeHazard.previous?.completed || 0}`}
                  />
                  {renderDiffTag(safeHazard.diff?.completed)}
                </Col>
                <Col span={8}>
                  <Statistic 
                    title="办结率" 
                    value={safeHazard.current?.completeRate || 0} 
                    suffix={`% / ${safeHazard.previous?.completeRate || 0}%`}
                  />
                  {renderDiffTag(safeHazard.diff?.completeRate)}
                </Col>
              </Row>
            </Card>
          </Col>
          <Col xs={24}>
            <Card 
              title="部门绩效对比" 
              size="small" 
              style={{ borderRadius: 8 }}
            >
              <Table
                columns={deptCompareColumns}
                dataSource={safeDepartments}
                rowKey="deptId"
                pagination={false}
                size="small"
              />
            </Card>
          </Col>
        </Row>
      </Card>
    </div>
  );
}

export default Dashboard;
