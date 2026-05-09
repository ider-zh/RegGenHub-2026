const express = require('express');
const router = express.Router();
const metadataController = require('../controllers/metadataController');
const { authMiddleware } = require('../middlewares/auth');

// 子系统路由
router.get('/subsystems', metadataController.getSubsystems);
router.post('/subsystems', authMiddleware, metadataController.addSubsystem);
router.put('/subsystems/:id', authMiddleware, metadataController.updateSubsystem);
router.delete('/subsystems/:id', authMiddleware, metadataController.deleteSubsystem);
router.post('/subsystems/request', metadataController.requestSubsystem);
router.get('/subsystems/pending', authMiddleware, metadataController.getPendingSubsystems);
router.post('/subsystems/review/:id', authMiddleware, metadataController.reviewSubsystem);

// 技术类别路由
router.get('/tech-classes', metadataController.getTechClasses);
router.post('/tech-classes', authMiddleware, metadataController.addTechClass);
router.put('/tech-classes/:id', authMiddleware, metadataController.updateTechClass);
router.delete('/tech-classes/:id', authMiddleware, metadataController.deleteTechClass);
router.post('/tech-classes/request', metadataController.requestTechClass);
router.get('/tech-classes/pending', authMiddleware, metadataController.getPendingTechClasses);
router.post('/tech-classes/review/:id', authMiddleware, metadataController.reviewTechClass);

module.exports = router;
