function formatDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime(date) {
  const d = new Date(date);
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  return `${h}:${min}:${s}`;
}

function getStatusText(status) {
  const map = { normal: '正常', late: '迟到', early: '早退', absent: '缺勤', outside: '范围外' };
  return map[status] || status;
}

function getLeaveTypeText(type) {
  const map = { personal: '事假', sick: '病假', annual: '年假', marriage: '婚假', maternity: '产假', other: '其他' };
  return map[type] || type;
}

function getReviewStatusText(status) {
  const map = { pending: '待审批', approved: '已通过', rejected: '已驳回' };
  return map[status] || status;
}

function getWeekDay(dateStr) {
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  return '周' + days[new Date(dateStr).getDay()];
}

module.exports = { formatDate, formatTime, getStatusText, getLeaveTypeText, getReviewStatusText, getWeekDay };
