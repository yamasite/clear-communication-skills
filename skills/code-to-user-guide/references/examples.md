# 完整示例：代码 → 用户文档

每个示例包含：代码输入、用户文档输出、转换要点说明。覆盖函数、公式/Shader、配置、错误处理四类场景。

## 示例 1：折扣计算函数 → 价格优惠说明

**代码输入**

```python
def calculate_discount(price: float, member_level: str, coupon_code: str | None) -> float:
    """返回用户最终应付金额。"""
    discount = 1.0
    if member_level == "gold":
        discount *= 0.9
    elif member_level == "silver":
        discount *= 0.95
    if coupon_code and coupon_code.startswith("SAVE"):
        discount *= 0.8
    final = price * discount
    return max(final, 0.01)
```

**用户文档输出**

```markdown
## 价格优惠说明

- **会员折扣**：黄金会员享 9 折，白银会员享 95 折，普通会员无折扣。
- **优惠券**：结算时输入优惠券码，符合条件的优惠券会在会员折扣基础上再享 8 折。
- **叠加规则**：会员折扣与优惠券可同时使用。
- **应付金额**：最终应付金额最低为 0.01 元。
```

**转换要点**

- `member_level`、`coupon_code`、`final` 等变量名全部丢弃，换成"会员等级、优惠券、应付金额"等用户语言。
- if/elif 分支 → "不同会员等级对应不同折扣"的条件说明。
- `startswith("SAVE")` 是内部校验规则，用户只需知道"输入优惠券码即可享受优惠"，具体前缀不披露。
- `max(final, 0.01)` → 边界行为"最低支付 0.01 元"。

## 示例 2：Shader 阴影公式 → 阴影效果说明

**代码输入**

```glsl
// 输出 Alpha：s 为主光源阴影衰减（1 受光，0 完全阴影），k 为 _ShadowStrength
float alpha = alpha_base + 1.0 - lerp(_ShadowStrength, 1.0, s);
```

**用户文档输出**

```markdown
## 阴影效果说明

- **受光区域**：完全透明。
- **阴影区域**：半透明黑色，不透明度取决于"阴影强度"参数。
- **调节方式**：阴影强度数值越小，阴影越深；数值越大，阴影越接近完全透明。
- **默认表现**：阴影强度为 0.82 时，阴影区域约为 18% 不透明度。
```

**转换要点**

- `lerp`、`alpha_base`、`s` 等实现符号不出现；公式只作为"效果与调节方式"的自然语言描述。
- 若读者是技术美术或需要公式的设计稿，可保留公式，但必须逐符号解释，并给出结论性描述（如"数值越小阴影越深"）。

## 示例 3：配置对象 → 设置项文档

**代码输入**

```json
{
  "auto_save": true,
  "save_interval_minutes": 5,
  "max_file_size_mb": 100,
  "theme": "dark"
}
```

**用户文档输出**

```markdown
## 编辑器设置

| 设置项 | 默认值 | 说明 |
|---|---|---|
| 自动保存 | 开启 | 每 5 分钟自动保存一次草稿，防止内容丢失 |
| 单文件大小上限 | 100 MB | 超过上限的文件无法上传，请压缩后重试 |
| 界面主题 | 深色 | 支持深色 / 浅色切换 |
```

**转换要点**

- 键名 `auto_save`、`save_interval_minutes` 等 → "自动保存、单文件大小上限"等对外名称。
- 布尔值 `true` → "开启"；数值补上单位（分钟、MB）。
- 配置项本身就是产品设置，适合用表格呈现。

## 示例 4：错误处理 → 常见问题

**代码输入**

```python
try:
    upload(file)
except FileTooLargeError:
    return "FILE_TOO_LARGE"
except NetworkError:
    return "NETWORK_TIMEOUT"
```

**用户文档输出**

```markdown
## 上传失败怎么办

- **文件超过大小上限**：请压缩文件后重新上传。
- **网络不稳定**：请检查网络后重试；若持续失败，可稍后再试。

> 提示：上传失败不会丢失已编辑内容，草稿会自动保存。
```

**转换要点**

- 异常类型 `FileTooLargeError`、错误码 `FILE_TOO_LARGE` 全部转成"用户能理解的原因 + 处理办法"。
- 不出现"抛出异常""捕获错误"等实现语言。
