import React, { useState, useEffect } from 'react';
import { Card, List, Tag, Space, Button, Empty, Modal, Descriptions, message } from 'antd';
import { 
  SafetyCertificateOutlined, 
  EnvironmentOutlined, 
  ClockCircleOutlined,
  TeamOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { drillAPI } from '../../services/api';
import dayjs from 'dayjs';

const statusMap = {
  draft: { text: '草稿', color: 'default' },
  published: { text: '已发布', color: 'processing' },
  ongoing: { text: '进行中', color: 'warning' },
  completed: { text: '已完成', color: 'success' },
};

function DrillList() {
  const [drills, setDrills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDrill, setSelectedDrill] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => {
    loadDrills();
  }, []);

  const loadDrills = async () => {
    setLoading(true);
    try {
      const res = await drillAPI.getDrills({ pageSize: 20 });
      if (res.success) {
        setDrills(res.data.list.filter(d => d.status !== 'draft'));
      }
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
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

  return (
    <div className="page-container">
      <div className="page-title">应急演练</div>

      <Card style={{ borderRadius: 12 }}>
        <List
          dataSource={drills}
          loading={loading}
          locale={{ emptyText: <Empty description="暂无演练通知" /> }}
          renderItem={(item) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => viewDetail(item)}
              actions={[
                <Button type="link" onClick={(e) => { e.stopPropagation(); viewDetail(item); }}>
                  查看详情
                </Button>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    background: '#e6f4ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    color: '#1677ff'
                  }}>
                    <SafetyCertificateOutlined />
                  </div>
                }
                title={
                  <Space>
                    <span style={{ fontWeight: 500 }}>{item.title}</span>
                    <Tag color={statusMap[item.status]?.color}>
                      {statusMap[item.status]?.text}
                    </Tag>
                  </Space>
                }
                description={
                  <Space direction="vertical" size={4}>
                    <span>
                      <ClockCircleOutlined style={{ marginRight: 4 }} />
                      {dayjs(item.startTime).format('YYYY-MM-DD HH:mm')} - {dayjs(item.endTime).format('HH:mm')}
                    </span>
                    <span>
                      <EnvironmentOutlined style={{ marginRight: 4 }} />
                      {item.location}
                    </span>
                    <span>
                      <TeamOutlined style={{ marginRight: 4 }} />
                      {item.signedCount}/{item.totalParticipants} 单位已签到
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Card 
        title="防灾减灾小知识" 
        style={{ borderRadius: 12, marginTop: 24 }}
        size="small"
      >
        <div style={{ padding: '8px 0' }}>
          <h4 style={{ marginTop: 0 }}>🔥 火灾逃生要点</h4>
          <ul>
            <li>发现火灾迅速拨打119报警</li>
            <li>逃生时用湿毛巾捂住口鼻，弯腰低姿前进</li>
            <li>不要乘坐电梯，从疏散楼梯逃生</li>
            <li>如无法逃生，关闭门窗，用湿布封堵缝隙，等待救援</li>
          </ul>

          <h4 style={{ marginTop: 16 }}>⛈️ 地震避险常识</h4>
          <ul>
            <li>地震发生时，迅速躲到坚固家具旁或墙角</li>
            <li>远离窗户、吊灯等易坠落物品</li>
            <li>如在室外，远离建筑物、高压线等危险区域</li>
            <li>地震后不要立即返回室内，防止余震</li>
          </ul>
        </div>
      </Card>

      <Modal
        title="演练详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {selectedDrill && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="演练名称">{selectedDrill.title}</Descriptions.Item>
              <Descriptions.Item label="演练类型">{selectedDrill.type}</Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={statusMap[selectedDrill.status]?.color}>
                  {statusMap[selectedDrill.status]?.text}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="演练地点">{selectedDrill.location}</Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {dayjs(selectedDrill.startTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {dayjs(selectedDrill.endTime).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="主办单位">{selectedDrill.organizer}</Descriptions.Item>
              <Descriptions.Item label="参与单位">
                <Space direction="vertical" size={4}>
                  {selectedDrill.participants?.map((p, i) => (
                    <div key={i}>
                      {p.deptName} 
                      {p.signed ? (
                        <Tag color="success" style={{ marginLeft: 8 }}>已签到</Tag>
                      ) : (
                        <Tag color="default" style={{ marginLeft: 8 }}>未签到</Tag>
                      )}
                    </div>
                  ))}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="演练说明">
                {selectedDrill.description}
              </Descriptions.Item>
            </Descriptions>

            {selectedDrill.actionGuides && selectedDrill.actionGuides.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>
                  <FileTextOutlined style={{ marginRight: 4 }} />行动指南
                </div>
                <div style={{ padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                  {selectedDrill.actionGuides.map((guide, index) => (
                    <div key={index} style={{ marginBottom: index < selectedDrill.actionGuides.length - 1 ? 8 : 0 }}>
                      <strong>{index + 1}. {guide.title}</strong>
                      <p style={{ margin: '4px 0 0 0', color: 'rgba(0,0,0,0.65)' }}>{guide.content}</p>
                    </div>
                  ))}
                </div>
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
    </div>
  );
}

export default DrillList;
