const { get, put } = require('../../utils/request');

Page({
  data: {
    stats: { totalEmployees: 0, todayClockIn: 0, todayNotClockIn: 0, todayLate: 0, pendingLeave: 0, pendingSupplement: 0 },
    rule: null,
    ruleForm: { clockInTime: '09:00', clockOutTime: '18:00' }
  },

  onShow() {
    this.loadStats();
    this.loadRule();
  },

  async loadStats() {
    try {
      const res = await get('/admin/stats');
      this.setData({ stats: res.data });
    } catch (e) {
      console.error('加载统计失败', e);
    }
  },

  async loadRule() {
    try {
      const res = await get('/admin/attendance-rule');
      if (res.data) {
        this.setData({
          rule: res.data,
          ruleForm: {
            clockInTime: res.data.clockInTime?.substring(0, 5) || '09:00',
            clockOutTime: res.data.clockOutTime?.substring(0, 5) || '18:00'
          }
        });
      }
    } catch (e) {
      console.error('加载规则失败', e);
    }
  },

  onClockInChange(e) { this.setData({ 'ruleForm.clockInTime': e.detail.value }); },
  onClockOutChange(e) { this.setData({ 'ruleForm.clockOutTime': e.detail.value }); },

  async saveRule() {
    try {
      await put('/admin/attendance-rule', {
        clockInTime: this.data.ruleForm.clockInTime + ':00',
        clockOutTime: this.data.ruleForm.clockOutTime + ':00'
      });
      wx.showToast({ title: '规则已更新', icon: 'success' });
      this.loadRule();
    } catch (e) {
      console.error('保存规则失败', e);
    }
  },

  goAdmin(e) {
    wx.navigateTo({ url: '/pages/' + e.currentTarget.dataset.page + '/' + e.currentTarget.dataset.page });
  }
});
