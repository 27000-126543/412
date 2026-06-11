import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Button, Space, message, Modal, Descriptions, Row, Col } from 'antd';
import { 
  TeamOutlined, 
  PhoneOutlined, 
  EnvironmentOutlined,
  EyeOutlined
} from '@ant-design/icons';
import { departmentAPI } from '../../services/api';

const deptTypeMap = {
  police: { text: '公安', color: 'blue' },
  fire: { text: '消防', color: 'red' },
  medical: { text: '医疗', color: 'green' },
  urban: { text: '城管', color: 'orange' },
  traffic: { text: '交通', color: 'cyan' },
  street: { text: '街道办', color: 'purple' },
};

function DepartmentManage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await departmentAPI.getDepartments();
      if (res.success) {
        setDepartments(res.data);
      }
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const viewDetail = async (dept) => {
    try {
      const res = await departmentAPI.getDepartment(dept.id);
      if (res.success) {
        setSelectedDept(res.data);
        setDetailVisible(true);
      }
    } catch (error) {
      message.error('获取详情失败');
    }
  };

  const columns = [
    {
      title: '部门名称',
      dataIndex: 'name',
      width: 200,
      render: (name, record) => (
        <Space>
          <TeamOutlined style={{ color: '#1677ff', fontSize: 18 }} />
          <span style={{ fontWeight: 500 }}>{name}</span>
        </Space>
      )
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 100,
      render: (type) => (
        <Tag color={deptTypeMap[type]?.color}>
          {deptTypeMap[type]?.text}
        </Tag>
      )
    },
    {
      title: '联系电话',
      dataIndex: 'contact',
      width: 150,
      render: (contact) => (
        <span>
          <PhoneOutlined style={{ marginRight: 4 }} />
          {contact}
        </span>
      )
    },
    {
      title: '地址',
      dataIndex: 'address',
      ellipsis: true,
    },
    {
      title: '处置总数',
      dataIndex: 'responseCount',
      width: 100,
      sorter: (a, b) => a.responseCount - b.responseCount
    },
    {
      title: '平均响应时间',
      dataIndex: 'avgResponseTime',
      width: 120,
      render: (time) => `${time} 分钟`,
      sorter: (a, b) => a.avgResponseTime - b.avgResponseTime
    },
    {
      title: '操作',
      width: 100,
      key: 'action',
      render: (_, record) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => viewDetail(record)}>
          详情
        </Button>
      )
    }
  ];

  return (
    <div>
      <div className="page-title" style={{ marginTop: 0 }}>
        <Space>
          <TeamOutlined style={{ color: '#1677ff' }} />
          <span>部门管理</span>
        </Space>
      </div>

      <Card style={{ borderRadius: 12 }}>
        <Table
          columns={columns}
          dataSource={departments}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Card 
        title="各部门职责说明" 
        style={{ borderRadius: 12, marginTop: 24 }}
        size="small"
      >
        <Row gutter={[16, 16]}>
          {Object.entries(deptTypeMap).map(([type, info]) => (
            <Col xs={24} sm={12} md={8} key={type}>
              <div style={{ padding: 12, background: '#fafafa', borderRadius: 8 }}>
                <Tag color={info.color} style={{ marginBottom: 8 }}>{info.text}部门</Tag>
                <p style={{ fontSize: 12, color: 'rgba(0,0,0,0.65)', margin: 0, lineHeight: 1.6 }}>
                  {type === 'police' && '负责治安事件、刑事案件的接警处置，维护社会治安秩序。'}
                  {type === 'fire' && '负责火灾扑救、消防救援、消防通道检查等工作。'}
                  {type === 'medical' && '负责医疗急救、伤病员转运、突发公共卫生事件处置。'}
                  {type === 'urban' && '负责城市管理、市政设施维护、环境整治等工作。'}
                  {type === 'traffic' && '负责交通秩序维护、交通事故处理、交通设施管理。'}
                  {type === 'street' && '负责社区安全、基层隐患排查、群众服务等工作。'}
                </p>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Modal
        title="部门详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={500}
      >
        {selectedDept && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="部门名称">{selectedDept.name}</Descriptions.Item>
            <Descriptions.Item label="部门类型">
              <Tag color={deptTypeMap[selectedDept.type]?.color}>
                {deptTypeMap[selectedDept.type]?.text}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="联系电话">{selectedDept.contact}</Descriptions.Item>
            <Descriptions.Item label="部门地址">
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              {selectedDept.address}
            </Descriptions.Item>
            <Descriptions.Item label="累计处置">
              {selectedDept.responseCount} 件
            </Descriptions.Item>
            <Descriptions.Item label="平均响应时间">
              {selectedDept.avgResponseTime} 分钟
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

export default DepartmentManage;
