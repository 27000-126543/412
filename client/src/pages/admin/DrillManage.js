import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Table, 
  Tag, 
  Button, 
  Space, 
  Select, 
  Modal, 
  Form,
  Input,
  DatePicker,
  message,
  Descriptions,
  List,
  Divider
} from 'antd';
import { 
  SafetyOutlined, 
  PlusOutlined, 
  EyeOutlined,
  PlayCircleOutlined,
  SendOutlined,
  FileTextOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  TeamOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { drillAPI, departmentAPI } from '../../services/api';
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { TextArea } = Input;

const statusMap = {
  draft: { text: '草稿', color: 'default' },
  published: { text: '已发布', color: 'processing' },
  ongoing: { text: '进行中', color: 'warning' },
  completed: { text: '已完成', color: 'success' },
};

function DrillManage() {
  const [drills, setDrills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedDrill, setSelectedDrill] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [form] = Form.useForm();
  const [summaryForm] = Form.useForm();
  const [submitRecordVisible, setSubmitRecordVisible] = useState(false);
  const [submitRecordForm] = Form.useForm();
  const [submitRecordLoading, setSubmitRecordLoading] = useState(false);

  useEffect(() => {
    loadDrills();
    loadDepartments();
  }, [pagination.current, pagination.pageSize, filterStatus]);

  const loadDrills = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        pageSize: pagination.pageSize,
      };
      if (filterStatus) params.status = filterStatus;
      
      const res = await drillAPI.getDrills(params);
      if (res.success) {
        setDrills(res.data.list);
        setPagination(prev => ({ ...prev, total: res.data.total }));
      }
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await departmentAPI.getDepartments();
      if (res.success) {
        setDepartments(res.data);
      }
    } catch (error) {
      console.error('加载部门列表失败');
    }
  };

  const viewDetail = async (drill) => {
    try {
      const res = await drillAPI.getDrill(drill.id);
      if (res.success) {
        setSelectedDrill(res.data);
        setDetailVisible(true);
      }
    } catch (error) {
      message.error('获取详情失败');
    }
  };

  const handleCreate = () => {
    form.resetFields();
    setCreateVisible(true);
  };

  const handlePublish = async (drill) => {
    try {
      const res = await drillAPI.publishDrill(drill.id);
      if (res.success) {
        message.success('发布成功，通知已推送至各参演单位');
        loadDrills();
      }
    } catch (error) {
      message.error('发布失败');
    }
  };

  const handleStart = async (drill) => {
    try {
      const res = await drillAPI.startDrill(drill.id);
      if (res.success) {
        message.success('演练已开始');
        loadDrills();
      }
    } catch (error) {
      message.error(error.response?.data?.message || '开始失败');
    }
  };

  const handleSummary = (drill) => {
    setSelectedDrill(drill);
    summaryForm.resetFields();
    setSummaryVisible(true);
  };

  const submitSummary = async (values) => {
    if (!selectedDrill) return;
    
    try {
      const res = await drillAPI.submitSummary(selectedDrill.id, values);
      if (res.success) {
        message.success('演练总结已生成');
        setSummaryVisible(false);
        loadDrills();
        if (detailVisible && selectedDrill) {
          viewDetail({ id: selectedDrill.id });
        }
      }
    } catch (error) {
      message.error('提交失败');
    }
  };

  const openSubmitRecord = (participant) => {
    submitRecordForm.resetFields();
    if (participant) {
      submitRecordForm.setFieldsValue({
        deptId: participant.deptId,
        deptName: participant.deptName,
      });
    }
    setSubmitRecordVisible(true);
  };

  const submitRecord = async (values) => {
    if (!selectedDrill) return;
    setSubmitRecordLoading(true);
    try {
      const res = await drillAPI.submitRecord(selectedDrill.id, {
        deptId: values.deptId,
        deptName: values.deptName,
        content: values.content,
        attachments: values.attachments ? values.attachments.split('\n').filter(Boolean) : [],
      });
      if (res.success) {
        message.success('记录提交成功');
        setSubmitRecordVisible(false);
        await loadDrills();
        if (detailVisible && selectedDrill) {
          await viewDetail({ id: selectedDrill.id });
        }
      }
    } catch (error) {
      message.error(error.response?.data?.message || '提交失败');
    } finally {
      setSubmitRecordLoading(false);
    }
  };

  const submitCreate = async (values) => {
    try {
      const participants = (values.participants || []).map(deptId => {
        const dept = departments.find(d => d.id === deptId);
        return {
          deptId,
          deptName: dept?.name || ''
        };
      });

      const actionGuides = values.guides ? values.guides.split('\n').filter(Boolean).map((title, idx) => ({
        id: `guide-${idx}`,
        title: title.trim(),
        content: '详细行动指南内容...'
      })) : [];

      const res = await drillAPI.createDrill({
        title: values.title,
        type: values.type,
        description: values.description,
        location: values.location,
        startTime: values.timeRange[0].toISOString(),
        endTime: values.timeRange[1].toISOString(),
        participants,
        actionGuides
      });

      if (res.success) {
        message.success('创建成功');
        setCreateVisible(false);
        loadDrills();
      }
    } catch (error) {
      message.error('创建失败');
    }
  };

  const columns = [
    {
      title: '演练名称',
      dataIndex: 'title',
      width: 250,
    },
    {
      title: '演练类型',
      dataIndex: 'type',
      width: 120,
    },
    {
      title: '演练地点',
      dataIndex: 'location',
      ellipsis: true,
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      width: 160,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '完成时间',
      dataIndex: 'summary.completedAt',
      width: 160,
      render: (_, record) => {
        if (record.status === 'completed') {
          const endTime = record.summary?.completedAt || record.endTime;
          return dayjs(endTime).format('YYYY-MM-DD HH:mm');
        }
        if (record.status === 'ongoing') {
          return <Tag color="processing">进行中</Tag>;
        }
        return <span style={{ color: '#bfbfbf' }}>未开始</span>;
      }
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
      title: '签到进度',
      dataIndex: 'signedCount',
      width: 180,
      render: (count, record) => {
        const total = record.totalParticipants || 0;
        const rate = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>{count}/{total} 已签到</span>
              <span style={{ color: rate >= 80 ? '#52c41a' : rate >= 50 ? '#faad14' : '#ff4d4f' }}>
                {rate}%
              </span>
            </div>
            <div style={{ width: '100%', height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden' }}>
              <div 
                style={{ 
                  width: `${rate}%`, 
                  height: '100%', 
                  background: rate >= 80 ? '#52c41a' : rate >= 50 ? '#faad14' : '#ff4d4f',
                  borderRadius: 3,
                  transition: 'width 0.3s'
                }}
              />
            </div>
          </div>
        );
      }
    },
    {
      title: '完成率（记录）',
      dataIndex: 'submittedCount',
      width: 180,
      render: (count, record) => {
        const total = record.totalParticipants || 0;
        const submitted = count ?? 0;
        const rate = total > 0 ? Math.round((submitted / total) * 100) : 0;
        const signed = record.signedCount || 0;
        const submitRate = signed > 0 ? Math.round((submitted / signed) * 100) : 0;
        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>{submitted}/{total} 已提交</span>
              <span style={{ color: rate >= 80 ? '#52c41a' : rate >= 50 ? '#faad14' : '#ff4d4f' }}>
                {rate}%
              </span>
            </div>
            <div style={{ width: '100%', height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden', marginBottom: 3 }}>
              <div 
                style={{ 
                  width: `${rate}%`, 
                  height: '100%', 
                  background: rate >= 80 ? '#52c41a' : rate >= 50 ? '#faad14' : '#ff4d4f',
                  borderRadius: 3,
                  transition: 'width 0.3s'
                }}
              />
            </div>
            <div style={{ fontSize: 11, color: '#8c8c8c' }}>
              签到后提交率 {submitRate}%
            </div>
          </div>
        );
      }
    },
    {
      title: '总结',
      dataIndex: 'summary',
      width: 100,
      render: (summary, record) => {
        if (record.status === 'completed' && summary) {
          return <Tag color="success" icon={<FileTextOutlined />}>已提交</Tag>;
        }
        if (record.status === 'ongoing') {
          return <Tag color="default">进行中</Tag>;
        }
        if (record.status === 'published' || record.status === 'draft') {
          return <span style={{ color: '#bfbfbf' }}>待开始</span>;
        }
        return <Tag color="warning">待提交</Tag>;
      }
    },
    {
      title: '操作',
      width: 220,
      key: 'action',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small" wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => viewDetail(record)}>
            详情
          </Button>
          {record.status === 'draft' && (
            <Button type="link" size="small" icon={<SendOutlined />} onClick={() => handlePublish(record)}>
              发布
            </Button>
          )}
          {record.status === 'published' && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStart(record)}>
              开始
            </Button>
          )}
          {record.status === 'ongoing' && (
            <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => handleSummary(record)}>
              总结
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-title" style={{ marginTop: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>演练管理</span>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建演练
        </Button>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <Select
            placeholder="状态筛选"
            style={{ width: 140 }}
            allowClear
            value={filterStatus || undefined}
            onChange={(value) => setFilterStatus(value || '')}
          >
            <Option value="draft">草稿</Option>
            <Option value="published">已发布</Option>
            <Option value="ongoing">进行中</Option>
            <Option value="completed">已完成</Option>
          </Select>
        </div>

        <Table
          columns={columns}
          dataSource={drills}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => setPagination(prev => ({ ...prev, current: page, pageSize }))
          }}
          scroll={{ x: 1300 }}
        />
      </Card>

      <Modal
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span>演练详情</span>
            {selectedDrill && selectedDrill.status === 'ongoing' && (selectedDrill.participants || []).some(p => p.signed && !p.submitted) && (
              <Button type="primary" size="small" icon={<SendOutlined />} onClick={() => openSubmitRecord()}>
                提交演练记录
              </Button>
            )}
          </div>
        }
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={700}
      >
        {selectedDrill && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="演练名称" span={2}>{selectedDrill.title}</Descriptions.Item>
              <Descriptions.Item label="演练类型">{selectedDrill.type}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusMap[selectedDrill.status]?.color}>
                  {statusMap[selectedDrill.status]?.text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="演练地点" span={2}>{selectedDrill.location}</Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {dayjs(selectedDrill.startTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {dayjs(selectedDrill.endTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="主办单位">{selectedDrill.organizer}</Descriptions.Item>
              <Descriptions.Item label="创建人">{selectedDrill.creatorName}</Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 12 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>演练说明</div>
              <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                {selectedDrill.description}
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={{ 
                marginBottom: 12, 
                fontWeight: 500,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>
                  <TeamOutlined style={{ marginRight: 4 }} />
                  参演单位状态
                </span>
                <span style={{ fontWeight: 400, fontSize: 13 }}>
                  <span style={{ color: 'rgba(0,0,0,0.45)' }}>签到 </span>
                  <span style={{ color: (selectedDrill.signedCount ?? 0) === (selectedDrill.totalParticipants ?? 0) && (selectedDrill.totalParticipants ?? 0) > 0 ? '#52c41a' : '#faad14' }}>
                    {selectedDrill.signedCount ?? 0}
                  </span>
                  <span style={{ color: 'rgba(0,0,0,0.45)' }}>/{selectedDrill.totalParticipants ?? 0} · </span>
                  <span style={{ color: 'rgba(0,0,0,0.45)' }}>记录提交 </span>
                  <span style={{ color: (selectedDrill.submittedCount ?? 0) === (selectedDrill.totalParticipants ?? 0) && (selectedDrill.totalParticipants ?? 0) > 0 ? '#52c41a' : '#faad14' }}>
                    {selectedDrill.submittedCount ?? 0}
                  </span>
                  <span style={{ color: 'rgba(0,0,0,0.45)' }}>/{selectedDrill.totalParticipants ?? 0} · </span>
                  <span style={{ color: 'rgba(0,0,0,0.45)' }}>完成率 </span>
                  <span style={{ 
                    color: (selectedDrill.totalParticipants ?? 0) > 0 && ((selectedDrill.submittedCount ?? 0) / (selectedDrill.totalParticipants ?? 0)) >= 0.8 ? '#52c41a' : '#faad14',
                    fontWeight: 600
                  }}>
                    {(selectedDrill.totalParticipants ?? 0) > 0 ? Math.round(((selectedDrill.submittedCount ?? 0) / (selectedDrill.totalParticipants ?? 0)) * 100) : 0}%
                  </span>
                </span>
              </div>

              <div style={{ 
                width: '100%', 
                height: 8, 
                background: '#f0f0f0', 
                borderRadius: 4, 
                overflow: 'hidden',
                marginBottom: 16
              }}>
                <div 
                  style={{ 
                    width: `${(selectedDrill.totalParticipants ?? 0) > 0 ? Math.round(((selectedDrill.submittedCount ?? 0) / (selectedDrill.totalParticipants ?? 0)) * 100) : 0}%`, 
                    height: '100%', 
                    background: (selectedDrill.totalParticipants ?? 0) > 0 && ((selectedDrill.submittedCount ?? 0) / (selectedDrill.totalParticipants ?? 0)) >= 0.8 ? '#52c41a' : '#faad14',
                    borderRadius: 4,
                    transition: 'width 0.3s'
                  }}
                />
              </div>

              <Divider orientation="left" style={{ margin: '8px 0', fontSize: 12, color: '#52c41a' }} plain>
                <CheckCircleOutlined /> 已提交演练记录 ({selectedDrill.submittedCount ?? 0})
              </Divider>
              <List
                size="small"
                dataSource={(selectedDrill.participants || []).filter(p => p.signed && p.submitted)}
                locale={{ emptyText: '暂无已提交记录单位' }}
                renderItem={(item) => (
                  <List.Item style={{ paddingLeft: 8, flexDirection: 'column', alignItems: 'flex-start' }}>
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>
                        <span style={{ color: '#52c41a', marginRight: 6 }}>●</span>
                        {item.deptName}
                      </span>
                      <Space size={4}>
                        <Tag color="success">
                          {item.signTime ? dayjs(item.signTime).format('MM-DD HH:mm') : '已签到'}
                        </Tag>
                        <Tag color="green" style={{ borderColor: '#b7eb8f', background: '#f6ffed', color: '#389e0d' }}>
                          ✔ 记录已提交
                          {item.submitTime ? ' · ' + dayjs(item.submitTime).format('MM-DD HH:mm') : ''}
                        </Tag>
                      </Space>
                    </div>
                    {item.recordContent && (
                      <div style={{ marginTop: 6, marginLeft: 20, padding: '8px 12px', background: '#f6ffed', borderRadius: 4, fontSize: 13, width: 'calc(100% - 20px)' }}>
                        <div style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12, marginBottom: 4 }}>记录内容</div>
                        {item.recordContent}
                      </div>
                    )}
                    {item.recordAttachments && item.recordAttachments.length > 0 && (
                      <div style={{ marginTop: 4, marginLeft: 20, fontSize: 12, width: 'calc(100% - 20px)' }}>
                        <span style={{ color: 'rgba(0,0,0,0.45)' }}>附件：</span>
                        {item.recordAttachments.map((att, idx) => (
                          <span key={idx} style={{ color: '#1890ff', marginRight: 8 }}>
                            📎 {typeof att === 'string' ? att : (att.name || att.fileName || '附件')}
                          </span>
                        ))}
                      </div>
                    )}
                  </List.Item>
                )}
              />

              {(() => {
                const signedNotSubmitted = (selectedDrill.participants || []).filter(p => p.signed && !p.submitted);
                const count = signedNotSubmitted.length;
                if (count > 0) {
                  return (
                    <>
                      <Divider orientation="left" style={{ margin: '16px 0 8px 0', fontSize: 12, color: '#faad14' }} plain>
                        <ClockCircleOutlined /> 已签到 · 待提交记录 ({count})
                      </Divider>
                      <List
                        size="small"
                        dataSource={signedNotSubmitted}
                        renderItem={(item) => (
                          <List.Item
                            style={{ paddingLeft: 8 }}
                            actions={[
                              <Button
                                key="submit"
                                type="link"
                                size="small"
                                icon={<SendOutlined />}
                                onClick={() => openSubmitRecord(item)}
                              >
                                提交记录
                              </Button>
                            ]}
                          >
                            <span>
                              <span style={{ color: '#faad14', marginRight: 6 }}>●</span>
                              {item.deptName}
                            </span>
                            <Space size={4}>
                              <Tag color="success">
                                {item.signTime ? dayjs(item.signTime).format('MM-DD HH:mm') : '已签到'}
                              </Tag>
                              <Tag color="orange">记录待提交</Tag>
                            </Space>
                          </List.Item>
                        )}
                      />
                    </>
                  );
                }
                return null;
              })()}

              {(() => {
                const unsignedCount = (selectedDrill.participants || []).filter(p => !p.signed).length;
                if (unsignedCount > 0) {
                  return (
                    <>
                      <Divider orientation="left" style={{ margin: '16px 0 8px 0', fontSize: 12, color: '#ff4d4f' }} plain>
                        <ClockCircleOutlined /> 未签到 ({unsignedCount})
                      </Divider>
                      <List
                        size="small"
                        dataSource={(selectedDrill.participants || []).filter(p => !p.signed)}
                        renderItem={(item) => (
                          <List.Item style={{ paddingLeft: 8, opacity: 0.7 }}>
                            <span>
                              <span style={{ color: '#d9d9d9', marginRight: 6 }}>○</span>
                              {item.deptName}
                            </span>
                            <Tag color="default">未签到</Tag>
                          </List.Item>
                        )}
                      />
                    </>
                  );
                }
                return null;
              })()}
            </div>

            {selectedDrill.actionGuides && selectedDrill.actionGuides.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  <FileTextOutlined style={{ marginRight: 4 }} />行动指南
                </div>
                <List
                  size="small"
                  dataSource={selectedDrill.actionGuides}
                  renderItem={(item) => (
                    <List.Item>
                      <span><strong>{item.title}</strong></span>
                      <span style={{ color: 'rgba(0,0,0,0.45)' }}>{item.content}</span>
                    </List.Item>
                  )}
                />
              </div>
            )}

            {selectedDrill.summary && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  <FileTextOutlined style={{ marginRight: 4 }} />演练总结
                </div>
                <div style={{ padding: 12, background: '#f6ffed', borderRadius: 4 }}>
                  <p style={{ marginBottom: 8 }}><strong>总结：</strong>{selectedDrill.summary.content}</p>
                  <p style={{ marginBottom: 8 }}><strong>存在问题：</strong>{selectedDrill.summary.issues}</p>
                  <p style={{ margin: 0 }}><strong>改进措施：</strong>{selectedDrill.summary.improvements}</p>
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        title="新建演练"
        open={createVisible}
        onCancel={() => setCreateVisible(false)}
        onOk={() => form.submit()}
        okText="创建"
        cancelText="取消"
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submitCreate}
          initialValues={{ type: '综合应急演练' }}
        >
          <Form.Item
            label="演练名称"
            name="title"
            rules={[{ required: true, message: '请输入演练名称' }]}
          >
            <Input placeholder="请输入演练名称" />
          </Form.Item>

          <Form.Item
            label="演练类型"
            name="type"
            rules={[{ required: true, message: '请选择演练类型' }]}
          >
            <Select>
              <Option value="消防演练">消防演练</Option>
              <Option value="地震演练">地震演练</Option>
              <Option value="反恐演练">反恐演练</Option>
              <Option value="医疗急救演练">医疗急救演练</Option>
              <Option value="综合应急演练">综合应急演练</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="演练地点"
            name="location"
            rules={[{ required: true, message: '请输入演练地点' }]}
          >
            <Input placeholder="请输入演练地点" />
          </Form.Item>

          <Form.Item
            label="演练时间"
            name="timeRange"
            rules={[{ required: true, message: '请选择演练时间' }]}
          >
            <RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="参与单位"
            name="participants"
            rules={[{ required: true, message: '请选择参与单位' }]}
          >
            <Select mode="multiple" placeholder="请选择参与单位">
              {departments.map(dept => (
                <Option key={dept.id} value={dept.id}>{dept.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="演练说明"
            name="description"
            rules={[{ required: true, message: '请输入演练说明' }]}
          >
            <TextArea rows={3} placeholder="请输入演练说明" maxLength={500} showCount />
          </Form.Item>

          <Form.Item label="行动指南（每行一条）" name="guides">
            <TextArea rows={4} placeholder="请输入行动指南标题，每行一条" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="演练总结"
        open={summaryVisible}
        onCancel={() => setSummaryVisible(false)}
        onOk={() => summaryForm.submit()}
        okText="提交总结"
        width={600}
      >
        <Form
          form={summaryForm}
          layout="vertical"
          onFinish={submitSummary}
        >
          <Form.Item
            label="演练总结"
            name="content"
            rules={[{ required: true, message: '请输入演练总结' }]}
          >
            <TextArea rows={4} placeholder="请输入演练总结内容..." maxLength={1000} showCount />
          </Form.Item>

          <Form.Item
            label="存在问题"
            name="issues"
            rules={[{ required: true, message: '请输入存在问题' }]}
          >
            <TextArea rows={3} placeholder="请输入演练中发现的问题..." maxLength={500} showCount />
          </Form.Item>

          <Form.Item
            label="改进措施"
            name="improvements"
            rules={[{ required: true, message: '请输入改进措施' }]}
          >
            <TextArea rows={3} placeholder="请输入改进措施和建议..." maxLength={500} showCount />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="提交演练记录"
        open={submitRecordVisible}
        onCancel={() => setSubmitRecordVisible(false)}
        onOk={() => submitRecordForm.submit()}
        okText="提交"
        cancelText="取消"
        confirmLoading={submitRecordLoading}
        width={500}
      >
        <Form
          form={submitRecordForm}
          layout="vertical"
          onFinish={submitRecord}
        >
          <Form.Item
            label="参演单位"
            name="deptId"
            rules={[{ required: true, message: '请选择参演单位' }]}
          >
            <Select
              placeholder="请选择参演单位（已签到未提交）"
              onChange={(value) => {
                const dept = (selectedDrill?.participants || []).find(p => p.deptId === value);
                submitRecordForm.setFieldsValue({ deptName: dept?.deptName || '' });
              }}
            >
              {selectedDrill && (selectedDrill.participants || [])
                .filter(p => p.signed && !p.submitted)
                .map(p => (
                  <Option key={p.deptId} value={p.deptId}>{p.deptName}</Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item name="deptName" hidden>
            <Input />
          </Form.Item>

          <Form.Item
            label="内容说明"
            name="content"
            rules={[{ required: true, message: '请输入内容说明' }]}
          >
            <TextArea rows={4} placeholder="请输入演练记录内容说明..." maxLength={1000} showCount />
          </Form.Item>

          <Form.Item label="附件说明（可选，每行一个）" name="attachments">
            <TextArea rows={3} placeholder="请输入附件说明，每行一个..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default DrillManage;
