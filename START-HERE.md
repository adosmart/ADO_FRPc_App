# 从上传 GitHub 到 HA 安装：一步一步做

## 1. 解压上传包

将 ado-ha-apps-0.2.0.zip 解压。打开其中的 ado-ha-apps 文件夹。

这个文件夹里面应该有：

```
.github/
  workflows/build.yaml
.gitignore
README.md
START-HERE.md
repository.yaml
ado_smart_connect/
  config.yaml
  Dockerfile
  frp-checksums.txt
  run.py
  connect_config.py
  server.py
  web/
    index.html
    app.js
    style.css
  translations/
  README.md
  DOCS.md
  CHANGELOG.md
tests/
```

上传的是这个文件夹里面的内容，不是 ZIP 压缩包。
不要把整个 ado-ha-apps 外层文件夹再套到仓库根目录。

## 2. 创建公司 GitHub 仓库

1. 用有权限的公司账号登录 https://github.com 。
2. 打开 https://github.com/new 。
3. Owner 选择公司组织；如果公司使用普通账号，就选该账号。
4. Repository name 填 ado-ha-apps 。
5. Description 可填 Home Assistant apps by ADO Smart 。
6. 本教程选择 Public，方便 HA 直接读取。仓库里只有程序源码，没有客户 Token。
   若公司必须使用私有仓库，需要另行配置访问方式；不要把带 Token 的仓库链接发给客户。
7. 不勾选初始化 README、.gitignore 或 License，文件包已经提供前两项。
8. 点击 Create repository。

## 3. 上传源码

1. 空仓库页面点击 uploading an existing file（上传已有文件）。
   如果已经有文件，则点击 Add file → Upload files。
2. 在电脑上打开解压后的 ado-ha-apps 文件夹。
3. 选中里面的全部文件和子文件夹，拖入 GitHub 上传区域。
   .github 文件夹也要上传，它负责自动测试和构建。
4. 等待上传完成。
5. Commit message 填 Initial ADO Smart Connect 0.2.0 。
6. 对于新空仓库，选择提交到默认分支，点击 Commit changes。
   如果公司分支保护要求 Pull Request，按公司流程提交并合并。
7. 回到仓库主页，确认能直接看到 repository.yaml 和 ado_smart_connect 文件夹。
8. 进入 ado_smart_connect，确认能看到 config.yaml、Dockerfile、server.py 和 web 文件夹。

正确结构是仓库根目录直接有 repository.yaml。
不要上传客户 Token、密码、服务器私钥或 HA 备份。

## 4. 等 GitHub 构建通过

1. 点击仓库顶部 Actions。
2. 如果出现启用 Actions 的提示，启用本仓库工作流；公司组织禁用 Actions 时需由管理员处理。
3. 打开 Test and build 运行记录。
4. 等 test 和两个 build 任务全部显示绿色。
   它会测试真实 FRPC/FRPS 连接，并分别构建 linux/amd64 与 linux/arm64。
5. 若没有运行记录，确认 .github/workflows/build.yaml 已上传。
   也可打开 Test and build → Run workflow 手动运行。
6. 若显示红色，打开失败的步骤查看日志，先修复后安装。

Actions 只验证，不把镜像发布到 GHCR；首次 HA 安装会在设备上构建镜像。

## 5. 将仓库添加到 HA

前提：HA OS 或带 Supervisor 与应用商店的安装方式。HA Container 没有这个应用安装入口。

1. 使用管理员账号打开办公室的 Home Assistant。
2. 进入 设置 → 应用 → 安装应用 / 应用商店。
   较旧版本可能叫 设置 → 加载项 → 加载项商店。
3. 点击右上角 ⋮ → 仓库 / Repositories。
4. 填写你的真实仓库地址，例如：
   https://github.com/你的公司账号或组织/ado-ha-apps
5. 点击 添加，再关闭仓库窗口。
6. 若未出现应用，点击右上角检查更新，再刷新页面；必要时在个人资料中启用高级模式以显示实验性应用。
7. 搜索 ADO Smart Connect，点击进入。
8. 点击 安装，等待安装完成。设备需要能够访问 Docker Hub 和 GitHub。

## 6. 启动并打开管理界面

1. 打开 开机启动。
2. 打开 看门狗。
3. 可以打开 在侧边栏显示。
4. 保持保护模式开启，无需关闭。
5. 点击 启动。
6. 点击 打开 Web 界面。
7. 即使还没有填写服务器参数，网页也能打开，显示等待首次配置。
8. 配置在此网页中管理，HA 原生的“配置”页为空是正常的。

管理网页使用 HA Ingress，不需要开放新的公网管理端口，也不需要额外登录。
看门狗检测应用管理进程是否活着；它不会把断网当成进程死亡反复重启应用。

## 7. 先配置一条 HA 规则

服务器连接：

| 字段 | 填写内容 |
| --- | --- |
| FRPS 地址 | 香港服务器 IP 或连接域名，不带 https:// |
| 服务器端口 | 当前配置是 7000 |
| 客户编号 | 例如 karr |
| Token | 你的 FRPS 认证 Token |
| TLS 服务器名称 | FRPS 证书中匹配的 DNS 名称 |
| CA 证书 | 导入或粘贴签发 FRPS 证书的可信 CA 公共证书 |

CA 证书也可以放在 HA 的 /ssl/frps-ca.crt，并改用该路径。
导入内容必须是 PEM 文本格式，不是 PFX 或 DER；不需要服务器私钥。

你的日志只确认 FRPS 强制 TLS，没有说明使用了哪张证书。
因此不能随便拿 Lucky 网站证书代替 FRPS 的 CA，或用一张新生成的证书来凑数。
如果不清楚，先完成安装并打开网页，再核对 Lucky 的 FRPS TLS 证书设置。

默认 HA 规则：

| 字段 | 填写内容 |
| --- | --- |
| 服务名称 | ha |
| 本地地址 | homeassistant |
| 本地 HTTP 端口 | 8123 |
| 完整公网域名 | karr.hms.adosmart.online |
| 访问认证 | 服务自身已有登录认证 |
| 启用服务 | 打开 |

这里假设 HA 使用默认 HTTP 8123；如果 HA Core 自身启用了 HTTPS，本版不能直接转发该 HTTPS 上游。

填写完成后点击 保存并重新连接。
Token 和服务访问密码保存后不回显，留空再次保存表示保留原值。
要更换密码就填写新的值；若要停止使用额外密码，请在确认上游已启用登录后改变认证方式。

## 8. 配置 Lucky、DNS，再测试公网

1. 将 karr.hms.adosmart.online 的 DNS 指向香港 VPS。
   已有合适的 *.hms.adosmart.online 泛解析时，可沿用。
2. Lucky 的 Web HTTPS 规则使用该域名和现有匹配的泛域名证书。
3. 上游填写 http://127.0.0.1:7080 。
   这要求 Lucky Web 与 FRPS 在同一网络命名空间，否则应改成实际可达地址。
4. 保留原始 Host，并支持 WebSocket。
5. VPS 防火墙允许客户端访问 TCP 7000；浏览器走 TCP 443。
   7080 只供服务器内部使用，不需要为了这个方案开放公网。
6. 应用“服务状态”看到 ha 为 running，表示代理已在 FRPS 注册。
7. 用手机关闭 Wi-Fi，打开 https://karr.hms.adosmart.online 。
8. 检查 HA 登录、页面加载和实时更新都正常。

如果 HA 报反向代理错误，检查 HA 日志，按实际看到的直接代理来源设置 use_x_forwarded_for / trusted_proxies。
不要直接填整个网络或盲目把公网 VPS IP 当成 HA 所见的直接代理地址。

## 9. 增加更多端口

1. 回到 ADO Smart Connect → 添加服务。
2. 填写服务名称、本地地址、本地 HTTP 端口和完整公网域名。
3. 例如 z2m → 实际可达的应用主机名或局域网 IP → 8099 → karr-z2m.hms.adosmart.online。
4. 默认新增规则关闭，填好后再启用。
5. 没有独立登录认证的服务，使用“增加 HTTP 用户名 / 密码”。
6. 点击 保存并重新连接。
7. 在 Lucky 中为新域名添加匹配的 HTTPS 规则，仍指向 7080 并保留 Host。
8. 用手机测试新域名，确认认证后才能进入。

端口仅为例子。其他 HA 应用的内部 HTTP 端口不一定等于其主机映射端口。
Ingress 专用应用通常不能只靠一个端口直接访问，也不能把 HA Ingress 当成公开免认证接口。
本版本最多 50 条规则；只支持 HTTP 上游。Scrypted 的本地 HTTPS 10443、MQTT、SSH、RTSP 暂不直接支持。

## 10. 以后怎样更新

更新界面：
1. 修改相应源码。
2. 将 ado_smart_connect/config.yaml 的 version 增加，例如 0.2.1。
3. 同步 connect_config.py 的 VERSION、Dockerfile 的 io.hass.version 和 CHANGELOG.md。
4. 上传/提交到同一个仓库，等待 Actions 全部绿色。
5. 客户在 HA 应用商店检查更新，打开应用并点击 更新。

更新官方 FRPC：
1. 选定要升级到的官方版本。
2. 修改 Dockerfile 的 FRP_VERSION。
3. 从官方发布页取得两个架构的 SHA-256，更新 frp-checksums.txt。
4. 同步 .github/workflows/build.yaml 的下载版本、文件名与测试校验值。
5. 增加应用版本，运行测试和办公室现场验收，再让客户更新。

配置在 /data/connect.json，应用正常更新会保留，无需客户重新输入。
不要卸载再安装来代替更新；卸载可能删除配置。
升级前创建包含本应用的 HA 备份，失败时使用备份恢复。
仅修改 FRP_VERSION 而不更新校验值会故意导致构建失败，避免装错二进制。

## 11. 现场商用前

办公室先验证 HA OS / HA Green 安装、自启动、看门狗、断网恢复、HA WebSocket、更新和备份恢复。
原生共享 Token + 客户编号并不隔离客户。正式多客户使用必须由服务器限制每个身份可注册的域名。
UI 不能替代服务端授权。

参考：
- GitHub 创建仓库：https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository
- GitHub 上传文件：https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- HA 仓库机制：https://contributors.home-assistant.io/apps/guides/repository/
- HA Ingress：https://contributors.home-assistant.io/apps/guides/ingress/
