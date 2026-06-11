import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Button, List, Tag, Space, message } from 'antd';
import { 
  BellOutlined, 
  ExclamationCircleOutlined, 
  SafetyOutlined,
  PhoneOutlined,
  RightOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { alarmAPI, hazardAPI, drillAPI } from '../../services/api';
import dayjs from 'dayjs';

function CitizenHome() {
  const navigate = useNavigate();
  const [alarmStats, setAlarmStats] = useState({});
  const [hazardStats, setHazardStats] = useState({});
  const [recentAlarms, setRecentAlarms] = useState([]);
  const [recentHazards, setRecentHazards] = useState([]);
  const [recentDrills, setRecentDrills] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [alarmRes, hazardRes, drillRes] = await Promise.all([
        alarmAPI.getStats(),
        hazardAPI.getStats(),
        drillAPI.getDrills({ pageSize: 3 })
      ]);
      
      if (alarmRes.success) setAlarmStats(alarmRes.data);
      if (hazardRes.success) setHazardStats(hazardRes.data);
      if (drillRes.success) setRecentDrills(drillRes.data.list);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const statusMap = {
    pending: { text: '待处理', color: 'warning' },
    dispatched: { text: '已派单', color: 'processing' },
    processing: { text: '处理中', color: 'processing' },
    resolved: { text: '已解决', color: 'success' },
    closed: { text: '已结案', color: 'success' },
    submitted: { text: '已提交', color: 'warning' },
    assigned: { text: '已分派', color: 'processing' },
    completed: { text: '已完成', color: 'success' },
    confirmed: { text: '已确认', color: 'success' },
    overdue: { text: '已超期', color: 'error' },
  };

  const drillStatusMap = {
    draft: { text: '草稿', color: 'default' },
    published: { text: '已发布', color: 'processing' },
    ongoing: { text: '进行中', color: 'warning' },
    completed: { text: '已完成', color: 'success' },
  };

  const quickActions = [
    { 
      icon: <BellOutlined style={{ fontSize: 36, color: '#ff4d4f' }} />, 
      title: '一键报警', 
      desc: '紧急情况快速求助',
      path: '/alarm',
      color: '#fff1f0'
    },
    { 
      icon: <ExclamationCircleOutlined style={{ fontSize: 36, color: '#faad14' }} />, 
      title: '隐患上报', 
      desc: '发现问题及时反映',
      path: '/hazard',
      color: '#fffbe6'
    },
    { 
      icon: <SafetyOutlined style={{ fontSize: 36, color: '#52c41a' }} />, 
      title: '应急电话', 
      desc: '查看常用求助电话',
      path: '/emergency',
      color: '#f6ffed',
      onClick: () => {
        message.info('紧急电话：110/119/120/122');
      }
    },
    { 
      icon: <PhoneOutlined style={{ fontSize: 36, color: '#1677ff' }} />, 
      title: '我的报警', 
      desc: '查看报警处理进度',
      path: '/my-alarms',
      color: '#e6f4ff'
    },
  ];

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ 
        background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 50%, #003a8c 100%)',
        borderRadius: 12,
        padding: '32px',
        marginBottom: 24,
        color: 'white'
      }}>
        <h1 style={{ color: 'white', margin: 0, fontSize: 28, fontWeight: 600 }}>
          您好，欢迎使用智慧城市安全服务
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.85)', marginTop: 8, fontSize: 14 }}>
          您的安全，我们守护。遇到紧急情况请立即拨打110/119/120
        </p>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {quickActions.map((action, index) => (
          <Col xs={12} sm={12} md={6} key={index}>
            <Card 
              hoverable
              style={{ 
                textAlign: 'center', 
                borderRadius: 12,
                border: 'none',
                background: action.color
              }}
              bodyStyle={{ padding: '24px 16px' }}
              onClick={() => action.onClick ? action.onClick() : navigate(action.path)}
            >
              <div style={{ marginBottom: 12 }}>
                {action.icon}
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
                {action.title}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                {action.desc}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={12}>
          <Card 
            title="我的报警记录" 
            extra={<Button type="link" onClick={() => navigate('/my-alarms')}>查看全部 <RightOutlined /></Button>}
            style={{ borderRadius: 12 }}
          >
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 24, fontWeight: 600, color: '#ff4d4f' }}>{alarmStats.today || 0}</div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>今日报警</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 24, fontWeight: 600, color: '#faad14' }}>{alarmStats.pending || 0}</div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>待处理</div>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card 
            title="我的隐患上报" 
            extra={<Button type="link" onClick={() => navigate('/my-hazards')}>查看全部 <RightOutlined /></Button>}
            style={{ borderRadius: 12 }}
          >
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 24, fontWeight: 600, color: '#faad14' }}>{hazardStats.today || 0}</div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>今日上报</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ textAlign: 'center', padding: '12px', background: '#f5f5f5', borderRadius: 8 }}>
                  <div style={{ fontSize: 24, fontWeight: 600, color: '#52c41a' }}>{hazardStats.completed || 0}</div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>已完成</div>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Card 
        title="近期演练通知" 
        extra={<Button type="link" onClick={() => navigate('/drills')}>查看全部 <RightOutlined /></Button>}
        style={{ borderRadius: 12, marginBottom: 24 }}
      >
        <List
          dataSource={recentDrills}
          renderItem={(item) => (
            <List.Item
              actions={[<Tag color={drillStatusMap[item.status]?.color}>{drillStatusMap[item.status]?.text}</Tag>]}
              onClick={() => navigate('/drills')}
              style={{ cursor: 'pointer' }}
            >
              <List.Item.Meta
                title={item.title}
                description={
                  <Space size={16}>
                    <span><ClockCircleOutlined style={{ marginRight: 4 }} />{dayjs(item.startTime).format('YYYY-MM-DD HH:mm')}</span>
                    <span><EnvironmentOutlined style={{ marginRight: 4 }} />{item.location}</span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
        {recentDrills.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(0,0,0,0.25)' }}>
            暂无演练通知
          </div>
        )}
      </Card>

      <Card 
        title="安全小贴士" 
        style={{ borderRadius: 12 }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <div style={{ padding: 16, background: '#fffbe6', borderRadius: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>🔥 防火安全</div>
              <p style={{ fontSize: 13, color: 'rgba(0,0,0,0.65)', margin: 0, lineHeight: 1.6 }}>
                定期检查家中电器设备，不乱拉电线，不在楼道堆放杂物，保持消防通道畅通。
              </p>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ padding: 16, background: '#e6f4ff', borderRadius: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>🚓 治安防范</div>
              <p style={{ fontSize: 13, color: 'rgba(0,0,0,0.65)', margin: 0, lineHeight: 1.6 }}>
                外出时关好门窗，夜间行走选择照明良好的道路，遇到可疑情况及时报警。
              </p>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div style={{ padding: 16, background: '#f6ffed', borderRadius: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>🚑 急救常识</div>
              <p style={{ fontSize: 13, color: 'rgba(0,0,0,0.65)', margin: 0, lineHeight: 1.6 }}>
                掌握基本急救技能，紧急情况下先拨打120，在专业人员指导下进行施救。
              </p>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );
}

export default CitizenHome;
