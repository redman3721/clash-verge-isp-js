# Redman 的 Clash Verge Rev 扩展脚本

用机场节点连接住宅 SOCKS5，让指定网站看到你的住宅 IP。也可以手动切换，让全部公网流量走住宅出口。

**[打开脚本](./redman-clash.js)** · [查看纯文本](https://raw.githubusercontent.com/redman3721/redman-clash-verge-script/main/redman-clash.js)

## 使用方法

1. 在 Clash Verge Rev 的「订阅」页新建一个本地配置。脚本会为该配置重新生成节点、代理组、订阅提供方和分流规则。
2. 打开上方脚本，点击 GitHub 文件页右上角的复制按钮。右键刚建的本地配置，选「编辑扩展脚本」，粘贴全文。
3. 在 `AIRPORT_URLS` 填入一个或多个 Clash / Mihomo 订阅链接，每个链接用英文双引号包住。在 `HOME_SOCKS` 填入住宅 SOCKS5 的主机、端口、用户名和密码。若服务商用 IP 白名单认证，账号和密码可同时留空。
4. 按下表选择是否填写 `HOME_DOMAINS`，保存脚本并启用该配置。真实订阅链接和代理凭据请只填在本机。

| 你想怎么用 | 怎么设置 |
| --- | --- |
| 只有指定网站走住宅 IP | 例如填入 `["chatgpt.com", "claude.com"]`，子域名也会匹配。「Redman · 指定网站」默认选「🏠 住宅 IP」，「Redman · 默认出口」保持「⚡ 机场自动优选」。 |
| 全部公网请求走住宅 IP | 把 `HOME_DOMAINS` 留空，在「代理」页将「Redman · 默认出口」切到「🏠 住宅 IP」。 |
| 手动选择连接住宅代理的机场节点 | 在「📍 机场手动选择」选好节点，再把「🔗 住宅前置」切到「📍 机场手动选择」。 |

住宅链路顺序为「本机 → 机场节点 → 住宅 SOCKS5 → 网站」。脚本默认关闭住宅 UDP 转发，仅在服务商明确支持时把 `udp` 改为 `true`。
