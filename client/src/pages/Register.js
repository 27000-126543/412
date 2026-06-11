import React, { useState } from 'react';
import { Form, Input, Button, Card, message, Steps } from 'antd';
import { UserOutlined, IdcardOutlined, PhoneOutlined, LockOutlined, EnvironmentOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

function Register() {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({});
  const navigate = useNavigate();

  const onFinishStep1 = (values) => {
    setFormData(values);
    setStep(1);
  };

  const onFinishStep2 = async (values) => {
    setLoading(true);
    try {
      const res = await authAPI.register({
        ...formData,
        ...values
      });
      if (res.success) {
        message.success('注册成功');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (error) {
      message.error(error.response?.data?.message || '注册失败，请重试');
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
      <Card style={{ width: 460, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ 
            width: 56, 
            height: 56, 
            borderRadius: '50%', 
            background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px',
            fontSize: 28,
            color: 'white'
          }}>
            <SafetyOutlined />
          </div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>市民实名注册</h2>
        </div>

        <Steps current={step} size="small" style={{ marginBottom: 24 }}>
          <Steps.Step title="基本信息" />
          <Steps.Step title="身份认证" />
        </Steps>

        {step === 0 && (
          <Form
            name="register-step1"
            onFinish={onFinishStep1}
            size="large"
            initialValues={formData}
          >
            <Form.Item
              name="name"
              rules={[{ required: true, message: '请输入真实姓名' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="真实姓名" />
            </Form.Item>

            <Form.Item
              name="phone"
              rules={[
                { required: true, message: '请输入手机号' },
                { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
              ]}
            >
              <Input prefix={<PhoneOutlined />} placeholder="手机号" />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[
                { required: true, message: '请设置密码' },
                { min: 6, message: '密码至少6位' }
              ]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="设置密码" />
            </Form.Item>

            <Form.Item
              name="address"
              rules={[{ required: true, message: '请输入居住地址' }]}
            >
              <Input prefix={<EnvironmentOutlined />} placeholder="居住地址" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" block>
                下一步
              </Button>
            </Form.Item>
          </Form>
        )}

        {step === 1 && (
          <Form
            name="register-step2"
            onFinish={onFinishStep2}
            size="large"
          >
            <Form.Item
              name="realName"
              rules={[{ required: true, message: '请输入真实姓名' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="身份证上的真实姓名" />
            </Form.Item>

            <Form.Item
              name="idCard"
              rules={[
                { required: true, message: '请输入身份证号' },
                { 
                  pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/,
                  message: '请输入正确的身份证号'
                }
              ]}
            >
              <Input prefix={<IdcardOutlined />} placeholder="身份证号" />
            </Form.Item>

            <p style={{ 
              fontSize: 12, 
              color: 'rgba(0,0,0,0.45)', 
              marginBottom: 16,
              textAlign: 'center'
            }}>
              我们将严格保护您的个人信息，仅用于实名身份认证
            </p>

            <div style={{ display: 'flex', gap: 12 }}>
              <Button block onClick={() => setStep(0)}>
                上一步
              </Button>
              <Button type="primary" htmlType="submit" block loading={loading}>
                完成注册
              </Button>
            </div>
          </Form>
        )}

        <div style={{ textAlign: 'center', color: 'rgba(0,0,0,0.45)', marginTop: 16 }}>
          已有账号？<Link to="/login">立即登录</Link>
        </div>
      </Card>
    </div>
  );
}

export default Register;
