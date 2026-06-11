import React, { useState, useEffect, useRef } from 'react';
import { 
  Card, 
  Form, 
  Input, 
  Button, 
  message, 
  Modal, 
  Steps, 
  Tag, 
  Space,
  Spin,
  Divider
} from 'antd';
import { 
  SafetyOutlined, 
  FireOutlined, 
  MedicineBoxOutlined, 
  CarOutlined,
  EnvironmentOutlined,
  CameraOutlined,
  AudioOutlined,
  AudioMutedOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { alarmAPI } from '../../services/api';

const { TextArea } = Input;

const alarmTypes = [
  { type: 'public_order', name: '治安事件', icon: <SafetyOutlined />, color: '#1677ff', dept: '公安局', desc: '打架斗殴、盗窃、抢劫等' },
  { type: 'fire', name: '火灾', icon: <FireOutlined />, color: '#ff4d4f', dept: '消防救援支队', desc: '火灾、烟雾、燃气泄漏等' },
  { type: 'medical', name: '医疗急救', icon: <MedicineBoxOutlined />, color: '#52c41a', dept: '急救中心', desc: '突发疾病、意外伤害等' },
  { type: 'traffic', name: '交通事故', icon: <CarOutlined />, color: '#faad14', dept: '交通管理局', desc: '车辆碰撞、交通意外等' },
];

function AlarmPage() {
  const { user } = useAuth();
  const [selectedType, setSelectedType] = useState(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState(null);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [alarmResult, setAlarmResult] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const mediaRecorderRef = useRef(null);
  const countdownRef = useRef(null);
  const [form] = Form.useForm();

  useEffect(() => {
    getLocation();
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: '正在获取详细地址...'
          });
          setTimeout(() => {
            setLocation(prev => ({
              ...prev,
              address: '朝阳区建国路88号附近（自动定位）'
            }));
          }, 1000);
        },
        (error) => {
          setLocation({
            lat: 39.9042,
            lng: 116.4074,
            address: '定位失败，请手动输入地址'
          });
          message.warning('定位失败，请手动输入地址');
        }
      );
    }
  };

  const startRecording = () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          const mediaRecorder = new MediaRecorder(stream);
          mediaRecorderRef.current = mediaRecorder;
          
          const chunks = [];
          mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
              chunks.push(e.data);
            }
          };
          
          mediaRecorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'audio/webm' });
            const url = URL.createObjectURL(blob);
            setAudioUrl(url);
            stream.getTracks().forEach(track => track.stop());
          };
          
          mediaRecorder.start();
          setRecording(true);
          message.success('开始录音');
          
          setCountdown(0);
          countdownRef.current = setInterval(() => {
            setCountdown(prev => prev + 1);
          }, 1000);
        })
        .catch(() => {
          message.error('无法访问麦克风，请检查权限设置');
        });
    } else {
      message.warning('您的浏览器不支持录音功能');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (countdownRef.current) clearInterval(countdownRef.current);
      message.success('录音完成');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePhotoUpload = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newPhotos = Array.from(files).map(file => URL.createObjectURL(file));
      setPhotos(prev => [...prev, ...newPhotos].slice(0, 6));
      message.success(`已添加 ${files.length} 张照片`);
    }
  };

  const removePhoto = (index) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!selectedType) {
      message.warning('请选择警情类型');
      return;
    }
    setShowConfirmModal(true);
  };

  const confirmSubmit = async () => {
    setShowConfirmModal(false);
    setLoading(true);
    
    try {
      const typeInfo = alarmTypes.find(t => t.type === selectedType);
      const values = form.getFieldsValue();
      
      const res = await alarmAPI.createAlarm({
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        type: selectedType,
        typeName: typeInfo.name,
        description: values.description || '',
        address: location?.address || values.address,
        district: '朝阳区',
        location: {
          lat: location?.lat || 39.9042,
          lng: location?.lng || 116.4074
        },
        photos,
        audioUrl
      });
      
      if (res.success) {
        setAlarmResult(res.data);
        setStep(2);
        message.success('报警成功，已自动分派至' + typeInfo.dept);
      }
    } catch (error) {
      message.error('报警失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const resetAlarm = () => {
    setStep(0);
    setSelectedType(null);
    setAudioUrl(null);
    setPhotos([]);
    setAlarmResult(null);
    form.resetFields();
  };

  const renderStep2 = () => {
    const typeInfo = alarmTypes.find(t => t.type === alarmResult?.type);
    
    return (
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
          <h2 style={{ margin: 0, fontSize: 22 }}>报警提交成功</h2>
          <p style={{ color: 'rgba(0,0,0,0.45)', marginTop: 8 }}>
            系统已自动分派至 {typeInfo?.dept || '相关部门'}
          </p>
        </div>

        <Divider />

        <div style={{ textAlign: 'left', marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>报警编号</span>
            <span style={{ fontWeight: 500 }}>{alarmResult?.id}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>警情类型</span>
            <Tag color={typeInfo?.color}>{alarmResult?.typeName}</Tag>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>当前状态</span>
            <Tag color="processing">已派单</Tag>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>处理单位</span>
            <span style={{ fontWeight: 500 }}>{typeInfo?.dept}</span>
          </div>
        </div>

        <div style={{
          background: '#e6f4ff',
          borderRadius: 8,
          padding: 16,
          marginBottom: 24,
          textAlign: 'left'
        }}>
          <div style={{ color: '#1677ff', fontWeight: 500, marginBottom: 8 }}>
            <ClockCircleOutlined style={{ marginRight: 8 }} />
            预计响应时间
          </div>
          <div style={{ fontSize: 24, fontWeight: 600, color: '#1677ff' }}>
            5-10 分钟
          </div>
          <p style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4, marginBottom: 0 }}>
            工作人员将尽快与您联系，请保持电话畅通
          </p>
        </div>

        <Space>
          <Button type="primary" size="large" onClick={resetAlarm}>
            返回首页
          </Button>
          <Button size="large">查看报警详情</Button>
        </Space>
      </Card>
    );
  };

  if (step === 2) {
    return (
      <div className="page-container">
        <div className="page-title">一键报警</div>
        {renderStep2()}
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-title">一键报警</div>

      <Card style={{ borderRadius: 12, maxWidth: 700, margin: '0 auto' }}>
        <Steps current={step} style={{ marginBottom: 32 }}>
          <Steps.Step title="选择类型" />
          <Steps.Step title="补充信息" />
          <Steps.Step title="提交成功" />
        </Steps>

        {step === 0 && (
          <>
            <div className="section-title">请选择警情类型</div>
            <div className="type-selector">
              {alarmTypes.map((type) => (
                <div
                  key={type.type}
                  className={`type-card ${selectedType === type.type ? 'selected' : ''}`}
                  onClick={() => setSelectedType(type.type)}
                  style={{ borderColor: selectedType === type.type ? type.color : undefined }}
                >
                  <div className="type-icon" style={{ color: type.color }}>
                    {type.icon}
                  </div>
                  <div className="type-name">{type.name}</div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
                    {type.dept}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: 32 }}>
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

        {step === 1 && selectedType && (
          <Form form={form} layout="vertical">
            <div className="section-title">补充信息</div>
            
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8, color: 'rgba(0,0,0,0.85)' }}>
                <EnvironmentOutlined style={{ marginRight: 8, color: '#1677ff' }} />
                当前位置
              </div>
              <Card size="small" style={{ background: '#fafafa' }}>
                {location ? (
                  <div>
                    <div style={{ fontWeight: 500 }}>{location.address}</div>
                    <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
                      经纬度：{location.lat?.toFixed(4)}, {location.lng?.toFixed(4)}
                    </div>
                  </div>
                ) : (
                  <Spin size="small" />
                )}
              </Card>
            </div>

            <Form.Item
              label="详细描述"
              name="description"
            >
              <TextArea 
                rows={4} 
                placeholder="请简要描述现场情况，便于救援人员更快了解情况..."
                maxLength={500}
                showCount
              />
            </Form.Item>

            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, color: 'rgba(0,0,0,0.85)' }}>
                <AudioOutlined style={{ marginRight: 8, color: '#1677ff' }} />
                现场录音
              </div>
              {!audioUrl ? (
                <div style={{ textAlign: 'center', padding: '24px', background: '#fafafa', borderRadius: 8 }}>
                  {recording ? (
                    <>
                      <div style={{ fontSize: 32, color: '#ff4d4f', marginBottom: 8 }}>
                        <AudioOutlined />
                      </div>
                      <div style={{ fontSize: 20, fontWeight: 600, color: '#ff4d4f' }}>
                        录音中 {formatTime(countdown)}
                      </div>
                      <Button 
                        danger 
                        style={{ marginTop: 12 }}
                        onClick={stopRecording}
                      >
                        <AudioMutedOutlined /> 停止录音
                      </Button>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: 32, color: '#bfbfbf', marginBottom: 8 }}>
                        <AudioOutlined />
                      </div>
                      <div style={{ color: 'rgba(0,0,0,0.45)', marginBottom: 12 }}>
                        点击录制现场声音，便于处置单位快速了解情况
                      </div>
                      <Button onClick={startRecording}>
                        开始录音
                      </Button>
                    </>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#f6ffed', borderRadius: 8 }}>
                  <AudioOutlined style={{ fontSize: 20, color: '#52c41a' }} />
                  <audio src={audioUrl} controls style={{ flex: 1, height: 32 }} />
                  <Button type="text" danger size="small" onClick={() => setAudioUrl(null)}>
                    重新录制
                  </Button>
                </div>
              )}
            </div>

            <div style={{ marginBottom: 24 }}>
              <div style={{ marginBottom: 8, color: 'rgba(0,0,0,0.85)' }}>
                <CameraOutlined style={{ marginRight: 8, color: '#1677ff' }} />
                现场照片（最多6张）
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {photos.map((photo, index) => (
                  <div key={index} style={{ position: 'relative', width: 80, height: 80 }}>
                    <img 
                      src={photo} 
                      alt="" 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <Button
                      type="primary"
                      danger
                      size="small"
                      shape="circle"
                      style={{ position: 'absolute', top: -8, right: -8 }}
                      onClick={() => removePhoto(index)}
                    >
                      ×
                    </Button>
                  </div>
                ))}
                {photos.length < 6 && (
                  <label style={{
                    width: 80,
                    height: 80,
                    border: '1px dashed #d9d9d9',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#bfbfbf'
                  }}>
                    <CameraOutlined style={{ fontSize: 24 }} />
                    <span style={{ fontSize: 12, marginTop: 4 }}>添加照片</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      multiple
                      style={{ display: 'none' }}
                      onChange={handlePhotoUpload}
                    />
                  </label>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <Button size="large" style={{ flex: 1 }} onClick={() => setStep(0)}>
                上一步
              </Button>
              <Button 
                type="primary" 
                size="large" 
                style={{ flex: 1 }}
                onClick={handleSubmit}
                loading={loading}
              >
                提交报警
              </Button>
            </div>
          </Form>
        )}
      </Card>

      <Modal
        title="确认报警"
        open={showConfirmModal}
        onOk={confirmSubmit}
        onCancel={() => setShowConfirmModal(false)}
        okText="确认报警"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p>确定要提交这条报警信息吗？</p>
        <p style={{ color: 'rgba(0,0,0,0.45)', fontSize: 13 }}>
          提交后系统将自动分派至对应处置单位，请勿恶意报假警，否则将承担相应法律责任。
        </p>
      </Modal>

      <div style={{ textAlign: 'center', marginTop: 24, color: 'rgba(0,0,0,0.45)', fontSize: 13 }}>
        <p>如遇紧急情况，请直接拨打：
          <span style={{ color: '#ff4d4f', fontWeight: 600 }}> 110 </span> / 
          <span style={{ color: '#ff4d4f', fontWeight: 600 }}> 119 </span> / 
          <span style={{ color: '#ff4d4f', fontWeight: 600 }}> 120</span>
        </p>
      </div>
    </div>
  );
}

export default AlarmPage;
