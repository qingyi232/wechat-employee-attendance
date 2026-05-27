const API = '/api';
let token = localStorage.getItem('admin_token') || '';

function showToast(msg, type = '') {
  const el = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  el.className = 'toast' + (type ? ' ' + type : '');
  el.style.display = 'block';
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.style.display = 'none'; }, 2500);
}

function showModal(title, msg) {
  return new Promise(resolve => {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-msg').textContent = msg;
    document.getElementById('modal-input-wrap').style.display = 'none';
    document.getElementById('modal-cancel').style.display = 'none';
    document.getElementById('modal-overlay').style.display = 'flex';
    document.getElementById('modal-ok').onclick = () => {
      document.getElementById('modal-overlay').style.display = 'none';
      resolve();
    };
  });
}

function showPrompt(title, placeholder) {
  return new Promise(resolve => {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-msg').textContent = '';
    const inputWrap = document.getElementById('modal-input-wrap');
    const input = document.getElementById('modal-input');
    inputWrap.style.display = 'block';
    input.value = '';
    input.placeholder = placeholder || '';
    document.getElementById('modal-cancel').style.display = 'inline-block';
    document.getElementById('modal-overlay').style.display = 'flex';
    input.focus();
    document.getElementById('modal-ok').onclick = () => {
      document.getElementById('modal-overlay').style.display = 'none';
      resolve(input.value);
    };
    document.getElementById('modal-cancel').onclick = () => {
      document.getElementById('modal-overlay').style.display = 'none';
      resolve(null);
    };
  });
}

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, ...opts.headers }
  });
  const data = await res.json();
  if (data.code === 40101) { logout(); throw new Error('登录已过期'); }
  return data;
}

// Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const phone = document.getElementById('login-phone').value;
  try {
    const res = await api('/auth/dev-login', {
      method: 'POST',
      body: JSON.stringify({ phone })
    });
    if (res.code === 0 && res.data) {
      token = res.data.token;
      localStorage.setItem('admin_token', token);
      const user = res.data.userInfo || res.data.user;
      if (user && user.role !== 'admin') {
        showToast('该账号不是管理员', 'error');
        return;
      }
      showMain(user);
    } else {
      showToast(res.message || '登录失败', 'error');
    }
  } catch (err) {
    showToast('登录失败: ' + err.message, 'error');
  }
});

function showMain(user) {
  document.getElementById('login-page').style.display = 'none';
  document.getElementById('main-page').style.display = 'flex';
  document.getElementById('admin-name').textContent = (user && user.name) || '管理员';
  switchPage('dashboard');
}

function logout() {
  token = '';
  localStorage.removeItem('admin_token');
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('main-page').style.display = 'none';
}

// Auto login
if (token) {
  api('/auth/userinfo').then(res => {
    if (res.code === 0 && res.data && res.data.role === 'admin') {
      showMain(res.data);
    } else { logout(); }
  }).catch(() => logout());
}

// Page switching
const pageTitles = {
  dashboard: '数据概览', employees: '员工管理', attendance: '考勤查看',
  review: '审核处理', points: '考勤点配置', report: '报表导出'
};

function switchPage(name) {
  document.querySelectorAll('.page-section').forEach(el => el.style.display = 'none');
  document.getElementById('page-' + name).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === name));
  document.getElementById('page-title').textContent = pageTitles[name] || name;

  if (name === 'dashboard') loadDashboard();
  else if (name === 'employees') loadEmployees();
  else if (name === 'attendance') loadAttendance();
  else if (name === 'review') loadReview();
  else if (name === 'points') loadPoints();
  else if (name === 'report') initReport();
}

// Dashboard
async function loadDashboard() {
  try {
    const res = await api('/admin/stats');
    const d = res.data || {};
    document.getElementById('stat-cards').innerHTML = `
      <div class="stat-card"><div class="label">总员工数</div><div class="value">${d.totalEmployees || 0}</div></div>
      <div class="stat-card"><div class="label">今日已打卡</div><div class="value">${d.todayClockIn || 0}</div></div>
      <div class="stat-card"><div class="label">今日迟到</div><div class="value red">${d.todayLate || 0}</div></div>
      <div class="stat-card"><div class="label">待审核申请</div><div class="value orange">${d.pendingReview || 0}</div></div>
    `;
    const now = new Date();
    const todayDate = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
    console.log('[Dashboard] 查询日期:', todayDate);
    const ov = await api('/admin/attendance-overview?date=' + todayDate + '&pageSize=100');
    console.log('[Dashboard] API原始响应:', JSON.stringify(ov).substring(0, 500));
    const list = (ov.data && ov.data.list) || ov.data || [];
    console.log('[Dashboard] 解析后列表长度:', list.length, '第2条:', list[1] ? JSON.stringify(list[1]).substring(0, 200) : 'N/A');
    if (!list.length) {
      document.getElementById('today-overview').innerHTML = '<p class="empty-msg">暂无今日考勤数据</p>';
      return;
    }
    let html = '<table class="table"><thead><tr><th>姓名</th><th>部门</th><th>上班</th><th>下班</th><th>状态</th></tr></thead><tbody>';
    list.forEach(r => {
      const inTime = r.clockIn ? r.clockIn.time : '--';
      const outTime = r.clockOut ? r.clockOut.time : '--';
      const st = r.clockIn ? r.clockIn.status : (r.clockOut ? 'normal' : 'absent');
      const statusCls = st === 'late' ? 'status-late' : st === 'early' ? 'status-early' : st === 'absent' ? 'status-absent' : 'status-normal';
      const statusText = { normal: '正常', late: '迟到', early: '早退', absent: '缺勤' }[st] || st;
      html += `<tr><td>${r.name||''}</td><td>${r.department||''}</td><td>${inTime}</td><td>${outTime}</td><td><span class="status-badge ${statusCls}">${statusText}</span></td></tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('today-overview').innerHTML = html;
  } catch (e) { console.error(e); }
}

// Employees
async function loadEmployees() {
  try {
    const res = await api('/admin/employees?pageSize=100');
    const list = (res.data && res.data.list) || res.data || [];
    const tbody = document.getElementById('employee-tbody');
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="7" class="empty-msg">暂无员工</td></tr>'; return; }
    tbody.innerHTML = list.map(e => `<tr>
      <td>${e.employeeNo||e.employee_no||''}</td>
      <td>${e.name||''}</td>
      <td>${(e.department&&e.department.name)||''}</td>
      <td>${e.phone||''}</td>
      <td>${e.role==='admin'?'管理员':'员工'}</td>
      <td><span class="status-badge ${e.status===1?'status-normal':'status-absent'}">${e.status===1?'启用':'禁用'}</span></td>
      <td><button class="btn-sm" onclick="toggleEmployeeStatus(${e.id},${e.status===1?0:1})">${e.status===1?'禁用':'启用'}</button></td>
    </tr>`).join('');
  } catch (e) { console.error(e); }
}

async function toggleEmployeeStatus(id, status) {
  try {
    await api('/admin/employees/' + id, { method: 'PUT', body: JSON.stringify({ status }) });
    loadEmployees();
  } catch (e) { showToast('操作失败', 'error'); }
}

// Attendance
async function loadAttendance() {
  const dateInput = document.getElementById('att-date');
  if (!dateInput.value) {
    const n = new Date();
    dateInput.value = n.getFullYear() + '-' + String(n.getMonth()+1).padStart(2,'0') + '-' + String(n.getDate()).padStart(2,'0');
  }
  try {
    const res = await api('/admin/attendance-overview?date=' + dateInput.value + '&pageSize=100');
    const list = (res.data && res.data.list) || res.data || [];
    const tbody = document.getElementById('attendance-tbody');
    if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">暂无考勤记录</td></tr>'; return; }
    tbody.innerHTML = list.map(r => {
      const inTime = r.clockIn ? r.clockIn.time : '--';
      const outTime = r.clockOut ? r.clockOut.time : '--';
      const inSt = r.clockIn ? r.clockIn.status : '';
      const outSt = r.clockOut ? r.clockOut.status : '';
      const inCls = inSt === 'late' ? 'status-late' : inSt ? 'status-normal' : 'status-absent';
      const outCls = outSt === 'early' ? 'status-early' : outSt ? 'status-normal' : 'status-absent';
      return `<tr>
        <td>${r.name||''}</td><td>${r.department||''}</td>
        <td>${inTime}</td><td><span class="status-badge ${inCls}">${inSt==='late'?'迟到':inSt?'正常':'--'}</span></td>
        <td>${outTime}</td><td><span class="status-badge ${outCls}">${outSt==='early'?'早退':outSt?'正常':'--'}</span></td>
      </tr>`;
    }).join('');
  } catch (e) { console.error(e); }
}

// Review
async function loadReview() {
  try {
    const [leaveRes, suppRes] = await Promise.all([
      api('/admin/leave/pending?pageSize=100'),
      api('/admin/supplement/pending?pageSize=100')
    ]);
    const leaves = (leaveRes.data && leaveRes.data.list) || leaveRes.data || [];
    const supps = (suppRes.data && suppRes.data.list) || suppRes.data || [];
    const typeMap = { personal:'事假', sick:'病假', annual:'年假', marriage:'婚假', maternity:'产假', other:'其他' };

    const lTbody = document.getElementById('leave-tbody');
    lTbody.innerHTML = leaves.length ? leaves.map(l => `<tr>
      <td>${(l.applicant&&l.applicant.name)||l.userName||''}</td>
      <td>${typeMap[l.type]||l.type}</td>
      <td>${(l.startTime||'').slice(0,16)} ~ ${(l.endTime||'').slice(0,16)}</td>
      <td>${l.duration}天</td>
      <td>${l.reason||''}</td>
      <td>
        <button class="btn-approve" onclick="reviewLeave(${l.id},'approved')">通过</button>
        <button class="btn-reject" onclick="reviewLeave(${l.id},'rejected')">驳回</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="6" class="empty-msg">暂无待审核请假</td></tr>';

    const sTbody = document.getElementById('supplement-tbody');
    sTbody.innerHTML = supps.length ? supps.map(s => `<tr>
      <td>${(s.applicant&&s.applicant.name)||s.userName||''}</td>
      <td>${s.targetDate||s.target_date||''}</td>
      <td>${s.type==='clock_in'?'上班':'下班'}</td>
      <td>${s.targetTime||s.target_time||''}</td>
      <td>${s.reason||''}</td>
      <td>
        <button class="btn-approve" onclick="reviewSupplement(${s.id},'approved')">通过</button>
        <button class="btn-reject" onclick="reviewSupplement(${s.id},'rejected')">驳回</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="6" class="empty-msg">暂无待审核补卡</td></tr>';
  } catch (e) { console.error(e); }
}

async function reviewLeave(id, status) {
  let comment = '同意';
  if (status === 'rejected') {
    comment = await showPrompt('驳回原因', '请输入驳回原因');
    if (comment === null) return;
  }
  try {
    await api('/admin/leave/' + id + '/review', { method: 'PUT', body: JSON.stringify({ status, comment }) });
    showToast(status === 'approved' ? '已通过' : '已驳回', 'success');
    loadReview();
  } catch (e) { showToast('操作失败', 'error'); }
}

async function reviewSupplement(id, status) {
  let comment = '同意';
  if (status === 'rejected') {
    comment = await showPrompt('驳回原因', '请输入驳回原因');
    if (comment === null) return;
  }
  try {
    await api('/admin/supplement/' + id + '/review', { method: 'PUT', body: JSON.stringify({ status, comment }) });
    showToast(status === 'approved' ? '已通过' : '已驳回', 'success');
    loadReview();
  } catch (e) { showToast('操作失败', 'error'); }
}

// Points
async function loadPoints() {
  try {
    const res = await api('/admin/attendance-points');
    const list = res.data || [];
    const tbody = document.getElementById('points-tbody');
    tbody.innerHTML = list.length ? list.map(p => `<tr>
      <td>${p.name||''}</td><td>${p.address||''}</td>
      <td>${p.longitude||''}</td><td>${p.latitude||''}</td>
      <td>${p.radius||200}</td>
      <td><span class="status-badge ${p.status===1?'status-normal':'status-absent'}">${p.status===1?'启用':'禁用'}</span></td>
    </tr>`).join('') : '<tr><td colspan="6" class="empty-msg">暂无考勤点</td></tr>';
  } catch (e) { console.error(e); }
}

async function showAddPoint() {
  const name = await showPrompt('考勤点名称', '请输入考勤点名称');
  if (!name) return;
  const address = await showPrompt('详细地址', '请输入详细地址');
  if (!address) return;
  const lat = await showPrompt('纬度', '如 39.9087243');
  if (!lat) return;
  const lng = await showPrompt('经度', '如 116.4560724');
  if (!lng) return;
  const radius = await showPrompt('打卡范围(米)', '默认200米');
  try {
    await api('/admin/attendance-points', {
      method: 'POST',
      body: JSON.stringify({ name, address, latitude: parseFloat(lat), longitude: parseFloat(lng), radius: parseInt(radius) || 200 })
    });
    showToast('添加成功', 'success');
    loadPoints();
  } catch (e) { showToast('添加失败', 'error'); }
}

// Report
function initReport() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  document.getElementById('report-month').value = `${y}-${m}`;
}

function exportReport() {
  const val = document.getElementById('report-month').value;
  if (!val) { showToast('请选择月份', 'error'); return; }
  const [year, month] = val.split('-');
  window.open(API + '/admin/export-report?year=' + year + '&month=' + month + '&token=' + token);
}
