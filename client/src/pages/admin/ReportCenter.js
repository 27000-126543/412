import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Table, 
  Select, 
  Button, 
  message,
  Tag,
  Space,
  Progress,
  Divider,
  Statistic
} from 'antd';
import { 
  FileTextOutlined, 
  DownloadOutlined,
  BellOutlined,
  WarningOutlined,
  SafetyOutlined,
  TeamOutlined,
  SmileOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  FilePdfOutlined,
  CodeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { reportAPI } from '../../services/api';
import { jsPDF } from 'jspdf';
import dayjs from 'dayjs';

const { Option } = Select;

function ReportCenter() {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(dayjs().month() + 1);

  useEffect(() => {
    loadReport();
  }, [selectedMonth]);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await reportAPI.getMonthlyReport(selectedMonth);
      if (res.success) {
        setReportData(res.data);
      } else {
        message.error(res.message || '加载报表失败');
      }
    } catch (error) {
      message.error(`加载报表失败：${error.response?.data?.message || error.message || '网络异常'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExportJSON = async () => {
    setExporting(true);
    const hide = message.loading('正在导出 JSON 报表...', 0);
    try {
      const blob = await reportAPI.exportMonthly(selectedMonth);
      
      let fileName = `monthly-report-${dayjs().year()}-${String(selectedMonth).padStart(2, '0')}.json`;
      
      if (blob instanceof Blob && blob.size > 0) {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        hide();
        message.success(`JSON 报表导出成功：${fileName}`);
      } else {
        hide();
        message.error('导出失败：服务器返回内容为空');
      }
    } catch (error) {
      hide();
      const errorMsg = error.response?.data?.message || error.message || '网络连接异常，请检查后端服务是否正常';
      message.error(`JSON 导出失败：${errorMsg}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    const hide = message.loading('正在生成 PDF 报表...', 0);
    try {
      if (!reportData) {
        throw new Error('报表数据尚未加载，请稍候再试');
      }

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let yPos = 20;

      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('Monthly Safety Operations Report', pageWidth / 2, yPos, { align: 'center' });
      yPos += 8;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`Report Period: ${reportData.month}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 6;
      doc.setFontSize(10);
      doc.setTextColor(128, 128, 128);
      doc.text(`Generated: ${dayjs(reportData.generatedAt).format('YYYY-MM-DD HH:mm:ss')}`, pageWidth / 2, yPos, { align: 'center' });
      doc.setTextColor(0, 0, 0);

      yPos += 15;
      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('I. Summary Statistics', 20, yPos);
      yPos += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      const summary = reportData.summary || {};
      const summaryItems = [
        ['Total Alarms', String(summary.totalAlarms || 0)],
        ['Total Hazards', String(summary.totalHazards || 0)],
        ['Drills Conducted', String(summary.totalDrills || 0)],
        ['New Registered Users', String(summary.newUsers || 0)],
        ['Alarm Close Rate', `${summary.alarmCloseRate || 0}%`],
        ['Hazard Completion Rate', `${summary.hazardCompleteRate || 0}%`],
        ['Average Satisfaction Score', `${summary.avgSatisfaction || 0} / 5.0`],
        ['Avg Response Time', `${summary.avgResponseTime || 0} minutes`],
      ];

      summaryItems.forEach(([label, value], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 25 + col * 80;
        const y = yPos + row * 9;
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(10);
        doc.text(label, x, y);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text(value, x + 45, y);
        doc.setFont('helvetica', 'normal');
      });

      yPos += Math.ceil(summaryItems.length / 2) * 9 + 10;

      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('II. Alarm Statistics by Type', 20, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text('Type', 25, yPos);
      doc.text('Count', 90, yPos);
      doc.text('Resolved', 130, yPos);
      doc.text('Rate', 175, yPos);
      yPos += 6;
      doc.setDrawColor(220, 220, 220);
      doc.line(22, yPos, pageWidth - 22, yPos);
      yPos += 6;

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      (reportData.alarmByType || []).forEach((item, idx) => {
        if (yPos > pageHeight - 30) {
          doc.addPage();
          yPos = 20;
        }
        doc.text(item.name, 25, yPos);
        doc.text(String(item.count), 90, yPos);
        doc.text(String(item.resolved || 0), 130, yPos);
        const rate = item.count > 0 ? ((item.resolved || 0) / item.count * 100).toFixed(1) + '%' : '0%';
        doc.text(rate, 175, yPos);
        yPos += 7;
      });

      yPos += 8;

      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('III. Hazard Statistics by Type', 20, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text('Type', 25, yPos);
      doc.text('Count', 90, yPos);
      doc.text('Completed', 130, yPos);
      doc.text('Rate', 175, yPos);
      yPos += 6;
      doc.setDrawColor(220, 220, 220);
      doc.line(22, yPos, pageWidth - 22, yPos);
      yPos += 6;

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      (reportData.hazardByType || []).forEach((item) => {
        if (yPos > pageHeight - 30) {
          doc.addPage();
          yPos = 20;
        }
        doc.text(item.name, 25, yPos);
        doc.text(String(item.count), 90, yPos);
        doc.text(String(item.completed || 0), 130, yPos);
        const rate = item.count > 0 ? ((item.completed || 0) / item.count * 100).toFixed(1) + '%' : '0%';
        doc.text(rate, 175, yPos);
        yPos += 7;
      });

      yPos += 8;

      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 12;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('IV. Department Performance Ranking', 20, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text('Rank', 22, yPos);
      doc.text('Department', 35, yPos);
      doc.text('Alarms', 90, yPos);
      doc.text('Hazards', 120, yPos);
      doc.text('Resolve Rate', 155, yPos);
      doc.text('Response', 195, yPos);
      yPos += 6;
      doc.setDrawColor(220, 220, 220);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 6;

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      (reportData.deptPerformance || []).forEach((dept, idx) => {
        if (yPos > pageHeight - 30) {
          doc.addPage();
          yPos = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`#${idx + 1}`, 22, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(dept.name, 35, yPos);
        doc.text(String(dept.alarmCount || 0), 90, yPos);
        doc.text(String(dept.hazardCount || 0), 120, yPos);
        doc.text(`${dept.alarmResolveRate || 0}%`, 155, yPos);
        doc.text(`${dept.avgResponseTime || 0} min`, 195, yPos);
        yPos += 7;
      });

      yPos += 10;
      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPos, pageWidth - 20, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setTextColor(128, 128, 128);
      doc.text('Smart City Public Safety & Emergency Management System', pageWidth / 2, yPos, { align: 'center' });
      yPos += 5;
      doc.text('Confidential - For Internal Use Only', pageWidth / 2, yPos, { align: 'center' });

      const fileName = `monthly-report-${dayjs().year()}-${String(selectedMonth).padStart(2, '0')}.pdf`;
      doc.save(fileName);
      
      hide();
      message.success(`PDF 报表导出成功：${fileName}`);
    } catch (error) {
      hide();
      const errorMsg = error.message || '生成 PDF 时发生未知错误';
      message.error(`PDF 导出失败：${errorMsg}`);
    } finally {
      setExporting(false);
    }
  };

  const alarmPieOption = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          fontSize: 11
        },
        data: (reportData?.alarmByType || []).map(item => ({
          value: item.count,
          name: item.name
        }))
      }
    ],
    color: ['#1677ff', '#ff4d4f', '#52c41a', '#faad14']
  };

  const hazardPieOption = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}\n{d}%',
          fontSize: 11
        },
        data: (reportData?.hazardByType || []).map(item => ({
          value: item.count,
          name: item.name
        }))
      }
    ],
    color: ['#faad14', '#ff4d4f', '#52c41a', '#1677ff', '#722ed1', '#13c2c2']
  };

  const deptBarOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    legend: {
      data: ['处置数量', '警情办结率(%)'],
      top: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: (reportData?.deptPerformance || []).map(item => item.name),
      axisLabel: {
        rotate: 25,
        fontSize: 10
      }
    },
    yAxis: [
      {
        type: 'value',
        name: '数量'
      },
      {
        type: 'value',
        name: '办结率(%)',
        min: 0,
        max: 100
      }
    ],
    series: [
      {
        name: '处置数量',
        type: 'bar',
        data: (reportData?.deptPerformance || []).map(item => item.totalHandled || 0),
        itemStyle: { color: '#1677ff', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: '警情办结率(%)',
        type: 'line',
        yAxisIndex: 1,
        data: (reportData?.deptPerformance || []).map(item => item.alarmResolveRate || 0),
        itemStyle: { color: '#52c41a' },
        lineStyle: { width: 3 },
        symbolSize: 8
      }
    ]
  };

  const deptColumns = [
    {
      title: '排名',
      dataIndex: 'rank',
      width: 70,
      render: (_, __, index) => {
        const colors = ['#faad14', '#bfbfbf', '#d48806'];
        const icons = [TrophyOutlined];
        if (index < 3) {
          return (
            <span style={{ color: colors[index], fontWeight: 600 }}>
              #{index + 1}
            </span>
          );
        }
        return <span style={{ color: 'rgba(0,0,0,0.45)' }}>#{index + 1}</span>;
      }
    },
    {
      title: '部门名称',
      dataIndex: 'name',
    },
    {
      title: '警情数',
      dataIndex: 'alarmCount',
      width: 80,
      sorter: (a, b) => a.alarmCount - b.alarmCount
    },
    {
      title: '隐患数',
      dataIndex: 'hazardCount',
      width: 80,
      sorter: (a, b) => a.hazardCount - b.hazardCount
    },
    {
      title: '总处置量',
      dataIndex: 'totalHandled',
      width: 90,
      sorter: (a, b) => a.totalHandled - b.totalHandled
    },
    {
      title: '警情办结率',
      dataIndex: 'alarmResolveRate',
      width: 110,
      render: (rate) => (
        <span style={{ color: rate >= 90 ? '#52c41a' : rate >= 70 ? '#faad14' : '#ff4d4f', fontWeight: 500 }}>
          {rate}%
        </span>
      ),
      sorter: (a, b) => a.alarmResolveRate - b.alarmResolveRate
    },
    {
      title: '隐患办结率',
      dataIndex: 'hazardFinishRate',
      width: 110,
      render: (rate) => (
        <span style={{ color: rate >= 90 ? '#52c41a' : rate >= 70 ? '#faad14' : '#ff4d4f', fontWeight: 500 }}>
          {rate}%
        </span>
      ),
      sorter: (a, b) => a.hazardFinishRate - b.hazardFinishRate
    },
    {
      title: '平均响应',
      dataIndex: 'avgResponseTime',
      width: 100,
      render: (time) => `${time} 分钟`,
      sorter: (a, b) => a.avgResponseTime - b.avgResponseTime
    }
  ];

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const summary = reportData?.summary || {};

  const previewCards = [
    {
      title: '警情统计',
      icon: <BellOutlined />,
      color: '#ff4d4f',
      bg: '#fff1f0',
      value: summary.totalAlarms,
      subTitle: '本月总警情',
      extra: (
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>已办结</span>
            <span style={{ color: '#52c41a', fontWeight: 500 }}>{summary.alarmCloseRate}%</span>
          </div>
          <Progress percent={summary.alarmCloseRate || 0} size="small" strokeColor="#52c41a" showInfo={false} />
        </Space>
      )
    },
    {
      title: '隐患办结率',
      icon: <WarningOutlined />,
      color: '#faad14',
      bg: '#fffbe6',
      value: `${summary.hazardCompleteRate || 0}%`,
      subTitle: '隐患按期办结率',
      extra: (
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>总隐患</span>
            <span style={{ fontWeight: 500 }}>{summary.totalHazards} 件</span>
          </div>
          <Progress percent={summary.hazardCompleteRate || 0} size="small" strokeColor="#faad14" showInfo={false} />
        </Space>
      )
    },
    {
      title: '群众满意度',
      icon: <SmileOutlined />,
      color: '#52c41a',
      bg: '#f6ffed',
      value: `${summary.avgSatisfaction || 0} 分`,
      subTitle: '综合满意度评分',
      extra: (
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>满分</span>
            <span>5.0 分</span>
          </div>
          <Progress percent={((summary.avgSatisfaction || 0) / 5 * 100)} size="small" strokeColor="#52c41a" showInfo={false} />
        </Space>
      )
    },
    {
      title: '部门绩效排名',
      icon: <TrophyOutlined />,
      color: '#1677ff',
      bg: '#e6f4ff',
      value: `#${reportData?.deptPerformance?.[0]?.name?.slice(0, 6) || '-'}`,
      subTitle: '本月最佳部门',
      extra: (
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>参与部门</span>
            <span style={{ fontWeight: 500 }}>{reportData?.deptPerformance?.length || 0} 个</span>
          </div>
          <Progress percent={100} size="small" strokeColor="#1677ff" showInfo={false} />
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="page-title" style={{ 
        marginTop: 0, 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 20
      }}>
        <Space>
          <FileTextOutlined style={{ fontSize: 22, color: '#1677ff' }} />
          <span style={{ fontSize: 20, fontWeight: 600 }}>报表中心</span>
        </Space>
        <Space wrap>
          <Select
            value={selectedMonth}
            onChange={setSelectedMonth}
            style={{ width: 120 }}
            size="large"
          >
            {months.map(m => (
              <Option key={m} value={m}>{dayjs().year()}年{m}月</Option>
            ))}
          </Select>
          <Button 
            type="default" 
            icon={<CodeOutlined />} 
            onClick={handleExportJSON}
            loading={exporting}
            size="large"
          >
            导出 JSON
          </Button>
          <Button 
            type="primary" 
            icon={<FilePdfOutlined />} 
            onClick={handleExportPDF}
            loading={exporting}
            size="large"
          >
            导出 PDF
          </Button>
        </Space>
      </div>

      <Card 
        style={{ borderRadius: 12, marginBottom: 24, border: 'none', background: 'linear-gradient(135deg, #f0f5ff 0%, #e6f4ff 100%)' }}
        bodyStyle={{ padding: '24px 28px' }}
        loading={loading}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, color: '#002766' }}>
              {reportData?.month || '本月'} 安全运营月报
            </h2>
            <p style={{ margin: '6px 0 0 0', color: 'rgba(0,0,0,0.45)', fontSize: 13 }}>
              统计周期：{dayjs().year()}年{selectedMonth}月1日 - {dayjs().year()}年{selectedMonth}月{dayjs().date()}日
            </p>
          </div>
          <Space>
            <Tag color="blue" style={{ padding: '4px 12px', fontSize: 13 }}>
              <CheckCircleOutlined /> 数据已更新
            </Tag>
          </Space>
        </div>

        <Row gutter={[16, 16]}>
          {previewCards.map((card, index) => (
            <Col xs={12} sm={12} md={6} key={index}>
              <div style={{ 
                background: 'white', 
                borderRadius: 10, 
                padding: 18,
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: card.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    color: card.color,
                    marginRight: 10
                  }}>
                    {card.icon}
                  </div>
                  <div style={{ fontSize: 14, color: 'rgba(0,0,0,0.65)', fontWeight: 500 }}>
                    {card.title}
                  </div>
                </div>
                <div style={{ fontSize: 26, fontWeight: 600, color: card.color, marginBottom: 4 }}>
                  {card.value}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 10 }}>
                  {card.subTitle}
                </div>
                {card.extra}
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="警情类型分布" style={{ borderRadius: 12 }} loading={loading}>
            <ReactECharts 
              option={alarmPieOption} 
              style={{ height: 300 }}
              notMerge={true}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="隐患类型分布" style={{ borderRadius: 12 }} loading={loading}>
            <ReactECharts 
              option={hazardPieOption} 
              style={{ height: 300 }}
              notMerge={true}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title={
          <Space>
            <TrophyOutlined style={{ color: '#faad14' }} />
            <span>部门绩效排行榜</span>
          </Space>
        } 
        style={{ borderRadius: 12, marginBottom: 24 }}
        loading={loading}
      >
        <ReactECharts 
          option={deptBarOption} 
          style={{ height: 280, marginBottom: 16 }}
          notMerge={true}
        />
        <Table
          columns={deptColumns}
          dataSource={reportData?.deptPerformance || []}
          rowKey="id"
          pagination={false}
          size="middle"
        />
      </Card>

      <Card 
        title="区域安全统计" 
        style={{ borderRadius: 12 }}
        loading={loading}
      >
        <Row gutter={[16, 16]}>
          {(reportData?.districtStats || []).slice(0, 6).map((item, index) => (
            <Col xs={12} sm={8} md={4} key={item.name}>
              <div style={{ 
                padding: 16, 
                background: index === 0 ? '#fffbe6' : '#fafafa', 
                borderRadius: 8,
                border: index === 0 ? '1px solid #ffe58f' : '1px solid #f0f0f0'
              }}>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 6 }}>
                  {index < 3 && <Tag color={index === 0 ? 'gold' : index === 1 ? 'default' : 'warning'} style={{ marginBottom: 4 }}>TOP {index + 1}</Tag>}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{item.name}</div>
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
                  警情 {item.alarmCount} 件 · 隐患 {item.hazardCount} 件
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  );
}

export default ReportCenter;
