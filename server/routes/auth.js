const express = require('express');
const router = express.Router();
const { users } = require('../data/mockData');
const { v4: uuidv4 } = require('uuid');

router.post('/login', (req, res) => {
  const { phone, password } = req.body;
  
  let user = users.find(u => u.phone === phone);
  
  if (!user) {
    return res.status(401).json({ message: '用户不存在' });
  }
  
  const token = 'mock-jwt-token-' + uuidv4();
  
  res.json({
    success: true,
    message: '登录成功',
    data: {
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        isVerified: user.isVerified
      }
    }
  });
});

router.post('/register', (req, res) => {
  const { name, idCard, phone, password, address } = req.body;
  
  const existingUser = users.find(u => u.phone === phone);
  if (existingUser) {
    return res.status(400).json({ message: '该手机号已注册' });
  }
  
  const newUser = {
    id: 'user-' + uuidv4(),
    name,
    idCard,
    phone,
    address: address || '',
    avatar: '',
    role: 'citizen',
    registerTime: new Date().toISOString(),
    isVerified: false
  };
  
  users.push(newUser);
  
  const token = 'mock-jwt-token-' + uuidv4();
  
  res.status(201).json({
    success: true,
    message: '注册成功，请等待实名认证审核',
    data: {
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        phone: newUser.phone,
        role: newUser.role,
        avatar: newUser.avatar,
        isVerified: newUser.isVerified
      }
    }
  });
});

router.post('/verify', (req, res) => {
  const { userId, realName, idCard } = req.body;
  
  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }
  
  user.name = realName;
  user.idCard = idCard;
  user.isVerified = true;
  user.verifiedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '实名认证成功',
    data: user
  });
});

router.get('/profile/:userId', (req, res) => {
  const user = users.find(u => u.id === req.params.userId);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }
  
  res.json({
    success: true,
    data: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      idCard: user.idCard,
      address: user.address,
      role: user.role,
      avatar: user.avatar,
      isVerified: user.isVerified,
      registerTime: user.registerTime
    }
  });
});

router.put('/profile/:userId', (req, res) => {
  const user = users.find(u => u.id === req.params.userId);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }
  
  const { name, address, avatar } = req.body;
  if (name) user.name = name;
  if (address) user.address = address;
  if (avatar) user.avatar = avatar;
  
  res.json({
    success: true,
    message: '更新成功',
    data: user
  });
});

module.exports = router;
