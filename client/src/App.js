import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Spin } from 'antd';

import Login from './pages/Login';
import Register from './pages/Register';
import CitizenLayout from './layouts/CitizenLayout';
import AdminLayout from './layouts/AdminLayout';

import CitizenHome from './pages/citizen/Home';
import AlarmPage from './pages/citizen/Alarm';
import HazardReport from './pages/citizen/HazardReport';
import MyAlarms from './pages/citizen/MyAlarms';
import MyHazards from './pages/citizen/MyHazards';
import Profile from './pages/citizen/Profile';
import DrillList from './pages/citizen/DrillList';

import Dashboard from './pages/admin/Dashboard';
import AlarmManage from './pages/admin/AlarmManage';
import HazardManage from './pages/admin/HazardManage';
import DrillManage from './pages/admin/DrillManage';
import ReportCenter from './pages/admin/ReportCenter';
import DepartmentManage from './pages/admin/DepartmentManage';
import Prediction from './pages/admin/Prediction';

function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <CitizenLayout />
        </ProtectedRoute>
      }>
        <Route index element={<CitizenHome />} />
        <Route path="alarm" element={<AlarmPage />} />
        <Route path="hazard" element={<HazardReport />} />
        <Route path="my-alarms" element={<MyAlarms />} />
        <Route path="my-hazards" element={<MyHazards />} />
        <Route path="drills" element={<DrillList />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      
      <Route path="/admin" element={
        <ProtectedRoute requireAdmin={true}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="alarms" element={<AlarmManage />} />
        <Route path="hazards" element={<HazardManage />} />
        <Route path="drills" element={<DrillManage />} />
        <Route path="reports" element={<ReportCenter />} />
        <Route path="departments" element={<DepartmentManage />} />
        <Route path="prediction" element={<Prediction />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
