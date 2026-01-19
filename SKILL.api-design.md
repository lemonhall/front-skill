---
name: api-design
description: API 设计最佳实践和审查指南
---

# API 设计 Skill

## 目的
提供 RESTful API 设计的最佳实践，帮助设计更好的 API。

## API 设计原则

### 1. 使用正确的 HTTP 方法
- **GET** - 获取资源（幂等、安全）
- **POST** - 创建新资源
- **PUT** - 更新整个资源
- **PATCH** - 部分更新资源
- **DELETE** - 删除资源

### 2. 资源命名规范

✅ **正确的 URL 设计**
```
GET    /api/users           - 获取用户列表
POST   /api/users           - 创建用户
GET    /api/users/:id       - 获取特定用户
PUT    /api/users/:id       - 更新用户
DELETE /api/users/:id       - 删除用户
GET    /api/users/:id/posts - 获取用户的文章
```

❌ **避免的设计**
```
GET    /api/getUsers
GET    /api/createUser
GET    /api/user_get_by_id?id=123
POST   /api/deleteUser
```

### 3. HTTP 状态码

| 状态码 | 含义 | 用法 |
|-------|------|------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 204 | No Content | 请求成功，无返回内容 |
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证 |
| 403 | Forbidden | 无权限 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 冲突（如重复创建） |
| 429 | Too Many Requests | 限流 |
| 500 | Internal Server Error | 服务器错误 |

### 4. 响应格式标准化

✅ **推荐的响应格式**
```json
{
  "code": 0,
  "message": "Success",
  "data": {
    "id": 1,
    "name": "John"
  }
}
```

✅ **错误响应格式**
```json
{
  "code": 400,
  "message": "Invalid email format",
  "errors": [
    {
      "field": "email",
      "message": "must be valid email"
    }
  ]
}
```

### 5. 版本管理

**方式 1: URL 路径**
```
/api/v1/users
/api/v2/users
```

**方式 2: Header**
```
Accept: application/vnd.api+json;version=1
```

### 6. 分页

```
GET /api/users?page=1&limit=10&sort=created_at&order=desc

Response:
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### 7. 认证

**推荐: Bearer Token**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**不推荐**
```
Authorization: Token your-token
```

### 8. 速率限制 Headers

```
Rate-Limit-Limit: 1000
Rate-Limit-Remaining: 999
Rate-Limit-Reset: 1640000000
```

## API 审查清单

- [ ] 使用正确的 HTTP 方法
- [ ] URL 路径清晰，体现资源层级
- [ ] 版本管理策略明确
- [ ] 错误处理完善
- [ ] 请求验证充分
- [ ] 响应格式一致
- [ ] 文档完整准确
- [ ] 性能指标可接受
- [ ] 安全认证正确实现
- [ ] 限流机制到位
