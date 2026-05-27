const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

const Department = sequelize.define('Department', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), allowNull: false },
  description: { type: DataTypes.STRING(200), defaultValue: '' }
}, { tableName: 'departments' });

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  openid: { type: DataTypes.STRING(100), unique: true },
  name: { type: DataTypes.STRING(50), allowNull: false },
  phone: { type: DataTypes.STRING(20), defaultValue: '' },
  avatar: { type: DataTypes.STRING(500), defaultValue: '' },
  gender: { type: DataTypes.TINYINT, defaultValue: 0 },
  department_id: { type: DataTypes.INTEGER },
  role: { type: DataTypes.ENUM('employee', 'admin'), defaultValue: 'employee' },
  status: { type: DataTypes.TINYINT, defaultValue: 1 },
  employee_no: { type: DataTypes.STRING(30), defaultValue: '' }
}, { tableName: 'users' });

const AttendancePoint = sequelize.define('AttendancePoint', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  address: { type: DataTypes.STRING(300), allowNull: false },
  latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  radius: { type: DataTypes.INTEGER, defaultValue: 200 },
  status: { type: DataTypes.TINYINT, defaultValue: 1 }
}, { tableName: 'attendance_points' });

const AttendanceRule = sequelize.define('AttendanceRule', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  clock_in_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '09:00:00' },
  clock_out_time: { type: DataTypes.TIME, allowNull: false, defaultValue: '18:00:00' },
  late_threshold: { type: DataTypes.INTEGER, defaultValue: 30 },
  early_threshold: { type: DataTypes.INTEGER, defaultValue: 30 },
  is_active: { type: DataTypes.TINYINT, defaultValue: 1 }
}, { tableName: 'attendance_rules' });

const AttendanceRecord = sequelize.define('AttendanceRecord', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('clock_in', 'clock_out'), allowNull: false },
  clock_time: { type: DataTypes.DATE, allowNull: false },
  latitude: { type: DataTypes.DECIMAL(10, 7) },
  longitude: { type: DataTypes.DECIMAL(10, 7) },
  address: { type: DataTypes.STRING(300), defaultValue: '' },
  attendance_point_id: { type: DataTypes.INTEGER },
  status: { type: DataTypes.ENUM('normal', 'late', 'early', 'outside'), defaultValue: 'normal' },
  remark: { type: DataTypes.STRING(200), defaultValue: '' },
  date: { type: DataTypes.DATEONLY, allowNull: false }
}, { tableName: 'attendance_records', updatedAt: false });

const LeaveApplication = sequelize.define('LeaveApplication', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('personal', 'sick', 'annual', 'marriage', 'maternity', 'other'), allowNull: false },
  start_time: { type: DataTypes.DATE, allowNull: false },
  end_time: { type: DataTypes.DATE, allowNull: false },
  duration: { type: DataTypes.DECIMAL(4, 1), allowNull: false },
  reason: { type: DataTypes.STRING(500), allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
  reviewer_id: { type: DataTypes.INTEGER },
  review_comment: { type: DataTypes.STRING(300), defaultValue: '' },
  review_time: { type: DataTypes.DATE }
}, { tableName: 'leave_applications' });

const SupplementApplication = sequelize.define('SupplementApplication', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  target_date: { type: DataTypes.DATEONLY, allowNull: false },
  type: { type: DataTypes.ENUM('clock_in', 'clock_out'), allowNull: false },
  target_time: { type: DataTypes.TIME, allowNull: false },
  reason: { type: DataTypes.STRING(500), allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
  reviewer_id: { type: DataTypes.INTEGER },
  review_comment: { type: DataTypes.STRING(300), defaultValue: '' },
  review_time: { type: DataTypes.DATE }
}, { tableName: 'supplement_applications' });

const Holiday = sequelize.define('Holiday', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  date: { type: DataTypes.DATEONLY, allowNull: false, unique: true },
  name: { type: DataTypes.STRING(50), allowNull: false },
  type: { type: DataTypes.ENUM('holiday', 'workday'), allowNull: false },
  year: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'holidays', updatedAt: false });

// 关联关系
User.belongsTo(Department, { foreignKey: 'department_id', as: 'department' });
Department.hasMany(User, { foreignKey: 'department_id', as: 'users' });

AttendanceRecord.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
AttendanceRecord.belongsTo(AttendancePoint, { foreignKey: 'attendance_point_id', as: 'point' });

LeaveApplication.belongsTo(User, { foreignKey: 'user_id', as: 'applicant' });
LeaveApplication.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });

SupplementApplication.belongsTo(User, { foreignKey: 'user_id', as: 'applicant' });
SupplementApplication.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });

module.exports = {
  sequelize,
  User,
  Department,
  AttendancePoint,
  AttendanceRule,
  AttendanceRecord,
  LeaveApplication,
  SupplementApplication,
  Holiday
};
