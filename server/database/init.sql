-- 员工考勤系统数据库初始化脚本
CREATE DATABASE IF NOT EXISTS attendance_system DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE attendance_system;

-- 部门表
CREATE TABLE IF NOT EXISTS departments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL COMMENT '部门名称',
  description VARCHAR(200) DEFAULT '' COMMENT '部门描述',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='部门表';

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(100) UNIQUE COMMENT '微信openid',
  name VARCHAR(50) NOT NULL COMMENT '姓名',
  phone VARCHAR(20) DEFAULT '' COMMENT '手机号',
  avatar VARCHAR(500) DEFAULT '' COMMENT '头像URL',
  gender TINYINT DEFAULT 0 COMMENT '性别 0未知 1男 2女',
  department_id INT DEFAULT NULL COMMENT '部门ID',
  role ENUM('employee', 'admin') DEFAULT 'employee' COMMENT '角色',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1启用',
  employee_no VARCHAR(30) DEFAULT '' COMMENT '工号',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_openid (openid),
  INDEX idx_department (department_id),
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='用户表';

-- 考勤点配置表
CREATE TABLE IF NOT EXISTS attendance_points (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '考勤点名称',
  address VARCHAR(300) NOT NULL COMMENT '详细地址',
  latitude DECIMAL(10, 7) NOT NULL COMMENT '纬度',
  longitude DECIMAL(10, 7) NOT NULL COMMENT '经度',
  radius INT DEFAULT 200 COMMENT '打卡有效范围(米)',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1启用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='考勤点配置表';

-- 考勤规则表
CREATE TABLE IF NOT EXISTS attendance_rules (
  id INT PRIMARY KEY AUTO_INCREMENT,
  clock_in_time TIME NOT NULL DEFAULT '09:00:00' COMMENT '上班打卡时间',
  clock_out_time TIME NOT NULL DEFAULT '18:00:00' COMMENT '下班打卡时间',
  late_threshold INT DEFAULT 30 COMMENT '迟到阈值(分钟)',
  early_threshold INT DEFAULT 30 COMMENT '早退阈值(分钟)',
  is_active TINYINT DEFAULT 1 COMMENT '是否启用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='考勤规则表';

-- 打卡记录表
CREATE TABLE IF NOT EXISTS attendance_records (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  type ENUM('clock_in', 'clock_out') NOT NULL COMMENT '打卡类型',
  clock_time DATETIME NOT NULL COMMENT '打卡时间',
  latitude DECIMAL(10, 7) COMMENT '打卡纬度',
  longitude DECIMAL(10, 7) COMMENT '打卡经度',
  address VARCHAR(300) DEFAULT '' COMMENT '打卡地址',
  attendance_point_id INT DEFAULT NULL COMMENT '考勤点ID',
  status ENUM('normal', 'late', 'early', 'outside') DEFAULT 'normal' COMMENT '状态',
  remark VARCHAR(200) DEFAULT '' COMMENT '备注',
  date DATE NOT NULL COMMENT '打卡日期',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_date (user_id, date),
  INDEX idx_date (date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (attendance_point_id) REFERENCES attendance_points(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='打卡记录表';

-- 请假申请表
CREATE TABLE IF NOT EXISTS leave_applications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '申请人ID',
  type ENUM('personal', 'sick', 'annual', 'marriage', 'maternity', 'other') NOT NULL COMMENT '请假类型',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  end_time DATETIME NOT NULL COMMENT '结束时间',
  duration DECIMAL(4,1) NOT NULL COMMENT '请假天数',
  reason VARCHAR(500) NOT NULL COMMENT '请假原因',
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT '审批状态',
  reviewer_id INT DEFAULT NULL COMMENT '审批人ID',
  review_comment VARCHAR(300) DEFAULT '' COMMENT '审批备注',
  review_time DATETIME DEFAULT NULL COMMENT '审批时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='请假申请表';

-- 补卡申请表
CREATE TABLE IF NOT EXISTS supplement_applications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '申请人ID',
  target_date DATE NOT NULL COMMENT '补卡日期',
  type ENUM('clock_in', 'clock_out') NOT NULL COMMENT '补卡类型',
  target_time TIME NOT NULL COMMENT '补卡时间',
  reason VARCHAR(500) NOT NULL COMMENT '补卡原因',
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT '审批状态',
  reviewer_id INT DEFAULT NULL COMMENT '审批人ID',
  review_comment VARCHAR(300) DEFAULT '' COMMENT '审批备注',
  review_time DATETIME DEFAULT NULL COMMENT '审批时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='补卡申请表';

-- 节假日表
CREATE TABLE IF NOT EXISTS holidays (
  id INT PRIMARY KEY AUTO_INCREMENT,
  date DATE NOT NULL COMMENT '日期',
  name VARCHAR(50) NOT NULL COMMENT '节日名称',
  type ENUM('holiday', 'workday') NOT NULL COMMENT 'holiday=放假 workday=补班',
  year INT NOT NULL COMMENT '年份',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_date (date)
) ENGINE=InnoDB COMMENT='节假日表';

-- ============ 示例数据 ============

-- 部门
INSERT INTO departments (name, description) VALUES
('技术部', '负责公司技术研发工作'),
('市场部', '负责市场推广和品牌运营'),
('人事部', '负责人力资源管理'),
('财务部', '负责财务核算与资金管理'),
('运营部', '负责日常运营管理');

-- 管理员用户
INSERT INTO users (openid, name, phone, gender, department_id, role, employee_no, avatar) VALUES
('admin_openid_001', '张伟', '13800138001', 1, 3, 'admin', 'EMP001', 'https://randomuser.me/api/portraits/men/1.jpg');

-- 普通员工
INSERT INTO users (openid, name, phone, gender, department_id, role, employee_no, avatar) VALUES
('employee_openid_002', '李娜', '13800138002', 2, 1, 'employee', 'EMP002', 'https://randomuser.me/api/portraits/women/2.jpg'),
('employee_openid_003', '王强', '13800138003', 1, 1, 'employee', 'EMP003', 'https://randomuser.me/api/portraits/men/3.jpg'),
('employee_openid_004', '赵敏', '13800138004', 2, 2, 'employee', 'EMP004', 'https://randomuser.me/api/portraits/women/4.jpg'),
('employee_openid_005', '陈浩', '13800138005', 1, 2, 'employee', 'EMP005', 'https://randomuser.me/api/portraits/men/5.jpg'),
('employee_openid_006', '刘洋', '13800138006', 1, 4, 'employee', 'EMP006', 'https://randomuser.me/api/portraits/men/6.jpg'),
('employee_openid_007', '孙丽', '13800138007', 2, 5, 'employee', 'EMP007', 'https://randomuser.me/api/portraits/women/7.jpg'),
('employee_openid_008', '周杰', '13800138008', 1, 1, 'employee', 'EMP008', 'https://randomuser.me/api/portraits/men/8.jpg'),
('employee_openid_009', '吴佳', '13800138009', 2, 3, 'employee', 'EMP009', 'https://randomuser.me/api/portraits/women/9.jpg'),
('employee_openid_010', '郑磊', '13800138010', 1, 5, 'employee', 'EMP010', 'https://randomuser.me/api/portraits/men/10.jpg');

-- 考勤点
INSERT INTO attendance_points (name, address, latitude, longitude, radius) VALUES
('总部大楼', '北京市朝阳区建国路88号总部大厦', 39.9087243, 116.4560724, 200),
('科技园区', '北京市海淀区中关村科技园区A座', 39.9847012, 116.3159428, 300);

-- 考勤规则
INSERT INTO attendance_rules (clock_in_time, clock_out_time, late_threshold, early_threshold) VALUES
('09:00:00', '18:00:00', 30, 30);

-- 2026年节假日（示例）
INSERT INTO holidays (date, name, type, year) VALUES
('2026-01-01', '元旦', 'holiday', 2026),
('2026-01-02', '元旦', 'holiday', 2026),
('2026-01-03', '元旦', 'holiday', 2026),
('2026-02-17', '春节', 'holiday', 2026),
('2026-02-18', '春节', 'holiday', 2026),
('2026-02-19', '春节', 'holiday', 2026),
('2026-02-20', '春节', 'holiday', 2026),
('2026-02-21', '春节', 'holiday', 2026),
('2026-02-22', '春节', 'holiday', 2026),
('2026-02-23', '春节', 'holiday', 2026),
('2026-02-14', '春节补班', 'workday', 2026),
('2026-02-15', '春节补班', 'workday', 2026),
('2026-04-05', '清明节', 'holiday', 2026),
('2026-04-06', '清明节', 'holiday', 2026),
('2026-04-07', '清明节', 'holiday', 2026),
('2026-05-01', '劳动节', 'holiday', 2026),
('2026-05-02', '劳动节', 'holiday', 2026),
('2026-05-03', '劳动节', 'holiday', 2026),
('2026-05-04', '劳动节', 'holiday', 2026),
('2026-05-05', '劳动节', 'holiday', 2026),
('2026-06-19', '端午节', 'holiday', 2026),
('2026-06-20', '端午节', 'holiday', 2026),
('2026-06-21', '端午节', 'holiday', 2026),
('2026-10-01', '国庆节', 'holiday', 2026),
('2026-10-02', '国庆节', 'holiday', 2026),
('2026-10-03', '国庆节', 'holiday', 2026),
('2026-10-04', '国庆节', 'holiday', 2026),
('2026-10-05', '国庆节', 'holiday', 2026),
('2026-10-06', '国庆节', 'holiday', 2026),
('2026-10-07', '国庆节', 'holiday', 2026);

-- 打卡记录（最近5个工作日的示例数据）
INSERT INTO attendance_records (user_id, type, clock_time, latitude, longitude, address, attendance_point_id, status, date) VALUES
-- 2026-05-06 周三
(2, 'clock_in', '2026-05-06 08:52:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-06'),
(2, 'clock_out', '2026-05-06 18:10:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-06'),
(3, 'clock_in', '2026-05-06 09:15:00', 39.9087243, 116.4560724, '总部大楼', 1, 'late', '2026-05-06'),
(3, 'clock_out', '2026-05-06 18:05:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-06'),
(4, 'clock_in', '2026-05-06 08:45:00', 39.9847012, 116.3159428, '科技园区', 2, 'normal', '2026-05-06'),
(4, 'clock_out', '2026-05-06 18:30:00', 39.9847012, 116.3159428, '科技园区', 2, 'normal', '2026-05-06'),
(5, 'clock_in', '2026-05-06 08:58:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-06'),
(5, 'clock_out', '2026-05-06 17:40:00', 39.9087243, 116.4560724, '总部大楼', 1, 'early', '2026-05-06'),
-- 2026-05-07 周四
(2, 'clock_in', '2026-05-07 08:48:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-07'),
(2, 'clock_out', '2026-05-07 18:02:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-07'),
(3, 'clock_in', '2026-05-07 08:55:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-07'),
(3, 'clock_out', '2026-05-07 18:08:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-07'),
(4, 'clock_in', '2026-05-07 09:05:00', 39.9847012, 116.3159428, '科技园区', 2, 'normal', '2026-05-07'),
(4, 'clock_out', '2026-05-07 18:15:00', 39.9847012, 116.3159428, '科技园区', 2, 'normal', '2026-05-07'),
-- 2026-05-08 周五
(2, 'clock_in', '2026-05-08 08:50:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-08'),
(2, 'clock_out', '2026-05-08 18:20:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-08'),
(3, 'clock_in', '2026-05-08 09:35:00', 39.9087243, 116.4560724, '总部大楼', 1, 'late', '2026-05-08'),
(3, 'clock_out', '2026-05-08 18:00:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-08'),
-- 2026-05-09 周六（休息，无记录）
-- 2026-05-10 周日（休息，无记录）
-- 2026-05-11 周一（今天）
(2, 'clock_in', '2026-05-11 08:46:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-11'),
(3, 'clock_in', '2026-05-11 09:20:00', 39.9087243, 116.4560724, '总部大楼', 1, 'late', '2026-05-11'),
(4, 'clock_in', '2026-05-11 08:40:00', 39.9847012, 116.3159428, '科技园区', 2, 'normal', '2026-05-11'),
(5, 'clock_in', '2026-05-11 08:55:00', 39.9087243, 116.4560724, '总部大楼', 1, 'normal', '2026-05-11');

-- 请假申请示例
INSERT INTO leave_applications (user_id, type, start_time, end_time, duration, reason, status, reviewer_id, review_comment, review_time) VALUES
(4, 'annual', '2026-05-15 09:00:00', '2026-05-16 18:00:00', 2.0, '家中有事需要处理', 'approved', 1, '同意', '2026-05-10 10:30:00'),
(3, 'sick', '2026-05-12 09:00:00', '2026-05-12 18:00:00', 1.0, '身体不适需要休息', 'pending', NULL, '', NULL),
(5, 'personal', '2026-05-20 09:00:00', '2026-05-21 18:00:00', 2.0, '个人事务处理', 'pending', NULL, '', NULL),
(2, 'annual', '2026-04-28 09:00:00', '2026-04-29 18:00:00', 2.0, '旅游休假', 'approved', 1, '批准，注意安全', '2026-04-25 14:00:00'),
(7, 'marriage', '2026-06-01 09:00:00', '2026-06-10 18:00:00', 10.0, '结婚', 'approved', 1, '恭喜，同意', '2026-05-08 09:00:00');

-- 补卡申请示例
INSERT INTO supplement_applications (user_id, target_date, type, target_time, reason, status, reviewer_id, review_comment, review_time) VALUES
(3, '2026-05-06', 'clock_out', '18:05:00', '忘记打下班卡', 'approved', 1, '同意', '2026-05-07 09:30:00'),
(5, '2026-05-07', 'clock_in', '08:50:00', '手机没电未能打卡', 'pending', NULL, '', NULL),
(6, '2026-05-08', 'clock_in', '08:55:00', 'APP闪退导致未打卡成功', 'pending', NULL, '', NULL);
