const express = require('express');
const router = express.Router();
const metadataController = require('../controllers/metadataController');
const { authMiddleware } = require('../middlewares/auth');

// 子系统路由
router.get('/subsystems', metadataController.getSubsystems);
router.post('/subsystems', authMiddleware, metadataController.addSubsystem);
router.delete('/subsystems/:id', authMiddleware, metadataController.deleteSubsystem);

// 技术类别路由
router.get('/tech-classes', metadataController.getTechClasses);
router.post('/tech-classes', authMiddleware, metadataController.addTechClass);
router.delete('/tech-classes/:id', authMiddleware, metadataController.deleteTechClass);

module.exports = router;
