import { Router } from 'express'
import { param } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import asyncHandler from '../middleware/async-handler.js'
import * as attachmentController from '../controllers/attachment.controller.js'

const router = Router({ mergeParams: true })

router.use(authMiddleware)

const taskId = param('taskId').isInt({ min: 1, max: 2147483647 }).toInt()
const id = param('id').isInt({ min: 1, max: 2147483647 }).toInt()

router.post(
  '/',
  upload.array('files', 10),
  [taskId, validate],
  asyncHandler(attachmentController.uploadAttachment)
)

router.delete(
  '/:id',
  [taskId, id, validate],
  asyncHandler(attachmentController.deleteAttachment)
)

export default router
