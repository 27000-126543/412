import React, { useState, useEffect } from 'react';
import { Card, List, Tag, Space, Button, Select, Empty, Modal, Descriptions, Image, message, Rate, Input } from 'antd';
import { 
  ExclamationCircleOutlined, 
  EnvironmentOutlined, 
  ClockCircleOutlined,
  EyeOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { hazardAPI } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

const statusMap = {
  submitted: { text: '已提交', color: 'warning' },
  assigned: { text: '已分派', color: 'processing' },
  processing: { text: '处理中', color: 'processing' },
  completed: { text: '已完成', color: 'success' },
  confirmed: { text: '已确认', color: 'success' },
  overdue: { text: '已超期', color: 'error' },
};

function MyHazards() {
  const { user } = useAuth();
  const [hazards, setHazards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedHazard, setSelectedHazard] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [satisfaction, setSatisfaction] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    loadHazards();
  }, [statusFilter, user.id]);

  const loadHazards = async () => {
    setLoading(true);
    try {
      const params = { userId: user.id, pageSize: 50 };
      if (statusFilter) params.status = statusFilter;
      
      const res = await hazardAPI.getHazards(params);
      if (res.success) {
        setHazards(res.data.list);
      }
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const viewDetail = async (hazard) => {
    try {
      const res = await hazardAPI.getHazard(hazard.id);
      if (res.success) {
        setSelectedHazard(res.data);
        setDetailVisible(true);
      }
    } catch (error) {
      message.error('获取详情失败');
    }
  };

  const handleConfirm = async () => {
    if (!selectedHazard) return;
    
    try {
      const res = await hazardAPI.confirmHazard(selectedHazard.id, {
        satisfaction,
        comment
      });
      if (res.success) {
        message.success('确认成功，感谢您的反馈');
        setConfirmVisible(false);
        setDetailVisible(false);
        loadHazards();
      }
    } catch (error) {
      message.error('确认失败');
    }
  };

  const openConfirm = () => {
    setSatisfaction(5);
    setComment('');
    setConfirmVisible(true);
  };

  return (
    <div className="page-container">
      <div className="page-title">我的隐患上报</div>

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
            <Option value="submitted">已提交</Option>
            <Option value="assigned">已分派</Option>
            <Option value="processing">处理中</Option>
            <Option value="completed">已完成</Option>
            <Option value="confirmed">已确认</Option>
            <Option value="overdue">已超期</Option>
          </Select>
        </div>

        <List
          dataSource={hazards}
          loading={loading}
          locale={{ emptyText: <Empty description="暂无隐患上报记录" /> }}
          renderItem={(item) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => viewDetail(item)}
              actions={[
                item.status === 'completed' && (
                  <Button 
                    type="primary" 
                    size="small"
                    icon={<CheckCircleOutlined />}
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setSelectedHazard(item);
                      openConfirm();
                    }}
                  >
                    确认完成
                  </Button>
                ),
                <Button type="link" icon={<EyeOutlined />} onClick={(e) => { e.stopPropagation(); viewDetail(item); }}>
                  详情
                </Button>
              ].filter(Boolean)}
            >
              <List.Item.Meta
                avatar={
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: '#fffbe6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    color: '#faad14'
                  }}>
                    <ExclamationCircleOutlined />
                  </div>
                }
                title={
                  <Space>
                    <span>{item.title}</span>
                    <Tag color={item.isOverdue ? 'error' : statusMap[item.status]?.color}>
                      {item.isOverdue ? '已超期' : statusMap[item.status]?.text}
                    </Tag>
                  </Space>
                }
                description={
                  <Space direction="vertical" size={4}>
                    <span>工单编号：{item.workOrderNo}</span>
                    <span>
                      <EnvironmentOutlined style={{ marginRight: 4 }} />
                      {item.address}
                    </span>
                    <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                      <ClockCircleOutlined style={{ marginRight: 4 }} />
                      提交于 {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title="隐患详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={selectedHazard?.status === 'completed' ? [
          <Button key="confirm" type="primary" onClick={openConfirm}>
            确认完成
          </Button>
        ] : null}
        width={600}
      >
        {selectedHazard && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="工单编号">{selectedHazard.workOrderNo}</Descriptions.Item>
              <Descriptions.Item label="隐患类型">{selectedHazard.typeName}</Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={selectedHazard.isOverdue ? 'error' : statusMap[selectedHazard.status]?.color}>
                  {selectedHazard.isOverdue ? '已超期' : statusMap[selectedHazard.status]?.text}
                </Tag>
                {selectedHazard.isOverdue && selectedHazard.upgradeLevel > 0 && (
                  <Tag color="red" style={{ marginLeft: 8 }}>
                    已升级 {selectedHazard.upgradeLevel} 级
                  </Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="隐患地点">{selectedHazard.address}</Descriptions.Item>
              <Descriptions.Item label="所属区域">{selectedHazard.district}</Descriptions.Item>
              <Descriptions.Item label="责任部门">
                {selectedHazard.assignedDeptName || '待分派'}
              </Descriptions.Item>
              <Descriptions.Item label="办理时限">
                {dayjs(selectedHazard.deadline).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="提交时间">
                {dayjs(selectedHazard.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="处理人员">
                {selectedHazard.handlerName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="隐患描述">
                {selectedHazard.description || '无'}
              </Descriptions.Item>
            </Descriptions>

            {selectedHazard.photos && selectedHazard.photos.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>现场照片</div>
                <Image.PreviewGroup>
                  <Space wrap>
                    {selectedHazard.photos.map((photo, index) => (
                      <Image
                        key={index}
                        width={100}
                        height={ 100}
                        src={photo}
                        style={{ objectFit: 'cover', borderRadius: 4 }}
                      />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              </div>
            )}

            {selectedHazard.processRemark && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>处理结果</div>
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                  {selectedHazard.processRemark}
                </div>
              </div>
            )}

            {selectedHazard.satisfaction && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>满意度评价</div>
                <Rate disabled value={selectedHazard.satisfaction} />
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        title="确认完成并评价"
        open={confirmVisible}
        onOk={handleConfirm}
        onCancel={() => setConfirmVisible(false)}
        okText="提交评价"
      >
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>您对处理结果满意吗？</div>
          <Rate value={satisfaction} onChange={setSatisfaction} />
        </div>
        <div>
          <div style={{ marginBottom: 8 }}>补充评价（选填）</div>
          <TextArea 
            rows={3} 
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="请输入您的意见和建议..."
            maxLength={200}
            showCount
          />
        </div>
      </Modal>
    </div>
  );
}

export default MyHazards;
