<template>
  <div class="log-search-page">
    <!-- 搜索条件区 -->
    <div class="log-search-bar">
      <div class="lsb-row">
        <!-- 日志类型 tabs -->
        <div class="log-type-tabs">
          <button v-for="t in logTypes" :key="t.key" class="lt-tab" :class="{ active: currType === t.key }" @click="switchType(t.key)">
            <el-icon><component :is="t.icon" /></el-icon> {{ t.label }}
          </button>
        </div>
        <div class="lsb-spacer"></div>
        <el-date-picker v-model="dateRange" type="datetimerange" size="small" range-separator="~"
          start-placeholder="开始时间" end-placeholder="结束时间" value-format="YYYY-MM-DD HH:mm:ss" />
        <button class="search-btn" :class="{ searching: loading }" @click="doSearch">
          <el-icon><Search /></el-icon> 检索
        </button>
        <button class="reset-btn" @click="resetSearch">重置</button>
      </div>

      <div class="lsb-row lsb-row2">
        <!-- 关键词 -->
        <div class="input-group">
          <span class="ig-label">关键词</span>
          <input v-model="keyword" class="log-input" placeholder="输入关键词（支持多词空格分隔）" @keyup.enter="doSearch" />
        </div>

        <!-- 正则 -->
        <div class="input-group">
          <span class="ig-label">正则</span>
          <input v-model="regexStr" class="log-input regex-input" placeholder="正则表达式（如 ERROR|WARN\d+ ）" @blur="validateRegex" />
          <span class="regex-status" :class="regexValid === true ? 'ok' : regexValid === false ? 'err' : ''">
            {{ regexValid === true ? ' 有效' : regexValid === false ? ' 无效' : '' }}
          </span>
        </div>

        <!-- 日志级别 -->
        <div class="level-checks">
          <span class="ig-label">级别</span>
          <label v-for="l in logLevels" :key="l.key" class="level-check" :style="{ '--lc': l.color }">
            <input type="checkbox" v-model="selectedLevels" :value="l.key" />
            {{ l.key }}
          </label>
        </div>
      </div>
    </div>

    <!-- 结果统计 -->
    <div class="log-stats" v-if="!loading || results.length">
      <span>共 <b style="color:#3990f1">{{ total }}</b> 条</span>
      <span v-for="lv in levelCounts" :key="lv.key" class="lv-stat" :style="{ color: lv.color }">
        {{ lv.key }}: {{ lv.count }}
      </span>
      <div style="flex:1"></div>
      <button class="action-btn" @click="exportLogs"><el-icon><Download /></el-icon> 导出</button>
    </div>

    <!-- 日志表格 -->
    <el-scrollbar class="log-table-wrap">
      <table class="log-table">
        <thead>
          <tr>
            <th style="width:160px">时间</th>
            <th style="width:72px">级别</th>
            <th style="width:130px">来源/模块</th>
            <th>内容</th>
            <th style="width:70px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in results"
            :key="i"
            class="log-row"
            :class="row.level"
            @click="openDetail(row)"
          >
            <td class="td-time">{{ row.time }}</td>
            <td class="td-level">
              <span class="lv-badge" :class="row.level">{{ row.level }}</span>
            </td>
            <td class="td-source">{{ row.source }}</td>
            <td class="td-content" v-html="highlightLog(row.content)"></td>
            <td class="td-op">
              <button class="op-btn" @click.stop="openDetail(row)"><el-icon><ZoomIn /></el-icon></button>
            </td>
          </tr>
          <tr v-if="!results.length && !loading">
            <td colspan="5" class="empty-row">暂无日志数据</td>
          </tr>
        </tbody>
      </table>

      <div v-if="loading" class="log-loading">
        <el-icon class="spin"><Loading /></el-icon> 检索中...
      </div>
    </el-scrollbar>

    <!-- 分页 -->
    <div class="log-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @change="doSearch"
      />
    </div>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailVisible" title="日志详情" direction="rtl" size="480px" class="log-drawer">
      <div v-if="detailRow" class="log-detail">
        <div class="ld-row">
          <span class="ld-key">时间</span>
          <span class="ld-val">{{ detailRow.time }}</span>
        </div>
        <div class="ld-row">
          <span class="ld-key">级别</span>
          <span class="lv-badge" :class="detailRow.level">{{ detailRow.level }}</span>
        </div>
        <div class="ld-row">
          <span class="ld-key">来源</span>
          <span class="ld-val">{{ detailRow.source }}</span>
        </div>
        <div class="ld-row">
          <span class="ld-key">模块</span>
          <span class="ld-val">{{ detailRow.module }}</span>
        </div>
        <div class="ld-row">
          <span class="ld-key">内容</span>
        </div>
        <pre class="log-full-content">{{ detailRow.fullContent }}</pre>
        <div v-if="detailRow.trace" class="ld-row">
          <span class="ld-key">追踪ID</span>
          <span class="ld-val trace-id">{{ detailRow.trace }}</span>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { logApi } from '@/api'

const keyword = ref('')
const regexStr = ref('')
const regexValid = ref<boolean | null>(null)
const dateRange = ref<[string, string] | null>(null)
const currType = ref('all')
const selectedLevels = ref(['INFO', 'WARN', 'ERROR', 'DEBUG'])
const loading = ref(false)
const results = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const detailVisible = ref(false)
const detailRow = ref<any>(null)

const logTypes = [
  { key: 'all', label: '全部', icon: 'Tickets' },
  { key: 'operation', label: '操作', icon: 'Pointer' },
  { key: 'error', label: '错误', icon: 'CircleCloseFilled' },
  { key: 'access', label: '访问', icon: 'Connection' },
  { key: 'alarm', label: '报警', icon: 'Bell' },
  { key: 'maintenance', label: '检修', icon: 'Tools' },
]

const logLevels = [
  { key: 'INFO', color: '#3990f1' },
  { key: 'WARN', color: '#d99531' },
  { key: 'ERROR', color: '#f24b55' },
  { key: 'DEBUG', color: '#7f99be' },
]

const levelCounts = computed(() => {
  const cnt: Record<string, number> = { INFO: 0, WARN: 0, ERROR: 0, DEBUG: 0 }
  results.value.forEach(r => { cnt[r.level] = (cnt[r.level] || 0) + 1 })
  return logLevels.map(l => ({ ...l, count: cnt[l.key] || 0 }))
})

function validateRegex() {
  if (!regexStr.value) { regexValid.value = null; return }
  try { new RegExp(regexStr.value); regexValid.value = true }
  catch { regexValid.value = false }
}

function switchType(k: string) {
  currType.value = k
  doSearch()
}

function highlightLog(text: string) {
  let t = text
  if (keyword.value) {
    keyword.value.split(/\s+/).filter(Boolean).forEach(kw => {
      const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      t = t.replace(new RegExp(esc, 'gi'), m => `<mark class="hl">${m}</mark>`)
    })
  }
  if (regexStr.value && regexValid.value) {
    try {
      t = t.replace(new RegExp(regexStr.value, 'g'), m => `<mark class="regex-hl">${m}</mark>`)
    } catch {}
  }
  return t
}

async function doSearch() {
  loading.value = true
  try {
    const res = await logApi.search({ keyword: keyword.value, type: currType.value, levels: selectedLevels.value, page: page.value, size: pageSize.value })
    results.value = res.data?.items || mockLogs()
    total.value = res.data?.total || 256
  } catch {
    results.value = mockLogs()
    total.value = 256
  } finally {
    loading.value = false
  }
}

function mockLogs() {
  const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG']
  const sources = ['API网关', '认证服务', '检索引擎', '文件服务', '监控服务']
  const contents = [
    '用户 admin 登录系统成功，IP: 192.168.1.100',
    '检索请求处理完成，耗时 238ms，返回 42 条结果',
    '数据库连接池耗尽，当前连接数: 100/100，等待超时',
    '文件上传失败: 权限不足 /data/files/doc.pdf',
    '系统内存使用率超过阈值: 87%，触发告警',
    '定时任务 log-cleanup 执行成功，清理 1.2GB 旧日志',
    '接收到未知API请求: POST /api/unknown，已拒绝',
    '检索引擎索引更新完成，新增文档 158 条',
  ]
  return Array.from({ length: pageSize.value }, (_, i) => {
    const lv = levels[Math.floor(Math.random() * levels.length)]
    const d = new Date(Date.now() - i * 60000 * 3)
    return {
      id: i,
      level: lv,
      time: d.toISOString().replace('T', ' ').slice(0, 19),
      source: sources[i % sources.length],
      module: ['core', 'search', 'auth', 'file'][i % 4],
      content: contents[i % contents.length],
      fullContent: contents[i % contents.length] + '\n\n详细堆栈:\nat Service.handle (/app/service.js:45:12)\nat Router.process (/app/router.js:112:8)',
      trace: `trace-${Math.random().toString(36).slice(2, 10)}`,
    }
  })
}

function resetSearch() {
  keyword.value = ''; regexStr.value = ''; regexValid.value = null
  dateRange.value = null; selectedLevels.value = ['INFO', 'WARN', 'ERROR', 'DEBUG']
  currType.value = 'all'; page.value = 1
  doSearch()
}

function openDetail(row: any) {
  detailRow.value = row
  detailVisible.value = true
}

function exportLogs() {
  ElMessage.success('日志导出中...')
}

onMounted(doSearch)
</script>

<style lang="scss" scoped>
.log-search-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: $bg-base;
  overflow: hidden;
}

.log-search-bar {
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  padding: 10px 16px;
  flex-shrink: 0;
}

.lsb-row {
  display: flex;
  align-items: center;
  gap: 10px;
  &.lsb-row2 { margin-top: 10px; flex-wrap: wrap; }
}

.lsb-spacer { flex: 1; }

.log-type-tabs { display: flex; gap: 0; }
.lt-tab {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 12px;
  border: 1px solid $btn-border;
  border-right: none;
  background: $btn-fill;
  color: $text-secondary;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;
  &:first-child { border-radius: $radius-sm 0 0 $radius-sm; }
  &:last-child { border-radius: 0 $radius-sm $radius-sm 0; border-right: 1px solid $btn-border; }
  &:hover { color: $text-primary; }
  &.active { background: rgba(57,144,241,0.18); color: $primary-color; border-color: rgba(57,144,241,0.4); }
}

.search-btn {
  display: flex; align-items: center; gap: 4px;
  padding: 6px 14px;
  background: $primary-color;
  border: none;
  color: #fff;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  &:hover { background: #5ba7f5; }
  &.searching { opacity: 0.7; }
}

.reset-btn {
  padding: 5px 12px;
  border: 1px solid $btn-border;
  background: transparent;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  &:hover { color: $text-primary; border-color: $primary-color; }
}

.input-group { display: flex; align-items: center; gap: 6px; }
.ig-label { font-size: $font-size-sm; color: $table-header-text; white-space: nowrap; }

.log-input {
  height: 30px;
  border: 1px solid $input-border;
  background: $input-bg;
  color: $text-primary;
  border-radius: $radius-sm;
  padding: 0 10px;
  font-size: $font-size-sm;
  outline: none;
  font-family: $font-family;
  width: 220px;
  transition: border-color $transition-fast;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.regex-input { font-family: monospace; width: 200px; }
.regex-status { font-size: 12px; &.ok { color: $color-normal; } &.err { color: $color-critical; } }

.level-checks { display: flex; align-items: center; gap: 10px; }

.level-check {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: $font-size-sm;
  color: var(--lc);
  cursor: pointer;
  user-select: none;
  input { accent-color: var(--lc); cursor: pointer; }
}

.log-stats {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 16px;
  background: rgba(14,29,56,0.3);
  border-bottom: 1px solid rgba(32,64,130,0.2);
  font-size: $font-size-sm;
  color: $text-secondary;
  flex-shrink: 0;
}

.lv-stat { font-size: 12px; }
.action-btn { display: flex; align-items: center; gap: 4px; padding: 4px 10px; border: 1px solid $btn-border; background: $btn-fill; color: $text-secondary; border-radius: $radius-sm; cursor: pointer; font-size: 12px; font-family: $font-family; transition:all $transition-fast; &:hover { color: $text-primary; border-color: $primary-color; } }

.log-table-wrap { flex: 1; }

.log-table {
  width: 100%;
  border-collapse: collapse;
  font-size: $font-size-sm;
  tbody { background: transparent; }

  thead tr {
    background: $table-header-bg;
    th {
      padding: 8px 12px;
      color: $table-header-text;
      font-weight: $font-weight-title;
      border-bottom: 1px solid rgba(32,64,130,0.4);
      text-align: left;
      white-space: nowrap;
    }
  }
}

.log-row {
  border-bottom: 1px solid rgba(20,40,75,0.4);
  cursor: pointer;
  transition: background $transition-fast;
  &:hover { background: rgba(14,29,56,0.5); }
  &.ERROR { td.td-content { color: rgba(242,75,85,0.9); } background: rgba(242,75,85,0.04); }
  &.WARN { td.td-content { color: rgba(217,149,49,0.9); } }
  td { padding: 7px 12px; vertical-align: middle; color: $text-secondary; }
}

.td-time { font-size: 12px; color: $text-tertiary; white-space: nowrap; font-family: monospace; }
.td-source { font-size: 12px; color: $text-tertiary; white-space: nowrap; }
.td-content { max-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: monospace; font-size: 12px; }

.lv-badge {
  padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: 700;
  &.INFO { background: rgba(57,144,241,0.15); color: #3990f1; }
  &.WARN { background: rgba(217,149,49,0.15); color: #d99531; }
  &.ERROR { background: rgba(242,75,85,0.15); color: #f24b55; }
  &.DEBUG { background: rgba(127,153,190,0.1); color: #7f99be; }
}

.td-op { text-align: center; }
.op-btn { width: 26px; height: 26px; border: 1px solid $btn-border; background: $btn-fill; color: $text-secondary; border-radius: $radius-sm; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all $transition-fast; &:hover { border-color: $primary-color; color: $primary-color; } }

.empty-row { text-align: center; padding: 40px; color: $text-tertiary; }
.log-loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 30px; color: $text-secondary; font-size: $font-size-sm; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.log-pagination { padding: 10px 16px; border-top: 1px solid rgba(32,64,130,0.3); display: flex; justify-content: flex-end; flex-shrink: 0; background: rgba(14,29,56,0.2); }

.log-detail { padding: 4px 0; }
.ld-row { display: flex; align-items: flex-start; gap: 10px; padding: 8px 0; border-bottom: 1px solid rgba(32,64,130,0.2); }
.ld-key { font-size: $font-size-sm; color: $table-header-text; width: 60px; flex-shrink: 0; }
.ld-val { font-size: $font-size-sm; color: $text-primary; }
.trace-id { font-family: monospace; color: $primary-accent; }

.log-full-content {
  background: rgba(3,20,45,0.6);
  border: 1px solid rgba(32,64,130,0.4);
  border-radius: $radius-sm;
  padding: 10px 12px;
  font-size: 12px;
  color: $text-secondary;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 6px 0 10px;
  max-height: 300px;
  overflow-y: auto;
}

:deep(.hl) { background: rgba(57,144,241,0.25); color: $primary-color; border-radius: 2px; padding: 0 1px; }
:deep(.regex-hl) { background: rgba(217,149,49,0.2); color: $primary-warm; border-radius: 2px; padding: 0 1px; }
</style>
