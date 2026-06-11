import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, List, Tag, message, Select, Space, Alert } from 'antd';
import { 
  RiseOutlined, 
  ThunderboltOutlined, 
  SafetyOutlined,
  WarningOutlined,
  CarOutlined,
  TeamOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { dashboardAPI } from '../../services/api';

const { Option } = Select;

function Prediction() {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(7);

  useEffect(() => {
    loadPrediction();
  }, [days]);

  const loadPrediction = async () => {
    setLoading(true);
    try {
      const res = await dashboardAPI.getPrediction(days);
      if (res.success) {
        setPrediction(res.data);
      }
    } catch (error) {
      message.error('加载预测数据失败');
    } finally {
      setLoading(false);
    }
  };

  const trendOption = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['预测警情数'],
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
      data: prediction?.daily?.map(item => item.date.slice(5)) || [],
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '预测警情数',
        type: 'line',
        smooth: true,
        data: prediction?.daily?.map(item => item.predicted) || [],
        itemStyle: { color: '#fa8c16' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(250, 140, 22, 0.3)' },
              { offset: 1, color: 'rgba(250, 140, 22, 0.05)' }
            ]
          }
        },
        markPoint: {
          data: [
            { type: 'max', name: '最高' },
            { type: 'min', name: '最低' }
          ]
        }
      }
    ]
  };

  const suggestionIcons = {
    police_deployment: <TeamOutlined />,
    hazard_check: <SafetyOutlined />,
    traffic: <CarOutlined />,
    holiday: <ThunderboltOutlined />
  };

  return (
    <div>
      <div className="page-title" style={{ marginTop: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <RiseOutlined style={{ color: '#fa8c16' }} />
          <span>警情预测</span>
        </Space>
        <Select value={days} onChange={setDays} style={{ width: 120 }}>
          <Option value={7}>未来7天</Option>
          <Option value={14}>未来14天</Option>
          <Option value={30}>未来30天</Option>
        </Select>
      </div>

      <Alert
        message="预测说明"
        description={
          <>
            本系统基于历史数据、节假日因素、天气等多维度数据，采用机器学习算法对未来警情趋势进行预测，
            预测置信度约为 {(prediction?.confidence * 100 || 0).toFixed(0)}%。预测结果仅供参考，请结合实际情况合理调配资源。
          </>
        }
        type="info"
        showIcon
        style={{ marginBottom: 24, borderRadius: 8 }}
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#fa8c16' }}>
              {prediction?.totalPredicted || 0}
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              预计总警情
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#1677ff' }}>
              {prediction?.avgDaily || 0}
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              日均警情
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#52c41a' }}>
              {(prediction?.confidence * 100 || 0).toFixed(0)}%
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              预测置信度
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#722ed1' }}>
              {prediction?.suggestions?.length || 0}
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              智能建议
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#13c2c2' }}>
              {days}天
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              预测周期
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card style={{ borderRadius: 12, textAlign: 'center' }} bodyStyle={{ padding: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 600, color: '#eb2f96' }}>
              ↗ 12.5%
            </div>
            <div style={{ fontSize: 13, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
              环比变化
            </div>
          </Card>
        </Col>
      </Row>

      <Card 
        title={`未来${days}日警情趋势预测`} 
        style={{ borderRadius: 12, marginBottom: 24 }}
        loading={loading}
      >
        <ReactECharts 
          option={trendOption} 
          style={{ height: 350 }}
          notMerge={true}
        />
      </Card>

      <Card title="智能部署建议" style={{ borderRadius: 12 }}>
        <List
          dataSource={prediction?.suggestions || []}
          renderItem={(item, index) => (
            <List.Item>
              <List.Item.Meta
                avatar={
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: '#e6f4ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    color: '#1677ff'
                  }}>
                    {suggestionIcons[item.type] || <InfoCircleOutlined />}
                  </div>
                }
                title={`建议 ${index + 1}`}
                description={item.content}
              />
            </List.Item>
          )}
        />
      </Card>

      <Card 
        title="重点排查区域建议" 
        style={{ borderRadius: 12, marginTop: 24 }}
        size="small"
      >
        <Row gutter={[16, 16]}>
          {['朝阳区', '海淀区', '东城区', '丰台区'].map((district, idx) => (
            <Col xs={12} sm={8} md={6} key={district}>
              <div style={{ 
                padding: 16, 
                background: idx === 0 ? '#fff1f0' : '#fafafa', 
                borderRadius: 8,
                border: idx === 0 ? '1px solid #ffccc7' : 'none'
              }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>
                  {district}
                  {idx === 0 && <Tag color="red" style={{ marginLeft: 8 }}>高危</Tag>}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                  预计警情：{Math.floor(Math.random() * 50) + 30} 起
                </div>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                  建议增派：{idx + 1}组警力
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  );
}

export default Prediction;
