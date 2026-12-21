import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import { roleMiddleware } from '../middleware/role.js'
import asyncHandler from '../middleware/async-handler.js'
import * as projectController from '../controllers/project.controller.js'
import projectTasksRoutes from './project-tasks.routes.js'
import { projectContractRouter } from './contract.routes.js'
import { projectDesignRouter } from './design.routes.js'
import { projectAcceptanceRouter } from './acceptance.routes.js'
import { projectPaymentRouter } from './payment.routes.js'
import projectMaterialRouter from './material-request.routes.js'
import { projectWarrantyRouter } from './warranty.routes.js'

const router = Router()
const id = param('id').isInt({ min: 1, max: 2147483647 }).toInt()
const userId = param('userId').isInt({ min: 1, max: 2147483647 }).toInt()
// Số tiền lưu DECIMAL(15,0): giới hạn ở đây để số quá lớn báo lỗi 400 thay vì lỗi CSDL 500.
const budget = body('budget').optional().isInt({ min: 0, max: 999999999999999 }).withMessage('Ngân sách là số nguyên đồng, tối đa 15 chữ số')

router.use(authMiddleware)
router.use('/:projectId/tasks', projectTasksRoutes)
router.use('/:projectId/contract', projectContractRouter)
router.use('/:projectId/designs', projectDesignRouter)
router.use('/:projectId/acceptances', projectAcceptanceRouter)
router.use('/:projectId/payments', projectPaymentRouter)
router.use('/:projectId/materials', projectMaterialRouter)
router.use('/:projectId/warranty', projectWarrantyRouter)

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('status').optional({ checkFalsy: true }).isIn(['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
    query('branch').optional({ checkFalsy: true }).isIn(['ALL', 'NORTH', 'CENTRAL', 'SOUTH']),
    validate
  ],
  asyncHandler(projectController.getProjects)
)

router.post(
  '/',
  roleMiddleware('ADMIN', 'MANAGER'),
  [
    body('name').notEmpty().withMessage('Tên dự án là bắt buộc'),
    body('branch').notEmpty().isIn(['NORTH', 'CENTRAL', 'SOUTH']).withMessage('Chi nhánh là bắt buộc (NORTH | CENTRAL | SOUTH)'),
    body('description').optional().isString(),
    body('customerId').optional({ values: 'null' }).isInt({ min: 1 }).toInt().withMessage('Khách hàng không hợp lệ'),
    body('address').optional().isString(),
    body('projectType').optional().isIn(['RESIDENTIAL', 'COMMERCIAL', 'OFFICE', 'OTHER']),
    budget,
    body('notes').optional().isString(),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    validate
  ],
  asyncHandler(projectController.createProject)
)

router.get('/:id', [id, validate], asyncHandler(projectController.getProjectById))

router.patch(
  '/:id',
  roleMiddleware('ADMIN', 'MANAGER'),
  [
    id,
    body('name').optional().notEmpty(),
    body('branch').optional().isIn(['NORTH', 'CENTRAL', 'SOUTH']).withMessage('Chi nhánh không hợp lệ'),
    body('description').optional().isString(),
    body('customerId').optional({ values: 'null' }).isInt({ min: 1 }).toInt().withMessage('Khách hàng không hợp lệ'),
    body('address').optional().isString(),
    body('projectType').optional().isIn(['RESIDENTIAL', 'COMMERCIAL', 'OFFICE', 'OTHER']),
    budget,
    body('notes').optional().isString(),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    validate
  ],
  asyncHandler(projectController.updateProject)
)

router.delete(
  '/:id',
  roleMiddleware('ADMIN', 'MANAGER'),
  [id, validate],
  asyncHandler(projectController.deleteProject)
)

router.patch(
  '/:id/status',
  roleMiddleware('ADMIN', 'MANAGER'),
  [
    id,
    body('status').isIn(['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
    validate
  ],
  asyncHandler(projectController.updateProjectStatus)
)

router.post(
  '/:id/members',
  roleMiddleware('ADMIN', 'MANAGER'),
  [
    id,
    body('userId').isInt({ min: 1, max: 2147483647 }).toInt().withMessage('userId là bắt buộc'),
    body('roleInProject').optional().isIn(['LEAD', 'DEPUTY', 'SUPERVISOR', 'DESIGNER', 'WORKER']),
    validate
  ],
  asyncHandler(projectController.addMember)
)

router.patch(
  '/:id/members/:userId/role',
  roleMiddleware('ADMIN', 'MANAGER'),
  [
    id,
    userId,
    body('roleInProject').isIn(['LEAD', 'DEPUTY', 'SUPERVISOR', 'DESIGNER', 'WORKER'])
      .withMessage('Vai trò không hợp lệ'),
    validate
  ],
  asyncHandler(projectController.updateMemberRole)
)

router.delete(
  '/:id/members/:userId',
  roleMiddleware('ADMIN', 'MANAGER'),
  [id, userId, validate],
  asyncHandler(projectController.removeMember)
)

export default router
