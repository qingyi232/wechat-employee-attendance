const express = require('express');
const router = express.Router();
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const authCtrl = require('../controllers/authController');
const attCtrl = require('../controllers/attendanceController');
const leaveCtrl = require('../controllers/leaveController');
const suppCtrl = require('../controllers/supplementController');
const adminCtrl = require('../controllers/adminController');

// ========== 认证 ==========
router.post('/auth/login', authCtrl.login);
router.post('/auth/dev-login', authCtrl.devLogin);
router.get('/auth/userinfo', authMiddleware, authCtrl.getUserInfo);
router.put('/auth/profile', authMiddleware, authCtrl.updateProfile);

// ========== 考勤打卡 ==========
router.post('/attendance/clock-in', authMiddleware, attCtrl.clockIn);
router.post('/attendance/clock-out', authMiddleware, attCtrl.clockOut);
router.get('/attendance/today', authMiddleware, attCtrl.getTodayStatus);
router.get('/attendance/records', authMiddleware, attCtrl.getRecords);
router.get('/attendance/calendar', authMiddleware, attCtrl.getCalendar);
router.get('/attendance/ranking', authMiddleware, attCtrl.getRanking);

// ========== 请假 ==========
router.post('/leave/apply', authMiddleware, leaveCtrl.apply);
router.get('/leave/my-list', authMiddleware, leaveCtrl.getMyList);
router.delete('/leave/:id', authMiddleware, leaveCtrl.cancel);

// ========== 补卡 ==========
router.post('/supplement/apply', authMiddleware, suppCtrl.apply);
router.get('/supplement/my-list', authMiddleware, suppCtrl.getMyList);

// ========== 管理员 ==========
router.get('/admin/stats', authMiddleware, adminMiddleware, adminCtrl.getStats);
router.get('/admin/employees', authMiddleware, adminMiddleware, adminCtrl.getEmployees);
router.put('/admin/employees/:id', authMiddleware, adminMiddleware, adminCtrl.updateEmployee);
router.get('/admin/departments', authMiddleware, adminMiddleware, adminCtrl.getDepartments);
router.post('/admin/departments', authMiddleware, adminMiddleware, adminCtrl.createDepartment);
router.get('/admin/attendance-points', authMiddleware, adminMiddleware, adminCtrl.getAttendancePoints);
router.post('/admin/attendance-points', authMiddleware, adminMiddleware, adminCtrl.saveAttendancePoint);
router.get('/admin/attendance-rule', authMiddleware, adminMiddleware, adminCtrl.getAttendanceRule);
router.put('/admin/attendance-rule', authMiddleware, adminMiddleware, adminCtrl.updateAttendanceRule);
router.get('/admin/attendance-overview', authMiddleware, adminMiddleware, adminCtrl.getAttendanceOverview);
router.get('/admin/export-report', authMiddleware, adminMiddleware, adminCtrl.exportReport);
router.get('/admin/holidays', authMiddleware, adminMiddleware, adminCtrl.getHolidays);
router.post('/admin/holidays', authMiddleware, adminMiddleware, adminCtrl.saveHoliday);
router.delete('/admin/holidays/:id', authMiddleware, adminMiddleware, adminCtrl.deleteHoliday);

// 管理员审批
router.get('/admin/leave/pending', authMiddleware, adminMiddleware, leaveCtrl.getPendingList);
router.put('/admin/leave/:id/review', authMiddleware, adminMiddleware, leaveCtrl.review);
router.get('/admin/supplement/pending', authMiddleware, adminMiddleware, suppCtrl.getPendingList);
router.put('/admin/supplement/:id/review', authMiddleware, adminMiddleware, suppCtrl.review);

module.exports = router;
