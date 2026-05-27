const { get } = require('../../utils/request');

Page({
  data: {
    date: new Date().toISOString().slice(0, 10),
    list: []
  },

  onShow() { this.loadData(); },

  onDateChange(e) {
    this.setData({ date: e.detail.value });
    this.loadData();
  },

  async loadData() {
    try {
      const res = await get('/admin/attendance-overview', { date: this.data.date, page: 1, pageSize: 100 });
      this.setData({ list: res.data.list || [] });
    } catch (e) { console.error(e); }
  }
});
