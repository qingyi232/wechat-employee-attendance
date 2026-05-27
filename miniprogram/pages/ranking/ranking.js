const { get } = require('../../utils/request');

Page({
  data: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    ranking: []
  },

  onShow() { this.loadRanking(); },

  async loadRanking() {
    try {
      const res = await get('/attendance/ranking', {
        year: this.data.year,
        month: String(this.data.month).padStart(2, '0')
      });
      this.setData({ ranking: res.data || [] });
    } catch (e) {
      console.error('加载排行榜失败', e);
    }
  },

  prevMonth() {
    let { year, month } = this.data;
    month--;
    if (month < 1) { month = 12; year--; }
    this.setData({ year, month });
    this.loadRanking();
  },

  nextMonth() {
    let { year, month } = this.data;
    month++;
    if (month > 12) { month = 1; year++; }
    this.setData({ year, month });
    this.loadRanking();
  }
});
