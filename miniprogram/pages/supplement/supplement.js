const { get, post } = require('../../utils/request');

Page({
  data: {
    activeTab: 'apply',
    targetDate: '',
    type: '',
    typeText: '',
    targetTime: '',
    reason: '',
    suppList: []
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
    if (tab === 'list') this.loadList();
  },

  onDateChange(e) { this.setData({ targetDate: e.detail.value }); },
  onTypeChange(e) {
    const types = ['clock_in', 'clock_out'];
    const names = ['上班打卡', '下班打卡'];
    this.setData({ type: types[e.detail.value], typeText: names[e.detail.value] });
  },
  onTimeChange(e) { this.setData({ targetTime: e.detail.value }); },
  onReasonInput(e) { this.setData({ reason: e.detail.value }); },

  async submitSupplement() {
    const { targetDate, type, targetTime, reason } = this.data;
    if (!targetDate || !type || !targetTime || !reason) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    try {
      await post('/supplement/apply', { targetDate, type, targetTime: targetTime + ':00', reason });
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.setData({ targetDate: '', type: '', typeText: '', targetTime: '', reason: '', activeTab: 'list' });
      this.loadList();
    } catch (e) {
      console.error('提交失败', e);
    }
  },

  async loadList() {
    try {
      const res = await get('/supplement/my-list', { page: 1, pageSize: 50 });
      this.setData({ suppList: res.data.list || [] });
    } catch (e) {
      console.error('加载列表失败', e);
    }
  }
});
