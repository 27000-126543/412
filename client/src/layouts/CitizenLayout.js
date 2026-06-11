import React from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge } from 'antd';
import { 
  HomeOutlined, 
  BellOutlined, 
  ExclamationCircleOutlined, 
  SafetyCertificateOutlined, 
  UserOutlined, 
  LogoutOutlined,
  DashboardOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Header, Sider, Content } = Layout;

function CitizenLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();

  const menuItems = [
    { key: '/', icon: <HomeOutlined />, label: '首页' },
    { key: '/alarm', icon: <BellOutlined />, label: '一键报警' },
    { key: '/hazard', icon: <ExclamationCircleOutlined />, label: '隐患上报' },
    { key: '/my-alarms', icon: <BellOutlined />, label: '我的报警' },
    { key: '/my-hazards', icon: <ExclamationCircleOutlined />, label: '我的隐患' },
    { key: '/drills', icon: <SafetyCertificateOutlined />, label: '演练通知' },
    { key: '/profile', icon: <UserOutlined />, label: '个人中心' },
  ];

  const userMenu = {
    items: [
      ...(isAdmin ? [
        { key: 'admin', icon: <DashboardOutlined />, label: '管理后台', onClick: () => navigate('/admin') },
        { type: 'divider' }
      ] : []),
      { key: 'profile', icon: <UserOutlined />, label: '个人中心', onClick: () => navigate('/profile') },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: () => { logout(); navigate('/login'); } },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        background: '#fff', 
        padding: '0 24px', 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        height: 64
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            width: 36, 
            height: 36, 
            borderRadius: 8, 
            background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: 20
          }}>
            <SafetyCertificateOutlined />
          </div>
          <span style={{ fontSize: 18, fontWeight: 600 }}>智慧城市安全服务</span>
        </div>

        <Dropdown menu={userMenu} placement="bottomRight">
          <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Avatar icon={<UserOutlined />} style={{ background: '#1677ff' }}>
              {user?.name?.charAt(0)}
            </Avatar>
            <span style={{ color: 'rgba(0,0,0,0.85)' }}>{user?.name || '用户'}</span>
            {user?.isVerified && (
              <Badge 
                status="success" 
                text={<span style={{ fontSize: 12, color: '#52c41a' }}>已认证</span>} 
              />
            )}
          </div>
        </Dropdown>
      </Header>

      <Layout>
        <Sider 
          width={200} 
          style={{ 
            background: '#fff',
            borderRight: '1px solid #f0f0f0'
          }}
          breakpoint="md"
          collapsedWidth="0"
        >
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{ height: '100%', borderRight: 0, paddingTop: 16 }}
            onClick={({ key }) => navigate(key)}
          />
        </Sider>

        <Content style={{ background: '#f0f2f5' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export default CitizenLayout;
