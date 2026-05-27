const app = getApp();

Page({
  data: {
    years: [],
    months: ['1','2','3','4','5','6','7','8','9','10','11','12'],
    selectedYear: new Date().getFullYear(),
    selectedMonth: new Date().getMonth() + 1
  },

  onLoad() {
    const cur = new Date().getFullYear();
    this.setData({ years: [String(cur - 1), String(cur), String(cur + 1)] });
  },

  onYearChange(e) { this.setData({ selectedYear: this.data.years[e.detail.value] }); },
  onMonthChange(e) { this.setData({ selectedMonth: parseInt(this.data.months[e.detail.value]) }); },

  exportReport() {
    const { selectedYear, selectedMonth } = this.data;
    const url = app.globalData.baseUrl + '/admin/export-report?year=' + selectedYear + '&month=' + String(selectedMonth).padStart(2, '0');

    wx.showLoading({ title: '导出中...' });
    wx.downloadFile({
      url,
      header: { 'Authorization': 'Bearer ' + app.globalData.token },
      success(res) {
        wx.hideLoading();
        if (res.statusCode === 200) {
          wx.openDocument({
            filePath: res.tempFilePath,
            fileType: 'xlsx',
            success() { wx.showToast({ title: '导出成功', icon: 'success' }); },
            fail() { wx.showToast({ title: '打开失败', icon: 'none' }); }
          });
        } else {
          wx.showToast({ title: '导出失败', icon: 'none' });
        }
      },
      fail() {
        wx.hideLoading();
        wx.showToast({ title: '下载失败', icon: 'none' });
      }
    });
  }
});
