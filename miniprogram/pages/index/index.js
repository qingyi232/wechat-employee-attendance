const { get, post } = require('../../utils/request');
const app = getApp();

Page({
  data: {
    statusBarHeight: 44,
    userInfo: {},
    greeting: '早上好',
    currentDate: '',
    weekDay: '',
    currentTime: '--:--:--',
    todayStatus: { clockIn: null, clockOut: null, rule: null },
    dayType: 'workday',
    holidayName: '',
    clockBtnText: '上班打卡',
    locationText: '',
    locationReady: false,
    isClocking: false,
    latitude: 0,
    longitude: 0,
    address: ''
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 });
  },

  onShow() {
    if (!app.checkLogin()) return;
    this.setData({ userInfo: app.globalData.userInfo || {} });
    this.updateGreeting();
    this.startTimer();
    this.getLocation();
    this.loadTodayStatus();
  },

  onHide() {
    if (this._timer) clearInterval(this._timer);
  },

  updateGreeting() {
    const h = new Date().getHours();
    let greeting = '早上好';
    if (h >= 12 && h < 14) greeting = '中午好';
    else if (h >= 14 && h < 18) greeting = '下午好';
    else if (h >= 18) greeting = '晚上好';

    const now = new Date();
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');

    this.setData({
      greeting,
      currentDate: `${now.getFullYear()}-${m}-${d}`,
      weekDay: '周' + days[now.getDay()]
    });
  },

  startTimer() {
    if (this._timer) clearInterval(this._timer);
    this.updateTime();
    this._timer = setInterval(() => this.updateTime(), 1000);
  },

  updateTime() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    this.setData({ currentTime: `${h}:${m}:${s}` });
  },

  getLocation() {
    this.setData({ locationText: '正在定位...' });
    wx.authorize({
      scope: 'scope.userLocation',
      success: () => this._doGetLocation(),
      fail: () => {
        wx.showModal({
          title: '需要定位权限',
          content: '考勤打卡需要获取您的位置信息，请在设置中开启定位权限',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              wx.openSetting({
                success: (setting) => {
                  if (setting.authSetting['scope.userLocation']) {
                    this._doGetLocation();
                  }
                }
              });
            }
          }
        });
        this.setData({ locationReady: false, locationText: '定位未授权' });
      }
    });
  },

  _doGetLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude,
          locationReady: true,
          locationText: '已定位',
          address: ''
        });
      },
      fail: (err) => {
        console.warn('[GPS]', err.errMsg);
        this.setData({ locationReady: false, locationText: '定位失败，请重试' });
        wx.showToast({ title: '定位失败，请检查GPS是否开启', icon: 'none' });
      }
    });
  },

  async loadTodayStatus() {
    try {
      const res = await get('/attendance/today');
      const d = res.data;
      this.setData({
        todayStatus: { clockIn: d.clockIn, clockOut: d.clockOut, rule: d.rule },
        dayType: d.dayType,
        holidayName: d.holidayName || '',
        clockBtnText: d.clockIn ? '下班打卡' : '上班打卡'
      });
    } catch (e) {
      console.error('加载状态失败', e);
    }
  },

  async handleClock() {
    if (this.data.isClocking) return;
    if (!this.data.locationReady) {
      wx.showToast({ title: '正在获取定位，请稍候', icon: 'none' });
      this.getLocation();
      return;
    }

    this.setData({ isClocking: true });
    const isClockIn = !this.data.todayStatus.clockIn;
    const url = isClockIn ? '/attendance/clock-in' : '/attendance/clock-out';

    try {
      const res = await post(url, {
        latitude: this.data.latitude,
        longitude: this.data.longitude,
        address: this.data.address || '已定位'
      });
      wx.showToast({ title: res.message, icon: 'success' });
      this.loadTodayStatus();
    } catch (e) {
      console.error('打卡失败', e);
    } finally {
      this.setData({ isClocking: false });
    }
  },

  goMine() {
    wx.switchTab({ url: '/pages/mine/mine' });
  },

  goPage(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  }
});
