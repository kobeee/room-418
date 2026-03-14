# Resend Webhook — 通用联系邮箱转发

接收 Resend 的 `email.received` webhook，将邮件转发到指定邮箱（如 QQ 邮箱）。  
供 contact.escapemobius.cc 及后续其他网站共用。

## 部署

```bash
cd tools/resend/deploy && ./deploy.sh
```

## 环境变量 (.env)

| 变量 | 说明 |
|------|------|
| RESEND_API_KEY | Resend API 密钥 |
| RESEND_FORWARD_TO | 转发目标邮箱（如 QQ 邮箱） |
| RESEND_FROM | 发件人显示（需为 Resend 验证过的域名） |

## 端点

- `GET /health` — 健康检查
- `POST /webhook` — Resend webhook（配置到 Resend 控制台）

## 域名

- 服务: https://contact.escapemobius.cc
- Webhook URL: https://contact.escapemobius.cc/webhook

---

## 完整配置步骤

### 一、VPS 部署

1. **首次部署**
   ```bash
   cd tools/resend/deploy && ./deploy.sh
   ```

2. **配置 .env**（SSH 到 VPS 编辑 `/opt/contact/.env`）
   ```bash
   RESEND_API_KEY=re_你的API密钥
   RESEND_FORWARD_TO=你的QQ邮箱@qq.com
   RESEND_FROM=Contact <contact@escapemobius.cc>
   ```
   然后 `docker compose restart` 或重新 `./deploy.sh`

3. **VPS 主 Nginx 添加 contact 域名**

   在已有 openclaw、room-418 的 nginx 配置中，新增 `contact.escapemobius.cc` 的 server 块。  
   参考 `deploy/host-nginx-snippet.conf`，将 contact 代理到 `127.0.0.1:3482`。

   示例（若主配置在 `/etc/nginx/sites-available/`）：
   ```nginx
   # contact.escapemobius.cc
   server {
       listen 80;
       server_name contact.escapemobius.cc;
       location / {
           proxy_pass http://127.0.0.1:3482;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
   执行 `nginx -t && systemctl reload nginx`。

### 二、Resend 控制台配置

1. **添加接收域名**
   - 打开 [Resend → Receiving → Custom Domains](https://resend.com/dashboard/receiving/custom-domains)
   - 添加 `contact.escapemobius.cc`（或子域 `mail.escapemobius.cc`）
   - 按提示在 DNS 添加 MX 记录

2. **创建 Webhook**
   - 打开 [Resend → Webhooks](https://resend.com/webhooks)
   - 点击 Add Webhook
   - **Endpoint URL**: `https://contact.escapemobius.cc/webhook`
   - **Events**: 勾选 `email.received`
   - 保存

3. **验证发件域名**（若尚未验证）
   - [Resend → Domains](https://resend.com/domains) 中确保 `escapemobius.cc` 已验证
   - 这样 `contact@escapemobius.cc` 可作为 RESEND_FROM 使用

### 三、QQ 邮箱

无需额外配置。邮件会直接转发到 `RESEND_FORWARD_TO` 指定的 QQ 邮箱，在收件箱中正常接收即可。
