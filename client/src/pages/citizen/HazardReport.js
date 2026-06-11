import React, { useState } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  message, 
  Steps, 
  Tag, 
  Upload,
  Select,
  Space,
  Divider
} from 'antd';
import { 
  AlertOutlined,
  CarOutlined,
  BulbOutlined,
  EnvironmentOutlined,
  CameraOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SafetyOutlined
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { hazardAPI } from '../../services/api';
import { InboxOutlined } from '@ant-design/icons';

const { TextArea } = Input;
const { Dragger } = Upload;
const { Option } = Select;

const hazardTypes = [
  { type: 'road_collapse', name: '道路塌陷', icon: <AlertOutlined />, color: '#ff4d4f', dept: '城市管理委员会', desc: '路面塌陷、坑洞、井盖缺失等' },
  { type: 'fire_blockage', name: '消防通道堵塞', icon: <SafetyOutlined />, color: '#fa8c16', dept: '消防救援支队', desc: '占用消防通道、堵塞安全出口等' },
  { type: 'street_light', name: '路灯故障', icon: <BulbOutlined />, color: '#faad14', dept: '城市管理委员会', desc: '路灯不亮、损坏、闪烁等' },
  { type: 'traffic_facility', name: '交通设施损坏', icon: <CarOutlined />, color: '#1677ff', dept: '交通管理局', desc: '交通信号灯、标识牌、护栏损坏等' },
  { type: 'environmental', name: '环境污染', icon: <AlertOutlined />, color: '#52c41a', dept: '城市管理委员会', desc: '垃圾堆放、污水排放、异味等' },
  { type: 'building_safety', name: '建筑安全隐患', icon: <AlertOutlined />, color: '#722ed1', dept: '街道办事处', desc: '外墙脱落、违建、结构安全等' },
];

function HazardReport() {
  const { user } = useAuth();
  const [selectedType, setSelectedType] = useState(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [result, setResult] = useState(null);
  const [form] = Form.useForm();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const typeInfo = hazardTypes.find(t => t.type === selectedType);
      
      const photos = fileList.map((file, index) => 
        `/uploads/hazards/temp-${Date.now()}-${index}.jpg`
      );
      
      const res = await hazardAPI.createHazard({
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        type: selectedType,
        typeName: typeInfo.name,
        title: values.title,
        description: values.description,
        address: values.address,
        district: values.district,
        location: { lat: 39.9042, lng: 116.4074 },
        photos
      });
      
      if (res.success) {
        setResult(res.data);
        setStep(2);
        message.success('上报成功，系统已自动生成工单');
      }
    } catch (error) {
      message.error('上报失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const props = {
    fileList,
    onChange: ({ fileList: newFileList }) => setFileList(newFileList.slice(0, 6)),
    beforeUpload: () => false,
    maxCount: 6,
    multiple: true,
    accept: 'image/*'
  };

  const reset = () => {
    setStep(0);
    setSelectedType(null);
    setFileList([]);
    setResult(null);
    form.resetFields();
  };

  if (step === 2 && result) {
    const typeInfo = hazardTypes.find(t => t.type === result.type);
    
    return (
      <div className="page-container">
        <Card style={{ borderRadius: 12, textAlign: 'center', maxWidth: 500, margin: '0 auto' }}>
          <div style={{ marginBottom: 24 }}>
            <div style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: '#f6ffed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: 48,
              color: '#52c41a'
            }}>
              <CheckCircleOutlined />
            </div>
            <h2 style={{ margin: 0, fontSize: 22 }}>隐患上报成功</h2>
            <p style={{ color: 'rgba(0,0,0,0.45)', marginTop: 8 }}>
              工单已生成并分派至 {typeInfo?.dept || '相关部门'}
            </p>
          </div>

          <Divider />

          <div style={{ textAlign: 'left', marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ color: 'rgba(0,0,0,0.45)' }}>工单编号</span>
              <span style={{ fontWeight: 500 }}>{result.workOrderNo}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ color: 'rgba(0,0,0,0.45)' }}>隐患类型</span>
              <Tag color={typeInfo?.color}>{result.typeName}</Tag>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ color: 'rgba(0,0,0,0.45)' }}>处理状态</span>
              <Tag color="processing">已分派</Tag>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(0,0,0,0.45)' }}>责任部门</span>
              <span style={{ fontWeight: 500 }}>{typeInfo?.dept}</span>
            </div>
          </div>

          <div style={{
            background: '#fffbe6',
            borderRadius: 8,
            padding: 16,
            marginBottom: 24,
            textAlign: 'left'
          }}>
            <div style={{ color: '#fa8c16', fontWeight: 500, marginBottom: 8 }}>
              <ClockCircleOutlined style={{ marginRight: 8 }} />
              办理时限
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#fa8c16' }}>
              3 个工作日
            </div>
            <p style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4, marginBottom: 0 }}>
              办理完成后您将收到通知，请及时确认评价
            </p>
          </div>

          <Space>
            <Button type="primary" size="large" onClick={reset}>
              继续上报
            </Button>
            <Button size="large">查看详情</Button>
          </Space>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-title">隐患上报</div>

      <Card style={{ borderRadius: 12, maxWidth: 700, margin: '0 auto' }}>
        <Steps current={step} style={{ marginBottom: 32 }}>
          <Steps.Step title="选择类型" />
          <Steps.Step title="填写信息" />
          <Steps.Step title="提交成功" />
        </Steps>

        {step === 0 && (
          <>
            <div className="section-title">请选择隐患类型</div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(3, 1fr)', 
              gap: 12,
              marginBottom: 24 
            }}>
              {hazardTypes.map((type) => (
                <div
                  key={type.type}
                  className={`type-card ${selectedType === type.type ? 'selected' : ''}`}
                  onClick={() => setSelectedType(type.type)}
                  style={{ 
                    borderColor: selectedType === type.type ? type.color : undefined,
                    padding: '16px 12px'
                  }}
                >
                  <div className="type-icon" style={{ color: type.color, fontSize: 28 }}>
                    {type.icon}
                  </div>
                  <div className="type-name" style={{ fontSize: 13 }}>{type.name}</div>
                </div>
              ))}
            </div>

            {selectedType && (
              <div style={{ 
                padding: 16, 
                background: '#f0f5ff', 
                borderRadius: 8,
                marginBottom: 24
              }}>
                <div style={{ fontWeight: 500, marginBottom: 4 }}>
                  {hazardTypes.find(t => t.type === selectedType)?.name}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                  {hazardTypes.find(t => t.type === selectedType)?.desc}
                </div>
                <div style={{ fontSize: 12, color: '#1677ff', marginTop: 8 }}>
                  责任部门：{hazardTypes.find(t => t.type === selectedType)?.dept}
                </div>
              </div>
            )}

            <div style={{ textAlign: 'center' }}>
              <Button 
                type="primary" 
                size="large"
                onClick={() => setStep(1)}
                disabled={!selectedType}
              >
                下一步
              </Button>
            </div>
          </>
        )}

        {step === 1 && (
          <Form 
            form={form} 
            layout="vertical"
            onFinish={onFinish}
            initialValues={{ district: '朝阳区' }}
          >
            <Form.Item
              label="隐患标题"
              name="title"
              rules={[{ required: true, message: '请输入隐患标题' }]}
            >
              <Input placeholder="简要描述隐患情况" maxLength={50} showCount />
            </Form.Item>

            <Form.Item
              label="所在区域"
              name="district"
              rules={[{ required: true, message: '请选择所在区域' }]}
            >
              <Select>
                <Option value="朝阳区">朝阳区</Option>
                <Option value="海淀区">海淀区</Option>
                <Option value="东城区">东城区</Option>
                <Option value="西城区">西城区</Option>
                <Option value="丰台区">丰台区</Option>
                <Option value="石景山区">石景山区</Option>
                <Option value="通州区">通州区</Option>
                <Option value="大兴区">大兴区</Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="详细地址"
              name="address"
              rules={[{ required: true, message: '请输入详细地址' }]}
            >
              <Input 
                prefix={<EnvironmentOutlined />} 
                placeholder="请输入详细地址，便于工作人员定位" 
              />
            </Form.Item>

            <Form.Item
              label="详细描述"
              name="description"
              rules={[{ required: true, message: '请输入隐患描述' }]}
            >
              <TextArea 
                rows={4} 
                placeholder="请详细描述隐患情况，包括位置、程度、发现时间等信息..."
                maxLength={500}
                showCount
              />
            </Form.Item>

            <Form.Item label="现场照片（最多6张）">
              <Dragger {...props} listType="picture-card">
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">点击或拖拽上传照片</p>
                <p className="ant-upload-hint">支持 JPG、PNG 格式，单张不超过 5MB</p>
              </Dragger>
            </Form.Item>

            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <Button size="large" style={{ flex: 1 }} onClick={() => setStep(0)}>
                上一步
              </Button>
              <Button 
                type="primary" 
                size="large" 
                style={{ flex: 1 }}
                htmlType="submit"
                loading={loading}
              >
                提交上报
              </Button>
            </div>
          </Form>
        )}
      </Card>

      <div style={{ 
        textAlign: 'center', 
        marginTop: 24, 
        padding: '16px',
        background: '#fffbe6',
        borderRadius: 8,
        maxWidth: 700,
        margin: '24px auto 0'
      }}>
        <p style={{ margin: 0, color: '#d46b08', fontSize: 13 }}>
          温馨提示：请如实反映情况，恶意举报将承担相应法律责任。
        </p>
      </div>
    </div>
  );
}

export default HazardReport;
