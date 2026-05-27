const { get } = require('../../utils/request');

Page({
  data: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    records: [],
    page: 1,
    hasMore: false
  },

  onShow() {
    this.setData({ page: 1, records: [] });
    this.loadRecords();
  },

  async loadRecords() {
    try {
      const res = await get('/attendance/records', {
        year: this.data.year,
        month: String(this.data.month).padStart(2, '0'),
        page: this.data.page,
        pageSize: 20
      });
      const list = this.data.page === 1 ? res.data.list : this.data.records.concat(res.data.list);
      this.setData({
        records: list,
        hasMore: list.length < res.data.pagination.total
      });
    } catch (e) {
      console.error('加载记录失败', e);
    }
  },

  prevMonth() {
    let { year, month } = this.data;
    month--;
    if (month < 1) { month = 12; year--; }
    this.setData({ year, month, page: 1, records: [] });
    this.loadRecords();
  },

  nextMonth() {
    let { year, month } = this.data;
    month++;
    if (month > 12) { month = 1; year++; }
    this.setData({ year, month, page: 1, records: [] });
    this.loadRecords();
  },

  loadMore() {
    this.setData({ page: this.data.page + 1 });
    this.loadRecords();
  }
});
