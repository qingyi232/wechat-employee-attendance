const { get } = require('../../utils/request');

Page({
  data: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    days: [],
    firstDayOffset: 0,
    summary: { normalDays: 0, lateDays: 0, earlyDays: 0, absentDays: 0 },
    selectedDate: '',
    selectedDay: null
  },

  onLoad() { this.loadCalendar(); },

  async loadCalendar() {
    try {
      const res = await get('/attendance/calendar', {
        year: this.data.year,
        month: String(this.data.month).padStart(2, '0')
      });
      const today = new Date().toISOString().slice(0, 10);
      const days = res.data.days.map(d => ({
        ...d,
        isPast: d.date < today
      }));
      const firstDay = new Date(this.data.year, this.data.month - 1, 1).getDay();
      this.setData({
        days,
        firstDayOffset: new Array(firstDay).fill(0),
        summary: res.data.summary,
        selectedDate: today,
        selectedDay: days.find(d => d.date === today) || null
      });
    } catch (e) {
      console.error('加载日历失败', e);
    }
  },

  selectDay(e) {
    const date = e.currentTarget.dataset.date;
    const day = this.data.days.find(d => d.date === date);
    this.setData({ selectedDate: date, selectedDay: day || null });
  },

  prevMonth() {
    let { year, month } = this.data;
    month--;
    if (month < 1) { month = 12; year--; }
    this.setData({ year, month });
    this.loadCalendar();
  },

  nextMonth() {
    let { year, month } = this.data;
    month++;
    if (month > 12) { month = 1; year++; }
    this.setData({ year, month });
    this.loadCalendar();
  }
});
