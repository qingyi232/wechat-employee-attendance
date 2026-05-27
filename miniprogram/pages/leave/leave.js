const { get, post, del } = require('../../utils/request');

Page({
  data: {
    activeTab: 'apply',
    leaveTypes: [
      { id: 'personal', name: '事假' },
      { id: 'sick', name: '病假' },
      { id: 'annual', name: '年假' },
      { id: 'marriage', name: '婚假' },
      { id: 'maternity', name: '产假' },
      { id: 'other', name: '其他' }
    ],
    selectedType: {},
    startDate: '',
    endDate: '',
    duration: '',
    reason: '',
    leaveList: []
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
    if (tab === 'list') this.loadList();
  },

  onTypeChange(e) {
    this.setData({ selectedType: this.data.leaveTypes[e.detail.value] });
  },

  onStartDateChange(e) { this.setData({ startDate: e.detail.value }); },
  onEndDateChange(e) { this.setData({ endDate: e.detail.value }); },
  onDurationInput(e) { this.setData({ duration: e.detail.value }); },
  onReasonInput(e) { this.setData({ reason: e.detail.value }); },

  async submitLeave() {
    const { selectedType, startDate, endDate, duration, reason } = this.data;
    if (!selectedType.id || !startDate || !endDate || !duration || !reason) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    try {
      await post('/leave/apply', {
        type: selectedType.id,
        startTime: startDate + ' 09:00:00',
        endTime: endDate + ' 18:00:00',
        duration: parseFloat(duration),
        reason
      });
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.setData({ selectedType: {}, startDate: '', endDate: '', duration: '', reason: '', activeTab: 'list' });
      this.loadList();
    } catch (e) {
      console.error('提交失败', e);
    }
  },

  async loadList() {
    try {
      const res = await get('/leave/my-list', { page: 1, pageSize: 50 });
      this.setData({ leaveList: res.data.list || [] });
    } catch (e) {
      console.error('加载列表失败', e);
    }
  },

  cancelLeave(e) {
    wx.showModal({
      title: '确认撤销',
      content: '确定要撤销这条请假申请吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await del('/leave/' + e.currentTarget.dataset.id);
            wx.showToast({ title: '已撤销', icon: 'success' });
            this.loadList();
          } catch (err) {
            console.error('撤销失败', err);
          }
        }
      }
    });
  }
});
