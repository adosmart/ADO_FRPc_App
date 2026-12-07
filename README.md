# ADO Smart Apps

ADO Smart Connect 0.2.0：为官方 FRPC 提供 Home Assistant 内嵌网页界面。
支持 ARM64（HA Green）和 AMD64、多 HTTP 服务、多本地端口及独立域名。

- 添加、修改、删除、启停服务。
- 三种界面语言：简体中文、繁體中文、English。
- 强制 TLS，并校验 FRPS 的 CA 与服务器名称。
- 连接状态、服务注册状态、最近日志；异常进程自动重启。
- 配置保存在应用私有数据，更新保留，HA 备份包含配置。
- 当前内核：官方 FRPC 0.72.0；镜像构建验证固定 SHA-256。
- 应用版本与内核后续都可以更新，无启动时自动下载 latest 的行为。

**开始安装：[逐步上传 GitHub 与 HA 安装](START-HERE.md)**

这是用于办公室试装的预览版。已通过本地配置/API 测试、真实 FRPC/FRPS 测试和桌面/手机网页测试。
还没有在你的 HA OS、HA Green 或 Lucky 上实机验收。仓库 Actions 会运行 Linux 测试和双架构镜像构建，
请等全部通过后再安装。

本仓库不使用预构建 GHCR 镜像；Supervisor 安装时在设备上构建。
第一版仅支持本地 HTTP 上游，暂不支持本地 HTTPS、TCP/UDP、VPN。
[完整说明](ado_smart_connect/DOCS.md) · [版本记录](ado_smart_connect/CHANGELOG.md)

源码不包含现场 Token 或私钥。认证参数只在安装后的网页填写。
客户编号不是权限隔离，正式多客户部署必须配合服务端身份和域名授权。
