import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import asyncHandler from '../middleware/async-handler.js'
import * as commentController from '../controllers/comment.controller.js'

const router = Router({ mergeParams: true })

router.use(authMiddleware)

const taskId = param('taskId').isInt({ min: 1, max: 2147483647 }).toInt()

router.get(
  '/',
  [
    taskId,
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    validate
  ],
  asyncHandler(commentController.getTaskComments)
)

router.post(
  '/',
  [
    taskId,
    body('content').isString().bail().trim().notEmpty().withMessage('Comment content is required'),
    validate
  ],
  asyncHandler(commentController.createComment)
)

export default router
