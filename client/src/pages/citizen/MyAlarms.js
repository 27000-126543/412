import React, { useState, useEffect } from 'react';
import { Card, List, Tag, Space, Button, Select, Empty, Modal, Descriptions, Image, message } from 'antd';
import { 
  BellOutlined, 
  EnvironmentOutlined, 
  ClockCircleOutlined,
  EyeOutlined,
  AudioOutlined
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { alarmAPI } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;

const statusMap = {
  pending: { text: '待处理', color: 'warning' },
  dispatched: { text: '已派单', color: 'processing' },
  processing: { text: '处理中', color: 'processing' },
  resolved: { text: '已解决', color: 'success' },
  closed: { text: '已结案', color: 'success' },
};

const typeColorMap = {
  public_order: 'blue',
  fire: 'red',
  medical: 'green',
  traffic: 'orange',
};

function MyAlarms() {
  const { user } = useAuth();
  const [alarms, setAlarms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedAlarm, setSelectedAlarm] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => {
    loadAlarms();
  }, [statusFilter, user.id]);

  const loadAlarms = async () => {
    setLoading(true);
    try {
      const params = { userId: user.id, pageSize: 50 };
      if (statusFilter) params.status = statusFilter;
      
      const res = await alarmAPI.getAlarms(params);
      if (res.success) {
        setAlarms(res.data.list);
      }
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const viewDetail = async (alarm) => {
    try {
      const res = await alarmAPI.getAlarm(alarm.id);
      if (res.success) {
        setSelectedAlarm(res.data);
        setDetailVisible(true);
      }
    } catch (error) {
      message.error('获取详情失败');
    }
  };

  return (
    <div className="page-container">
      <div className="page-title">我的报警</div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ lineHeight: '32px', color: 'rgba(0,0,0,0.45)' }}>状态筛选：</span>
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 150 }}
            allowClear
            placeholder="全部状态"
          >
            <Option value="pending">待处理</Option>
            <Option value="dispatched">已派单</Option>
            <Option value="processing">处理中</Option>
            <Option value="resolved">已解决</Option>
            <Option value="closed">已结案</Option>
          </Select>
        </div>

        <List
          dataSource={alarms}
          loading={loading}
          locale={{ emptyText: <Empty description="暂无报警记录" /> }}
          renderItem={(item) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => viewDetail(item)}
              actions={[
                <Button type="link" icon={<EyeOutlined />} onClick={(e) => { e.stopPropagation(); viewDetail(item); }}>
                  查看详情
                </Button>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: '#fff1f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    color: '#ff4d4f'
                  }}>
                    <BellOutlined />
                  </div>
                }
                title={
                  <Space>
                    <span>{item.typeName}</span>
                    <Tag color={typeColorMap[item.type]}>{item.typeName}</Tag>
                    <Tag color={statusMap[item.status]?.color}>
                      {statusMap[item.status]?.text}
                    </Tag>
                  </Space>
                }
                description={
                  <Space direction="vertical" size={4}>
                    <span>
                      <EnvironmentOutlined style={{ marginRight: 4 }} />
                      {item.address}
                    </span>
                    <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                      <ClockCircleOutlined style={{ marginRight: 4 }} />
                      {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title="报警详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {selectedAlarm && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="报警编号">{selectedAlarm.id}</Descriptions.Item>
              <Descriptions.Item label="警情类型">
                <Tag color={typeColorMap[selectedAlarm.type]}>{selectedAlarm.typeName}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={statusMap[selectedAlarm.status]?.color}>
                  {statusMap[selectedAlarm.status]?.text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="发生地点">{selectedAlarm.address}</Descriptions.Item>
              <Descriptions.Item label="所属区域">{selectedAlarm.district}</Descriptions.Item>
              <Descriptions.Item label="报警时间">
                {dayjs(selectedAlarm.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="派单时间">
                {selectedAlarm.dispatchTime ? dayjs(selectedAlarm.dispatchTime).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="处置单位">
                {selectedAlarm.assignedDeptName || '待分派'}
              </Descriptions.Item>
              <Descriptions.Item label="处理人员">
                {selectedAlarm.handlerName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="响应时间">
                {selectedAlarm.responseTime ? `${selectedAlarm.responseTime} 分钟` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="警情描述">
                {selectedAlarm.description || '无'}
              </Descriptions.Item>
            </Descriptions>

            {selectedAlarm.photos && selectedAlarm.photos.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>现场照片</div>
                <Image.PreviewGroup>
                  <Space wrap>
                    {selectedAlarm.photos.map((photo, index) => (
                      <Image
                        key={index}
                        width={100}
                        height={100}
                        src={photo}
                        style={{ objectFit: 'cover', borderRadius: 4 }}
                      />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              </div>
            )}

            {selectedAlarm.audioUrl && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  <AudioOutlined style={{ marginRight: 4 }} />现场录音
                </div>
                <audio src={selectedAlarm.audioUrl} controls style={{ width: '100%' }} />
              </div>
            )}

            {selectedAlarm.remark && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>处理结果</div>
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                  {selectedAlarm.remark}
                </div>
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}

export default MyAlarms;
