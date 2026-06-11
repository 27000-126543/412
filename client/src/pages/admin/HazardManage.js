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
  Form,
  Rate,
  Timeline,
  Divider,
  Typography
} from 'antd';
import { 
  WarningOutlined, 
  SearchOutlined, 
  EyeOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ArrowUpOutlined,
  UserOutlined,
  TeamOutlined,
  SendOutlined,
  FileDoneOutlined,
  SmileOutlined
} from '@ant-design/icons';
import { hazardAPI } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;
const { Search: InputSearch } = Input;

const departmentMap = {
  'dept-004': '市城市管理委员会',
  'dept-002': '市消防救援支队',
  'dept-005': '市交通管理局',
  'dept-006': '朝阳区街道办',
};

const statusMap = {
  submitted: { text: '已提交', color: 'warning' },
  assigned: { text: '已分派', color: 'processing' },
  processing: { text: '处理中', color: 'processing' },
  completed: { text: '已完成', color: 'success' },
  confirmed: { text: '已确认', color: 'success' },
  overdue: { text: '已超期', color: 'error' },
};

function HazardManage() {
  const [hazards, setHazards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState({ status: '', type: '', district: '', isOverdue: '', assignedDeptId: '' });
  const [selectedHazard, setSelectedHazard] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusAction, setStatusAction] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    loadHazards();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadHazards = async () => {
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
      
      const res = await hazardAPI.getHazards(params);
      if (res.success) {
        setHazards(res.data.list);
        setPagination(prev => ({ ...prev, total: res.data.total }));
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

  const handleStatusChange = (hazard, action) => {
    setSelectedHazard(hazard);
    setStatusAction(action);
    form.resetFields();
    setStatusModalVisible(true);
  };

  const submitStatusChange = async (values) => {
    if (!selectedHazard) return;
    
    const statusMap = {
      assign: 'assigned',
      process: 'processing',
      complete: 'completed',
    };
    
    try {
      const payload = {
        status: statusMap[statusAction],
        remark: values.remark,
      };
      
      if (statusAction === 'assign' && values.dept) {
        payload.assignedDeptId = values.dept;
        payload.assignedDeptName = departmentMap[values.dept] || '未知部门';
        payload.handlerName = '工单处理员001';
      }
      
      const res = await hazardAPI.updateStatus(selectedHazard.id, payload);
      if (res.success) {
        message.success('操作成功');
        setStatusModalVisible(false);
        loadHazards();
        if (detailVisible && selectedHazard) {
          viewDetail({ id: selectedHazard.id });
        }
      }
    } catch (error) {
      message.error('操作失败');
    }
  };

  const columns = [
    {
      title: '工单编号',
      dataIndex: 'workOrderNo',
      width: 160,
      render: (no) => <span style={{ fontFamily: 'monospace' }}>{no}</span>
    },
    {
      title: '隐患类型',
      dataIndex: 'typeName',
      width: 110,
    },
    {
      title: '标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '上报人',
      dataIndex: 'userName',
      width: 80,
    },
    {
      title: '所在区域',
      dataIndex: 'district',
      width: 100,
    },
    {
      title: '责任部门',
      dataIndex: 'assignedDeptName',
      width: 160,
      render: (name) => name || <span style={{ color: '#bfbfbf' }}>待分派</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status, record) => (
        <Space direction="vertical" size={4}>
          <Tag color={record.isOverdue ? 'error' : statusMap[status]?.color}>
            {record.isOverdue ? '已超期' : statusMap[status]?.text}
          </Tag>
          {record.isOverdue && record.upgradeLevel > 0 && (
            <Tag color="red" icon={<ArrowUpOutlined />}>
              升级{record.upgradeLevel}级
            </Tag>
          )}
        </Space>
      )
    },
    {
      title: '办理时限',
      dataIndex: 'deadline',
      width: 160,
      render: (time, record) => (
        <div>
          <div>{dayjs(time).format('YYYY-MM-DD HH:mm')}</div>
          {record.isOverdue && (
            <div style={{ color: '#ff4d4f', fontSize: 12 }}>已超期</div>
          )}
        </div>
      )
    },
    {
      title: '上报时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      width: 180,
      key: 'action',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small" wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => viewDetail(record)}>
            详情
          </Button>
          {record.status === 'submitted' && (
            <Button type="link" size="small" onClick={() => handleStatusChange(record, 'assign')}>
              分派
            </Button>
          )}
          {record.status === 'assigned' && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStatusChange(record, 'process')}>
              开始处理
            </Button>
          )}
          {record.status === 'processing' && (
            <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => handleStatusChange(record, 'complete')}>
              完成
            </Button>
          )}
        </Space>
      )
    }
  ];

  const actionTitles = {
    assign: '分派工单',
    process: '开始处理',
    complete: '完成处理',
  };

  return (
    <div>
      <div className="page-title" style={{ marginTop: 0 }}>隐患管理</div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Select
            placeholder="状态筛选"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, status: value || '' }))}
          >
            <Option value="submitted">已提交</Option>
            <Option value="assigned">已分派</Option>
            <Option value="processing">处理中</Option>
            <Option value="completed">已完成</Option>
            <Option value="confirmed">已确认</Option>
            <Option value="overdue">已超期</Option>
          </Select>
          
          <Select
            placeholder="隐患类型"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, type: value || '' }))}
          >
            <Option value="road_collapse">道路塌陷</Option>
            <Option value="fire_blockage">消防通道堵塞</Option>
            <Option value="street_light">路灯故障</Option>
            <Option value="traffic_facility">交通设施损坏</Option>
            <Option value="environmental">环境污染</Option>
            <Option value="building_safety">建筑安全隐患</Option>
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

          <Select
            placeholder="超期筛选"
            style={{ width: 140 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, isOverdue: value || '' }))}
          >
            <Option value="true">已超期</Option>
            <Option value="false">未超期</Option>
          </Select>

          <Select
            placeholder="责任部门"
            style={{ width: 180 }}
            allowClear
            onChange={(value) => setFilters(prev => ({ ...prev, assignedDeptId: value || '' }))}
          >
            <Option value="dept-004">市城市管理委员会</Option>
            <Option value="dept-002">市消防救援支队</Option>
            <Option value="dept-005">市交通管理局</Option>
            <Option value="dept-006">朝阳区街道办</Option>
          </Select>

          <InputSearch
            placeholder="搜索工单编号/标题"
            style={{ width: 200 }}
            prefix={<SearchOutlined />}
            onSearch={(value) => console.log(value)}
          />
        </div>

        <Table
          columns={columns}
          dataSource={hazards}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => setPagination(prev => ({ ...prev, current: page, pageSize }))
          }}
          scroll={{ x: 1100 }}
        />
      </Card>

      <Modal
        title="隐患详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={650}
      >
        {selectedHazard && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="工单编号">{selectedHazard.workOrderNo}</Descriptions.Item>
              <Descriptions.Item label="隐患类型">{selectedHazard.typeName}</Descriptions.Item>
              <Descriptions.Item label="当前状态" span={2}>
                <Space>
                  <Tag color={selectedHazard.isOverdue ? 'error' : statusMap[selectedHazard.status]?.color}>
                    {selectedHazard.isOverdue ? '已超期' : statusMap[selectedHazard.status]?.text}
                  </Tag>
                  {selectedHazard.isOverdue && selectedHazard.upgradeLevel > 0 && (
                    <Tag color="red" icon={<ArrowUpOutlined />}>
                      已升级 {selectedHazard.upgradeLevel} 级
                    </Tag>
                  )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="上报人">{selectedHazard.userName}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{selectedHazard.userPhone}</Descriptions.Item>
              <Descriptions.Item label="隐患地点" span={2}>{selectedHazard.address}</Descriptions.Item>
              <Descriptions.Item label="所属区域">{selectedHazard.district}</Descriptions.Item>
              <Descriptions.Item label="责任部门">{selectedHazard.assignedDeptName || '待分派'}</Descriptions.Item>
              <Descriptions.Item label="上报时间">
                {dayjs(selectedHazard.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="办理时限">
                {dayjs(selectedHazard.deadline).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 12 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>隐患描述</div>
              <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                {selectedHazard.description || '无'}
              </div>
            </div>

            {selectedHazard.photos && selectedHazard.photos.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>现场照片</div>
                <Image.PreviewGroup>
                  <Space wrap>
                    {selectedHazard.photos.map((photo, index) => (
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

            {selectedHazard.processRemark && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>处理结果</div>
                <div style={{ padding: 12, background: '#f6ffed', borderRadius: 4 }}>
                  {selectedHazard.processRemark}
                </div>
              </div>
            )}

            {selectedHazard.satisfaction && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>群众满意度</div>
                <Rate disabled value={selectedHazard.satisfaction} />
              </div>
            )}

            <Divider orientation="left" plain>
              <span style={{ fontWeight: 500 }}>办理轨迹</span>
            </Divider>

            <Timeline
              mode="left"
              style={{ marginTop: 8 }}
              items={(() => {
                const items = [];

                items.push({
                  color: 'blue',
                  dot: <UserOutlined />,
                  children: (
                    <div>
                      <div style={{ fontWeight: 500 }}>市民上报</div>
                      <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                        {selectedHazard.userName} 提交隐患工单
                      </div>
                    </div>
                  ),
                  label: dayjs(selectedHazard.createdAt).format('YYYY-MM-DD HH:mm:ss')
                });

                if (selectedHazard.assignTime) {
                  items.push({
                    color: 'orange',
                    dot: <SendOutlined />,
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>工单分派</div>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                          分派至 {selectedHazard.assignedDeptName || '责任部门'}
                          {selectedHazard.handlerName ? ` · 处理人：${selectedHazard.handlerName}` : ''}
                        </div>
                      </div>
                    ),
                    label: dayjs(selectedHazard.assignTime).format('YYYY-MM-DD HH:mm:ss')
                  });
                }

                if (selectedHazard.processStartTime) {
                  items.push({
                    color: 'processing',
                    dot: <PlayCircleOutlined />,
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>开始处理</div>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                          工作人员赴现场处置
                        </div>
                      </div>
                    ),
                    label: dayjs(selectedHazard.processStartTime).format('YYYY-MM-DD HH:mm:ss')
                  });
                }

                if (selectedHazard.completeTime) {
                  items.push({
                    color: 'success',
                    dot: <FileDoneOutlined />,
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>处理完成</div>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                          {selectedHazard.processRemark || '隐患已排查整改完毕'}
                        </div>
                      </div>
                    ),
                    label: dayjs(selectedHazard.completeTime).format('YYYY-MM-DD HH:mm:ss')
                  });
                }

                if (selectedHazard.confirmTime) {
                  items.push({
                    color: 'green',
                    dot: <SmileOutlined />,
                    children: (
                      <div>
                        <div style={{ fontWeight: 500 }}>群众确认闭环</div>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                          市民确认办理结果 · 满意度 {selectedHazard.satisfaction || '-'} 星
                        </div>
                      </div>
                    ),
                    label: dayjs(selectedHazard.confirmTime).format('YYYY-MM-DD HH:mm:ss')
                  });
                }

                if (selectedHazard.isOverdue && selectedHazard.upgradeLevel > 0) {
                  items.push({
                    color: 'red',
                    dot: <ArrowUpOutlined />,
                    children: (
                      <div>
                        <div style={{ fontWeight: 500, color: '#ff4d4f' }}>超期升级通知</div>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                          已超期未办，自动升级 {selectedHazard.upgradeLevel} 级通知上级主管
                        </div>
                      </div>
                    )
                  });
                }

                return items;
              })()}
            />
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
          {statusAction === 'assign' && (
            <Form.Item
              label="分派部门"
              name="dept"
              rules={[{ required: true, message: '请选择分派部门' }]}
            >
              <Select placeholder="请选择责任部门">
                <Option value="dept-004">市城市管理委员会</Option>
                <Option value="dept-002">市消防救援支队</Option>
                <Option value="dept-005">市交通管理局</Option>
                <Option value="dept-006">朝阳区街道办</Option>
              </Select>
            </Form.Item>
          )}
          <Form.Item
            label="备注说明"
            name="remark"
            rules={statusAction === 'complete' ? [{ required: true, message: '请输入处理结果' }] : []}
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

export default HazardManage;
