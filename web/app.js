const pageState = {
  activeTopTab: "device",
  activeMenuKey: "device-list",
  activeModuleKey: MODULES[0].key,
  running: false,
  lockMode: false,
  presenterIndex: 0,
  spaceFilter: "all",
  recentMenus: [],
  reportGenerated: false
};

/** 一级模块（顶栏） */
const PRIMARY_TABS = [
  { id: "device", label: "设备管理" },
  { id: "ops", label: "系统运维" },
  { id: "gfx", label: "图形界面" },
  { id: "store", label: "应用商店" },
  { id: "docs", label: "平台文档" }
];

/** 二级菜单：对应现场「设备列表 / 实时快照 / 工单中心…」 */
const SIDE_MENUS = {
  device: [
    { key: "device-list", label: "设备列表" },
    { key: "snapshot", label: "实时快照" },
    { key: "biz-config", label: "业务配置" },
    { key: "dashboard", label: "数据看板" }
  ],
  ops: [
    { key: "workorder", label: "工单中心" },
    { key: "policy", label: "策略中心" },
    { key: "agent-admin", label: "智能体管理" },
    { key: "system", label: "系统管理" }
  ],
  gfx: [{ key: "gfx-main", label: "图形组态" }],
  store: [{ key: "store-main", label: "应用市场" }],
  docs: [{ key: "docs-center", label: "平台文档" }]
};

/**
 * 菜单 → 视图与模块
 * 耦合说明：智能体工作台消费 IoT 平台/设备遥测数据；工单/策略走运维域；智能体管理独立治理面。
 */
const MENU_ROUTES = {
  "device-list": {
    view: "workbench",
    moduleKey: "energy-assistant",
    crumb: ["设备管理", "设备列表"],
    toast: "设备列表：对应现场「设备树 + 详情区」布局；本页右侧为能碳智能体与遥测下钻（数据来自 IoT 平台汇聚层）。"
  },
  snapshot: {
    view: "snapshot",
    moduleKey: "energy-assistant",
    crumb: ["设备管理", "实时快照"],
    toast: "实时快照：只读 KPI 与表格，无对话区，便于值班员对照 IoT 平台遥测。"
  },
  "biz-config": {
    view: "generic",
    generic: "bizConfig",
    moduleKey: "policy-audit",
    crumb: ["设备管理", "业务配置"],
    toast: "业务配置：物模型、点位、业态与策略参数；变更经审批后可被智能体工具调用。"
  },
  dashboard: {
    view: "generic",
    generic: "dashboard",
    moduleKey: "energy-assistant",
    crumb: ["设备管理", "数据看板"],
    toast: "数据看板：园区运营指标总览（演示为静态占位，可对接晨星大数据/BI）。"
  },
  workorder: {
    view: "workbench",
    moduleKey: "device-trace",
    crumb: ["系统运维", "工单中心"],
    toast: "工单中心：告警—工单—闭环；智能体可关联工单编号做根因摘要。",
    autorun: true
  },
  policy: {
    view: "workbench",
    moduleKey: "policy-audit",
    crumb: ["系统运维", "策略中心"],
    toast: "策略中心：联动规则、版本与审计；与设备遥测、工单策略共用治理流水线。",
    autorun: true
  },
  "agent-admin": {
    view: "generic",
    generic: "agent",
    moduleKey: "knowledge-qa",
    crumb: ["系统运维", "智能体管理"],
    toast: "智能体管理：提示词、工具、知识库与发布；通过 API 只读访问 IoT 数据，不直接下发控制。"
  },
  system: {
    view: "generic",
    generic: "system",
    moduleKey: "knowledge-qa",
    crumb: ["系统运维", "系统管理"],
    toast: "系统管理：租户、角色、集成与审计；智能体调用受权限与网关约束。"
  },
  "gfx-main": {
    view: "generic",
    generic: "gfx",
    moduleKey: "energy-assistant",
    crumb: ["图形界面", "图形组态"],
    toast: "图形组态：组态画面与 IoT 点位绑定（演示占位）。"
  },
  "store-main": {
    view: "generic",
    generic: "store",
    moduleKey: "energy-assistant",
    crumb: ["应用商店", "应用市场"],
    toast: "应用市场：扩展应用与微服务上架（演示占位）。"
  },
  "docs-center": {
    view: "generic",
    generic: "docs",
    moduleKey: "energy-assistant",
    crumb: ["平台文档", "平台文档"],
    toast: "平台文档：平台概述、设备接入、数据可视化与集成说明。"
  }
};

const RECENT_MENUS_STORAGE_KEY = "aiot-demo-recent-menus";
const DIRECTOR_MODE_SESSION_KEY = "aiot-demo-director-mode";
const DIRECTOR_MODE_PASSWORD = "DEMO-2026";

const COMPANY_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 100">
  <rect x="4" y="4" width="92" height="92" rx="20" fill="#0f1b36"/>
  <path d="M18 74V48l18-12v38M36 74V34l22-14v54M58 74V44l18 10v20" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="48" cy="76" r="5" fill="#22d3ee"/>
  <text x="112" y="52" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="32" font-weight="700" fill="#0f1b36">星海园区</text>
  <text x="114" y="78" font-family="Arial, sans-serif" font-size="15" letter-spacing="2" fill="#64748b">SMART CAMPUS AIOT</text>
</svg>`;

const dom = {
  primaryNav: document.getElementById("primaryNav"),
  sidebarNavMount: document.getElementById("sidebarNavMount"),
  menuSearch: document.getElementById("menuSearch"),
  scBreadcrumb: document.getElementById("scBreadcrumb"),
  scToast: document.getElementById("scToast"),
  viewWorkbench: document.getElementById("viewWorkbench"),
  viewSnapshot: document.getElementById("viewSnapshot"),
  viewGeneric: document.getElementById("viewGeneric"),
  genericTitle: document.getElementById("genericTitle"),
  genericDesc: document.getElementById("genericDesc"),
  genericBody: document.getElementById("genericBody"),
  snapKpiLabel1: document.getElementById("snapKpiLabel1"),
  snapKpiLabel2: document.getElementById("snapKpiLabel2"),
  snapKpiLabel3: document.getElementById("snapKpiLabel3"),
  snapKpiTime: document.getElementById("snapKpiTime"),
  snapKpiCount: document.getElementById("snapKpiCount"),
  snapKpiPush: document.getElementById("snapKpiPush"),
  snapTh1: document.getElementById("snapTh1"),
  snapTh2: document.getElementById("snapTh2"),
  snapTh3: document.getElementById("snapTh3"),
  snapTh4: document.getElementById("snapTh4"),
  snapTh5: document.getElementById("snapTh5"),
  snapAuditText: document.getElementById("snapAuditText"),
  snapTableBody: document.getElementById("snapTableBody"),
  sidebarCollapseBtn: document.getElementById("sidebarCollapseBtn"),
  moduleTitle: document.getElementById("moduleTitle"),
  moduleDesc: document.getElementById("moduleDesc"),
  runStatus: document.getElementById("runStatus"),
  stepTrack: document.getElementById("stepTrack"),
  messages: document.getElementById("messages"),
  commandInput: document.getElementById("commandInput"),
  runButton: document.getElementById("runButton"),
  resetButton: document.getElementById("resetButton"),
  presenterBar: document.getElementById("presenterBar"),
  presenterText: document.getElementById("presenterText"),
  presenterNextBtn: document.getElementById("presenterNextBtn"),
  directorPanel: document.getElementById("directorPanel"),
  directorHint: document.getElementById("directorHint"),
  bjTimeChip: document.getElementById("bjTimeChip"),
  kpiTime: document.getElementById("kpiTime"),
  kpiCount: document.getElementById("kpiCount"),
  kpiPush: document.getElementById("kpiPush"),
  kpiLabel1: document.getElementById("kpiLabel1"),
  kpiLabel2: document.getElementById("kpiLabel2"),
  kpiLabel3: document.getElementById("kpiLabel3"),
  th1: document.getElementById("th1"),
  th2: document.getElementById("th2"),
  th3: document.getElementById("th3"),
  th4: document.getElementById("th4"),
  th5: document.getElementById("th5"),
  auditText: document.getElementById("auditText"),
  alertTableBody: document.getElementById("alertTableBody"),
  drMaintain: document.getElementById("drMaintain"),
  drRoot: document.getElementById("drRoot"),
  drTrend: document.getElementById("drTrend"),
  spaceFilter: document.getElementById("spaceFilter"),
  recentList: document.getElementById("recentList"),
  reportMeta: document.getElementById("reportMeta"),
  reportPoints: document.getElementById("reportPoints"),
  viewReportBtn: document.getElementById("viewReportBtn"),
  exportReportBtn: document.getElementById("exportReportBtn"),
  reportModal: document.getElementById("reportModal"),
  closeReportBtn: document.getElementById("closeReportBtn"),
  exportFromModalBtn: document.getElementById("exportFromModalBtn"),
  reportDialogTitle: document.getElementById("reportDialogTitle"),
  reportOverviewText: document.getElementById("reportOverviewText"),
  reportFindingsList: document.getElementById("reportFindingsList"),
  reportActionsList: document.getElementById("reportActionsList"),
  reportSourceText: document.getElementById("reportSourceText"),
  pdfModal: document.getElementById("pdfModal"),
  closePdfBtn: document.getElementById("closePdfBtn"),
  printPdfBtn: document.getElementById("printPdfBtn"),
  pdfPaper: document.getElementById("pdfPaper")
};

const PRESENTER_SCRIPT = [
  "开场：当前展示智慧园区AI运营工作台，核心链路是“对话即分析”。",
  "步骤一：输入自然语言指令，系统自动解析时间范围、区域与阈值。",
  "步骤二：聚合能碳、设备、维保和告警数据，生成结构化判断。",
  "步骤三：自动输出报告并推送，审计编号可追溯。",
  "步骤四：点击异常单位下钻，查看维保记录、根因链路和趋势说明。"
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatBeijingDateTime() {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(new Date());
}

function formatBeijingDate() {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function percentText(ratio) {
  return `${(ratio * 100).toFixed(1)}%`;
}

function riskBadgeClass(level) {
  if (level === "danger") return "danger";
  if (level === "warn") return "warn";
  return "ok";
}

function appendMessage(content, role) {
  const node = document.createElement("div");
  node.className = `msg ${role}`;
  node.textContent = content;
  dom.messages.appendChild(node);
  dom.messages.scrollTop = dom.messages.scrollHeight;
}

function currentDemo() {
  return MODULE_DEMOS[pageState.activeModuleKey] || MODULE_DEMOS["energy-assistant"];
}

function loadRecentMenus() {
  try {
    const raw = window.localStorage.getItem(RECENT_MENUS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

function saveRecentMenus() {
  try {
    window.localStorage.setItem(RECENT_MENUS_STORAGE_KEY, JSON.stringify(pageState.recentMenus.slice(0, 4)));
  } catch {
    // ignore storage errors in local demo mode
  }
}

function isDirectorModeEnabled() {
  const params = new URLSearchParams(window.location.search);
  return params.get("director") === "1" || window.sessionStorage.getItem(DIRECTOR_MODE_SESSION_KEY) === "1";
}

function detectSpaceType(unitName) {
  if (unitName.includes("商城") || unitName.includes("商业裙楼") || unitName.includes("裙楼")) return "mall";
  if (unitName.includes("公寓") || unitName.includes("住宅")) return "residence";
  return "office";
}

function filteredRecords() {
  const records = currentDemo().records || [];
  if (pageState.spaceFilter === "all") return records;
  return records.filter((item) => detectSpaceType(item.unitName) === pageState.spaceFilter);
}

let toastTimer = null;

function showToast(message) {
  if (!dom.scToast) return;
  dom.scToast.textContent = message;
  dom.scToast.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    dom.scToast.hidden = true;
  }, 3200);
}

function recordAudit(action, detail, extra = {}) {
  if (window.location.protocol === "file:") return;
  try {
    fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, detail, actor: "演示用户", ...extra })
    }).catch(() => {});
  } catch (err) {
    // 离线双击打开时不依赖服务端
  }
}

function renderPrimaryNav() {
  if (!dom.primaryNav) return;
  dom.primaryNav.innerHTML = "";
  PRIMARY_TABS.forEach((tab) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sc-primary-tab ${tab.id === pageState.activeTopTab ? "is-active" : ""}`;
    btn.textContent = tab.label;
    btn.addEventListener("click", () => {
      if (pageState.lockMode || pageState.running) return;
      switchTopTab(tab.id);
    });
    dom.primaryNav.appendChild(btn);
  });
}

function switchTopTab(tabId) {
  pageState.activeTopTab = tabId;
  const menus = SIDE_MENUS[tabId];
  const first = menus && menus[0];
  if (first) {
    activateMenu(first.key, { fromTop: true });
  } else {
    pageState.activeTopTab = tabId;
    renderPrimaryNav();
    renderSidebar();
  }
}

function updateBreadcrumb(parts) {
  if (!dom.scBreadcrumb || !parts || parts.length < 2) return;
  const crumbs = dom.scBreadcrumb.querySelectorAll(".sc-crumb");
  if (crumbs[0]) crumbs[0].textContent = parts[0];
  if (crumbs[1]) crumbs[1].textContent = parts[1];
}

function showView(name) {
  const map = {
    workbench: dom.viewWorkbench,
    snapshot: dom.viewSnapshot,
    generic: dom.viewGeneric
  };
  Object.entries(map).forEach(([key, el]) => {
    if (!el) return;
    const on = key === name;
    el.hidden = !on;
    el.classList.toggle("is-active", on);
  });
}

function renderSidebar() {
  if (!dom.sidebarNavMount) return;
  const q = (dom.menuSearch && dom.menuSearch.value.trim().toLowerCase()) || "";
  const menus = SIDE_MENUS[pageState.activeTopTab] || [];
  dom.sidebarNavMount.innerHTML = "";
  const title = document.createElement("div");
  title.className = "sc-nav-group-title";
  title.textContent = "菜单";
  dom.sidebarNavMount.appendChild(title);
  menus.forEach((item) => {
    if (q && !item.label.toLowerCase().includes(q)) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sc-side-item ${item.key === pageState.activeMenuKey ? "is-active" : ""}`;
    btn.dataset.menuKey = item.key;
    btn.textContent = item.label;
    btn.addEventListener("click", () => {
      if (pageState.lockMode || pageState.running) return;
      activateMenu(item.key, { fromTop: false });
    });
    dom.sidebarNavMount.appendChild(btn);
  });
}

function activateMenu(menuKey, options = {}) {
  const { fromTop = false, fromRecent = false, skipToast = false, skipRecent = false } = options;
  const route = MENU_ROUTES[menuKey];
  if (!route) return;

  const tabForMenu = Object.keys(SIDE_MENUS).find((tid) =>
    SIDE_MENUS[tid].some((m) => m.key === menuKey)
  );
  if (tabForMenu) pageState.activeTopTab = tabForMenu;

  pageState.activeMenuKey = menuKey;
  renderPrimaryNav();
  renderSidebar();

  const moduleChanged = route.moduleKey && route.moduleKey !== pageState.activeModuleKey;
  if (moduleChanged) {
    pageState.activeModuleKey = route.moduleKey;
  }

  renderModuleHero();
  if (moduleChanged) {
    resetDemo();
  }

  updateBreadcrumb(route.crumb);
  showView(route.view);

  if (route.view === "generic") {
    renderGenericView(route.generic);
  }
  if (route.view === "snapshot") {
    renderSnapshotPanel();
  }

  if (route.view === "workbench") {
    renderTable();
    if (route.autorun) {
      setTimeout(() => runDemo(), 220);
    }
    if (!fromTop && !fromRecent) {
      appendMessage(`已打开「${route.crumb[1]}」：${route.toast || ""}`, "ai");
    }
  }

  const label = route.crumb[1] || route.crumb[0];
  if (!fromRecent && !skipRecent) updateRecentMenus(label);

  if (!skipToast && route.toast) {
    showToast(route.toast);
  }
}

function renderGenericView(kind) {
  if (!dom.genericTitle || !dom.genericDesc || !dom.genericBody) return;
  const blocks = {
    bizConfig: {
      title: "业务配置",
      desc: "与现场 IoT 平台一致：物模型、采集点位、业态与策略参数在此维护；发布后智能体通过受控 API 读取，不直连设备。",
      html: `
        <div class="sc-card">
          <h3>配置项（演示）</h3>
          <ul>
            <li>园区业态模板：写字楼 / 商场 / 住宅 与计量分区映射</li>
            <li>遥测点位：电表、冷机、环境传感器与 OPC/Modbus 采集周期</li>
            <li>策略参数：峰谷阈值、工单 SLA、联动预案版本号</li>
          </ul>
          <p>变更流程：配置保存 → 策略中心审批 → 灰度 → 智能体工具可见新版本。</p>
        </div>`
    },
    dashboard: {
      title: "数据看板",
      desc: "对应「一张图」运营视图：可对接晨星大数据/可视化平台，与设备管理同源数据。",
      html: `
        <div class="sc-card">
          <h3>指标卡（占位）</h3>
          <p>能耗、碳排、告警、工单、设备健康度等 KPI 大屏；支持按业态与楼栋钻取。</p>
        </div>
        <div class="sc-card">
          <h3>说明</h3>
          <p>真实部署时本页为只读大屏；下钻可回到「设备列表」或「工单中心」。</p>
        </div>`
    },
    system: {
      title: "系统管理",
      desc: "组织、角色、集成网关、审计日志与密钥；智能体调用走统一 OAuth/签名，与 IoT 数据权限对齐。",
      html: `
        <div class="sc-card">
          <h3>模块（演示）</h3>
          <ul>
            <li>用户与角色：按园区/楼栋/系统授权</li>
            <li>集成：企业微信、OA、短信、视频平台</li>
            <li>审计：策略发布、工单升级、智能体导出记录</li>
          </ul>
        </div>`
    },
    agent: {
      title: "智能体管理",
      desc: "智能体与 IoT 平台耦合方式：只读消费遥测/告警/工单上下文，控制类动作经策略中心或工单闭环，符合「人机协同」与审计要求。",
      html: `
        <div class="sc-card">
          <h3>耦合架构（示意）</h3>
          <ul>
            <li><strong>数据面</strong>：IoT 平台 汇聚设备遥测 → 时序库/告警 → 智能体工具只读查询</li>
            <li><strong>控制面</strong>：写操作仅通过「策略/工单/组态」通道，智能体输出建议单或草稿工单</li>
            <li><strong>治理面</strong>：提示词、知识库、模型版本在此发布；与开发者中心文档体系一致</li>
          </ul>
          <p>说明：本页面为离线合成演示，不依赖外部开发者中心或真实平台账号。</p>
        </div>`
    },
    gfx: {
      title: "图形组态",
      desc: "与现场组态编辑器一致：画面元件绑定 IoT 点位，可嵌入运维大屏。",
      html: `<div class="sc-card"><p>演示环境未加载组态编辑器；真实项目在此打开画面列表与编辑画布。</p></div>`
    },
    store: {
      title: "应用市场",
      desc: "上架园区应用、报表模板与智能体技能包。",
      html: `<div class="sc-card"><p>可浏览已安装应用与版本更新；智能体扩展包可随应用一并分发。</p></div>`
    },
    docs: {
      title: "平台文档",
      desc: "平台概述、设备接入、低代码编排、数据可视化、IoT 平台 与附录等，详见开发者中心。",
      html: `
        <div class="sc-card">
          <h3>文档入口</h3>
          <p>本页面为离线合成演示，文档入口仅用于展示导航结构。</p>
          <p>本演示导航与「设备管理 / 系统运维 / 应用商店 / 平台文档」同级模块对齐；接入数据可替换为项目实际 IoT 与业务库。</p>
        </div>`
    }
  };
  const b = blocks[kind] || {
    title: "提示",
    desc: "",
    html: "<div class=\"sc-card\"><p>暂无内容</p></div>"
  };
  dom.genericTitle.textContent = b.title;
  dom.genericDesc.textContent = b.desc;
  dom.genericBody.innerHTML = b.html;
}

function renderSnapshotPanel() {
  const demo = currentDemo();
  if (dom.snapKpiLabel1) dom.snapKpiLabel1.textContent = demo.kpiLabels[0];
  if (dom.snapKpiLabel2) dom.snapKpiLabel2.textContent = demo.kpiLabels[1];
  if (dom.snapKpiLabel3) dom.snapKpiLabel3.textContent = demo.kpiLabels[2];
  if (dom.snapTh1) dom.snapTh1.textContent = demo.tableHeaders[0];
  if (dom.snapTh2) dom.snapTh2.textContent = demo.tableHeaders[1];
  if (dom.snapTh3) dom.snapTh3.textContent = demo.tableHeaders[2];
  if (dom.snapTh4) dom.snapTh4.textContent = demo.tableHeaders[3];
  if (dom.snapTh5) dom.snapTh5.textContent = demo.tableHeaders[4];
  if (dom.snapKpiTime) dom.snapKpiTime.textContent = dom.kpiTime.textContent;
  if (dom.snapKpiCount) dom.snapKpiCount.textContent = dom.kpiCount.textContent;
  if (dom.snapKpiPush) dom.snapKpiPush.textContent = dom.kpiPush.textContent;
  if (dom.snapAuditText) dom.snapAuditText.textContent = dom.auditText.textContent;

  if (!dom.snapTableBody) return;
  dom.snapTableBody.innerHTML = "";
  const records = filteredRecords();
  if (!records.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5">当前筛选条件下暂无数据。</td>`;
    dom.snapTableBody.appendChild(tr);
    return;
  }
  records.forEach((record) => {
    const tr = document.createElement("tr");
    if (record.deviationRatio > DEMO_CONFIG.thresholdRatio) tr.classList.add("alert-row");
    tr.innerHTML = `
      <td>${record.unitName}</td>
      <td>${record.powerKwh.toLocaleString()}</td>
      <td>${percentText(record.deviationRatio)}</td>
      <td>${record.pue.toFixed(2)}</td>
      <td><span class="badge ${riskBadgeClass(record.riskLevel)}">${record.riskStatusText}</span></td>
    `;
    dom.snapTableBody.appendChild(tr);
  });
}

function renderRecentMenus() {
  if (!dom.recentList) return;
  dom.recentList.innerHTML = "";
  if (!pageState.recentMenus.length) {
    const empty = document.createElement("span");
    empty.className = "recent-empty";
    empty.textContent = "暂无";
    dom.recentList.appendChild(empty);
    return;
  }
  pageState.recentMenus.forEach((name) => {
    const tag = document.createElement("button");
    tag.type = "button";
    tag.className = "recent-item";
    tag.textContent = name;
    tag.addEventListener("click", () => {
      if (pageState.lockMode || pageState.running) return;
      runNavAction(name, { from: "recent-menu" });
    });
    dom.recentList.appendChild(tag);
  });
}

function updateRecentMenus(name) {
  pageState.recentMenus = [name, ...pageState.recentMenus.filter((item) => item !== name)].slice(0, 4);
  saveRecentMenus();
  renderRecentMenus();
}

/** 兼容旧「首页」等文案与最近访问标签 → 菜单 key */
const MENU_LABEL_TO_KEY = {
  首页: "device-list",
  设备列表: "device-list",
  实时快照: "snapshot",
  业务配置: "biz-config",
  数据看板: "dashboard",
  工单中心: "workorder",
  策略中心: "policy",
  智能体管理: "agent-admin",
  系统管理: "system"
};

function runNavAction(name, options = {}) {
  const { skipRecentUpdate = false } = options;
  const key = MENU_LABEL_TO_KEY[name.trim()] || name.trim();
  if (!MENU_ROUTES[key]) return;
  activateMenu(key, { fromRecent: true, skipToast: true });
  if (!skipRecentUpdate) updateRecentMenus(name.trim());
  appendMessage(`已从最近访问回到「${name}」。`, "ai");
}

function switchModule(moduleKey, options = {}) {
  const { autorun = false, from = "unknown" } = options;
  pageState.activeModuleKey = moduleKey;
  renderModuleHero();
  resetDemo();
  if (from === "side-nav") {
    appendMessage(`已从左侧导航进入「${dom.moduleTitle.textContent}」。`, "ai");
  }
  if (autorun) {
    setTimeout(() => runDemo(), 220);
  }
}

function renderModuleHero() {
  const module = MODULES.find((item) => item.key === pageState.activeModuleKey) || MODULES[0];
  dom.moduleTitle.textContent = module.label;
  dom.moduleDesc.textContent = module.description;
  const demo = currentDemo();
  dom.commandInput.value = demo.command;
  dom.kpiLabel1.textContent = demo.kpiLabels[0];
  dom.kpiLabel2.textContent = demo.kpiLabels[1];
  dom.kpiLabel3.textContent = demo.kpiLabels[2];
  dom.th1.textContent = demo.tableHeaders[0];
  dom.th2.textContent = demo.tableHeaders[1];
  dom.th3.textContent = demo.tableHeaders[2];
  dom.th4.textContent = demo.tableHeaders[3];
  dom.th5.textContent = demo.tableHeaders[4];
  renderReportSummary(false);
}

function renderSteps(activeIndex = -1, doneIndex = -1) {
  dom.stepTrack.innerHTML = "";
  EXECUTION_STEPS.forEach((step, index) => {
    const pill = document.createElement("span");
    pill.className = "step-pill";
    if (index <= doneIndex) pill.classList.add("done");
    else if (index === activeIndex) pill.classList.add("active");
    pill.textContent = `${index + 1}. ${step.label}`;
    dom.stepTrack.appendChild(pill);
  });
}

function renderTable() {
  dom.alertTableBody.innerHTML = "";
  const records = filteredRecords();
  if (!records.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5">当前筛选条件下暂无数据，请切换业态过滤器。</td>`;
    dom.alertTableBody.appendChild(tr);
    if (pageState.activeMenuKey === "snapshot") renderSnapshotPanel();
    return;
  }
  records.forEach((record) => {
    const tr = document.createElement("tr");
    if (record.deviationRatio > DEMO_CONFIG.thresholdRatio) tr.classList.add("alert-row");
    tr.innerHTML = `
      <td>${record.unitName}</td>
      <td>${record.powerKwh.toLocaleString()}</td>
      <td>${percentText(record.deviationRatio)}</td>
      <td>${record.pue.toFixed(2)}</td>
      <td><span class="badge ${riskBadgeClass(record.riskLevel)}">${record.riskStatusText}</span></td>
    `;
    tr.addEventListener("click", () => showDrilldown(record));
    dom.alertTableBody.appendChild(tr);
  });
  if (pageState.activeMenuKey === "snapshot") renderSnapshotPanel();
}

function showDrilldown(record) {
  dom.drMaintain.textContent = record.maintenanceRecords;
  dom.drRoot.textContent = record.rootCauseChain;
  dom.drTrend.textContent = record.trendSummary;
  appendMessage(`已下钻 ${record.unitName}：维保记录、根因链路、趋势分析已加载。`, "ai");
  recordAudit("drilldown", `下钻 ${record.unitName}：${record.rootCauseChain}`, { module: pageState.activeModuleKey || "" });
}

function setKpi(time, count, push, auditId) {
  dom.kpiTime.textContent = time;
  dom.kpiCount.textContent = count;
  dom.kpiPush.textContent = push;
  dom.auditText.textContent = `审计编号：${auditId || "--"}`;
  if (pageState.activeMenuKey === "snapshot") renderSnapshotPanel();
}

function setRunning(running) {
  pageState.running = running;
  dom.runButton.disabled = running;
  dom.commandInput.disabled = running || pageState.lockMode;
}

function renderReportSummary(generated = false) {
  if (!dom.reportMeta || !dom.reportPoints) return;
  pageState.reportGenerated = generated;
  const demo = currentDemo();
  const report = demo.report || {};
  if (!generated) {
    dom.reportMeta.textContent = "尚未生成报告";
    dom.reportPoints.innerHTML = "<li>请先点击“发送”生成报告。</li>";
    if (dom.viewReportBtn) dom.viewReportBtn.disabled = true;
    if (dom.exportReportBtn) dom.exportReportBtn.disabled = true;
    if (dom.exportFromModalBtn) dom.exportFromModalBtn.disabled = true;
    return;
  }
  dom.reportMeta.textContent = `${report.title || "运营报告"} ｜ 审计编号：${demo.resultKpis?.auditId || "--"}`;
  dom.reportPoints.innerHTML = "";
  (report.findings || []).slice(0, 3).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    dom.reportPoints.appendChild(li);
  });
  if (!dom.reportPoints.children.length) {
    const li = document.createElement("li");
    li.textContent = "暂无关键发现。";
    dom.reportPoints.appendChild(li);
  }
  if (dom.viewReportBtn) dom.viewReportBtn.disabled = false;
  if (dom.exportReportBtn) dom.exportReportBtn.disabled = false;
  if (dom.exportFromModalBtn) dom.exportFromModalBtn.disabled = false;
}

function openReportModal() {
  if (!dom.reportModal) return;
  if (!pageState.reportGenerated) return;
  const demo = currentDemo();
  const report = demo.report || {};
  dom.reportDialogTitle.textContent = report.title || "报告详情";
  dom.reportOverviewText.textContent = report.overview || "--";
  dom.reportSourceText.textContent = report.source || "--";

  dom.reportFindingsList.innerHTML = "";
  (report.findings || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    dom.reportFindingsList.appendChild(li);
  });
  if (!dom.reportFindingsList.children.length) {
    const li = document.createElement("li");
    li.textContent = "暂无关键发现。";
    dom.reportFindingsList.appendChild(li);
  }

  dom.reportActionsList.innerHTML = "";
  (report.actions || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    dom.reportActionsList.appendChild(li);
  });
  if (!dom.reportActionsList.children.length) {
    const li = document.createElement("li");
    li.textContent = "暂无建议动作。";
    dom.reportActionsList.appendChild(li);
  }

  dom.reportModal.hidden = false;
}

function closeReportModal() {
  if (!dom.reportModal) return;
  dom.reportModal.hidden = true;
}

function renderPdfPreview() {
  if (!dom.pdfPaper) return;
  const demo = currentDemo();
  const report = demo.report || {};
  const nowText = formatBeijingDateTime();
  const dateText = formatBeijingDate();
  const logoSrc = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(COMPANY_LOGO_SVG)}`;
  dom.pdfPaper.innerHTML = `
    <section class="pdf-page pdf-cover-page">
      <div class="pdf-watermark">演示版</div>
      <div class="pdf-cover-accent"></div>
      <div class="pdf-project-strip">
        <span>项目名称</span>
        <strong>星海智慧园区 AIoT 运营中心展示方案</strong>
      </div>
      <div class="pdf-cover-top">
        <img class="pdf-logo pdf-logo-cover" src="${logoSrc}" alt="星海园区 Logo" />
        <div>
          <div class="pdf-cover-brand">星海园区</div>
          <div class="pdf-cover-brand-sub">AIOT Smart Campus Solution</div>
        </div>
      </div>
      <div class="pdf-cover-main">
        <div class="pdf-title-kicker">智慧园区 AIOT 解决方案</div>
        <h1 class="pdf-cover-title">${report.title || "智慧园区运营报告"}</h1>
        <p class="pdf-cover-subtitle">面向星海园区运营方的展示型 Web 汇报材料与报告预览。</p>
        <div class="pdf-cover-meta">
          <div><span>客户名称</span><strong>星海园区运营方</strong></div>
          <div><span>汇报对象</span><strong>园区运营管理团队</strong></div>
          <div><span>汇报日期</span><strong>${dateText}</strong></div>
          <div><span>当前模块</span><strong>${dom.moduleTitle.textContent}</strong></div>
        </div>
      </div>
      <div class="pdf-cover-footer">
        <span>园区方案演示中心 | 星海园区运营方项目汇报稿</span>
        <span class="pdf-page-no">01</span>
      </div>
      <div class="pdf-cover-copyright">Copyright © 2026 星海园区. All Rights Reserved.</div>
    </section>
    <section class="pdf-page pdf-content-page">
      <div class="pdf-watermark">演示版</div>
      <div class="pdf-print-header">
        <span>客户：星海园区运营方</span>
        <span>文档编号：${demo.resultKpis?.auditId || "--"}</span>
        <span>第 02 页</span>
      </div>
      <div class="pdf-header">
        <div class="pdf-brand">
          <img class="pdf-logo" src="${logoSrc}" alt="星海园区 Logo" />
          <div>
            <div class="pdf-brand-name">星海园区</div>
            <div class="pdf-brand-sub">智慧园区 AIOT 解决方案汇报稿</div>
          </div>
        </div>
        <div class="pdf-header-meta">
          <div>文档编号：${demo.resultKpis?.auditId || "--"}</div>
          <div>生成时间：${nowText}</div>
          <div>客户名称：星海园区运营方</div>
        </div>
      </div>
      <div class="pdf-title-block">
        <div class="pdf-title-kicker">正式汇报材料 / Report Preview</div>
        <h2>${report.title || "智慧园区运营报告"}</h2>
        <p>适用模块：${dom.moduleTitle.textContent}。本页用于现场汇报、录屏演示与方案输出预览。</p>
      </div>
      <div class="pdf-kpi-row">
        <div class="pdf-kpi-card">
          <span>${dom.kpiLabel1.textContent}</span>
          <strong>${dom.kpiTime.textContent}</strong>
        </div>
        <div class="pdf-kpi-card">
          <span>${dom.kpiLabel2.textContent}</span>
          <strong>${dom.kpiCount.textContent}</strong>
        </div>
        <div class="pdf-kpi-card">
          <span>${dom.kpiLabel3.textContent}</span>
          <strong>${dom.kpiPush.textContent}</strong>
        </div>
      </div>
      <div class="pdf-section">
        <h3>执行概览</h3>
        <p>${report.overview || "--"}</p>
      </div>
      <div class="pdf-section">
        <h3>关键发现</h3>
        <ul>${(report.findings || []).map((item) => `<li>${item}</li>`).join("") || "<li>暂无关键发现。</li>"}</ul>
      </div>
      <div class="pdf-section">
        <h3>建议动作</h3>
        <ul>${(report.actions || []).map((item) => `<li>${item}</li>`).join("") || "<li>暂无建议动作。</li>"}</ul>
      </div>
      <div class="pdf-section pdf-source-box">
        <h3>数据溯源与说明</h3>
        <p>${report.source || "--"}</p>
        <p>说明：本页为演示预览稿，可通过浏览器打印能力导出为 PDF 用于方案展示。</p>
      </div>
      <div class="pdf-footer">
        <div>签发人：园区方案演示中心</div>
        <div>签发时间：${nowText}</div>
        <div>汇报对象：园区运营管理团队</div>
        <div>页脚备注：仅用于解决方案展示，不代表生产经营实时数据。</div>
      </div>
      <div class="pdf-page-bottom">
        <span>星海园区运营方 / 智慧园区 AIOT Web 端展示版 / 汇报日期 ${dateText}</span>
        <span class="pdf-page-no">02</span>
      </div>
    </section>
  `;
}

function openPdfModal() {
  if (!dom.pdfModal) return;
  if (!pageState.reportGenerated) return;
  closeReportModal();
  renderPdfPreview();
  dom.pdfModal.hidden = false;
  recordAudit("export_preview", `生成报告导出预览：${currentDemo().report?.title || ""}`, { module: pageState.activeModuleKey || "" });
}

function closePdfModal() {
  if (!dom.pdfModal) return;
  dom.pdfModal.hidden = true;
}

function updateBeijingTime() {
  if (!dom.bjTimeChip) return;
  const nowText = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(new Date());
  dom.bjTimeChip.textContent = `北京时间：${nowText}`;
}

async function runDemo() {
  if (pageState.running) return;
  const command = dom.commandInput.value.trim();
  if (!command) return;

  setRunning(true);
  appendMessage(command, "user");
  dom.runStatus.textContent = "状态：执行中";
  setKpi("--", "--", "推送中", "--");

  const demo = currentDemo();
  for (let i = 0; i < demo.executionScript.length; i += 1) {
    renderSteps(i, i - 1);
    appendMessage(demo.executionScript[i], "ai");
    await sleep(700);
  }

  renderSteps(-1, EXECUTION_STEPS.length - 1);
  setKpi(demo.resultKpis.v1, demo.resultKpis.v2, demo.resultKpis.v3, demo.resultKpis.auditId);
  dom.runStatus.textContent = "状态：完成";
  renderReportSummary(true);
  recordAudit("run_demo", `${command} => ${demo.report?.title || ""}`, { module: pageState.activeModuleKey || "", audit_id: demo.resultKpis?.auditId || "" });

  const firstDanger = filteredRecords().find((item) => item.riskLevel === "danger");
  if (firstDanger) showDrilldown(firstDanger);
  setRunning(false);
}

function resetDemo() {
  const demo = currentDemo();
  renderTable();
  dom.messages.innerHTML = "";
  appendMessage(demo.welcomeMessage || DEMO_CONFIG.welcomeMessage, "ai");
  dom.runStatus.textContent = "状态：待命";
  setKpi("--", "--", "--", "--");
  dom.drMaintain.textContent = "请选择异常单位查看详情";
  dom.drRoot.textContent = "--";
  dom.drTrend.textContent = "--";
  renderReportSummary(false);
  closeReportModal();
  closePdfModal();
  renderSteps();
  setRunning(false);
  pageState.presenterIndex = 0;
  if (pageState.lockMode) {
    dom.presenterText.textContent = PRESENTER_SCRIPT[0];
  }
}

function nextPresenterLine() {
  pageState.presenterIndex = (pageState.presenterIndex + 1) % PRESENTER_SCRIPT.length;
  dom.presenterText.textContent = PRESENTER_SCRIPT[pageState.presenterIndex];
}

function setupLockMode() {
  const params = new URLSearchParams(window.location.search);
  pageState.lockMode = params.get("mode") === "lock";
  if (!pageState.lockMode) return;

  document.body.classList.add("is-lock-mode");
  dom.presenterBar.hidden = false;
  dom.presenterText.textContent = PRESENTER_SCRIPT[0];
  dom.presenterNextBtn.addEventListener("click", nextPresenterLine);
  dom.commandInput.readOnly = true;
  dom.resetButton.style.display = "none";
  setTimeout(() => {
    runDemo();
  }, 500);
}

function triggerAutoDrilldown() {
  const firstDanger = filteredRecords().find((item) => item.riskLevel === "danger");
  if (firstDanger) showDrilldown(firstDanger);
}

function setupSpaceFilter() {
  if (!dom.spaceFilter) return;
  const chips = dom.spaceFilter.querySelectorAll(".space-chip");
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (pageState.lockMode || pageState.running) return;
      chips.forEach((node) => node.classList.remove("is-active"));
      chip.classList.add("is-active");
      pageState.spaceFilter = chip.dataset.space || "all";
      renderTable();
      dom.drMaintain.textContent = "请选择异常单位查看详情";
      dom.drRoot.textContent = "--";
      dom.drTrend.textContent = "--";
      appendMessage(`已切换业态过滤：${chip.textContent}。`, "ai");
    });
  });
}

function setupSideNavigation() {
  if (dom.menuSearch) {
    dom.menuSearch.addEventListener("input", () => {
      renderSidebar();
    });
  }
  if (dom.sidebarCollapseBtn) {
    dom.sidebarCollapseBtn.addEventListener("click", () => {
      document.querySelector(".app-shell")?.classList.toggle("sidebar-collapsed");
    });
  }
}

function setupDirectorMode() {
  const enabled = isDirectorModeEnabled();
  if (!enabled) return;

  dom.directorPanel.hidden = false;
}

function setupDirectorShortcut() {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (event.ctrlKey && event.shiftKey && key === "d") {
      event.preventDefault();
      if (isDirectorModeEnabled()) {
        dom.directorPanel.hidden = !dom.directorPanel.hidden;
        return;
      }
      const input = window.prompt("请输入导演视图密码");
      if (input === DIRECTOR_MODE_PASSWORD) {
        window.sessionStorage.setItem(DIRECTOR_MODE_SESSION_KEY, "1");
        dom.directorPanel.hidden = false;
        appendMessage("导演视图已解锁，可使用 N / R / D / H 快捷键。", "ai");
      } else if (input !== null) {
        window.alert("密码错误");
      }
      return;
    }
    if (!isDirectorModeEnabled()) return;
    if (key === "n") {
      event.preventDefault();
      nextPresenterLine();
    } else if (key === "r") {
      event.preventDefault();
      resetDemo();
      setTimeout(() => runDemo(), 200);
    } else if (key === "d") {
      event.preventDefault();
      triggerAutoDrilldown();
    } else if (key === "h") {
      event.preventDefault();
      dom.directorPanel.hidden = !dom.directorPanel.hidden;
    }
  });
}

function init() {
  closeReportModal();
  closePdfModal();
  pageState.recentMenus = loadRecentMenus();
  setupLockMode();
  setupDirectorMode();
  setupDirectorShortcut();
  updateBeijingTime();
  setInterval(updateBeijingTime, 1000);
  renderPrimaryNav();
  renderSidebar();
  activateMenu("device-list", { skipToast: true, fromTop: true, skipRecent: true });
  resetDemo();
  renderRecentMenus();
  setupSideNavigation();
  setupSpaceFilter();
  dom.runButton.addEventListener("click", runDemo);
  dom.resetButton.addEventListener("click", resetDemo);
  if (dom.viewReportBtn) {
    dom.viewReportBtn.addEventListener("click", () => {
      if (dom.viewReportBtn.disabled) return;
      openReportModal();
    });
  }
  if (dom.closeReportBtn) {
    dom.closeReportBtn.addEventListener("click", closeReportModal);
  }
  if (dom.reportModal) {
    dom.reportModal.addEventListener("click", (event) => {
      if (event.target === dom.reportModal) closeReportModal();
    });
  }
  const reportDialog = document.querySelector(".report-dialog");
  if (reportDialog) {
    reportDialog.addEventListener("click", (event) => event.stopPropagation());
  }
  if (dom.exportReportBtn) {
    dom.exportReportBtn.addEventListener("click", () => {
      if (dom.exportReportBtn.disabled) return;
      openPdfModal();
    });
  }
  if (dom.exportFromModalBtn) {
    dom.exportFromModalBtn.addEventListener("click", () => {
      if (dom.exportFromModalBtn.disabled) return;
      openPdfModal();
    });
  }
  if (dom.closePdfBtn) {
    dom.closePdfBtn.addEventListener("click", closePdfModal);
  }
  if (dom.pdfModal) {
    dom.pdfModal.addEventListener("click", (event) => {
      if (event.target === dom.pdfModal) closePdfModal();
    });
  }
  const pdfDialog = document.querySelector(".pdf-dialog");
  if (pdfDialog) {
    pdfDialog.addEventListener("click", (event) => event.stopPropagation());
  }
  if (dom.printPdfBtn) {
    dom.printPdfBtn.addEventListener("click", () => window.print());
  }
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (dom.pdfModal && !dom.pdfModal.hidden) {
      closePdfModal();
      return;
    }
    if (dom.reportModal && !dom.reportModal.hidden) {
      closeReportModal();
    }
  });
}

init();
