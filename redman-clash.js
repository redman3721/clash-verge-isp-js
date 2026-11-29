// Redman | Clash Verge Rev 扩展脚本
// 「订阅」新建本地配置 → 右键该卡片 → 编辑扩展脚本 → 粘贴全文。
// 这是一份独立策略模板：填入的机场提供节点，本脚本生成此配置的分组和分流规则。
// 请使用单个配置的扩展脚本。已填入的私密链接和密码只保存在自己的设备上即可。

// ① 机场的 Clash / Mihomo 订阅链接。一个机场一行，多行之间用英文逗号隔开。
const AIRPORT_URLS = [
  "",
  // "https://另一个机场的完整订阅链接",
];

// ② 住宅 SOCKS5。把服务商提供的四项信息分别填入，密码按原文填写。
// 字符串用英文双引号包住。内容里的双引号写成 \"，反斜杠写成 \\。
const HOME_SOCKS = {
  server: "",       // 住宅代理的 IP 或域名，不带协议和端口
  port: 1111,       // 改为实际端口
  username: "",
  password: "",
  udp: false,       // 仅服务商明确支持 UDP 转发时改为 true
};

// ③ 可选：只想让某些网站走住宅 IP 时，每个根域名单独用引号包住，用英文逗号分隔。
// 例如 "example.com" 也匹配其子域名。空列表表示全部公网请求跟随「默认出口」。
const HOME_DOMAINS = [
  // "chatgpt.com",
  // "claude.com",
];

// 以下通常不需要修改。根据节点名称剔除公告项，可按机场的命名习惯调整。
const NOTICE_PATTERN = [
  "官网", "官網", "官方地址", "频道", "頻道", "公告", "群组", "群組", "交流群",
  "订阅地址", "更新订阅", "订阅更新", "到期", "流量", "重置", "过期时间", "有效期至", "套餐剩余",
  "官方網站", "訂閱地址", "套餐剩餘",
  "(?i:traffic left|remaining traffic|expire[sd]? (on|at)|reset (on|at))",
].join("|");

function main(config) {
  const links = [];
  for (const entry of AIRPORT_URLS) {
    const url = String(entry).trim();
    if (!url) continue;
    if (!/^https?:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(url)) {
      throw new Error("机场链接格式有误，请复制完整的 HTTP(S) 订阅链接。");
    }
    if (!links.includes(url)) links.push(url);
  }
  if (!links.length) throw new Error("请先在 AIRPORT_URLS 填入机场订阅链接。");

  const server = HOME_SOCKS.server.trim().replace(/^\[([0-9a-f:]+)\]$/i, "$1");
  if (!server || /[\s/@?#\[\]]/.test(server) ||
      (server.includes(":") && (!/^[0-9a-f:.]+$/i.test(server) || server.split(":").length < 3))) {
    throw new Error("住宅 server 只填 IP 或域名，端口请单独填写。");
  }
  const port = Number(HOME_SOCKS.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("住宅 port 必须是 1 到 65535 的整数。");
  }
  if (typeof HOME_SOCKS.username !== "string" || typeof HOME_SOCKS.password !== "string" ||
      Boolean(HOME_SOCKS.username) !== Boolean(HOME_SOCKS.password)) {
    throw new Error("住宅账号和密码须成对填写。服务商采用 IP 白名单时，两项可同时留空。");
  }

  const exit = "Redman · 默认出口";
  const auto = "⚡ 机场自动优选";
  const manual = "📍 机场手动选择";
  const front = "🔗 住宅前置";
  const home = "🏠 住宅 IP";
  const sites = "Redman · 指定网站";
  const testUrl = "https://www.gstatic.com/generate_204";

  const providers = {};
  links.forEach((url, index) => {
    const label = "机场" + (index + 1);
    providers[label] = {
      type: "http",
      url: url,
      // 省略 path：由 Mihomo 按 URL 分配缓存，新旧订阅不会共用固定文件。
      interval: 3600,
      "exclude-filter": NOTICE_PATTERN,
      override: { "additional-prefix": "[" + label + "] " },
      "health-check": { enable: true, url: testUrl, interval: 300, lazy: true },
    };
  });
  const sources = Object.keys(providers);

  const residential = {
    name: home, type: "socks5", server: server, port: port,
    udp: HOME_SOCKS.udp === true, "dialer-proxy": front,
  };
  if (HOME_SOCKS.username) {
    residential.username = HOME_SOCKS.username;
    residential.password = HOME_SOCKS.password;
  }

  const groups = [
    { name: exit, type: "select", proxies: [auto, manual, home] },
    { name: front, type: "select", proxies: [auto, manual] },
    { name: auto, type: "url-test", use: sources, url: testUrl,
      interval: 300, tolerance: 50, "empty-fallback": "REJECT" },
    { name: manual, type: "select", use: sources, "empty-fallback": "REJECT" },
  ];

  const domains = [];
  for (const entry of HOME_DOMAINS) {
    const domain = String(entry).trim().toLowerCase().replace(/\.$/, "");
    if (!domain) continue;
    if (domain.length > 253 || !domain.includes(".") ||
        !domain.split(".").every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) {
      throw new Error("HOME_DOMAINS 每项只填域名，例如 example.com，不带协议、路径或通配符。");
    }
    if (!domains.includes(domain)) domains.push(domain);
  }

  // 局域网服务（路由器、NAS 等）直连。no-resolve 避免为每条请求强制解析 IP。
  const rules = [
    "DOMAIN,localhost,DIRECT", "DOMAIN-SUFFIX,local,DIRECT", "DOMAIN-SUFFIX,lan,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve", "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve", "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve", "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve", "IP-CIDR6,fe80::/10,DIRECT,no-resolve",
  ];
  if (domains.length) {
    groups.splice(1, 0, { name: sites, type: "select", proxies: [home, auto, manual] });
    for (const domain of domains) {
      rules.push("DOMAIN-SUFFIX," + domain + "," + sites);
      // 若所选出口不支持 UDP，Mihomo 会继续匹配。拦下这部分流量，避免误走默认出口。
      rules.push("AND,((NETWORK,UDP),(DOMAIN-SUFFIX," + domain + ")),REJECT");
    }
  }
  rules.push("NETWORK,UDP," + exit, "NETWORK,UDP,REJECT", "MATCH," + exit);

  config.mode = "rule";
  config.proxies = [residential];
  config["proxy-providers"] = providers;
  config["proxy-groups"] = groups;
  config.rules = rules;
  return config;
}
