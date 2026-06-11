import React, { useState } from 'react';
import { Form, Input, Button, Card, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

function Login() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [tabKey, setTabKey] = useState('citizen');
  const [form] = Form.useForm();

  const handleTabChange = (key) => {
    setTabKey(key);
    if (key === 'admin') {
      form.setFieldsValue({ phone: '13900139000', password: '123456' });
    } else {
      form.setFieldsValue({ phone: '13800138001', password: '123456' });
    }
  };

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await authAPI.login(values.phone, values.password);
      if (res.success) {
        login(res.data.token, res.data.user);
        message.success('登录成功');
        if (res.data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }
    } catch (error) {
      message.error(error.response?.data?.message || '登录失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (role) => {
    setLoading(true);
    try {
      let phone = '13800138001';
      if (role === 'admin') phone = '13900139000';
      
      const res = await authAPI.login(phone, '123456');
      if (res.success) {
        login(res.data.token, res.data.user);
        message.success(`已使用${role === 'admin' ? '管理员' : '市民'}账号登录`);
        if (role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }
    } catch (error) {
      message.error('登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1677ff 0%, #003a8c 100%)',
      padding: 20
    }}>
      <Card style={{ width: 420, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ 
            width: 64, 
            height: 64, 
            borderRadius: '50%', 
            background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: 32,
            color: 'white'
          }}>
            <SafetyOutlined />
          </div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>智慧城市安全系统</h2>
          <p style={{ color: 'rgba(0,0,0,0.45)', marginTop: 8 }}>公共安全与应急管理平台</p>
        </div>

        <Tabs activeKey={tabKey} onChange={handleTabChange} centered style={{ marginBottom: 16 }}>
          <Tabs.TabPane tab="市民登录" key="citizen" />
          <Tabs.TabPane tab="管理员登录" key="admin" />
        </Tabs>

        <Form
          form={form}
          name="login"
          initialValues={{ phone: '13800138001', password: '123456' }}
          onFinish={onFinish}
          size="large"
        >
          <Form.Item
            name="phone"
            rules={[{ required: true, message: '请输入手机号' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="手机号" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              登录
            </Button>
          </Form.Item>
        </Form>

        {tabKey === 'citizen' && (
          <div style={{ textAlign: 'center', color: 'rgba(0,0,0,0.45)' }}>
            还没有账号？<Link to="/register">立即注册</Link>
          </div>
        )}

        <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid #f0f0f0' }}>
          <p style={{ textAlign: 'center', color: 'rgba(0,0,0,0.45)', fontSize: 13, marginBottom: 12 }}>
            快速体验
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <Button block onClick={() => demoLogin('citizen')}>
              市民账号
            </Button>
            <Button block onClick={() => demoLogin('admin')}>
              管理员账号
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default Login;
