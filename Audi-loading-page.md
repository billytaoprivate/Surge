# Audi 开屏广告实验

脚本类型：HTTP Response，启用 Requires Body，关闭调试模式。

URL 正则表达式：

```text
^https://audi2c[.]faw-vw[.]com/cnapi/v1/loading_page/get([?]|$)
```

脚本 URL：

```text
https://raw.githubusercontent.com/billytaoprivate/Surge/main/RemoveADScripts/surge_loading_page_probe.js
```

还需开启脚本总开关，以及 `audi2c.faw-vw.com` 的 HTTPS 解密。Mac 上修改响应后第二次冷启动广告消失；手机上尚未验证。脚本也可能隐藏非广告开屏活动，出现异常时停用规则。
