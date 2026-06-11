const express = require('express');
const router = express.Router();
const { departments } = require('../data/mockData');

router.get('/', (req, res) => {
  const { type } = req.query;
  
  let filtered = [...departments];
  
  if (type) {
    filtered = filtered.filter(d => d.type === type);
  }
  
  res.json({
    success: true,
    data: filtered
  });
});

router.get('/:id', (req, res) => {
  const dept = departments.find(d => d.id === req.params.id);
  if (!dept) {
    return res.status(404).json({ success: false, message: '部门不存在' });
  }
  
  res.json({
    success: true,
    data: dept
  });
});

module.exports = router;
