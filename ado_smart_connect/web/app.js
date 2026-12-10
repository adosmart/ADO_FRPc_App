'use strict';
const $ = (id) => document.getElementById(id);
const text = {
zh: {subtitle:'一个连接，管理多个现场服务',title:'连接你的客户现场',intro:'官方 FRPC 内核 · 多端口 · 独立域名 · 通过 HA 安全管理',refresh:'刷新状态',serverTitle:'服务器连接',serverNote:'填写香港 FRPS 的连接信息。7000 是客户端连接端口。',server:'FRPS 服务器地址',serverHint:'只填 IP 或域名，不带 https://',port:'服务器端口',customer:'客户编号',token:'认证 Token',tlsTitle:'TLS 身份验证（首次连接必须配置）',tlsNote:'需要 FRPS 服务器证书对应的可信 CA 和名称。Lucky 网站的 HTTPS 证书不一定就是 FRPS 证书。',tlsName:'证书服务器名称',caPath:'CA 文件路径（使用粘贴证书时可忽略）',caPem:'粘贴可信 CA 公共证书（PEM 格式）',importCa:'或导入 .crt / .pem 证书文件',caHint:'只需要公共证书，不要上传私钥。粘贴内容优先于文件路径，保存在应用私有数据中。',services:'服务转发列表',servicesNote:'每条规则对应一个本地 HTTP 服务和一个公网 HTTPS 域名。',add:'＋ 添加服务',httpOnly:'本版本转发 HTTP 上游。本地 HTTPS、MQTT、SSH、RTSP 需要其他代理方案。',saved:'配置已同步',unsaved:'有未保存的修改',save:'保存并重新连接',saving:'正在保存…',statusTitle:'服务状态',statusNote:'注册成功不代表本地服务或公网证书正常，仍需打开域名测试。',logs:'最近运行日志',footer:'配置随 HA 备份保存。应用与 FRPC 内核通过应用商店版本更新。',tenant:'客户编号只是名称。多客户域名授权必须在 FRPS 服务端配置。',enabled:'启用服务',remove:'删除',name:'服务名称',localHost:'本地 IP / 主机名',localPort:'本地 HTTP 端口',domain:'完整公网域名',auth:'访问认证',basic:'增加 HTTP 用户名 / 密码',serviceLogin:'服务自身已有登录认证',user:'访问用户名',password:'访问密码',authNote:'只有确认服务自身已启用登录认证时，才选择“服务自身已有登录认证”。',keep:'已保存，留空保留原值',firstSecret:'首次配置请填写',confirmDelete:'删除这条服务规则？保存后才会生效。',notConfigured:'等待首次配置',running:'进程运行中，等待服务注册',online:'服务已注册',offline:'正在重连',empty:'暂无服务注册状态。保存配置后自动连接。',success:'配置已保存，正在重新连接。',failed:'操作失败，请检查 HA 应用日志。',badCert:'证书文件过大，最多 100 KB。',count:'条已启用规则',refreshFailed:'状态读取失败，请刷新 HA 页面。'},
en: {subtitle:'One connection. Multiple services.',title:'Connect your customer site',intro:'Official FRPC · Multiple ports · Custom domains · Managed in HA',refresh:'Refresh',serverTitle:'Server connection',serverNote:'Enter the FRPS endpoint. Port 7000 accepts client connections.',server:'FRPS server address',serverHint:'IP or hostname only; no https://',port:'Server port',customer:'Customer ID',token:'Authentication token',tlsTitle:'TLS identity verification (required)',tlsNote:'Use the trusted CA and name for the FRPS certificate. This may differ from the Lucky website certificate.',tlsName:'TLS certificate server name',caPath:'CA file path (ignored when PEM is provided)',caPem:'Trusted CA public certificate (PEM)',importCa:'Or import a .crt / .pem certificate',caHint:'Public certificate only. Never upload a private key. Pasted PEM takes priority and is stored privately.',services:'Service forwarding',servicesNote:'Each rule maps a local HTTP service to a public HTTPS domain.',add:'+ Add service',httpOnly:'HTTP backends only. Local HTTPS, MQTT, SSH and RTSP need a different proxy setup.',saved:'Configuration synchronized',unsaved:'Unsaved changes',save:'Save and reconnect',saving:'Saving…',statusTitle:'Service status',statusNote:'Registration does not verify the local service or public certificate. Test each domain.',logs:'Recent logs',footer:'Configuration is included in HA backups. App and FRPC updates are delivered through the app store.',tenant:'Customer IDs are names only. Domain authorization must be enforced by FRPS.',enabled:'Enable service',remove:'Delete',name:'Service name',localHost:'Local IP / hostname',localPort:'Local HTTP port',domain:'Full public domain',auth:'Access authentication',basic:'Add HTTP username / password',serviceLogin:'Service already requires login',user:'Access username',password:'Access password',authNote:'Choose service login only after confirming the service already requires authentication.',keep:'Saved; leave blank to keep',firstSecret:'Required for initial setup',confirmDelete:'Delete this service? Takes effect after saving.',notConfigured:'Awaiting configuration',running:'Process running; awaiting registration',online:'Service(s) registered',offline:'Reconnecting',empty:'No registration status yet. Save configuration to connect.',success:'Saved. Reconnecting…',failed:'Operation failed. Check HA application logs.',badCert:'Certificate file is too large (100 KB maximum).',count:'enabled rules',refreshFailed:'Cannot load status. Refresh the HA page.'},
zhHant: {subtitle:'一個連線，管理多個現場服務',title:'連接你的客戶現場',intro:'官方 FRPC 核心 · 多連接埠 · 獨立網域 · 透過 HA 安全管理',refresh:'重新整理狀態',serverTitle:'伺服器連線',serverNote:'填寫香港 FRPS 的連線資料。7000 是用戶端連接埠。',server:'FRPS 伺服器位址',serverHint:'只填 IP 或網域，不帶 https://',port:'伺服器連接埠',customer:'客戶編號',token:'認證 Token',tlsTitle:'TLS 身分驗證（首次連線必須設定）',tlsNote:'需要 FRPS 憑證對應的可信 CA 和名稱。Lucky 網站的 HTTPS 憑證不一定就是 FRPS 憑證。',tlsName:'憑證伺服器名稱',caPath:'CA 檔案路徑（貼上憑證時可忽略）',caPem:'貼上可信 CA 公開憑證（PEM 格式）',importCa:'或匯入 .crt / .pem 憑證',caHint:'只需要公開憑證，請勿上傳私密金鑰。貼上內容優先於檔案路徑，儲存在應用程式私有資料中。',services:'服務轉發清單',servicesNote:'每條規則對應一個本地 HTTP 服務和一個公開 HTTPS 網域。',add:'＋ 新增服務',httpOnly:'本版本轉發 HTTP 上游。本地 HTTPS、MQTT、SSH、RTSP 需要其他代理方案。',saved:'設定已同步',unsaved:'有尚未儲存的修改',save:'儲存並重新連線',saving:'正在儲存…',statusTitle:'服務狀態',statusNote:'註冊成功不代表本地服務或公開憑證正常，仍需開啟網域測試。',logs:'最近執行記錄',footer:'設定隨 HA 備份儲存。應用程式與 FRPC 核心透過應用程式商店更新。',tenant:'客戶編號只是名稱。多客戶網域授權必須在 FRPS 伺服器設定。',enabled:'啟用服務',remove:'刪除',name:'服務名稱',localHost:'本地 IP / 主機名稱',localPort:'本地 HTTP 連接埠',domain:'完整公開網域',auth:'存取驗證',basic:'增加 HTTP 使用者名稱 / 密碼',serviceLogin:'服務本身已有登入驗證',user:'存取使用者名稱',password:'存取密碼',authNote:'只有確認服務本身已啟用登入驗證時，才選擇此選項。',keep:'已儲存，留空保留原值',firstSecret:'首次設定請填寫',confirmDelete:'刪除此服務？儲存後才會生效。',notConfigured:'等待首次設定',running:'程序執行中，等待服務註冊',online:'服務已註冊',offline:'正在重新連線',empty:'暫無服務註冊狀態。儲存設定後自動連線。',success:'設定已儲存，正在重新連線。',failed:'操作失敗，請檢查 HA 應用程式記錄。',badCert:'憑證檔案過大，最多 100 KB。',count:'條已啟用規則',refreshFailed:'狀態讀取失敗，請重新整理 HA 頁面。'}
};

Object.assign(text.zh, {
  title:'FRPC 远程访问', serverNote:'连接远端 VPS 的 FRPS，可添加多条本地 HTTP 端口转发。',
  customer:'客户端标识', tlsTitle:'FRPC → FRPS 隧道加密',
  tlsNote:'这是 FRPC 到 FRPS 的证书校验，与浏览器到 Lucky Web 的 HTTPS 证书是两段独立连接。',
  themeAuto:'跟随系统', themeLight:'浅色', themeDark:'深色', tlsMode:'隧道 TLS 模式',
  tlsEncrypted:'TLS 加密（不校验服务器证书）', tlsVerified:'TLS 加密并校验服务器证书',
  tlsStandardNote:'保持 TLS 加密，无需填写 CA；此模式不验证远端服务器身份。',
  statusNote:'注册成功不代表本地服务或公网 HTTPS 正常，请另行测试。',
  tenant:'客户端标识只是名称。多客户域名授权必须在 FRPS 服务端配置。'
});
Object.assign(text.zhHant, {
  title:'FRPC 遠端存取', serverNote:'連接遠端 VPS 的 FRPS，可新增多條本地 HTTP 連接埠轉發。',
  customer:'用戶端識別碼', tlsTitle:'FRPC → FRPS 通道加密',
  tlsNote:'這是 FRPC 到 FRPS 的憑證驗證，與瀏覽器到 Lucky Web 的 HTTPS 是兩段獨立連線。',
  themeAuto:'跟隨系統', themeLight:'淺色', themeDark:'深色', tlsMode:'通道 TLS 模式',
  tlsEncrypted:'TLS 加密（不驗證伺服器憑證）', tlsVerified:'TLS 加密並驗證伺服器憑證',
  tlsStandardNote:'保持 TLS 加密，無需填寫 CA；此模式不驗證遠端伺服器身分。',
  statusNote:'註冊成功不代表本地服務或公開 HTTPS 正常，請另行測試。',
  tenant:'用戶端識別碼只是名稱。多客戶網域授權必須在 FRPS 伺服器設定。'
});
Object.assign(text.en, {
  title:'FRPC remote access', serverNote:'Connect to FRPS on your remote VPS and forward multiple local HTTP ports.',
  customer:'Client identifier', tlsTitle:'FRPC → FRPS tunnel encryption',
  tlsNote:'This verifies the FRPC-to-FRPS tunnel. Browser-to-Lucky HTTPS is a separate connection.',
  themeAuto:'Follow system', themeLight:'Light', themeDark:'Dark', tlsMode:'Tunnel TLS mode',
  tlsEncrypted:'TLS encryption (no server certificate verification)',
  tlsVerified:'TLS encryption and server certificate verification',
  tlsStandardNote:'TLS remains enabled. No CA is required, but the remote server identity is not verified.',
  statusNote:'Registration does not verify the local service or public HTTPS. Test them separately.',
  tenant:'Client identifiers are names only. Domain authorization must be enforced by FRPS.'
});

Object.assign(text.zh, {monitorKicker:'连接概览',autoRefresh:'自动刷新 · 8 秒',logs:'运行日志',logsNote:'完整级别 · 最新在上 · 页面保留最近 2,000 条，更多记录可下载。',downloadLogs:'下载日志',logFilter:'显示级别',allLogs:'全部级别',infoLogs:'信息及以上',warningLogs:'警告和错误',errorLogs:'仅错误',logLines:'条记录',backupTitle:'配置与更新',accessTitle:'访问与授权',footer:'配置随 Home Assistant 备份保存。通过应用商店更新，已有配置会保留。',tenant:'每台设备使用独立客户端标识；客户身份与域名权限由 FRPS 服务端管理。',statusNote:'查看规则注册情况；公网访问是否正常，请打开对应域名验证。',proxyRunning:'已注册',proxyOffline:'未连接',proxyError:'注册异常',proxyPending:'等待注册',noLogs:'暂无运行日志。保存配置后，将自动记录连接、注册和运行过程。',refreshFailed:'状态暂时无法读取，正在自动重试。'});
Object.assign(text.zhHant, {monitorKicker:'連線概覽',autoRefresh:'自動更新 · 8 秒',logs:'執行記錄',logsNote:'完整級別 · 最新在上 · 頁面保留最近 2,000 條，更多記錄可下載。',downloadLogs:'下載記錄',logFilter:'顯示級別',allLogs:'全部級別',infoLogs:'資訊及以上',warningLogs:'警告與錯誤',errorLogs:'僅錯誤',logLines:'條記錄',backupTitle:'設定與更新',accessTitle:'存取與授權',footer:'設定隨 Home Assistant 備份儲存。透過應用程式商店更新，保留既有設定。',tenant:'每台裝置使用獨立識別碼；客戶身分與網域權限由 FRPS 伺服器管理。',statusNote:'查看規則註冊情況；公開存取是否正常，請開啟對應網域驗證。',proxyRunning:'已註冊',proxyOffline:'未連線',proxyError:'註冊異常',proxyPending:'等待註冊',noLogs:'暫無執行記錄。儲存設定後會自動記錄連線、註冊與執行過程。',refreshFailed:'暫時無法讀取狀態，正在自動重試。'});
Object.assign(text.en, {monitorKicker:'CONNECTION OVERVIEW',autoRefresh:'Auto refresh · 8s',logs:'Runtime logs',logsNote:'All levels · Newest first · Latest 2,000 lines shown. Download for more history.',downloadLogs:'Download logs',logFilter:'Log level',allLogs:'All levels',infoLogs:'Info and above',warningLogs:'Warnings and errors',errorLogs:'Errors only',logLines:'lines',backupTitle:'Configuration & updates',accessTitle:'Access & authorization',footer:'Configuration is included in Home Assistant backups and preserved when updating through the app store.',tenant:'Use a separate identifier per device. Client identity and domain permissions are managed on FRPS.',statusNote:'Registration is shown here. Open each public domain to verify access.',proxyRunning:'Registered',proxyOffline:'Disconnected',proxyError:'Registration error',proxyPending:'Awaiting registration',noLogs:'No runtime logs yet. Save your configuration to record connection, registration and runtime events.',refreshFailed:'Status temporarily unavailable. Retrying automatically.'});

const validationText = {
  zh: {required:'请填写此字段，且不要包含控制字符。',port:'请输入 1–65535 的整数端口。',identifier:'使用字母（可大写）、数字、空格、下划线或连字符，以字母或数字开头，最长 40 字符。',host:'只填写 IP 或主机名，不带协议、路径或空格。',host_port:'请把端口填写在单独的端口栏。',domain:'请填写完整域名，不带 https:// 或路径。',duplicate_name:'此服务名称已被另一条启用的规则使用。',duplicate_domain:'此域名已被另一条启用的规则使用。',enabled:'请至少启用一个服务。',auth:'请选择有效的访问认证方式。',ca:'请粘贴可信 CA 证书，或指定 /ssl 内已存在的 CA 文件。',ca_pem:'请输入有效的 PEM 格式 CA 公共证书。',private_key:'这里只需要公共证书，请勿粘贴私钥。',frpc_check:'FRPC 配置检查未通过，请检查证书、服务规则和参数。',invalid:'配置无效，请检查填写内容。'},
  zhHant: {required:'請填寫此欄位，且不要包含控制字元。',port:'請輸入 1–65535 的整數連接埠。',identifier:'使用字母（可大寫）、數字、空格、底線或連字號，以字母或數字開頭，最長 40 字元。',host:'只填寫 IP 或主機名稱，不帶協定、路徑或空格。',host_port:'請將連接埠填寫在獨立的連接埠欄位。',domain:'請填寫完整網域，不帶 https:// 或路徑。',duplicate_name:'此服務名稱已由另一條啟用的規則使用。',duplicate_domain:'此網域已由另一條啟用的規則使用。',enabled:'請至少啟用一個服務。',auth:'請選擇有效的存取驗證方式。',ca:'請貼上可信 CA 憑證，或指定 /ssl 內已存在的 CA 檔案。',ca_pem:'請輸入有效 PEM 格式的 CA 公開憑證。',private_key:'此處只需公開憑證，請勿貼上私密金鑰。',frpc_check:'FRPC 設定檢查未通過，請檢查憑證、服務規則與參數。',invalid:'設定無效，請檢查填寫內容。'},
  en: {required:'Complete this field without control characters.',port:'Enter an integer port from 1 to 65535.',identifier:'Use letters (including uppercase), numbers, spaces, underscores or hyphens. Start with a letter or number; maximum 40 characters.',host:'Enter an IP or hostname without a scheme, path or spaces.',host_port:'Enter the port in the separate port field.',domain:'Enter a full domain without https:// or a path.',duplicate_name:'Another enabled rule already uses this service name.',duplicate_domain:'Another enabled rule already uses this domain.',enabled:'Enable at least one service.',auth:'Select a valid authentication mode.',ca:'Paste a trusted CA certificate or specify an existing file under /ssl.',ca_pem:'Enter a valid PEM CA public certificate.',private_key:'Only a public certificate is needed. Do not paste a private key.',frpc_check:'FRPC configuration validation failed. Check certificates, service rules and parameters.',invalid:'Invalid configuration. Check the entered values.'}
};
Object.assign(text.zh,{identifierHint:'发给 FRPS，用作代理名称前缀；每台设备建议使用不同标识。支持大写和空格。',nameHint:'用于 FRPS 代理命名，支持大写和空格；修改后会重新注册。'});
Object.assign(text.zhHant,{identifierHint:'傳送至 FRPS，作為代理名稱前綴；建議每台裝置使用不同識別碼。支援大寫與空格。',nameHint:'用於 FRPS 代理命名，支援大寫與空格；修改後會重新註冊。'});
Object.assign(text.en,{identifierHint:'Sent to FRPS as the proxy name prefix. Use a different identifier per device. Uppercase and spaces are supported.',nameHint:'Used in the FRPS proxy name. Uppercase and spaces are supported; changing it re-registers the proxy.'});
for(const [lang, labels] of Object.entries({
  zh:['代理类型','本地端口','FRPS 远程端口','同类型的远程端口已被使用。','请选择代理类型。','HTTP 按域名转发，TCP / UDP 按远程端口转发。','TCP 可透传 HTTPS，使用目标服务已有的证书。'],
  zhHant:['代理類型','本地連接埠','FRPS 遠端連接埠','同類型的遠端連接埠已被使用。','請選擇代理類型。','HTTP 按網域轉發，TCP / UDP 按遠端連接埠轉發。','TCP 可透傳 HTTPS，使用目標服務現有的憑證。'],
  en:['Proxy type','Local port','FRPS remote port','This remote port is already used by the same protocol.','Select a proxy type.','HTTP routes by domain. TCP and UDP route by remote port.','TCP passes HTTPS through using the target service certificate.']
})) {
  const [proxyType,localTransportPort,remotePort,duplicate_remote_port,proxy_type,servicesNote,httpOnly]=labels;
  Object.assign(text[lang],{proxyType,localTransportPort,remotePort,servicesNote,httpOnly});
  Object.assign(validationText[lang],{duplicate_remote_port,proxy_type});
}

let fieldErrors=[], notice=null;
function clearErrors() {
  fieldErrors=[];
  document.querySelectorAll('.field-error').forEach(n=>n.remove());
  document.querySelectorAll('[aria-invalid]').forEach(n=>{n.removeAttribute('aria-invalid');n.removeAttribute('aria-describedby');});
}
function errorTarget(error) {
  const names={name:'name',local_host:'localHost',local_port:'localPort',remote_port:'remotePort',proxy_type:'proxyType',domain:'domain',auth_mode:'auth',http_user:'user',http_password:'password'};
  if(Number.isInteger(error.service_index)) return cards[error.service_index]?.fields[names[error.field]];
  return $(error.field);
}
function showErrors(errors, focus=false) {
  clearErrors();fieldErrors=errors;
  for(const [i,error] of errors.entries()) {
    const target=errorTarget(error), n=node('small','field-error',validationText[language][error.code] || validationText[language].invalid);
    n.id='field-error-'+i;n.setAttribute('role','alert');
    if(target?.matches('input,select,textarea')) {target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby',n.id);target.parentElement.append(n);}
    else (target || $('save').parentElement).append(n);
  }
  if(focus && errors.length) {
    const target=errorTarget(errors[0]);
    const details=target?.closest('details');if(details)details.open=true;
    target?.scrollIntoView({block:'center',behavior:'smooth'});target?.focus?.();
  }
}
function validate(payload) {
  const errors=[];
  document.querySelectorAll('#config-form input,#config-form textarea,#config-form select').forEach(input=>{
    if(input.closest('[hidden]'))return;
    const service_index=cards.findIndex(c=>c.article.contains(input));
    const map={localHost:'local_host',localPort:'local_port',remotePort:'remote_port',proxyType:'proxy_type',auth:'auth_mode',user:'http_user',password:'http_password'};
    const field=input.id || map[input.dataset.field] || input.dataset.field;
    const value=input.value;
    if(input.required && (!value.trim() || /[\x00-\x1f\x7f]/.test(value))) errors.push({code:'required',field,service_index:service_index<0?null:service_index});
    else if(input.type==='number' && input.required && (!Number.isInteger(Number(value)) || Number(value)<1 || Number(value)>65535)) errors.push({code:'port',field,service_index:service_index<0?null:service_index});
  });
  return errors;
}

Object.assign(text.zh, {themeLabel:'管理页面主题',languageLabel:'管理页面语言',followHa:'跟随 Home Assistant'});
Object.assign(text.zhHant, {themeLabel:'管理頁面主題',languageLabel:'管理頁面語言',followHa:'跟隨 Home Assistant'});
Object.assign(text.en, {themeLabel:'Interface theme',languageLabel:'Interface language',followHa:'Follow Home Assistant'});
function readHa() {
  try {return window.parent.document.querySelector('home-assistant')?.hass;}
  catch {return undefined;}
}
let languageMode='auto';
try {languageMode=localStorage.getItem('ado-language') || 'auto';} catch {}
if (!['auto','zh','zhHant','en'].includes(languageMode)) languageMode='auto';
function effectiveLanguage() {
  if(languageMode!=='auto')return languageMode;
  const tag=(readHa()?.language || navigator.language || '').toLowerCase();
  if(/^zh-(hant|hk|tw|mo)(-|$)/.test(tag))return 'zhHant';
  return tag.startsWith('zh')?'zh':'en';
}
let language=effectiveLanguage();
let csrf = '', dirty = false, loading = true, current = null, cards = [], lastStatus = null;
const t = key => text[language][key] || text.en[key] || key;
function markDirty() { if (!loading) { dirty = true; $('dirty').textContent = t('unsaved'); } }
function message(value, error = false) { notice={key:Object.keys(text[language]).find(k=>text[language][k]===value) || 'failed',error}; $('message').textContent = value; $('message').className = error ? 'error' : ''; $('message').hidden = false; }
function node(tag, className, content) { const n = document.createElement(tag); if(className) n.className=className; if(content !== undefined) n.textContent=content; return n; }
function field(parent, key, value, type = 'text') {
  const label = node('label'); label.append(node('span', '', t(key)));
  const input = node('input'); input.dataset.field=key; input.type=type; input.value=value ?? ''; input.autocomplete=type==='password'?'new-password':'off';
  if(type==='number') { input.min='1'; input.max='65535'; }
  parent.append(label); label.append(input); return input;
}
function card(service) {
  const article=node('article','service'), head=node('div','service-head'), toggle=node('label','toggle');
  const enabled=node('input'); enabled.type='checkbox'; enabled.setAttribute('role','switch'); enabled.checked=!!service.enabled;
  toggle.append(enabled,node('span','',t('enabled'))); const remove=node('button','quiet delete',t('remove')); remove.type='button';
  head.append(toggle,remove); article.append(head);
  const grid=node('div','grid'); article.append(grid);
  const name=field(grid,'name',service.name), host=field(grid,'localHost',service.local_host), port=field(grid,'localPort',service.local_port,'number');
  name.maxLength=40;name.parentElement.append(node('small','',t('nameHint')));
  const domain=field(grid,'domain',service.domain);
  const authLabel=node('label'); authLabel.append(node('span','',t('auth'))); const auth=node('select');
  for (const [value,key] of [['basic','basic'],['service_login','serviceLogin']]) { const option=node('option','',t(key)); option.value=value; auth.append(option); }
  auth.value=service.auth_mode || (service.name==='ha'?'service_login':'basic'); authLabel.append(auth); grid.append(authLabel);
  const authGrid=node('div','auth-grid'); const user=field(authGrid,'user',service.http_user), password=field(authGrid,'password',service.http_password,'password');
  const typeLabel=node('label');
  typeLabel.append(node('span','',t('proxyType')));
  const proxyType=node('select');
  proxyType.dataset.field='proxyType';
  for(const kind of ['http','tcp','udp']) {
    const option=node('option','',kind.toUpperCase());
    option.value=kind;
    proxyType.append(option);
  }
  proxyType.value=service.proxy_type || 'http';
  typeLabel.append(proxyType);
  grid.append(typeLabel);
  const remotePort=field(grid,'remotePort',service.remote_port,'number');
  const authNote=node('p','auth-note',t('authNote'));
  password.placeholder=t(service.password_saved?'keep':'firstSecret'); article.append(authGrid,authNote);
  function update() {
    const http=proxyType.value==='http';
    domain.parentElement.hidden=authLabel.hidden=authNote.hidden=!http;
    remotePort.parentElement.hidden=http;
    port.parentElement.firstElementChild.textContent=t(http?'localPort':'localTransportPort');
    authGrid.hidden=!http || auth.value!=='basic';
    for(const input of [name,host,port]) input.required=enabled.checked;
    domain.required=enabled.checked && http;
    remotePort.required=enabled.checked && !http;
    user.required=http&&enabled.checked&&auth.value==='basic';
    password.required=http&&enabled.checked&&auth.value==='basic'&&!service.password_saved;

  }
  article.addEventListener('input',()=>{update();markDirty();});
  article.addEventListener('change',()=>{update();markDirty();});
  const item={article,fields:{name,localHost:host,localPort:port,remotePort,proxyType,domain,auth,user,password},read:()=>({id:service.id || service.name,name:name.value.trim(),enabled:enabled.checked,local_host:host.value.trim(),local_port:port.value===''?null:Number(port.value),proxy_type:proxyType.value,remote_port:remotePort.value===''?null:Number(remotePort.value),domain:domain.value.trim(),auth_mode:auth.value,http_user:user.value,http_password:password.value,password_saved:!!service.password_saved})};
  remove.addEventListener('click',()=>{if(confirm(t('confirmDelete'))) { cards=cards.filter(x=>x!==item); article.remove();clearErrors();markDirty(); }});
  update();cards.push(item);$('services').append(article);
}
const keys=['server_addr','server_port','customer_id','token','tls_server_name','tls_ca_file','tls_ca_pem'];
function collect() { const result={}; for(const key of keys) result[key]=$(key).value; result.server_port=Number(result.server_port); result.tls_verify=$('tls_mode').value==='verified'; result.services=cards.map(x=>x.read()); return result; }
function render(config) {
  loading=true; current=config; for(const key of keys) $(key).value=config[key] ?? '';
  $('tls_mode').value=config.tls_verify===false?'encrypted':'verified'; updateTls();
  $('token').placeholder=t(config.token_saved?'keep':'firstSecret'); $('token').required=!config.token_saved; $('token_hint').textContent=t(config.token_saved?'keep':'firstSecret');
  cards=[]; $('services').replaceChildren(); for(const service of config.services || []) card(service);
  loading=false; $('save').disabled=false; $('dirty').textContent=t(dirty?'unsaved':'saved');
}
async function api(route, options) {
  const response=await fetch(route,{cache:'no-store',signal:AbortSignal.timeout(12000),...options});
  let data; try {data=await response.json();} catch {throw new Error(t('failed'));}
  if(!response.ok) {const error=new Error(t('failed'));error.validation=data;throw error;} return data;
}
function displayStatus(data) {
  lastStatus=data; const proxies=data.proxies || [], registered=proxies.filter(p=>p.status==='running').length;
  $('connection').textContent=t(!data.configured?'notConfigured':registered?'online':data.process_running?'running':'offline');
  $('dot').className='dot '+(registered?'online':data.configured?'wait':'');
  $('count').textContent=registered+' / '+(current?.services || []).filter(s=>s.enabled).length+' '+t('count');
  $('version').textContent='UI '+data.app_version+' / FRPC '+data.frp_version;
  $('proxy-status').classList.remove('stale');
  $('proxy-status').replaceChildren();
  if(!proxies.length) $('proxy-status').append(node('p','empty-state',t('empty')));
  for(const p of proxies) {
    const row=node('div','proxy-card'), info=node('div','proxy-info');
    const service=(current?.services || []).find(s=>s.name===p.name);
    info.append(node('strong','proxy-name',p.name));
    const target=service ? ((service.proxy_type || 'http')==='http'?service.domain:service.proxy_type.toUpperCase()+' :'+service.remote_port)+' → '+service.local_host+':'+service.local_port : [p.remote_addr,p.local_addr].filter(Boolean).join(' → ');
    if(target)info.append(node('span','proxy-route',target));
    const state=p.status==='running'?'running':p.status==='start error'?'error':p.status==='closed'?'offline':'pending';
    const badge=node('span','proxy-badge '+state);
    badge.append(node('span','state-dot'),document.createTextNode(t({running:'proxyRunning',error:'proxyError',offline:'proxyOffline',pending:'proxyPending'}[state])));
    row.append(info,badge);$('proxy-status').append(row);
  }
  displayLogs(data.logs || []);
}
function displayLogs(logs) {
  const logBox=$('logs'), previous=logBox.scrollTop, follow=previous<4;
  const filter=$('log-filter').value;
  const ranks={trace:0,debug:0,info:1,warning:2,error:3};
  const minimum={all:0,info:1,warning:2,error:3}[filter] ?? 0;
  logBox.replaceChildren();let shown=0;
  for(const line of [...logs].reverse()) {
    const level=/\[(?:E|ERROR|FATAL)\]|\bERROR\b/.test(line)?'error':
      /\[(?:W|WARN|WARNING)\]|\bWARNING\b/.test(line)?'warning':
      /\[(?:T|TRACE)\]/.test(line)?'trace':/\[(?:D|DEBUG)\]/.test(line)?'debug':'info';
    if(ranks[level]<minimum)continue;
    logBox.append(node('div','log-line log-'+level,line));shown++;
  }
  if(!shown)logBox.append(node('p','empty-state',t('noLogs')));
  $('log-count').textContent=shown+' / '+logs.length+' '+t('logLines');
  logBox.scrollTop=follow?0:previous;
}
let refreshing=false;
async function refresh() {
  if(refreshing)return;refreshing=true;
  try {displayStatus(await api('api/status'));}
  catch(error) {$('connection').textContent=t('refreshFailed');$('dot').className='dot wait';$('count').textContent='—';$('proxy-status').classList.add('stale');}
  finally {refreshing=false;}
}
$('log-filter').addEventListener('change',()=>displayLogs(lastStatus?.logs || []));
async function load() { const result=await api('api/config');csrf=result.csrf;render(result.config); }
function translate() {
  document.documentElement.lang=language==='zhHant'?'zh-Hant':language==='zh'?'zh-Hans':'en';
  document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=t(n.dataset.i18n));
  $('language').value=languageMode;
  if(current) { const config=collect();config.token_saved=current.token_saved;render(config); }
  if(lastStatus) displayStatus(lastStatus);
  showErrors([...fieldErrors]);
  if(notice) {const savedNotice=notice;message(t(savedNotice.key),savedNotice.error);}
}
function updateTls() {
  const verify=$('tls_mode').value==='verified';
  $('tls-verify-fields').hidden=!verify;
  $('tls-standard-note').hidden=verify;
  $('tls_server_name').required=verify;
}
$('tls_mode').addEventListener('change',()=>{updateTls();markDirty();});
let themeMode='system';
try {themeMode=localStorage.getItem('ado-theme') || 'system';} catch {}
if(!['system','light','dark'].includes(themeMode))themeMode='system';
const mediaTheme=matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const effective=themeMode==='system'?(mediaTheme.matches?'dark':'light'):themeMode;
  if(document.documentElement.dataset.theme!==effective)document.documentElement.dataset.theme=effective;
  document.documentElement.dataset.themeMode=themeMode;
  $('theme').value=themeMode;
}
$('theme').addEventListener('change',()=>{
  themeMode=$('theme').value;
  try{localStorage.setItem('ado-theme',themeMode);}catch{}
  applyTheme();
});
mediaTheme.addEventListener('change',applyTheme);
document.addEventListener('visibilitychange',applyTheme);
function syncLanguage() {
  const next=effectiveLanguage();
  if(next!==language){language=next;translate();}
}
setInterval(()=>{
  if(document.hidden)return;
  if(!saving && languageMode==='auto')syncLanguage();
},1000);
applyTheme();
$('language').addEventListener('change',()=>{
  languageMode=$('language').value;
  try{localStorage.setItem('ado-language',languageMode);}catch{}
  syncLanguage();
});
$('config-form').addEventListener('input',()=>{clearErrors();markDirty();});
$('config-form').addEventListener('change',markDirty);
$('add').addEventListener('click',()=>{
  card({id:globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random(),name:'',enabled:false,local_host:'',local_port:null,domain:'',auth_mode:'basic'});
  markDirty();cards[cards.length-1].article.querySelector('input[type=text]').focus();
});
$('ca-upload').addEventListener('change',async()=>{
  const file=$('ca-upload').files[0];if(!file)return;if(file.size>100000){showErrors([{code:'ca_pem',field:'ca-upload'}],true);return;}
  $('tls_ca_pem').value=await file.text();markDirty();
});
let saving=false;
$('config-form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(saving)return;
  const payload=collect();
  const errors=validate(payload);
  showErrors(errors,true);
  $('message').hidden=true;notice=null;
  if(errors.length)return;
  saving=true;
  const controls=[...document.querySelectorAll('#config-form input,#config-form select,#config-form textarea,#config-form button,#language')];
  const disabled=controls.map(control=>control.disabled);
  controls.forEach(control=>control.disabled=true);
  $('save').textContent=t('saving');
  try {
    const result=await api('api/config',{method:'POST',headers:{'Content-Type':'application/json','X-ADO-CSRF':csrf},body:JSON.stringify(payload)});
    if(!result.config)throw new Error(t('failed'));
    dirty=false;
    render(result.config);
    message(t('success'));
    void refresh();
  } catch(error) {
    dirty=true;
    $('dirty').textContent=t('unsaved');
    if(error.validation?.code)showErrors([error.validation],true);
    else message(t('failed'),true);
  } finally {
    controls.forEach((control,i)=>control.disabled=disabled[i]);
    saving=false;
    $('save').disabled=false;
    $('save').textContent=t('save');
  }
});

$('refresh').addEventListener('click',refresh);
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
translate();
load().then(refresh).catch(error=>message(error.message,true));
setInterval(()=>{if(!document.hidden)refresh();},8000);
