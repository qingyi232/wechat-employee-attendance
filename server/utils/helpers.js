const moment = require('moment');

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isWeekend(dateStr) {
  const day = moment(dateStr).day();
  return day === 0 || day === 6;
}

function formatDate(date, fmt = 'YYYY-MM-DD') {
  return moment(date).format(fmt);
}

function formatDateTime(date) {
  return moment(date).format('YYYY-MM-DD HH:mm:ss');
}

function getDaysInMonth(year, month) {
  return moment(`${year}-${month}`, 'YYYY-MM').daysInMonth();
}

function getMonthDateRange(year, month) {
  const start = moment(`${year}-${month}`, 'YYYY-MM').startOf('month').format('YYYY-MM-DD');
  const end = moment(`${year}-${month}`, 'YYYY-MM').endOf('month').format('YYYY-MM-DD');
  return { start, end };
}

module.exports = {
  getDistance,
  isWeekend,
  formatDate,
  formatDateTime,
  getDaysInMonth,
  getMonthDateRange
};
