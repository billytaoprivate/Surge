# Audi 开屏广告实验

脚本类型：HTTP Response，启用 Requires Body。

URL 正则表达式：

```text
^https://audi2c[.]faw-vw[.]com/cnapi/v1/loading_page/get([?]|$)
```

脚本 URL：

```text
https://raw.githubusercontent.com/billytaoprivate/Surge/main/surge_loading_page_probe.js
```

还需开启脚本总开关，以及 `audi2c.faw-vw.com` 的 HTTPS 解密。此脚本尚未验证能否跳过广告；出现异常时停用规则。
