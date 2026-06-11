import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Avatar, Descriptions, Tag, message, Modal } from 'antd';
import { UserOutlined, IdcardOutlined, PhoneOutlined, EnvironmentOutlined, SafetyOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';

const { TextArea } = Input;

function Profile() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [verifyModalVisible, setVerifyModalVisible] = useState(false);
  const [verifyForm] = Form.useForm();

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        name: user.name,
        phone: user.phone,
        address: user.address || '',
      });
    }
  }, [user, form]);

  const handleSave = async (values) => {
    setLoading(true);
    try {
      const res = await authAPI.updateProfile(user.id, values);
      if (res.success) {
        updateUser(res.data);
        message.success('更新成功');
        setEditing(false);
      }
    } catch (error) {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (values) => {
    setLoading(true);
    try {
      const res = await authAPI.verify(user.id, values.realName, values.idCard);
      if (res.success) {
        updateUser({ isVerified: true, name: values.realName, idCard: values.idCard });
        message.success('实名认证成功');
        setVerifyModalVisible(false);
      }
    } catch (error) {
      message.error('认证失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-title">个人中心</div>

      <Card style={{ borderRadius: 12, maxWidth: 600, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Avatar 
            size={80} 
            icon={<UserOutlined />}
            style={{ 
              background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
              fontSize: 36
            }}
          >
            {user?.name?.charAt(0)}
          </Avatar>
          <h2 style={{ marginTop: 16, marginBottom: 8 }}>{user?.name}</h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
            {user?.isVerified ? (
              <Tag color="success" icon={<SafetyOutlined />}>
                已实名认证
              </Tag>
            ) : (
              <Tag color="warning" icon={<SafetyOutlined />}>
                未实名认证
              </Tag>
            )}
            <Tag color="blue">
              {user?.role === 'admin' ? '管理员' : '市民用户'}
            </Tag>
          </div>
        </div>

        {editing ? (
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
          >
            <Form.Item
              label="姓名"
              name="name"
              rules={[{ required: true, message: '请输入姓名' }]}
            >
              <Input prefix={<UserOutlined />} />
            </Form.Item>

            <Form.Item label="手机号">
              <Input prefix={<PhoneOutlined />} value={user?.phone} disabled />
            </Form.Item>

            <Form.Item
              label="居住地址"
              name="address"
            >
              <TextArea rows={2} />
            </Form.Item>

            <div style={{ display: 'flex', gap: 12 }}>
              <Button style={{ flex: 1 }} onClick={() => setEditing(false)}>
                取消
              </Button>
              <Button type="primary" style={{ flex: 1 }} htmlType="submit" loading={loading}>
                保存
              </Button>
            </div>
          </Form>
        ) : (
          <>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="姓名">{user?.name}</Descriptions.Item>
              <Descriptions.Item label="手机号">{user?.phone}</Descriptions.Item>
              <Descriptions.Item label="身份证号">
                {user?.idCard ? (
                  user.idCard.replace(/^(.{6})(.+)(.{4})$/, '$1********$3')
                ) : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="居住地址">
                {user?.address || '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="注册时间">
                {user?.registerTime || '-'}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
              <Button style={{ flex: 1 }} onClick={() => setEditing(true)}>
                编辑资料
              </Button>
              {!user?.isVerified && (
                <Button 
                  type="primary" 
                  style={{ flex: 1 }}
                  icon={<SafetyOutlined />}
                  onClick={() => setVerifyModalVisible(true)}
                >
                  实名认证
                </Button>
              )}
            </div>
          </>
        )}
      </Card>

      <Card 
        title="使用说明" 
        style={{ borderRadius: 12, maxWidth: 600, margin: '24px auto 0' }}
        size="small"
      >
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li style={{ marginBottom: 8 }}>一键报警：遇到紧急情况可快速报警，系统自动定位并分派至对应部门</li>
          <li style={{ marginBottom: 8 }}>隐患上报：发现安全隐患可拍照上传，相关部门限期办理</li>
          <li style={{ marginBottom: 8 }}>我的报警/隐患：可查看处理进度和结果，并进行评价</li>
          <li>演练通知：查看应急演练信息，了解防灾减灾知识</li>
        </ul>
      </Card>

      <Modal
        title="实名认证"
        open={verifyModalVisible}
        onCancel={() => setVerifyModalVisible(false)}
        footer={null}
      >
        <p style={{ color: 'rgba(0,0,0,0.45)', marginBottom: 16 }}>
          请输入您的真实姓名和身份证号进行实名认证，认证后可享受更多服务。
        </p>
        <Form
          form={verifyForm}
          layout="vertical"
          onFinish={handleVerify}
        >
          <Form.Item
            label="真实姓名"
            name="realName"
            rules={[{ required: true, message: '请输入真实姓名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="请输入身份证上的姓名" />
          </Form.Item>

          <Form.Item
            label="身份证号"
            name="idCard"
            rules={[
              { required: true, message: '请输入身份证号' },
              { 
                pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/,
                message: '请输入正确的身份证号'
              }
            ]}
          >
            <Input prefix={<IdcardOutlined />} placeholder="请输入18位身份证号" />
          </Form.Item>

          <div style={{ display: 'flex', gap: 12 }}>
            <Button style={{ flex: 1 }} onClick={() => setVerifyModalVisible(false)}>
              取消
            </Button>
            <Button type="primary" style={{ flex: 1 }} htmlType="submit" loading={loading}>
              提交认证
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

export default Profile;
