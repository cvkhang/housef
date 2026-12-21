import { Router } from 'express'
import { body, param } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authMiddleware } from '../middleware/auth.js'
import asyncHandler from '../middleware/async-handler.js'
import * as evidenceController from '../controllers/evidence.controller.js'

const router = Router()
router.use(authMiddleware)

const id = param('id').isInt({ min: 1, max: 2147483647 }).toInt()

router.patch(
  '/:id/visibility',
  [id, body('hiddenFromCustomer').isBoolean().toBoolean(), validate],
  asyncHandler(evidenceController.setCustomerVisibility)
)

router.delete('/:id', [id, validate], asyncHandler(evidenceController.deleteEvidence))

export default router
