const { get, post } = require('../../utils/request');

Page({
  data: {
    points: [],
    form: { name: '', address: '', latitude: '', longitude: '', radius: '200' }
  },

  onShow() { this.loadPoints(); },

  async loadPoints() {
    try {
      const res = await get('/admin/attendance-points');
      this.setData({ points: res.data || [] });
    } catch (e) { console.error(e); }
  },

  setField(e) {
    this.setData({ [`form.${e.currentTarget.dataset.field}`]: e.detail.value });
  },

  chooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          'form.latitude': String(res.latitude),
          'form.longitude': String(res.longitude),
          'form.address': res.address || res.name
        });
      }
    });
  },

  async savePoint() {
    const { name, address, latitude, longitude, radius } = this.data.form;
    if (!name || !address || !latitude || !longitude) {
      wx.showToast({ title: '请填写完整', icon: 'none' });
      return;
    }
    try {
      await post('/admin/attendance-points', {
        name, address,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radius: parseInt(radius) || 200
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ form: { name: '', address: '', latitude: '', longitude: '', radius: '200' } });
      this.loadPoints();
    } catch (e) { console.error(e); }
  }
});
