const app = getApp();

function request(options) {
  return new Promise((resolve, reject) => {
    const { url, method = 'GET', data = {} } = options;
    wx.request({
      url: app.globalData.baseUrl + url,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': app.globalData.token ? 'Bearer ' + app.globalData.token : ''
      },
      success(res) {
        if (res.statusCode === 401) {
          app.logout();
          reject(new Error('登录已过期'));
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (res.data.code === 0) {
            resolve(res.data);
          } else {
            wx.showToast({ title: res.data.message || '请求失败', icon: 'none' });
            reject(res.data);
          }
        } else {
          wx.showToast({ title: res.data.message || '网络异常', icon: 'none' });
          reject(res.data);
        }
      },
      fail(err) {
        wx.showToast({ title: '网络连接失败', icon: 'none' });
        reject(err);
      }
    });
  });
}

function get(url, data) { return request({ url, method: 'GET', data }); }
function post(url, data) { return request({ url, method: 'POST', data }); }
function put(url, data) { return request({ url, method: 'PUT', data }); }
function del(url, data) { return request({ url, method: 'DELETE', data }); }

module.exports = { request, get, post, put, del };
