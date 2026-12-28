import { DataTypes, Model } from 'sequelize'
import { sequelize } from '../config/database.js'

class PaymentPlanRevision extends Model {}

PaymentPlanRevision.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  contractId: { type: DataTypes.INTEGER, allowNull: false },
  milestones: { type: DataTypes.JSONB, allowNull: false },
  reason: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING(20), defaultValue: 'PENDING_CUSTOMER' },
  createdBy: { type: DataTypes.INTEGER, allowNull: false },
  decidedBy: { type: DataTypes.INTEGER },
  decidedAt: { type: DataTypes.DATE },
  decisionNote: { type: DataTypes.TEXT, defaultValue: '' },
}, { sequelize, modelName: 'PaymentPlanRevision', tableName: 'payment_plan_revisions', paranoid: true })

export default PaymentPlanRevision
