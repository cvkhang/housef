import { Router } from 'express'
import { param } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import asyncHandler from '../middleware/async-handler.js'
import * as evidenceController from '../controllers/evidence.controller.js'

const router = Router({ mergeParams: true })

router.use(authMiddleware)

const taskId = param('taskId').isInt({ min: 1, max: 2147483647 }).toInt()

router.post(
  '/',
  upload.array('files', 10),
  [taskId, validate],
  asyncHandler(evidenceController.uploadEvidence)
)

export default router
