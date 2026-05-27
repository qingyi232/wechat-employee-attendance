const { get } = require('../../utils/request');
const app = getApp();

Page({
  data: {
    statusBarHeight: 44,
    userInfo: {},
    monthStats: { normal: 0, late: 0, early: 0, absent: 0 }
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });
  },

  onShow() {
    if (!app.checkLogin()) return;
    this.setData({ userInfo: app.globalData.userInfo || {} });
    this.loadMonthStats();
  },

  async loadMonthStats() {
    try {
      const now = new Date();
      const res = await get('/attendance/calendar', {
        year: now.getFullYear(),
        month: String(now.getMonth() + 1).padStart(2, '0')
      });
      this.setData({
        monthStats: {
          normal: res.data.summary.normalDays,
          late: res.data.summary.lateDays,
          early: res.data.summary.earlyDays,
          absent: res.data.summary.absentDays
        }
      });
    } catch (e) {
      console.error('加载月度统计失败', e);
    }
  },

  goPage(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  },

  logout() {
    wx.showModal({
      title: '提示',
      content: '确定退出登录？',
      success: (res) => {
        if (res.confirm) app.logout();
      }
    });
  }
});
