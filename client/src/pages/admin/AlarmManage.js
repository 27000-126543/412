import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Table, 
  Tag, 
  Button, 
  Space, 
  Select, 
  Input, 
  Modal, 
  Descriptions,
  Image,
  message,
  Form
} from 'antd';
import { 
  BellOutlined, 
  SearchOutlined, 
  EyeOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { alarmAPI } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;
const { Search: InputSearch, TextArea } = Input;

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

function AlarmManage() {
  const [alarms, setAlarms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({ status: '', type: '', district: '' });
  const [selectedAlarm, setSelectedAlarm] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusAction, setStatusAction] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    loadAlarms();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadAlarms = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters
      };
      Object.keys(params).forEach(key => {
        if (!params[key]) delete params[key];
      });
      
      const res = await alarmAPI.getAlarms(params);
      if (res.success) {
        setAlarms(res.data.list);
        setPagination(prev => ({ ...prev, total: res.data.total }));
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

  const handleStatusChange = (alarm, action) => {
    setSelectedAlarm(alarm);
    setStatusAction(action);
    form.resetFields();
    setStatusModalVisible(true);
  };

  const submitStatusChange = async (values) => {
    if (!selectedAlarm) return;
    
    const statusMap = {
      dispatch: 'dispatched',
      process: 'processing',
      resolve: 'resolved',
      close: 'closed'
    };
    
    try {
      const res = await alarmAPI.updateStatus(selectedAlarm.id, {
        status: statusMap[statusAction],
        remark: values.remark,
        handlerName: '值班警员001'
      });
      if (res.success) {
        message.success('操作成功');
        setStatusModalVisible(false);
        loadAlarms();
      }
    } catch (error) {
      message.error('操作失败');
    }
  };

  const columns = [
    {
      title: '报警编号',
      dataIndex: 'id',
      width: 120,
      render: (id) => <span style={{ fontFamily: 'monospace' }}>{id}</span>
    },
    {
      title: '警情类型',
      dataIndex: 'typeName',
      width: 100,
      render: (name, record) => (
        <Tag color={typeColorMap[record.type]}>{name}</Tag>
      )
    },
    {
      title: '报警人',
      dataIndex: 'userName',
      width: 80,
    },
    {
      title: '联系电话',
      dataIndex: 'userPhone',
      width: 120,
    },
    {
      title: '发生地点',
      dataIndex: 'address',
      ellipsis: true,
    },
    {
      title: '所属区域',
      dataIndex: 'district',
      width: 100,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status) => (
        <Tag color={statusMap[status]?.color}>
          {statusMap[status]?.text}
        </Tag>
      )
    },
    {
      title: '报警时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      title: '操作',
      width: 200,
      key: 'action',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => viewDetail(record)}>
            详情
          </Button>
          {record.status === 'pending' && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStatusChange(record, 'dispatch')}>
              派单
            </Button>
          )}
          {(record.status === 'dispatched') && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStatusChange(record, 'process')}>
              开始处理
            </Button>
          )}
          {record.status === 'processing' && (
            <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => handleStatusChange(record, 'resolve')}>
              解决
            </Button>
          )}
          {record.status === 'resolved' && (
            <Button type="link" size="small" icon={<CloseCircleOutlined />} onClick={() => handleStatusChange(record, 'close')}>
              结案
            </Button>
          )}
        </Space>
      )
    }
  ];

  const actionTitles = {
    dispatch: '派单确认',
    process: '开始处理',
    resolve: '解决警情',
    close: '结案确认'
  };

  return (
    <div>
      <div className="page-title" style={{ marginTop: 0 }}>报警管理</div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Select
            placeholder="状态筛选"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, status: value || '' }))}
          >
            <Option value="pending">待处理</Option>
            <Option value="dispatched">已派单</Option>
            <Option value="processing">处理中</Option>
            <Option value="resolved">已解决</Option>
            <Option value="closed">已结案</Option>
          </Select>
          
          <Select
            placeholder="警情类型"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, type: value || '' }))}
          >
            <Option value="public_order">治安事件</Option>
            <Option value="fire">火灾</Option>
            <Option value="medical">医疗急救</Option>
            <Option value="traffic">交通事故</Option>
          </Select>

          <Select
            placeholder="所属区域"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, district: value || '' }))}
          >
            <Option value="朝阳区">朝阳区</Option>
            <Option value="海淀区">海淀区</Option>
            <Option value="东城区">东城区</Option>
            <Option value="西城区">西城区</Option>
            <Option value="丰台区">丰台区</Option>
          </Select>

          <InputSearch
            placeholder="搜索报警编号/地址"
            style={{ width: 200 }}
            prefix={<SearchOutlined />}
            onSearch={(value) => console.log(value)}
          />
        </div>

        <Table
          columns={columns}
          dataSource={alarms}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => setPagination(prev => ({ ...prev, current: page, pageSize }))
          }}
          scroll={{ x: 1000 }}
        />
      </Card>

      <Modal
        title="报警详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={650}
      >
        {selectedAlarm && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="报警编号">{selectedAlarm.id}</Descriptions.Item>
              <Descriptions.Item label="警情类型">
                <Tag color={typeColorMap[selectedAlarm.type]}>{selectedAlarm.typeName}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={statusMap[selectedAlarm.status]?.color}>
                  {statusMap[selectedAlarm.status]?.text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                {selectedAlarm.priority === 1 ? '低' : selectedAlarm.priority === 2 ? '中' : '高'}
              </Descriptions.Item>
              <Descriptions.Item label="报警人">{selectedAlarm.userName}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{selectedAlarm.userPhone}</Descriptions.Item>
              <Descriptions.Item label="发生地点" span={2}>{selectedAlarm.address}</Descriptions.Item>
              <Descriptions.Item label="所属区域">{selectedAlarm.district}</Descriptions.Item>
              <Descriptions.Item label="处置单位">{selectedAlarm.assignedDeptName || '待分派'}</Descriptions.Item>
              <Descriptions.Item label="报警时间" span={2}>
                {dayjs(selectedAlarm.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="派单时间">
                {selectedAlarm.dispatchTime ? dayjs(selectedAlarm.dispatchTime).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="响应时间">
                {selectedAlarm.responseTime ? `${selectedAlarm.responseTime} 分钟` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="处理人员">
                {selectedAlarm.handlerName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="解决时间">
                {selectedAlarm.resolveTime ? dayjs(selectedAlarm.resolveTime).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 12 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>警情描述</div>
              <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                {selectedAlarm.description || '无'}
              </div>
            </div>

            {selectedAlarm.photos && selectedAlarm.photos.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>现场照片</div>
                <Image.PreviewGroup>
                  <Space wrap>
                    {selectedAlarm.photos.map((photo, index) => (
                      <Image
                        key={index}
                        width={80}
                        height={80}
                        src={photo}
                        style={{ objectFit: 'cover', borderRadius: 4 }}
                      />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              </div>
            )}

            {selectedAlarm.remark && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>处理结果</div>
                <div style={{ padding: 12, background: '#f6ffed', borderRadius: 4 }}>
                  {selectedAlarm.remark}
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        title={actionTitles[statusAction]}
        open={statusModalVisible}
        onCancel={() => setStatusModalVisible(false)}
        onOk={() => form.submit()}
        okText="确认"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submitStatusChange}
        >
          <Form.Item
            label="备注说明"
            name="remark"
            rules={statusAction === 'resolve' || statusAction === 'close' ? [{ required: true, message: '请输入处理结果' }] : []}
          >
            <TextArea 
              rows={4} 
              placeholder="请输入相关说明..." 
              maxLength={500}
              showCount
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AlarmManage;
