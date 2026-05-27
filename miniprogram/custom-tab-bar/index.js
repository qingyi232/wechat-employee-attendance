const GRAY = '%23999999';
const GREEN = '%2307C160';

function svg(paths, color) {
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='${color}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E${paths}%3C/svg%3E`;
}

const ICONS = {
  clock: "%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpolyline points='12 6 12 12 16 14'/%3E",
  'file-text': "%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E%3Cpolyline points='14 2 14 8 20 8'/%3E%3Cline x1='16' y1='13' x2='8' y2='13'/%3E%3Cline x1='16' y1='17' x2='8' y2='17'/%3E%3Cpolyline points='10 9 9 9 8 9'/%3E",
  'bar-chart': "%3Cpath d='M12 20V10'/%3E%3Cpath d='M18 20V4'/%3E%3Cpath d='M6 20v-4'/%3E",
  user: "%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E"
};

function buildList() {
  const tabs = [
    { pagePath: '/pages/index/index', text: '打卡', iconKey: 'clock' },
    { pagePath: '/pages/records/records', text: '记录', iconKey: 'file-text' },
    { pagePath: '/pages/ranking/ranking', text: '排行', iconKey: 'bar-chart' },
    { pagePath: '/pages/mine/mine', text: '我的', iconKey: 'user' }
  ];
  return tabs.map(t => ({
    ...t,
    iconNormal: svg(ICONS[t.iconKey], GRAY),
    iconActive: svg(ICONS[t.iconKey], GREEN)
  }));
}

Component({
  data: {
    selected: 0,
    list: buildList()
  },
  methods: {
    switchTab(e) {
      const idx = e.currentTarget.dataset.index;
      const item = this.data.list[idx];
      wx.switchTab({ url: item.pagePath });
    }
  }
});
