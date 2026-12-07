'use strict';
const $ = (id) => document.getElementById(id);
const text = {
zh: {subtitle:'一个连接，管理多个现场服务',title:'连接你的客户现场',intro:'官方 FRPC 内核 · 多端口 · 独立域名 · 通过 HA 安全管理',refresh:'刷新状态',serverTitle:'服务器连接',serverNote:'填写香港 FRPS 的连接信息。7000 是客户端连接端口。',server:'FRPS 服务器地址',serverHint:'只填 IP 或域名，不带 https://',port:'服务器端口',customer:'客户编号',token:'认证 Token',tlsTitle:'TLS 身份验证（首次连接必须配置）',tlsNote:'需要 FRPS 服务器证书对应的可信 CA 和名称。Lucky 网站的 HTTPS 证书不一定就是 FRPS 证书。',tlsName:'证书服务器名称',caPath:'CA 文件路径（使用粘贴证书时可忽略）',caPem:'粘贴可信 CA 公共证书（PEM 格式）',importCa:'或导入 .crt / .pem 证书文件',caHint:'只需要公共证书，不要上传私钥。粘贴内容优先于文件路径，保存在应用私有数据中。',services:'服务转发列表',servicesNote:'每条规则对应一个本地 HTTP 服务和一个公网 HTTPS 域名。',add:'＋ 添加服务',httpOnly:'本版本转发 HTTP 上游。本地 HTTPS、MQTT、SSH、RTSP 需要其他代理方案。',saved:'配置已同步',unsaved:'有未保存的修改',save:'保存并重新连接',saving:'正在保存…',statusTitle:'服务状态',statusNote:'注册成功不代表本地服务或公网证书正常，仍需打开域名测试。',logs:'最近运行日志',footer:'配置随 HA 备份保存。应用与 FRPC 内核通过应用商店版本更新。',tenant:'客户编号只是名称。多客户域名授权必须在 FRPS 服务端配置。',enabled:'启用服务',remove:'删除',name:'服务名称',localHost:'本地 IP / 主机名',localPort:'本地 HTTP 端口',domain:'完整公网域名',auth:'访问认证',basic:'增加 HTTP 用户名 / 密码',serviceLogin:'服务自身已有登录认证',user:'访问用户名',password:'访问密码',authNote:'只有确认服务自身已启用登录认证时，才选择“服务自身已有登录认证”。',keep:'已保存，留空保留原值',firstSecret:'首次配置请填写',confirmDelete:'删除这条服务规则？保存后才会生效。',notConfigured:'等待首次配置',running:'进程运行中，等待服务注册',online:'服务已注册',offline:'正在重连',empty:'暂无服务注册状态。保存配置后自动连接。',success:'配置已保存，正在重新连接。',failed:'操作失败，请检查 HA 应用日志。',badCert:'证书文件过大，最多 100 KB。',count:'条已启用规则',refreshFailed:'状态读取失败，请刷新 HA 页面。'},
en: {subtitle:'One connection. Multiple services.',title:'Connect your customer site',intro:'Official FRPC · Multiple ports · Custom domains · Managed in HA',refresh:'Refresh',serverTitle:'Server connection',serverNote:'Enter the FRPS endpoint. Port 7000 accepts client connections.',server:'FRPS server address',serverHint:'IP or hostname only; no https://',port:'Server port',customer:'Customer ID',token:'Authentication token',tlsTitle:'TLS identity verification (required)',tlsNote:'Use the trusted CA and name for the FRPS certificate. This may differ from the Lucky website certificate.',tlsName:'TLS certificate server name',caPath:'CA file path (ignored when PEM is provided)',caPem:'Trusted CA public certificate (PEM)',importCa:'Or import a .crt / .pem certificate',caHint:'Public certificate only. Never upload a private key. Pasted PEM takes priority and is stored privately.',services:'Service forwarding',servicesNote:'Each rule maps a local HTTP service to a public HTTPS domain.',add:'+ Add service',httpOnly:'HTTP backends only. Local HTTPS, MQTT, SSH and RTSP need a different proxy setup.',saved:'Configuration synchronized',unsaved:'Unsaved changes',save:'Save and reconnect',saving:'Saving…',statusTitle:'Service status',statusNote:'Registration does not verify the local service or public certificate. Test each domain.',logs:'Recent logs',footer:'Configuration is included in HA backups. App and FRPC updates are delivered through the app store.',tenant:'Customer IDs are names only. Domain authorization must be enforced by FRPS.',enabled:'Enable service',remove:'Delete',name:'Service name',localHost:'Local IP / hostname',localPort:'Local HTTP port',domain:'Full public domain',auth:'Access authentication',basic:'Add HTTP username / password',serviceLogin:'Service already requires login',user:'Access username',password:'Access password',authNote:'Choose service login only after confirming the service already requires authentication.',keep:'Saved; leave blank to keep',firstSecret:'Required for initial setup',confirmDelete:'Delete this service? Takes effect after saving.',notConfigured:'Awaiting configuration',running:'Process running; awaiting registration',online:'Service(s) registered',offline:'Reconnecting',empty:'No registration status yet. Save configuration to connect.',success:'Saved. Reconnecting…',failed:'Operation failed. Check HA application logs.',badCert:'Certificate file is too large (100 KB maximum).',count:'enabled rules',refreshFailed:'Cannot load status. Refresh the HA page.'},
zhHant: {subtitle:'一個連線，管理多個現場服務',title:'連接你的客戶現場',intro:'官方 FRPC 核心 · 多連接埠 · 獨立網域 · 透過 HA 安全管理',refresh:'重新整理狀態',serverTitle:'伺服器連線',serverNote:'填寫香港 FRPS 的連線資料。7000 是用戶端連接埠。',server:'FRPS 伺服器位址',serverHint:'只填 IP 或網域，不帶 https://',port:'伺服器連接埠',customer:'客戶編號',token:'認證 Token',tlsTitle:'TLS 身分驗證（首次連線必須設定）',tlsNote:'需要 FRPS 憑證對應的可信 CA 和名稱。Lucky 網站的 HTTPS 憑證不一定就是 FRPS 憑證。',tlsName:'憑證伺服器名稱',caPath:'CA 檔案路徑（貼上憑證時可忽略）',caPem:'貼上可信 CA 公開憑證（PEM 格式）',importCa:'或匯入 .crt / .pem 憑證',caHint:'只需要公開憑證，請勿上傳私密金鑰。貼上內容優先於檔案路徑，儲存在應用程式私有資料中。',services:'服務轉發清單',servicesNote:'每條規則對應一個本地 HTTP 服務和一個公開 HTTPS 網域。',add:'＋ 新增服務',httpOnly:'本版本轉發 HTTP 上游。本地 HTTPS、MQTT、SSH、RTSP 需要其他代理方案。',saved:'設定已同步',unsaved:'有尚未儲存的修改',save:'儲存並重新連線',saving:'正在儲存…',statusTitle:'服務狀態',statusNote:'註冊成功不代表本地服務或公開憑證正常，仍需開啟網域測試。',logs:'最近執行記錄',footer:'設定隨 HA 備份儲存。應用程式與 FRPC 核心透過應用程式商店更新。',tenant:'客戶編號只是名稱。多客戶網域授權必須在 FRPS 伺服器設定。',enabled:'啟用服務',remove:'刪除',name:'服務名稱',localHost:'本地 IP / 主機名稱',localPort:'本地 HTTP 連接埠',domain:'完整公開網域',auth:'存取驗證',basic:'增加 HTTP 使用者名稱 / 密碼',serviceLogin:'服務本身已有登入驗證',user:'存取使用者名稱',password:'存取密碼',authNote:'只有確認服務本身已啟用登入驗證時，才選擇此選項。',keep:'已儲存，留空保留原值',firstSecret:'首次設定請填寫',confirmDelete:'刪除此服務？儲存後才會生效。',notConfigured:'等待首次設定',running:'程序執行中，等待服務註冊',online:'服務已註冊',offline:'正在重新連線',empty:'暫無服務註冊狀態。儲存設定後自動連線。',success:'設定已儲存，正在重新連線。',failed:'操作失敗，請檢查 HA 應用程式記錄。',badCert:'憑證檔案過大，最多 100 KB。',count:'條已啟用規則',refreshFailed:'狀態讀取失敗，請重新整理 HA 頁面。'}
};
let language = 'zh';
try { language = localStorage.getItem('ado-language') || 'zh'; } catch {}
if (!text[language]) language = 'zh';
let csrf = '', dirty = false, loading = true, current = null, cards = [], lastStatus = null;
const t = key => text[language][key] || text.en[key] || key;
function markDirty() { if (!loading) { dirty = true; $('dirty').textContent = t('unsaved'); } }
function message(value, error = false) { $('message').textContent = value; $('message').className = error ? 'error' : ''; $('message').hidden = false; }
function node(tag, className, content) { const n = document.createElement(tag); if(className) n.className=className; if(content !== undefined) n.textContent=content; return n; }
function field(parent, key, value, type = 'text') {
  const label = node('label'); label.append(node('span', '', t(key)));
  const input = node('input'); input.type=type; input.value=value ?? ''; input.autocomplete=type==='password'?'new-password':'off';
  if(type==='number') { input.min='1'; input.max='65535'; }
  parent.append(label); label.append(input); return input;
}
function card(service) {
  const article=node('article','service'), head=node('div','service-head'), toggle=node('label','toggle');
  const enabled=node('input'); enabled.type='checkbox'; enabled.checked=!!service.enabled;
  toggle.append(enabled,node('span','',t('enabled'))); const remove=node('button','quiet delete',t('remove')); remove.type='button';
  head.append(toggle,remove); article.append(head);
  const grid=node('div','grid'); article.append(grid);
  const name=field(grid,'name',service.name), host=field(grid,'localHost',service.local_host), port=field(grid,'localPort',service.local_port,'number');
  const domain=field(grid,'domain',service.domain);
  const authLabel=node('label'); authLabel.append(node('span','',t('auth'))); const auth=node('select');
  for (const [value,key] of [['basic','basic'],['service_login','serviceLogin']]) { const option=node('option','',t(key)); option.value=value; auth.append(option); }
  auth.value=service.auth_mode || (service.name==='ha'?'service_login':'basic'); authLabel.append(auth); grid.append(authLabel);
  const authGrid=node('div','auth-grid'); const user=field(authGrid,'user',service.http_user), password=field(authGrid,'password',service.http_password,'password');
  password.placeholder=t(service.password_saved?'keep':'firstSecret'); article.append(authGrid,node('p','auth-note',t('authNote')));
  const url=node('a','url'); url.target='_blank'; url.rel='noopener noreferrer'; article.append(url);
  function update() {
    authGrid.hidden=auth.value!=='basic';
    for(const input of [name,host,port,domain]) input.required=enabled.checked;
    user.required=enabled.checked&&auth.value==='basic';
    password.required=enabled.checked&&auth.value==='basic'&&!service.password_saved;
    if (/^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(domain.value)) { url.href='https://'+domain.value; url.textContent='https://'+domain.value; }
    else { url.removeAttribute('href'); url.textContent='—'; }
  }
  article.addEventListener('input',()=>{update();markDirty();});
  const item={article,read:()=>({id:service.id || service.name,name:name.value.trim(),enabled:enabled.checked,local_host:host.value.trim(),local_port:Number(port.value),domain:domain.value.trim(),auth_mode:auth.value,http_user:user.value,http_password:password.value,password_saved:!!service.password_saved})};
  remove.addEventListener('click',()=>{if(confirm(t('confirmDelete'))) { cards=cards.filter(x=>x!==item); article.remove();markDirty(); }});
  update();cards.push(item);$('services').append(article);
}
const keys=['server_addr','server_port','customer_id','token','tls_server_name','tls_ca_file','tls_ca_pem'];
function collect() { const result={}; for(const key of keys) result[key]=$(key).value; result.server_port=Number(result.server_port); result.services=cards.map(x=>x.read()); return result; }
function render(config) {
  loading=true; current=config; for(const key of keys) $(key).value=config[key] ?? '';
  $('token').placeholder=t(config.token_saved?'keep':'firstSecret'); $('token').required=!config.token_saved; $('token_hint').textContent=t(config.token_saved?'keep':'firstSecret');
  cards=[]; $('services').replaceChildren(); for(const service of config.services || []) card(service);
  loading=false; $('save').disabled=false; $('dirty').textContent=t(dirty?'unsaved':'saved');
}
async function api(route, options) {
  const response=await fetch(route,{cache:'no-store',...options});
  let data; try {data=await response.json();} catch {throw new Error(t('failed'));}
  if(!response.ok) throw new Error(data.error || t('failed')); return data;
}
function displayStatus(data) {
  lastStatus=data; const proxies=data.proxies || [], registered=proxies.filter(p=>p.status==='running').length;
  $('connection').textContent=t(!data.configured?'notConfigured':registered?'online':data.process_running?'running':'offline');
  $('dot').className='dot '+(registered?'online':data.configured?'wait':'');
  $('count').textContent=registered+' / '+(current?.services || []).filter(s=>s.enabled).length+' '+t('count');
  $('version').textContent='UI '+data.app_version+' / FRPC '+data.frp_version;
  $('proxy-status').replaceChildren();
  if(!proxies.length) $('proxy-status').append(node('p','note',data.problem || t('empty')));
  for(const p of proxies) { const row=node('div','proxy-row');row.append(node('strong','',p.name),node('span','',p.status));$('proxy-status').append(row); }
  $('logs').textContent=(data.logs || []).join('\n') || '—';
}
async function refresh() { try {displayStatus(await api('api/status'));} catch(error) {$('connection').textContent=t('refreshFailed');$('dot').className='dot wait';} }
async function load() { const result=await api('api/config');csrf=result.csrf;render(result.config); }
function translate() {
  document.documentElement.lang=language==='zhHant'?'zh-Hant':language==='zh'?'zh-Hans':'en';
  document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=t(n.dataset.i18n));
  $('language').value=language;
  if(current) { const config=collect();config.token_saved=current.token_saved;render(config); }
  if(lastStatus) displayStatus(lastStatus);
}
$('language').addEventListener('change',()=>{language=$('language').value;try{localStorage.setItem('ado-language',language);}catch{}translate();});
$('config-form').addEventListener('input',markDirty);
$('add').addEventListener('click',()=>{
  const customer=$('customer_id').value.trim() || 'customer', number=cards.length+1, name='web'+number;
  card({id:globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random(),name,enabled:false,local_host:'',local_port:80,domain:customer+'-'+name+'.hms.adosmart.online',auth_mode:'basic'});
  markDirty();cards[cards.length-1].article.querySelector('input[type=text]').focus();
});
$('ca-upload').addEventListener('change',async()=>{
  const file=$('ca-upload').files[0];if(!file)return;if(file.size>100000){message(t('badCert'),true);return;}
  $('tls_ca_pem').value=await file.text();markDirty();
});
$('config-form').addEventListener('submit',async event=>{
  event.preventDefault(); $('save').disabled=true;$('save').textContent=t('saving');
  try {await api('api/config',{method:'POST',headers:{'Content-Type':'application/json','X-ADO-CSRF':csrf},body:JSON.stringify(collect())});dirty=false;await load();message(t('success'));await refresh();}
  catch(error){message(error.message,true);} finally {$('save').disabled=false;$('save').textContent=t('save');}
});
$('refresh').addEventListener('click',refresh);
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
translate();
load().then(refresh).catch(error=>message(error.message,true));
setInterval(()=>{if(!document.hidden)refresh();},8000);
