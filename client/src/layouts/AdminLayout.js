import React from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge } from 'antd';
import { 
  DashboardOutlined, 
  BellOutlined, 
  WarningOutlined, 
  SafetyOutlined,
  BarChartOutlined,
  FileTextOutlined,
  TeamOutlined,
  UserOutlined,
  LogoutOutlined,
  HomeOutlined,
  RiseOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Header, Sider, Content } = Layout;

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const menuItems = [
    { key: '/admin', icon: <DashboardOutlined />, label: '数据看板' },
    { key: '/admin/alarms', icon: <BellOutlined />, label: '报警管理' },
    { key: '/admin/hazards', icon: <WarningOutlined />, label: '隐患管理' },
    { key: '/admin/drills', icon: <SafetyOutlined />, label: '演练管理' },
    { key: '/admin/prediction', icon: <RiseOutlined />, label: '警情预测' },
    { key: '/admin/reports', icon: <BarChartOutlined />, label: '报表中心' },
    { key: '/admin/departments', icon: <TeamOutlined />, label: '部门管理' },
  ];

  const userMenu = {
    items: [
      { key: 'home', icon: <HomeOutlined />, label: '市民端首页', onClick: () => navigate('/') },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: () => { logout(); navigate('/login'); } },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        background: 'linear-gradient(90deg, #001529 0%, #003a8c 100%)', 
        padding: '0 24px', 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 64,
        position: 'sticky',
        top: 0,
        zIndex: 100,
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
            <SafetyOutlined />
          </div>
          <span style={{ fontSize: 18, fontWeight: 600, color: 'white' }}>
            智慧城市公共安全管理平台
          </span>
          <Badge count="管理后台" style={{ backgroundColor: '#faad14', marginLeft: 8 }} />
        </div>

        <Dropdown menu={userMenu} placement="bottomRight">
          <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, color: 'white' }}>
            <Avatar icon={<UserOutlined />} style={{ background: '#1677ff' }}>
              {user?.name?.charAt(0)}
            </Avatar>
            <span>{user?.name || '管理员'}</span>
          </div>
        </Dropdown>
      </Header>

      <Layout>
        <Sider 
          width={220} 
          style={{ 
            background: '#001529',
            position: 'sticky',
            top: 64,
            height: 'calc(100vh - 64px)',
            overflow: 'auto'
          }}
          breakpoint="lg"
          collapsedWidth="0"
        >
          <Menu
            mode="inline"
            theme="dark"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{ height: '100%', borderRight: 0, paddingTop: 16 }}
            onClick={({ key }) => navigate(key)}
          />
        </Sider>

        <Content style={{ background: '#f0f2f5', padding: 24, minHeight: 'calc(100vh - 64px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export default AdminLayout;
