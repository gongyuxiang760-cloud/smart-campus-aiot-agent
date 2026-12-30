# 设计基线｜智慧园区 AIoT 能碳与运维智能体 V1.0

## 架构
- 前端：`web/index.html` + `web/app.css` + `web/data.js` + `web/app.js`，原生 HTML/CSS/JS，零构建、零 CDN。
- 数据：全部为合成园区数据（星海园区：写字楼 / 商业裙楼 / 人才公寓），阈值与根因链路为演示口径。
- 服务：`server.py` 标准库 HTTP 服务，托管静态资源并提供 `/api/health`、`/api/audit`（运行/下钻/导出事件落 SQLite，供展示与审计）。
- 评测：`eval/golden_cases.json` + `eval/run_eval.py` 检查数据完整性、阈值高亮、下钻字段、六模块齐全与脱敏扫描。

## 设计决策
- DD-1：前端可双击离线运行；接入演示服务时额外持久化审计流水，不改变演示主链路。
- DD-2：所有客户/供应商标识替换为合成品牌「星海园区」，原厂商 Logo 替换为自绘几何标识。
- DD-3：导出为浏览器打印/另存 PDF，不依赖外部库。
