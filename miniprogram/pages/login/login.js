const { post } = require('../../utils/request');
const app = getApp();

Page({
  data: {
    showDevLogin: true,
    selectedUser: null,
    devUsers: [
      { id: 1, name: '张伟', role: 'admin', dept: '人事部', avatar: 'https://randomuser.me/api/portraits/men/1.jpg' },
      { id: 2, name: '李娜', role: 'employee', dept: '技术部', avatar: 'https://randomuser.me/api/portraits/women/2.jpg' },
      { id: 3, name: '王强', role: 'employee', dept: '技术部', avatar: 'https://randomuser.me/api/portraits/men/3.jpg' },
      { id: 4, name: '赵敏', role: 'employee', dept: '市场部', avatar: 'https://randomuser.me/api/portraits/women/4.jpg' },
      { id: 5, name: '陈浩', role: 'employee', dept: '市场部', avatar: 'https://randomuser.me/api/portraits/men/5.jpg' }
    ]
  },

  selectUser(e) {
    this.setData({ selectedUser: e.currentTarget.dataset.id });
  },

  async devLogin() {
    if (!this.data.selectedUser) return;
    wx.showLoading({ title: '登录中...' });
    try {
      const res = await post('/auth/dev-login', { userId: this.data.selectedUser });
      app.setLoginInfo(res.data.token, res.data.userInfo);
      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(() => { wx.switchTab({ url: '/pages/index/index' }); }, 500);
    } catch (e) {
      console.error('登录失败', e);
    } finally {
      wx.hideLoading();
    }
  },

  async wxLogin() {
    wx.showLoading({ title: '登录中...' });
    try {
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({ success: resolve, fail: reject });
      });
      const res = await post('/auth/login', { code: loginRes.code });
      app.setLoginInfo(res.data.token, res.data.userInfo);
      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(() => { wx.switchTab({ url: '/pages/index/index' }); }, 500);
    } catch (e) {
      console.error('微信登录失败', e);
    } finally {
      wx.hideLoading();
    }
  },

  toggleDevLogin() {
    this.setData({ showDevLogin: !this.data.showDevLogin, selectedUser: null });
  }
});
