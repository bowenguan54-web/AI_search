<template>
  <div class="monitor-page">
    <!-- 顶部摘要 -->
    <div class="monitor-header">
      <div class="mh-title"><el-icon><Monitor /></el-icon> 容器运行监控</div>
      <div class="mh-stats">
        <div class="mh-stat" v-for="s in summaryStats" :key="s.label">
          <span class="mh-stat-val" :style="{ color: s.color }">{{ s.value }}</span>
          <span class="mh-stat-label">{{ s.label }}</span>
        </div>
      </div>
      <div class="mh-actions">
        <span class="refresh-hint">自动刷新: {{ autoRefresh ? '开' : '关' }}</span>
        <button class="hd-btn" @click="autoRefresh = !autoRefresh" :class="{ on: autoRefresh }">
          <el-icon><RefreshRight /></el-icon> 自动刷新
        </button>
        <button class="hd-btn" @click="loadData"><el-icon><Refresh /></el-icon> 刷新</button>
      </div>
    </div>

    <!-- 容器卡片区 -->
    <el-scrollbar class="monitor-body">
      <div class="container-grid">
        <div
          v-for="c in containers"
          :key="c.id"
          class="container-card"
          :class="c.status"
          @click="openDetail(c)"
        >
          <!-- 状态指示器 -->
          <div class="cc-status-dot">
            <span class="status-dot" :class="c.status"></span>
            <span class="cc-status-text" :class="c.status">{{ statusLabel(c.status) }}</span>
          </div>

          <div class="cc-name">{{ c.name }}</div>
          <div class="cc-image">{{ c.image }}</div>

          <!-- 资源进度条 -->
          <div class="cc-metrics">
            <div class="metric-row">
              <span class="metric-label">CPU</span>
              <div class="metric-bar">
                <div class="metric-fill cpu" :style="{ width: c.cpu + '%', background: metricColor('cpu', c.cpu) }"></div>
              </div>
              <span class="metric-val" :style="{ color: metricColor('cpu', c.cpu) }">{{ c.cpu }}%</span>
            </div>
            <div class="metric-row">
              <span class="metric-label">内存</span>
              <div class="metric-bar">
                <div class="metric-fill mem" :style="{ width: c.mem + '%', background: metricColor('mem', c.mem) }"></div>
              </div>
              <span class="metric-val" :style="{ color: metricColor('mem', c.mem) }">{{ c.mem }}%</span>
            </div>
          </div>

          <div class="cc-footer">
            <span class="cc-port">:{{ c.port }}</span>
            <span class="cc-uptime">运行 {{ c.uptime }}</span>
          </div>
        </div>
      </div>

      <!-- 告警列表 -->
      <div class="alarm-section">
        <div class="section-title"><el-icon><Bell /></el-icon> 近期告警</div>
        <div class="alarm-list">
          <div v-for="alarm in alarms" :key="alarm.id" class="alarm-item" :class="alarm.level">
            <span class="alarm-icon">
              <el-icon v-if="alarm.level === 'critical'"><WarnTriangleFilled /></el-icon>
              <el-icon v-else-if="alarm.level === 'warning'"><Warning /></el-icon>
              <el-icon v-else><InfoFilled /></el-icon>
            </span>
            <div class="alarm-body">
              <div class="alarm-msg">{{ alarm.message }}</div>
              <div class="alarm-meta">{{ alarm.container }}  {{ alarm.time }}</div>
            </div>
            <span class="alarm-level-badge" :class="alarm.level">{{ alarmLabel(alarm.level) }}</span>
          </div>
        </div>
      </div>
    </el-scrollbar>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailVisible" :title="detailContainer?.name" direction="rtl" size="480px" class="log-drawer">
      <div v-if="detailContainer" class="container-detail">
        <div class="cd-sec">
          <div class="cd-title">基本信息</div>
          <div class="cd-row"><span>镜像</span><span>{{ detailContainer.image }}</span></div>
          <div class="cd-row"><span>端口</span><span>{{ detailContainer.port }}</span></div>
          <div class="cd-row"><span>状态</span><span class="lv-badge" :class="detailContainer.status">{{ statusLabel(detailContainer.status) }}</span></div>
          <div class="cd-row"><span>启动时间</span><span>{{ detailContainer.startTime }}</span></div>
          <div class="cd-row"><span>运行时长</span><span>{{ detailContainer.uptime }}</span></div>
        </div>
        <div class="cd-sec">
          <div class="cd-title">资源使用</div>
          <div class="cd-metric" v-for="m in detailMetrics" :key="m.label">
            <span class="dm-label">{{ m.label }}</span>
            <div class="dm-bar">
              <div class="dm-fill" :style="{ width: m.value + '%', background: m.color }"></div>
            </div>
            <span class="dm-val" :style="{ color: m.color }">{{ m.val }}</span>
          </div>
        </div>
        <div class="cd-sec">
          <div class="cd-title">最近日志</div>
          <pre class="detail-log">{{detailContainer.recentLog}}</pre>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { monitorApi } from '@/api'

const containers = ref<any[]>([])
const alarms = ref<any[]>([])
const loading = ref(false)
const autoRefresh = ref(true)
const detailVisible = ref(false)
const detailContainer = ref<any>(null)
let timer: any = null

const summaryStats = computed(() => {
  const total = containers.value.length
  const running = containers.value.filter(c => c.status === 'running').length
  const warn = containers.value.filter(c => c.status === 'warning').length
  const down = containers.value.filter(c => c.status === 'stopped').length
  return [
    { label: '容器总数', value: total, color: '#dee5f2' },
    { label: '运行中', value: running, color: '#2bffbc' },
    { label: '告警', value: warn, color: '#d99531' },
    { label: '已停止', value: down, color: '#f24b55' },
  ]
})

const detailMetrics = computed(() => {
  if (!detailContainer.value) return []
  const c = detailContainer.value
  return [
    { label: 'CPU', value: c.cpu, val: c.cpu + '%', color: metricColor('cpu', c.cpu) },
    { label: '内存', value: c.mem, val: c.mem + '%', color: metricColor('mem', c.mem) },
    { label: '磁盘I/O', value: c.disk || 30, val: (c.disk || 30) + '%', color: '#3990f1' },
    { label: '网络出口', value: c.net || 20, val: (c.net || 20) + ' MB/s', color: '#a05adc' },
  ]
})

function metricColor(type: string, val: number) {
  if (val >= 90) return '#f24b55'
  if (val >= 70) return '#d99531'
  return type === 'cpu' ? '#3990f1' : '#2bffbc'
}

function statusLabel(s: string) {
  return { running: '运行中', warning: '告警', stopped: '已停止', unknown: '未知' }[s] || s
}

function alarmLabel(l: string) {
  return { critical: '严重', warning: '警告', info: '提示' }[l] || l
}

function openDetail(c: any) {
  detailContainer.value = c
  detailVisible.value = true
}

async function loadData() {
  loading.value = true
  try {
    const res = await monitorApi.status()
    const services = Array.isArray(res.data) ? res.data : []
    containers.value = services.length ? services.map((service: any, index: number) => ({
      id: index + 1,
      name: service.name,
      image: service.name,
      port: service.port ?? '--',
      status: service.status,
      cpu: service.cpu ?? 0,
      mem: service.mem ?? 0,
      uptime: service.uptime ?? '--',
      startTime: service.startTime ?? '--',
      disk: service.disk ?? 30,
      net: service.net ?? 20,
      recentLog: service.recentLog ?? '暂无日志'
    })) : mockContainers()
    alarms.value = mockAlarms()
  } catch {
    containers.value = mockContainers()
    alarms.value = mockAlarms()
  } finally {
    loading.value = false
  }
}

function mockContainers() {
  const statuses = ['running', 'running', 'running', 'warning', 'stopped']
  return [
    { id: 1, name: '检索引擎 (Elasticsearch)', image: 'elasticsearch:8.11', port: 9200, status: statuses[0], cpu: 34, mem: 62, uptime: '12天3时', startTime: '2024-06-01 08:00', disk: 45, net: 28, recentLog: '[2024-06-13 10:22:01] [INFO] cluster status GREEN\n[2024-06-13 10:21:45] [INFO] index updated: 158 docs added' },
    { id: 2, name: '应用服务 (Node.js)', image: 'node:20-alpine', port: 3000, status: statuses[1], cpu: 18, mem: 41, uptime: '12天3时', startTime: '2024-06-01 08:01', disk: 12, net: 55, recentLog: '[2024-06-13 10:22:05] [INFO] HTTP 200 GET /api/search 238ms' },
    { id: 3, name: '前端服务 (Vite)', image: 'node:20-alpine', port: 5174, status: statuses[2], cpu: 8, mem: 25, uptime: '12天3时', startTime: '2024-06-01 08:02', disk: 5, net: 10, recentLog: '[2024-06-13 10:20:00] [INFO] vite dev server ready' },
    { id: 4, name: '数据库 (PostgreSQL)', image: 'postgres:16', port: 5432, status: statuses[3], cpu: 78, mem: 85, uptime: '12天2时', startTime: '2024-06-01 08:03', disk: 72, net: 18, recentLog: '[2024-06-13 10:18:00] [WARN] connection pool near capacity: 95/100' },
    { id: 5, name: '缓存服务 (Redis)', image: 'redis:7-alpine', port: 6379, status: statuses[2], cpu: 5, mem: 32, uptime: '12天3时', startTime: '2024-06-01 08:04', disk: 8, net: 22, recentLog: '[2024-06-13 10:22:10] [INFO] PING received' },
    { id: 6, name: '消息队列 (RabbitMQ)', image: 'rabbitmq:3-management', port: 5672, status: statuses[4], cpu: 0, mem: 0, uptime: '0', startTime: '--', disk: 0, net: 0, recentLog: '[2024-06-13 09:00:00] [ERROR] service stopped unexpectedly' },
  ]
}

function mockAlarms() {
  return [
    { id: 1, level: 'critical', message: 'PostgreSQL 连接池即将耗尽，当前 95/100', container: '数据库 (PostgreSQL)', time: '10:18:00' },
    { id: 2, level: 'warning', message: '检索引擎内存使用超过70%阈值', container: '检索引擎 (Elasticsearch)', time: '10:15:30' },
    { id: 3, level: 'critical', message: 'RabbitMQ 服务意外停止', container: '消息队列 (RabbitMQ)', time: '09:00:00' },
    { id: 4, level: 'info', message: '应用服务完成自动重启，耗时 1.2s', container: '应用服务 (Node.js)', time: '08:30:00' },
  ]
}

onMounted(() => {
  loadData()
  timer = setInterval(() => { if (autoRefresh.value) loadData() }, 15000)
})

onBeforeUnmount(() => { clearInterval(timer) })
</script>

<style lang="scss" scoped>
.monitor-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: $bg-base;
  overflow: hidden;
}

.monitor-header {
  height: 52px;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 16px;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  flex-shrink: 0;
}

.mh-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
  white-space: nowrap;
}

.mh-stats {
  display: flex;
  gap: 20px;
  flex: 1;
}

.mh-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  .mh-stat-val { font-size: 18px; font-weight: 700; line-height: 1.2; }
  .mh-stat-label { font-size: 11px; color: $text-tertiary; }
}

.mh-actions { display: flex; align-items: center; gap: 8px; }
.refresh-hint { font-size: 12px; color: $text-tertiary; }

.hd-btn {
  display: flex; align-items: center; gap: 4px;
  padding: 4px 10px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: 12px;
  font-family: $font-family;
  transition: all $transition-fast;
  &:hover { color: $text-primary; border-color: $primary-color; }
  &.on { border-color: $primary-accent; color: $primary-accent; background: rgba(43,255,188,0.1); }
}

.monitor-body { flex: 1; }

.container-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
  padding: 12px 16px;
}

.container-card {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 14px;
  cursor: pointer;
  transition: all $transition-fast;
  position: relative;
  &:hover { border-color: rgba(57,144,241,0.4); box-shadow: 0 2px 12px rgba(57,144,241,0.1); }
  &.warning { border-color: rgba(217,149,49,0.25); }
  &.stopped { border-color: rgba(242,75,85,0.2); opacity: 0.7; }
}

.cc-status-dot {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.status-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  &.running { background: $color-normal; box-shadow: 0 0 6px $color-normal; animation: pulse 2s infinite; }
  &.warning { background: $color-warning; box-shadow: 0 0 6px $color-warning; animation: pulse 1s infinite; }
  &.stopped { background: $color-critical; }
  &.unknown { background: $color-offline; }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.cc-status-text {
  font-size: 12px;
  &.running { color: $color-normal; }
  &.warning { color: $color-warning; }
  &.stopped { color: $color-critical; }
}

.cc-name { font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; margin-bottom: 3px; }
.cc-image { font-size: 12px; color: $text-tertiary; margin-bottom: 10px; font-family: monospace; }

.cc-metrics { display: flex; flex-direction: column; gap: 6px; }

.metric-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.metric-label { font-size: 12px; color: $text-tertiary; width: 30px; }

.metric-bar {
  flex: 1;
  height: 4px;
  background: rgba(32,64,130,0.3);
  border-radius: 2px;
  overflow: hidden;
}

.metric-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.5s ease;
}

.metric-val { font-size: 12px; width: 36px; text-align: right; }

.cc-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 12px;
  color: $text-tertiary;
}

.cc-port { font-family: monospace; color: $primary-color; }

.alarm-section {
  padding: 0 16px 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
  margin-bottom: 10px;
  padding-left: 10px;
  border-left: 3px solid $primary-color;
}

.alarm-list { display: flex; flex-direction: column; gap: 6px; }

.alarm-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-sm;
  border-left: 3px solid transparent;
  &.critical { border-left-color: $color-critical; .alarm-icon { color: $color-critical; } }
  &.warning { border-left-color: $color-warning; .alarm-icon { color: $color-warning; } }
  &.info { border-left-color: $primary-color; .alarm-icon { color: $primary-color; } }
}

.alarm-icon { flex-shrink: 0; }
.alarm-body { flex: 1; min-width: 0; }
.alarm-msg { font-size: $font-size-sm; color: $text-primary; }
.alarm-meta { font-size: 12px; color: $text-tertiary; margin-top: 2px; }

.alarm-level-badge {
  font-size: 12px; padding: 2px 8px; border-radius: 3px; flex-shrink: 0;
  &.critical { background: rgba(242,75,85,0.15); color: $color-critical; }
  &.warning { background: rgba(217,149,49,0.15); color: $color-warning; }
  &.info { background: rgba(57,144,241,0.1); color: $primary-color; }
}

.container-detail { padding: 4px; }
.cd-sec { margin-bottom: 16px; }
.cd-title { font-size: $font-size-base; font-weight: $font-weight-title; color: $table-header-text; margin-bottom: 8px; }
.cd-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid rgba(32,64,130,0.2); font-size: $font-size-sm; span:first-child { color: $text-tertiary; } span:last-child { color: $text-primary; } }

.cd-metric {
  display: flex; align-items: center; gap: 8px; padding: 5px 0;
  .dm-label { width: 60px; font-size: 12px; color: $text-tertiary; }
  .dm-bar { flex: 1; height: 5px; background: rgba(32,64,130,0.3); border-radius: 3px; overflow: hidden; }
  .dm-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }
  .dm-val { width: 60px; font-size: 12px; text-align: right; }
}

.detail-log {
  background: rgba(3,20,45,0.6);
  border: 1px solid rgba(32,64,130,0.3);
  border-radius: $radius-sm;
  padding: 8px 10px;
  font-size: 12px;
  color: $text-secondary;
  font-family: monospace;
  white-space: pre-wrap;
  max-height: 120px;
  overflow-y: auto;
}

.lv-badge {
  font-size: 12px; padding: 2px 7px; border-radius: 3px;
  &.running { background: rgba(0,255,180,0.1); color: $color-normal; }
  &.warning { background: rgba(217,149,49,0.1); color: $color-warning; }
  &.stopped { background: rgba(242,75,85,0.1); color: $color-critical; }
}
</style>
