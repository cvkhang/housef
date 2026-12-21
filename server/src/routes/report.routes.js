import { Router } from 'express'
import { param, query } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import { roleMiddleware } from '../middleware/role.js'
import asyncHandler from '../middleware/async-handler.js'
import * as reportController from '../controllers/report.controller.js'

const router = Router()

router.use(authMiddleware)

router.get('/dashboard', asyncHandler(reportController.getDashboardMetrics))
// Báo cáo toàn công ty: chỉ ADMIN, MANAGER, BOD (khớp với menu "Báo cáo KPI" ở client).
const reportViewers = roleMiddleware('ADMIN', 'MANAGER', 'BOD')

router.get('/kpi', reportViewers, asyncHandler(reportController.getKPIMetrics))
router.get('/kpi/trend', reportViewers, [query('months').optional().isInt({ min: 1, max: 24 }).toInt(), validate], asyncHandler(reportController.getKPITrend))
router.get('/projects', reportViewers, asyncHandler(reportController.getProjectMetrics))
router.get('/export', reportViewers, asyncHandler(reportController.exportReport))
// Burndown của một dự án: ai xem được dự án thì xem được (kiểm tra trong service).
router.get('/burndown/:projectId', [param('projectId').isInt({ min: 1, max: 2147483647 }).toInt(), validate], asyncHandler(reportController.getBurndown))

export default router
