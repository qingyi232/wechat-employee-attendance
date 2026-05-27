const { get, put } = require('../../utils/request');

Page({
  data: {
    employees: [],
    keyword: '',
    showEditModal: false,
    editForm: { id: 0, name: '', phone: '', employeeNo: '', role: 'employee', departmentId: '' },
    departments: [],
    roleOptions: ['员工', '管理员']
  },

  onShow() {
    this.loadEmployees();
    this.loadDepartments();
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this.loadEmployees(), 300);
  },

  async loadEmployees() {
    try {
      const res = await get('/admin/employees', { keyword: this.data.keyword, page: 1, pageSize: 100 });
      this.setData({ employees: res.data.list || [] });
    } catch (e) {
      console.error('加载员工失败', e);
    }
  },

  async loadDepartments() {
    try {
      const res = await get('/admin/departments');
      this.setData({ departments: res.data || [] });
    } catch (e) {
      console.error('加载部门失败', e);
    }
  },

  editEmployee(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      showEditModal: true,
      editForm: {
        id: item.id,
        name: item.name,
        phone: item.phone || '',
        employeeNo: item.employeeNo || '',
        role: item.role,
        departmentId: item.department ? item.department.id : ''
      }
    });
  },

  closeEditModal() {
    this.setData({ showEditModal: false });
  },

  onEditInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`editForm.${field}`]: e.detail.value });
  },

  onRoleChange(e) {
    const roles = ['employee', 'admin'];
    this.setData({ 'editForm.role': roles[e.detail.value] });
  },

  onDeptChange(e) {
    const dept = this.data.departments[e.detail.value];
    this.setData({ 'editForm.departmentId': dept ? dept.id : '' });
  },

  async saveEdit() {
    const { id, name, phone, employeeNo, role, departmentId } = this.data.editForm;
    if (!name) {
      wx.showToast({ title: '姓名不能为空', icon: 'none' });
      return;
    }
    try {
      await put('/admin/employees/' + id, {
        name, phone, employeeNo, role,
        departmentId: departmentId || null
      });
      wx.showToast({ title: '更新成功', icon: 'success' });
      this.setData({ showEditModal: false });
      this.loadEmployees();
    } catch (err) {
      console.error('更新失败', err);
    }
  },

  toggleStatus(e) {
    const { id, status } = e.currentTarget.dataset;
    const newStatus = status ? 0 : 1;
    wx.showModal({
      title: '确认操作',
      content: newStatus ? '确定启用该员工？' : '确定禁用该员工？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await put('/admin/employees/' + id, { status: newStatus });
            wx.showToast({ title: '操作成功', icon: 'success' });
            this.loadEmployees();
          } catch (err) {
            console.error('操作失败', err);
          }
        }
      }
    });
  }
});
