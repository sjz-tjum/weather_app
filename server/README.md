# Weather App 后端服务

基于 Express 的自建 Node 服务，给前端提供：

- **`/api/cities`**：`GET` / `POST` / `DELETE /:id` / `PUT`（整表替换，用于拖拽排序），数据持久化到 `server/data/cities.json`。
- **`/api/weather/*`**：透明代理到和风天气，并做内存 TTL 缓存（实时 5 分钟、预报 30 分钟、城市搜索 1 天）。
- **`/api/health`**：健康检查 + 缓存命中观测。

## 启动

```bash
npm run server      # 仅启动后端，监听 3001
npm run dev:all     # 同时启动前端 3000 + 后端 3001
```

环境变量：

- `PORT` — 默认 `3001`
- `WEATHER_API_KEY` — 和风 API Key
- `QWEATHER_HOST` — 默认 `https://nb6heyw5ag.re.qweatherapi.com`
