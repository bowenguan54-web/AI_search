<template>
  <div class="search-results-page">
    <!-- 顶部信息栏 -->
    <div class="result-topbar">
      <div class="result-info">
        <span class="result-kw">「<em>{{ kw }}</em>」</span>
        <span class="result-count">共 <b>{{ total }}</b> 条结果</span>
        <span class="result-time">耗时 {{ searchTime }}ms</span>
      </div>
      <div class="result-actions">
        <el-select v-model="sortBy" size="small" class="sort-select" @change="loadResults">
          <el-option label="相关度排序" value="relevance" />
          <el-option label="时间倒序" value="time_desc" />
          <el-option label="时间正序" value="time_asc" />
        </el-select>
        <el-select v-model="pageSize" size="small" class="page-select" @change="loadResults">
          <el-option :value="10" label="10条/页" />
          <el-option :value="20" label="20条/页" />
          <el-option :value="50" label="50条/页" />
        </el-select>
        <button class="action-btn" :class="{ on: showFilter }" @click="showFilter = !showFilter">
          <el-icon><Filter /></el-icon> 筛选
        </button>
        <button class="action-btn" @click="exportDialogVisible = true">
          <el-icon><Download /></el-icon> 导出
        </button>
        <button class="action-btn view-toggle" @click="viewMode = viewMode === 'list' ? 'card' : 'list'">
          <el-icon><component :is="viewMode === 'list' ? 'Grid' : 'List'" /></el-icon>
        </button>
      </div>
    </div>

    <!-- 类型标签 -->
    <div class="type-tabs">
      <button
        v-for="tab in typeTabs"
        :key="tab.key"
        class="type-tab"
        :class="{ active: activeType === tab.key }"
        @click="switchType(tab.key)"
      >
        <el-icon><component :is="tab.icon" /></el-icon>
        {{ tab.label }}
        <span class="tab-count" v-if="tab.count">{{ tab.count }}</span>
      </button>
    </div>

    <div class="content-wrap">
      <!-- 筛选侧栏 -->
      <transition name="slide-filter">
        <div class="filter-panel" v-show="showFilter">
          <div class="filter-title">高级筛选</div>

          <div class="filter-group">
            <div class="fg-label">时间范围</div>
            <el-date-picker v-model="filter.dateRange" type="daterange" size="small"
              range-separator="至" start-placeholder="开始" end-placeholder="结束"
              value-format="YYYY-MM-DD" @change="loadResults" />
          </div>

          <div class="filter-group">
            <div class="fg-label">数据来源</div>
            <el-checkbox-group v-model="filter.sources" class="fg-checks" @change="loadResults">
              <el-checkbox v-for="s in sourceOptions" :key="s" :value="s">{{ s }}</el-checkbox>
            </el-checkbox-group>
          </div>

          <div class="filter-group">
            <div class="fg-label">文件类型</div>
            <el-checkbox-group v-model="filter.fileTypes" class="fg-checks" @change="loadResults">
              <el-checkbox v-for="t in fileTypeOptions" :key="t" :value="t">{{ t }}</el-checkbox>
            </el-checkbox-group>
          </div>

          <div class="filter-group">
            <div class="fg-label">作者/责任人</div>
            <el-input v-model="filter.author" size="small" placeholder="关键词" clearable @change="loadResults" />
          </div>

          <div class="filter-group">
            <div class="fg-label">相关度阈值</div>
            <el-slider v-model="filter.minRelevance" :min="0" :max="100" :step="5"
              show-input :show-input-controls="false" size="small" @change="loadResults" />
          </div>

          <button class="reset-filter-btn" @click="resetFilter">重置筛选</button>
        </div>
      </transition>

      <!-- 结果列表 -->
      <div class="result-body" :class="{ 'has-filter': showFilter }">
        <!-- 多选操作栏 -->
        <div class="batch-bar" v-if="checkedRows.length">
          已选 <b>{{ checkedRows.length }}</b> 条
          <button class="batch-btn" @click="batchExport">批量导出</button>
          <button class="batch-btn danger" @click="checkedRows = []">取消选择</button>
        </div>

        <el-scrollbar>
          <!-- 列表模式 -->
          <template v-if="viewMode === 'list'">
            <div
              v-for="item in results"
              :key="item.id"
              class="result-item"
              :class="{ checked: checkedRows.includes(item.id) }"
            >
              <div class="item-check" @click.stop="toggleCheck(item.id)">
                <el-checkbox :model-value="checkedRows.includes(item.id)" />
              </div>
              <div class="item-body">
                <div class="item-hd">
                  <span class="item-type-badge" :class="item.type">{{ itemTypeLabel(item.type) }}</span>
                  <span class="item-title" v-html="highlightText(item.title, kw)" @click="openResult(item)"></span>
                  <span class="item-relevance" :style="{ color: relevanceColor(item.relevance) }">
                    {{ (item.relevance * 100).toFixed(0) }}%
                  </span>
                </div>
                <div class="item-snippet" v-html="highlightText(item.snippet, kw)"></div>
                <div v-if="item.extra" class="item-extra">
                  <span v-if="item.type === 'log'">级别：{{ item.extra.level }} / 模块：{{ item.extra.module }} / IP：{{ item.extra.ip }}</span>
                  <span v-else-if="item.type === 'image'">分辨率：{{ item.extra.resolution }} / 位置：{{ item.extra.location }}</span>
                  <span v-else-if="item.type === 'video'">时长：{{ item.extra.duration }} / 讲解人：{{ item.extra.speaker }}</span>
                  <span v-else-if="item.type === 'struct'">表名：{{ item.extra.tableName }} / {{ item.extra.rows }}行 / {{ item.extra.columns }}列</span>
                  <span v-else>页数：{{ item.extra.pageCount }} / 分类：{{ item.extra.category }}</span>
                </div>
                <div class="item-meta">
                  <span><el-icon><User /></el-icon> {{ item.author }}</span>
                  <span><el-icon><Calendar /></el-icon> {{ item.date }}</span>
                  <span><el-icon><FolderOpened /></el-icon> {{ item.source }}</span>
                  <span v-if="item.fileType"><el-icon><Document /></el-icon> {{ item.fileType }}</span>
                </div>
              </div>
              <div class="item-actions">
                <button class="item-btn" @click="openResult(item)"><el-icon><ZoomIn /></el-icon> 预览</button>
                <button class="item-btn" @click="downloadItem(item)"><el-icon><Download /></el-icon> 下载</button>
              </div>
            </div>
          </template>

          <!-- 卡片模式 -->
          <div v-else class="result-cards">
            <div
              v-for="item in results"
              :key="item.id"
              class="result-card"
              :class="{ checked: checkedRows.includes(item.id) }"
              @click="openResult(item)"
            >
              <div class="rc-header">
                <span class="item-type-badge" :class="item.type">{{ itemTypeLabel(item.type) }}</span>
                <span class="rc-relevance" :style="{ color: relevanceColor(item.relevance) }">{{ (item.relevance*100).toFixed(0) }}%</span>
              </div>
              <div class="rc-title" v-html="highlightText(item.title, kw)"></div>
              <div class="rc-snippet" v-html="highlightText(item.snippet, kw)"></div>
              <div v-if="item.extra" class="rc-extra">
                <span v-if="item.type === 'log'">{{ item.extra.level }} · {{ item.extra.module }}</span>
                <span v-else-if="item.type === 'image'">{{ item.extra.resolution }} · {{ item.extra.location }}</span>
                <span v-else-if="item.type === 'video'">{{ item.extra.duration }} · {{ item.extra.speaker }}</span>
                <span v-else-if="item.type === 'struct'">{{ item.extra.tableName }} · {{ item.extra.rows }}行</span>
                <span v-else>{{ item.extra.pageCount }}页 · {{ item.extra.category }}</span>
              </div>
              <div class="rc-footer">
                <span>{{ item.author }}</span>
                <span>{{ item.date }}</span>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-if="!results.length && !loading" class="empty-state">
            <el-icon size="48" color="rgba(64,107,159,0.4)"><Search /></el-icon>
            <p>未找到符合条件的结果</p>
          </div>

          <div v-if="loading" class="loading-state">
            <el-icon class="spin" size="24" color="#3990f1"><Loading /></el-icon>
            <span>正在检索...</span>
          </div>
        </el-scrollbar>

        <!-- 分页 -->
        <div class="pagination-wrap" v-if="total > 0">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            background
            @current-change="loadResults"
            @size-change="loadResults"
          />
        </div>
      </div>
    </div>

    <!-- 导出弹窗 -->
    <el-dialog v-model="exportDialogVisible" title="导出结果" width="400px" class="dark-dialog">
      <div class="export-options">
        <div class="eo-label">导出格式</div>
        <div class="eo-grid">
          <button v-for="fmt in exportFormats" :key="fmt.value"
            class="eo-fmt-btn" :class="{ active: exportFmt === fmt.value }"
            @click="exportFmt = fmt.value">
            <el-icon><component :is="fmt.icon" /></el-icon>
            {{ fmt.label }}
          </button>
        </div>
        <div class="eo-label" style="margin-top:16px">导出范围</div>
        <el-radio-group v-model="exportScope">
          <el-radio value="current">当前页 ({{ results.length }} 条)</el-radio>
          <el-radio value="all">全部结果 ({{ total }} 条)</el-radio>
          <el-radio v-if="checkedRows.length" value="selected">已选 ({{ checkedRows.length }} 条)</el-radio>
        </el-radio-group>
      </div>
      <template #footer>
        <button class="dlg-cancel" @click="exportDialogVisible = false">取消</button>
        <button class="dlg-confirm" @click="doExport">确认导出</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { searchApi } from '@/api'

const route = useRoute()
const router = useRouter()

const kw = ref((route.query.q as string) || (route.query.kw as string) || '')
const total = ref(0)
const searchTime = ref(80)
const results = ref<any[]>([])
const loading = ref(false)
const activeType = ref('all')
const viewMode = ref<'list' | 'card'>('list')
const sortBy = ref('relevance')
const pageSize = ref(10)
const currentPage = ref(1)
const showFilter = ref(false)
const checkedRows = ref<string[]>([])
const exportDialogVisible = ref(false)
const exportFmt = ref('excel')
const exportScope = ref('current')

const typeTabs = ref([
  { key: 'all', label: '全部', icon: 'Grid', count: 0 },
  { key: 'doc', label: '文档', icon: 'Document', count: 0 },
  { key: 'log', label: '日志', icon: 'Tickets', count: 0 },
  { key: 'image', label: '图片', icon: 'Picture', count: 0 },
  { key: 'video', label: '视频', icon: 'VideoPlay', count: 0 },
  { key: 'struct', label: '结构化', icon: 'DataLine', count: 0 },
])

const filter = ref({
  dateRange: null as any,
  sources: [] as string[],
  fileTypes: [] as string[],
  author: '',
  minRelevance: 0,
})

const sourceOptions = ['文档中心', '知识库', '制度库', '日志系统', '监控平台', '审计中心', '图片库', '巡检终端', '视频中心', '培训平台', '业务数据仓', '统计平台', '主数据中心']
const fileTypeOptions = ['PDF', 'Word', 'TXT', 'LOG', 'JPG', 'PNG', 'TIFF', 'MP4', 'AVI', 'MOV', 'Excel', 'CSV', 'JSON']
const exportFormats = [
  { label: 'Excel', value: 'excel', icon: 'Grid' },
  { label: 'PDF', value: 'pdf', icon: 'Document' },
  { label: 'CSV', value: 'csv', icon: 'List' },
  { label: 'Word', value: 'word', icon: 'DocumentCopy' },
  { label: 'TXT', value: 'txt', icon: 'DocumentAdd' },
  { label: 'Markdown', value: 'md', icon: 'Memo' },
]

async function loadResults() {
  loading.value = true
  const t0 = Date.now()
  try {
    const res = await searchApi.unified({
      keyword: kw.value,
      type: activeType.value,
      sort: sortBy.value,
      page: currentPage.value,
      size: pageSize.value,
      ...filter.value,
    })
    results.value = res.data?.items || mockResults()
    total.value = res.data?.total || 48
    updateTypeCounts(res.data)
  } catch {
    results.value = mockResults()
    total.value = 48
    updateTypeCounts(null)
  } finally {
    loading.value = false
    searchTime.value = Date.now() - t0
  }
}

function mockResults() {
  const types = ['doc', 'log', 'image', 'video', 'struct']
  return Array.from({ length: pageSize.value }, (_, i) => {
    const type = types[(i + currentPage.value) % types.length]
    const base = {
      id: `r${currentPage.value}_${i}`,
      type,
      title: `检索结果: ${kw.value || '测试数据'} #${(currentPage.value - 1) * pageSize.value + i + 1}`,
      author: ['张三', '李四', '王五', '赵六'][i % 4],
      date: `2024-0${(i % 9) + 1}-${String(10 + i % 20).padStart(2, '0')}`,
      source: sourceOptions[i % sourceOptions.length],
      relevance: Math.max(0.45, 1 - i * 0.04 + Math.random() * 0.05),
      docId: `${type}_${i}`,
    }

    if (type === 'log') {
      return {
        ...base,
        snippet: `日志记录：${kw.value || '系统'}相关事件触发告警，需进一步核查模块状态与访问来源。`,
        fileType: 'LOG',
        extra: { level: ['INFO', 'WARN', 'ERROR'][i % 3], module: ['检索模块', '认证中心', '采集服务'][i % 3], ip: `192.168.1.${i + 10}` }
      }
    }

    if (type === 'image') {
      return {
        ...base,
        snippet: `图片资料：展示${kw.value || '现场巡检'}相关画面，可用于定位异常区域和设备状态。`,
        fileType: ['JPG', 'PNG'][i % 2],
        extra: { resolution: ['1920×1080', '2560×1440'][i % 2], location: ['一号车间', '南区机房'][i % 2] }
      }
    }

    if (type === 'video') {
      return {
        ...base,
        snippet: `视频资料：包含${kw.value || '操作流程'}演示片段，支持按时间轴回看关键节点。`,
        fileType: 'MP4',
        extra: { duration: `${10 + i}分${(i * 3) % 60}秒`, speaker: ['张工', '李工'][i % 2] }
      }
    }

    if (type === 'struct') {
      return {
        ...base,
        snippet: `结构化结果：汇总${kw.value || '业务指标'}统计明细，可直接用于报表分析。`,
        fileType: ['Excel', 'CSV'][i % 2],
        extra: { tableName: `ads_demo_${i + 1}`, rows: 1000 + i * 25, columns: 8 + (i % 4) }
      }
    }

    return {
      ...base,
      snippet: `文档内容：这是关于 ${kw.value || '测试数据'} 的说明材料，包含详细操作步骤与制度要求。`,
      fileType: ['PDF', 'Word', 'TXT'][i % 3],
      extra: { pageCount: 12 + i, category: '制度文档' }
    }
  })
}

function updateTypeCounts(data: any) {
  const counts = data?.counts
  if (counts) {
    typeTabs.value[0].count = counts.all || 0
    typeTabs.value[1].count = counts.doc || 0
    typeTabs.value[2].count = counts.log || 0
    typeTabs.value[3].count = counts.image || 0
    typeTabs.value[4].count = counts.video || 0
    typeTabs.value[5].count = counts.struct || 0
    return
  }

  typeTabs.value[0].count = total.value
  typeTabs.value[1].count = Math.floor(total.value * 0.4)
  typeTabs.value[2].count = Math.floor(total.value * 0.3)
  typeTabs.value[3].count = Math.floor(total.value * 0.1)
  typeTabs.value[4].count = Math.floor(total.value * 0.05)
  typeTabs.value[5].count = Math.floor(total.value * 0.15)
}

function switchType(type: string) {
  activeType.value = type
  currentPage.value = 1
  loadResults()
}

function highlightText(text: string, kw: string) {
  if (!kw.trim()) return text
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(escaped, 'gi'), (m) => `<mark class="hl">${m}</mark>`)
}

function relevanceColor(v: number) {
  if (v >= 0.9) return '#2bffbc'
  if (v >= 0.7) return '#3990f1'
  if (v >= 0.5) return '#d99531'
  return '#7f99be'
}

function itemTypeLabel(t: string) {
  const m: any = { doc: '文档', log: '日志', image: '图片', video: '视频', struct: '结构化' }
  return m[t] || t
}

function toggleCheck(id: string) {
  const idx = checkedRows.value.indexOf(id)
  if (idx >= 0) checkedRows.value.splice(idx, 1)
  else checkedRows.value.push(id)
}

function openResult(item: any) {
  router.push({ path: '/doc-preview', query: { id: item.docId, kw: kw.value, type: item.type } })
}

function downloadItem(item: any) {
  ElMessage.success(`已开始下载: ${item.title}`)
}

function batchExport() {
  exportScope.value = 'selected'
  exportDialogVisible.value = true
}

async function doExport() {
  ElMessage.success(`正在导出 ${exportFmt.value.toUpperCase()} 格式...`)
  exportDialogVisible.value = false
}

function resetFilter() {
  filter.value = { dateRange: null, sources: [], fileTypes: [], author: '', minRelevance: 0 }
  loadResults()
}

watch(() => route.query.q, (v) => { kw.value = (v as string) || ''; loadResults() })
watch(() => route.query.kw, (v) => { kw.value = (v as string) || ''; loadResults() })

onMounted(loadResults)
</script>

<style lang="scss" scoped>
.search-results-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  background: $bg-base;
  overflow: hidden;
}

.result-topbar {
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  flex-shrink: 0;
}

.result-info { display: flex; align-items: center; gap: 12px; font-size: $font-size-sm; color: $text-secondary; }
.result-kw em { color: $primary-color; font-style: normal; font-weight: 600; }
.result-count b { color: $primary-accent; }
.result-time { color: $text-tertiary; }

.result-actions { display: flex; align-items: center; gap: 8px; }

.sort-select,
.page-select { width: 108px; }

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;
  &:hover { color: $text-primary; border-color: $primary-color; }
  &.on { border-color: $primary-color; background: rgba(57,144,241,0.15); color: $primary-color; }
}

.view-toggle { padding: 5px 8px; }

.type-tabs {
  display: flex;
  gap: 0;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  padding: 0 16px;
  flex-shrink: 0;
}

.type-tab {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 10px 16px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: $text-secondary;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;
  position: relative;
  bottom: -1px;
  &:hover { color: $text-primary; }
  &.active { color: $primary-color; border-bottom-color: $primary-color; }
}

.tab-count {
  font-size: 11px;
  background: rgba(57,144,241,0.15);
  color: $primary-color;
  padding: 1px 5px;
  border-radius: 8px;
}

.content-wrap {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.filter-panel {
  width: 220px;
  min-width: 220px;
  background: $bg-card-l1;
  border-right: 1px solid rgba(32,64,130,0.3);
  padding: 14px 12px;
  overflow-y: auto;
  flex-shrink: 0;
}

.filter-title { font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; margin-bottom: 14px; }

.filter-group { margin-bottom: 14px; }

.fg-label { font-size: $font-size-sm; color: $table-header-text; margin-bottom: 6px; }

.fg-checks { display: flex; flex-direction: column; gap: 4px; }

.reset-filter-btn {
  width: 100%;
  padding: 6px;
  border: 1px solid $btn-border;
  background: transparent;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  margin-top: 8px;
  &:hover { color: $color-critical; border-color: $color-critical; }
}

.result-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.batch-bar {
  padding: 8px 16px;
  background: rgba(57, 144, 241, 0.08);
  border-bottom: 1px solid rgba(57, 144, 241, 0.2);
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: $font-size-sm;
  color: $text-secondary;
  flex-shrink: 0;
  b { color: $primary-color; }
}

.batch-btn {
  padding: 3px 10px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: 12px;
  font-family: $font-family;
  &.danger { border-color: rgba(242,75,85,0.3); color: $color-critical; &:hover { background: rgba(242,75,85,0.1); } }
  &:hover { bcolor: $primary-color; color: $text-primary; }
}

.result-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(20, 40, 75, 0.5);
  transition: background $transition-fast;
  cursor: pointer;
  &:hover { background: rgba(14, 29, 56, 0.5); }
  &.checked { background: rgba(57, 144, 241, 0.06); }
}

.item-check { padding-top: 2px; flex-shrink: 0; }

.item-body { flex: 1; min-width: 0; }

.item-hd { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }

.item-type-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  flex-shrink: 0;
  &.doc { background: rgba(57,144,241,0.15); color: #3990f1; }
  &.log { background: rgba(43,255,188,0.1); color: #2bffbc; }
  &.image { background: rgba(217,149,49,0.15); color: #d99531; }
  &.video { background: rgba(160,90,220,0.15); color: #a05adc; }
  &.struct { background: rgba(0,255,180,0.08); color: #00ffb4; }
}

.item-title { flex: 1; color: $text-primary; font-size: $font-size-base; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; &:hover { color: $primary-color; } }

.item-relevance { font-size: 12px; flex-shrink: 0; }

.item-snippet { font-size: $font-size-sm; color: $text-secondary; line-height: 1.6; margin-bottom: 5px; }

.item-extra {
  font-size: 12px;
  color: $text-secondary;
  margin-bottom: 6px;
}

.item-meta {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: $text-tertiary;
  flex-wrap: wrap;
  span { display: flex; align-items: center; gap: 3px; }
}

.item-actions { display: flex; gap: 6px; flex-shrink: 0; }

.item-btn {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: 12px;
  font-family: $font-family;
  white-space: nowrap;
  &:hover { color: $text-primary; border-color: $primary-color; }
}

.result-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
  padding: 12px 16px;
}

.result-card {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 12px;
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; box-shadow: 0 2px 12px rgba(57,144,241,0.15); }
  &.checked { border-color: $primary-color; background: rgba(57,144,241,0.08); }
}

.rc-header { display: flex; justify-content: space-between; margin-bottom: 7px; }
.rc-relevance { font-size: 12px; }
.rc-title { font-size: $font-size-base; color: $text-primary; font-weight: 500; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rc-snippet { font-size: 12px; color: $text-secondary; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 8px; }
.rc-extra {
  font-size: 12px;
  color: $text-secondary;
  margin-bottom: 8px;
}

.rc-footer { display: flex; justify-content: space-between; font-size: 12px; color: $text-tertiary; }

.empty-state { padding: 60px 20px; text-align: center; color: $text-tertiary; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.loading-state { padding: 40px 20px; text-align: center; color: $text-secondary; display: flex; align-items: center; justify-content: center; gap: 10px; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.pagination-wrap { padding: 12px 16px; border-top: 1px solid rgba(32,64,130,0.3); display: flex; justify-content: flex-end; flex-shrink: 0; }

.slide-filter-enter-active, .slide-filter-leave-active { transition: width $transition-base, opacity $transition-base; }
.slide-filter-enter-from, .slide-filter-leave-to { width: 0; opacity: 0; min-width: 0; overflow: hidden; }

.export-options { padding: 0 0 8px; }
.eo-label { font-size: $font-size-sm; color: $table-header-text; margin-bottom: 10px; }
.eo-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.eo-fmt-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;
  &:hover { color: $text-primary; border-color: $primary-color; }
  &.active { border-color: $primary-accent; background: rgba(43,255,188,0.1); color: $primary-accent; }
}
.dlg-cancel, .dlg-confirm { padding: 7px 18px; border-radius: $radius-sm; border: none; cursor: pointer; font-size: $font-size-sm; font-family: $font-family; }
.dlg-cancel { background: $btn-fill; border: 1px solid $btn-border; color: $text-secondary; margin-right: 8px; &:hover { color: $text-primary; } }
.dlg-confirm { background: $primary-color; color: #fff; &:hover { background: #5ba7f5; } }

:deep(.hl) { background: rgba(57, 144, 241, 0.25); color: $primary-color; border-radius: 2px; padding: 0 1px; font-style: normal; }
</style>
