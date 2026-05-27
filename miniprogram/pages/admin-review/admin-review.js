const { get, put } = require('../../utils/request');

Page({
  data: {
    activeTab: 'leave',
    leaveList: [],
    suppList: [],
    showCommentModal: false,
    reviewComment: '',
    reviewTarget: { type: '', id: 0, status: '' }
  },

  onShow() { this.loadAll(); },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.tab });
  },

  async loadAll() {
    try {
      const [leaveRes, suppRes] = await Promise.all([
        get('/admin/leave/pending'),
        get('/admin/supplement/pending')
      ]);
      this.setData({
        leaveList: leaveRes.data.list || [],
        suppList: suppRes.data.list || []
      });
    } catch (e) {
      console.error('加载审批列表失败', e);
    }
  },

  openReview(e) {
    const { type, id, status } = e.currentTarget.dataset;
    this.setData({
      showCommentModal: true,
      reviewComment: '',
      reviewTarget: { type, id, status }
    });
  },

  closeCommentModal() {
    this.setData({ showCommentModal: false });
  },

  onCommentInput(e) {
    this.setData({ reviewComment: e.detail.value });
  },

  async confirmReview() {
    const { type, id, status } = this.data.reviewTarget;
    const url = type === 'leave'
      ? `/admin/leave/${id}/review`
      : `/admin/supplement/${id}/review`;
    const action = status === 'approved' ? '通过' : '驳回';

    try {
      await put(url, { status, comment: this.data.reviewComment });
      wx.showToast({ title: '已' + action, icon: 'success' });
      this.setData({ showCommentModal: false });
      this.loadAll();
    } catch (err) {
      console.error('审批失败', err);
    }
  }
});
