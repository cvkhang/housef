
import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { authMiddleware, customerAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import asyncHandler from '../middleware/async-handler.js'
import * as controller from '../controllers/acceptance.controller.js'

const projectId = param('projectId').isInt({ min: 1, max: 2147483647 }).toInt()
const id = param('id').isInt({ min: 1, max: 2147483647 }).toInt()
const paging = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
]
const fields = [
  body('title').isString().bail().trim().isLength({ min: 1, max: 200 }),
  body('description').default('').isString().bail().trim().isLength({ max: 4000 }),
  body('taskIds').default([]).isArray({ max: 100 }).bail().custom((ids) => new Set(ids.map(Number)).size === ids.length),
  body('taskIds.*').isInt({ min: 1, max: 2147483647 }).toInt(),
]
const round = body('round').isInt({ min: 1, max: 2147483647 }).toInt()

export const projectAcceptanceRouter = Router({ mergeParams: true })
projectAcceptanceRouter.use(authMiddleware)
projectAcceptanceRouter.get('/', [projectId, ...paging, validate], asyncHandler(controller.list))
projectAcceptanceRouter.get('/tasks', [
  projectId, query('acceptanceId').optional().isInt({ min: 1, max: 2147483647 }).toInt(), ...paging, validate,
], asyncHandler(controller.listTasks))
projectAcceptanceRouter.post('/', [projectId, ...fields, body('isHandover').default(false).isBoolean({ strict: true }), validate], asyncHandler(controller.create))
projectAcceptanceRouter.get('/:id', [projectId, id, validate], asyncHandler(controller.get))
projectAcceptanceRouter.put('/:id', [projectId, id, ...fields, validate], asyncHandler(controller.update))
projectAcceptanceRouter.delete('/:id', [projectId, id, validate], asyncHandler(controller.remove))
projectAcceptanceRouter.post('/:id/submit', [projectId, id, validate], asyncHandler(controller.submit))
projectAcceptanceRouter.get('/:id/pdf', [projectId, id, validate], asyncHandler(controller.download))

export const portalAcceptanceRouter = Router({ mergeParams: true })
portalAcceptanceRouter.use(customerAuth)
portalAcceptanceRouter.get('/', [projectId, ...paging, validate], asyncHandler(controller.list))
portalAcceptanceRouter.get('/:id', [projectId, id, validate], asyncHandler(controller.get))
portalAcceptanceRouter.get('/:id/pdf', [projectId, id, validate], asyncHandler(controller.download))
portalAcceptanceRouter.post('/:id/confirm', [
  projectId, id, round, body('note').optional().isString().bail().trim().isLength({ max: 2000 }), validate,
], asyncHandler(controller.decide(true)))
portalAcceptanceRouter.post('/:id/request-changes', [
  projectId, id, round, body('note').isString().bail().trim().isLength({ min: 1, max: 2000 }), validate,
], asyncHandler(controller.decide(false)))
