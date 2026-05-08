<template>
  <div class="regular-search-page">
    <!-- 页头 -->
    <div class="page-header">
      <div class="page-header-left">
        <el-icon class="page-icon"><Document /></el-icon>
        <div>
          <div class="page-title">常规检索</div>
          <div class="page-sub">支持精确/模糊/通配符/布尔逻辑  多条件组合  全文检索</div>
        </div>
      </div>
      <div class="page-header-right">
        <el-button @click="openTemplateDialog">
          <el-icon><Files /></el-icon> 加载模板
        </el-button>
        <el-button type="primary" @click="doSearch" :loading="searching">
          <el-icon><Search /></el-icon> {{ searching ? '检索中...' : '开始检索' }}
        </el-button>
      </div>
    </div>

    <div v-if="searchingHint" class="searching-banner">
      <el-icon><Loading /></el-icon>
      <span>{{ searchingHint }}</span>
    </div>

    <div class="main-layout">
      <!-- 左侧：检索条件面板 -->
      <div class="filter-panel">
        <!-- 关键词 -->
        <div class="panel-section">
          <div class="section-label">
            <el-icon><Key /></el-icon> 检索关键词
            <el-tooltip content="支持 AND OR NOT 布尔运算符，多词用空格分隔">
              <el-icon class="help-icon"><QuestionFilled /></el-icon>
            </el-tooltip>
          </div>
          <div class="keyword-input-wrap">
            <input
              v-model="keyword"
              class="kw-input"
              placeholder="输入关键词，支持中英文、特殊字符..."
              @keydown.enter="doSearch"
            />
            <button class="voice-btn" :class="{ on: isVoice }" @click="toggleVoice">
              <el-icon size="14"><Microphone /></el-icon>
            </button>
          </div>

          <!-- 匹配模式 -->
          <div class="match-modes">
            <label v-for="m in matchModes" :key="m.value" class="match-mode-item" :class="{ active: matchMode === m.value }">
              <input type="radio" v-model="matchMode" :value="m.value" hidden />
              <span class="mode-dot"></span>
              <span>{{ m.label }}</span>
            </label>
          </div>
        </div>

        <!-- 数据范围 -->
        <div class="panel-section">
          <div class="section-label"><el-icon><Grid /></el-icon> 检索范围</div>
          <el-select v-model="scope" class="w-full">
            <el-option label="全部" value="all" />
            <el-option label="文档中心" value="docs" />
            <el-option label="操作日志" value="logs" />
            <el-option label="知识库" value="kb" />
            <el-option label="关系数据库" value="rdb" />
          </el-select>
          <div class="check-row" style="margin-top:8px">
            <label class="check-item" v-for="t in dataTypes" :key="t.value">
              <input type="checkbox" v-model="selectedTypes" :value="t.value" />
              {{ t.label }}
            </label>
          </div>
        </div>

        <!-- 布尔条件 -->
        <div class="panel-section">
          <div class="section-label">
            <el-icon><Connection /></el-icon> 布尔逻辑条件
            <button class="add-cond-btn" @click="addCondition">+ 添加</button>
          </div>
          <div
            v-for="(cond, i) in conditions"
            :key="cond.id"
            class="bool-row"
          >
            <el-select v-if="i > 0" v-model="cond.logic" class="logic-select">
              <el-option label="AND" value="AND" />
              <el-option label="OR" value="OR" />
              <el-option label="NOT" value="NOT" />
            </el-select>
            <el-select v-model="cond.field" class="field-select">
              <el-option label="全文" value="all" />
              <el-option label="标题" value="title" />
              <el-option label="作者" value="author" />
              <el-option label="日期" value="date" />
              <el-option label="类型" value="type" />
            </el-select>
            <input v-model="cond.value" class="cond-val-input" :placeholder="`输入${condFieldMap[cond.field] || '值'}...`" />
            <button class="del-cond-btn" @click="removeCondition(i)" v-if="conditions.length > 1"></button>
          </div>
          <div v-if="boolError" class="bool-error">
            <el-icon><Warning /></el-icon> {{ boolError }}
          </div>
        </div>

        <!-- 时间范围 -->
        <div class="panel-section">
          <div class="section-label"><el-icon><Calendar /></el-icon> 时间范围</div>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            class="w-full"
            value-format="YYYY-MM-DD"
          />
        </div>

        <!-- 检索深度 -->
        <div class="panel-section">
          <div class="section-label"><el-icon><Aim /></el-icon> 检索深度</div>
          <div class="depth-btns">
            <button class="depth-btn" :class="{ active: depth === 'shallow' }" @click="depth = 'shallow'">
              浅度检索
              <span class="depth-hint-text">首段/标题</span>
            </button>
            <button class="depth-btn" :class="{ active: depth === 'deep' }" @click="depth = 'deep'">
              深度检索
              <span class="depth-hint-text">全文逐字</span>
            </button>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="filter-actions">
          <button class="reset-btn" @click="resetAll">重置</button>
          <button class="save-tpl-btn" @click="saveAsTemplate">保存为模板</button>
        </div>
      </div>

      <!-- 右侧：结果 -->
      <div class="result-panel">
        <!-- 结果工具栏 -->
        <div v-if="results.length || searched" class="result-toolbar">
          <div class="result-info">
            <template v-if="searched">
              共找到 <strong style="color:#3990f1">{{ total }}</strong> 条结果
              <span class="elapsed">（耗时 {{ elapsed }}s）</span>
            </template>
          </div>
          <div class="toolbar-right">
            <el-select v-if="results.length" v-model="sortBy" class="sort-select">
              <el-option label="相关度降序" value="score" />
              <el-option label="时间最新" value="timeDesc" />
              <el-option label="时间最早" value="timeAsc" />
            </el-select>
            <el-button v-if="results.length" @click="showExport = true">
              <el-icon><Download /></el-icon> 导出
            </el-button>
          </div>
        </div>

        <!-- 检索前引导 -->
        <div v-if="!searched" class="search-guide">
          <el-icon size="64" class="guide-icon"><Document /></el-icon>
          <p class="guide-title">设置检索条件后点击「开始检索」</p>
          <p class="guide-sub">支持时序数据、非结构化文本（文档/图片/视频）和关系数据的全文检索</p>
          <div class="guide-tips">
            <span v-for="tip in guideTips" :key="tip" class="guide-chip">{{ tip }}</span>
          </div>
        </div>

        <!-- 结果列表 -->
        <div v-else-if="results.length" class="result-list">
          <div
            v-for="r in results"
            :key="r.id"
            class="result-item"
            @click="openDoc(r)"
          >
            <div class="result-item-header">
              <el-tag size="small" class="type-tag" :class="r.type">{{ r.typeLabel }}</el-tag>
              <span class="result-title" v-html="highlightText(r.title)"></span>
              <span class="result-score">相关度 {{ (r.score * 100).toFixed(0) }}%</span>
            </div>
            <div class="result-summary" v-html="highlightText(r.summary)"></div>
            <div class="result-meta">
              <span><el-icon><Document /></el-icon> {{ r.source }}</span>
              <span><el-icon><User /></el-icon> {{ r.author }}</span>
              <span><el-icon><Calendar /></el-icon> {{ r.date }}</span>
              <span><el-icon><Document /></el-icon> {{ r.size }}</span>
              <div class="result-tags">
                <el-tag v-for="tag in r.tags" :key="tag" size="small">{{ tag }}</el-tag>
              </div>
            </div>
          </div>
          <!-- 分页 -->
          <div class="pagination-wrap">
            <el-pagination
              v-model:current-page="page"
              :total="total"
              :page-size="pageSize"
              layout="total, prev, pager, next, jumper"
              @current-change="doSearch"
            />
          </div>
        </div>

        <!-- 空结果 -->
        <div v-else class="empty-result">
          <el-icon size="56" class="empty-icon"><Search /></el-icon>
          <p>未找到符合条件的结果</p>
          <p class="empty-sub">尝试扩大检索范围、修改关键词或切换匹配模式</p>
        </div>
      </div>
    </div>

    <!-- 导出对话框 -->
    <el-dialog v-model="showExport" title="导出检索结果" width="420px">
      <div class="export-form">
        <div class="export-row">
          <span>导出格式</span>
          <div class="fmt-btns">
            <button v-for="f in exportFormats" :key="f.value"
              class="fmt-btn" :class="{ active: exportFmt === f.value }"
              @click="exportFmt = f.value">{{ f.label }}
            </button>
          </div>
        </div>
        <div class="export-row">
          <span>导出范围</span>
          <div class="fmt-btns">
            <button class="fmt-btn" :class="{ active: exportRange === 'current' }" @click="exportRange = 'current'">当前页</button>
            <button class="fmt-btn" :class="{ active: exportRange === 'all' }" @click="exportRange = 'all'">全部结果</button>
          </div>
        </div>
        <div v-if="exportRange === 'all'" class="export-warn">
          <el-icon><Warning /></el-icon> 全部导出共 {{ total }} 条，可能需要较长时间
        </div>
      </div>
      <template #footer>
        <el-button @click="showExport = false">取消</el-button>
        <el-button type="primary" @click="doExport" :loading="exporting">确定导出</el-button>
      </template>
    </el-dialog>
    <!-- 模板对话框 -->
    <el-dialog v-model="showTemplateDialog" title="加载检索模板" width="520px">
      <div v-if="templates.length" class="template-list">
        <div v-for="tpl in templates" :key="tpl.id" class="template-item" @click="applyTemplate(tpl)">
          <div class="template-item-name">{{ tpl.name }}</div>
          <div class="template-item-desc">{{ tpl.description || '无描述' }}</div>
          <div class="template-item-meta">{{ tpl.category }} · {{ tpl.matchMode }}</div>
        </div>
      </div>
      <div v-else class="template-empty">暂无可用模板</div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { searchApi, templateApi } from '@/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const keyword = ref('')
const matchMode = ref('fuzzy')
const scope = ref('all')
const depth = ref('deep')
const dateRange = ref<string[]>([])
const isVoice = ref(false)
const searching = ref(false)
const searched = ref(false)
const results = ref<any[]>([])
const total = ref(0)
const elapsed = ref('0.00')
const page = ref(1)
const pageSize = ref(10)
const sortBy = ref('score')
const showExport = ref(false)
const exportFmt = ref('excel')
const exportRange = ref('current')
const exporting = ref(false)
const showTemplateDialog = ref(false)
const boolError = ref('')
const templates = ref<any[]>([])
const searchingHint = ref('')

const selectedTypes = ref(['doc', 'log', 'img', 'video', 'struct'])
const dataTypes = [
  { value: 'doc', label: '文档' },
  { value: 'log', label: '日志' },
  { value: 'img', label: '图片' },
  { value: 'video', label: '视频' },
  { value: 'struct', label: '结构化' },
]

const matchModes = [
  { value: 'fuzzy', label: '模糊匹配' },
  { value: 'exact', label: '精确匹配' },
  { value: 'wildcard', label: '通配符（*?）' },
  { value: 'bool', label: '布尔逻辑' },
]

const condFieldMap: Record<string, string> = {
  all: '关键词', title: '标题', author: '作者', date: '日期', type: '类型'
}

interface Condition { id: number; logic: string; field: string; value: string }
const conditions = ref<Condition[]>([{ id: Date.now(), logic: 'AND', field: 'all', value: '' }])

const guideTips = ['支持 PDF/Word/Excel/TXT/CSV 格式', '支持时序数据和关系数据', '关键词自动去重去空格', '结果按相关度降序排列']

const exportFormats = [
  { value: 'excel', label: 'Excel' },
  { value: 'pdf', label: 'PDF' },
  { value: 'csv', label: 'CSV' },
  { value: 'word', label: 'Word' },
  { value: 'txt', label: 'TXT' },
  { value: 'md', label: 'Markdown' },
]

function normalizeTemplate(t: any) {
  return {
    id: t.id,
    name: t.name || '',
    category: t.category || '文档检索',
    description: t.description || t.desc || '',
    keywords: t.keywords || '',
    query: typeof t.query === 'string' ? safeParseQuery(t.query) : (t.query || {}),
    matchMode: t.matchMode || 'fuzzy',
  }
}

function safeParseQuery(query: string) {
  try {
    return JSON.parse(query)
  } catch {
    return {}
  }
}

function buildTemplatePayload() {
  return {
    name: keyword.value.trim() || `检索模板-${new Date().toLocaleString()}`,
    category: '文档检索',
    description: `常规检索模板：${keyword.value.trim() || '未命名检索'}`,
    keywords: keyword.value.trim(),
    query: {
      scope: scope.value,
      depth: depth.value,
      dateRange: dateRange.value,
      dataTypes: selectedTypes.value,
      conditions: conditions.value,
      sortBy: sortBy.value,
    },
    matchMode: matchMode.value,
    icon: 'Document',
    status: 'active'
  }
}

function applyTemplate(tpl: any) {
  keyword.value = tpl.keywords || ''
  matchMode.value = tpl.matchMode || 'fuzzy'
  scope.value = tpl.query?.scope || 'all'
  depth.value = tpl.query?.depth || 'deep'
  dateRange.value = Array.isArray(tpl.query?.dateRange) ? tpl.query.dateRange : []
  selectedTypes.value = Array.isArray(tpl.query?.dataTypes) && tpl.query.dataTypes.length
    ? tpl.query.dataTypes
    : ['doc', 'log', 'img', 'video', 'struct']
  conditions.value = Array.isArray(tpl.query?.conditions) && tpl.query.conditions.length
    ? tpl.query.conditions.map((cond: any, index: number) => ({
        id: Date.now() + index,
        logic: cond.logic || 'AND',
        field: cond.field || 'all',
        value: cond.value || ''
      }))
    : [{ id: Date.now(), logic: 'AND', field: 'all', value: '' }]
  sortBy.value = tpl.query?.sortBy || 'score'
  showTemplateDialog.value = false
  ElMessage.success(`已加载模板：${tpl.name}`)
}

async function loadTemplates() {
  try {
    const res = await templateApi.list()
    const items = res.data?.list || res.data?.items || []
    templates.value = items.map(normalizeTemplate)
  } catch {
    templates.value = []
    ElMessage.error('加载模板失败')
  }
}

function openTemplateDialog() {
  loadTemplates()
  showTemplateDialog.value = true
}


function addCondition() {
  conditions.value.push({ id: Date.now(), logic: 'AND', field: 'all', value: '' })
}

function removeCondition(i: number) {
  conditions.value.splice(i, 1)
}

function validateBool(): boolean {
  boolError.value = ''
  if (matchMode.value !== 'bool') return true
  const kw = keyword.value
  if (/\bAND\s+AND\b/.test(kw) || /\bOR\s+OR\b/.test(kw) || kw.startsWith('AND') || kw.startsWith('OR')) {
    boolError.value = '布尔表达式语法错误：运算符不能连用或出现在开头'
    return false
  }
  let depth2 = 0
  for (const c of kw) {
    if (c === '(') depth2++
    if (c === ')') depth2--
    if (depth2 < 0) { boolError.value = '括号不匹配：右括号多余'; return false }
  }
  if (depth2 > 0) { boolError.value = '括号不匹配：左括号未闭合'; return false }
  return true
}

function normalizeRegularResult(item: any) {
  const typeLabelMap: Record<string, string> = {
    doc: '文档',
    log: '日志',
    image: '图片',
    video: '视频',
    struct: '结构化'
  }

  return {
    id: item.id,
    docId: item.docId,
    type: item.type,
    typeLabel: typeLabelMap[item.type] || item.type || '未知',
    title: item.title || '未命名结果',
    summary: item.snippet || item.summary || '',
    source: item.source || '-',
    author: item.author || '-',
    date: item.date || '-',
    size: item.size || '-',
    score: typeof item.score === 'number' ? item.score : (typeof item.relevance === 'number' ? item.relevance : 0),
    tags: Array.isArray(item.tags) ? item.tags : []
  }
}

async function doSearch() {
  const kw = keyword.value.trim().replace(/\s+/g, ' ')
  if (!kw && conditions.value.every(c => !c.value.trim())) {
    ElMessage.warning('请输入检索关键词')
    return
  }
  if (!validateBool()) return
  searching.value = true
  searchingHint.value = '正在提交检索请求，请稍候...'
  try {
    const res = await searchApi.regular({
      keyword: kw, matchMode: matchMode.value,
      scope: scope.value, depth: depth.value,
      dateRange: dateRange.value, dataTypes: selectedTypes.value,
      conditions: conditions.value, sortBy: sortBy.value,
      page: page.value, pageSize: pageSize.value,
    })
    const rawResults = res.data?.results || []
    results.value = rawResults.map(normalizeRegularResult)
    total.value = res.data?.total || 0
    elapsed.value = res.data?.elapsed || '0.00'
    searched.value = true
    if (kw) appStore.addSearchHistory(kw)
  } catch {
    ElMessage.error('检索失败，请检查网络连接')
  } finally {
    searching.value = false
    searchingHint.value = ''
  }
}


function resetAll() {
  keyword.value = ''
  matchMode.value = 'fuzzy'
  scope.value = 'all'
  depth.value = 'deep'
  dateRange.value = []
  selectedTypes.value = ['doc', 'log', 'img', 'video', 'struct']
  conditions.value = [{ id: Date.now(), logic: 'AND', field: 'all', value: '' }]
  results.value = []
  searched.value = false
  boolError.value = ''
}

async function saveAsTemplate() {
  try {
    const payload = buildTemplatePayload()
    await ElMessageBox.confirm(`确认将当前检索条件保存为模板「${payload.name}」？`, '保存模板', {
      confirmButtonText: '保存',
      cancelButtonText: '取消',
      type: 'info'
    })
    await templateApi.create(payload)
    ElMessage.success('已保存到模板管理库')
    await loadTemplates()
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('保存模板失败，请重试')
    }
  }
}

function openDoc(r: any) {
  router.push({ path: '/doc-preview', query: { id: r.docId || r.id, kw: keyword.value } })
}

function highlightText(text: string) {
  if (!keyword.value) return text
  const words = keyword.value.trim().split(' ').filter(Boolean)
  let result = text
  words.forEach(w => {
    result = result.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), `<mark class="highlight">$&</mark>`)
  })
  return result
}

function toggleVoice() {
  isVoice.value = !isVoice.value
  ElMessage({ message: isVoice.value ? '语音输入已开启' : '语音输入已关闭', type: isVoice.value ? 'success' : 'info' })
}

onMounted(async () => {
  await loadTemplates()
  const templateId = route.query.template
  if (typeof templateId === 'string' && templateId) {
    const tpl = templates.value.find(item => item.id === templateId)
    if (tpl) applyTemplate(tpl)
  }
})

function doExport() {
  exporting.value = true
  setTimeout(() => {
    exporting.value = false
    showExport.value = false
    ElMessage.success(`已成功导出为 ${exportFmt.value.toUpperCase()} 格式`)
  }, 1200)
}
</script>

<style lang="scss" scoped>
.regular-search-page { display: flex; flex-direction: column; gap: 16px; min-height: 100%; }

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: $bg-card-l1;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 14px 20px;
}

.page-header-left { display: flex; align-items: center; gap: 12px; }

.page-icon { font-size: 22px; color: $primary-accent; filter: drop-shadow(0 0 6px #{$primary-accent}); }

.page-title { font-size: $font-size-2xl; font-weight: $font-weight-title; color: $text-primary; }
.page-sub { font-size: $font-size-sm; color: $text-secondary; margin-top: 2px; }
.page-header-right { display: flex; gap: 8px; }

.main-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 14px;
  min-height: 0;
}

.searching-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(57, 144, 241, 0.12);
  border: 1px solid rgba(57, 144, 241, 0.25);
  border-radius: $radius-md;
  color: $primary-color;
  font-size: $font-size-sm;
}

// 左侧面板
.filter-panel {
  background: $bg-card-l1;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
}

.panel-section { display: flex; flex-direction: column; gap: 8px; }

.section-label {
  font-size: $font-size-sm;
  color: $table-header-text;
  font-weight: $font-weight-title;
  display: flex;
  align-items: center;
  gap: 5px;
  .help-icon { color: $text-tertiary; cursor: help; margin-left: auto; }
}

.keyword-input-wrap {
  display: flex;
  gap: 6px;
  align-items: center;
}

.kw-input {
  flex: 1;
  height: 34px;
  background: $input-bg;
  border: 1px solid $input-border;
  border-radius: $radius-sm;
  padding: 0 10px;
  color: $text-primary;
  font-size: $font-size-base;
  font-family: $font-family;
  outline: none;
  transition: border-color $transition-fast;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.voice-btn {
  width: 34px;
  height: 34px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  border-radius: $radius-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $text-secondary;
  flex-shrink: 0;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; color: $primary-color; }
  &.on { border-color: $primary-accent; color: $primary-accent; box-shadow: 0 0 6px rgba(43, 255, 188, 0.4); }
}

.match-modes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}

.match-mode-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  color: $text-secondary;
  transition: all $transition-fast;
  .mode-dot { width: 7px; height: 7px; border-radius: 50%; border: 1px solid $btn-border; flex-shrink: 0; }
  &:hover { color: $text-primary; }
  &.active {
    border-color: $primary-color;
    background: rgba(57, 144, 241, 0.12);
    color: $primary-color;
    .mode-dot { background: $primary-color; border-color: $primary-color; }
  }
}

.w-full { width: 100% !important; }

.check-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.check-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: $font-size-sm;
  color: $text-secondary;
  cursor: pointer;
  input[type="checkbox"] { accent-color: $primary-color; width: 13px; height: 13px; }
}

.bool-row {
  display: flex;
  gap: 5px;
  align-items: center;
}

.logic-select { width: 80px !important; flex-shrink: 0; }
.field-select { width: 80px !important; flex-shrink: 0; }

.cond-val-input {
  flex: 1;
  height: 32px;
  background: $input-bg;
  border: 1px solid $input-border;
  border-radius: $radius-sm;
  padding: 0 8px;
  color: $text-primary;
  font-size: $font-size-sm;
  font-family: $font-family;
  outline: none;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.add-cond-btn {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $primary-color;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: 12px;
  &:hover { border-color: $primary-color; }
}

.del-cond-btn {
  width: 22px;
  height: 22px;
  border: none;
  background: rgba(242, 75, 85, 0.1);
  color: $color-critical;
  border-radius: $radius-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
  &:hover { background: rgba(242, 75, 85, 0.25); }
}

.bool-error {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: $font-size-sm;
  color: $color-critical;
  background: rgba(242, 75, 85, 0.1);
  border: 1px solid rgba(242, 75, 85, 0.3);
  padding: 6px 10px;
  border-radius: $radius-sm;
}

.depth-btns { display: flex; gap: 8px; }

.depth-btn {
  flex: 1;
  padding: 6px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: all $transition-fast;
  .depth-hint-text { font-size: 10px; color: $text-tertiary; }
  &:hover { color: $text-primary; }
  &.active { border-color: $primary-color; background: rgba(57,144,241,0.12); color: $primary-color; .depth-hint-text { color: rgba(57,144,241,0.7); } }
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid rgba(32, 64, 130, 0.2);
}

.reset-btn, .save-tpl-btn {
  flex: 1;
  height: 32px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $btn-text;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  transition: all $transition-fast;
  font-family: $font-family;
  &:hover { border-color: $primary-color; color: $primary-color; }
}

.template-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.template-item {
  padding: 12px;
  border: 1px solid $btn-border;
  border-radius: $radius-sm;
  background: $btn-fill;
  cursor: pointer;
  transition: all $transition-fast;

  &:hover {
    border-color: $primary-color;
    background: rgba(57,144,241,0.12);
  }
}

.template-item-name {
  font-size: $font-size-base;
  font-weight: $font-weight-title;
  color: $text-primary;
}

.template-item-desc {
  margin-top: 4px;
  font-size: $font-size-sm;
  color: $text-secondary;
}

.template-item-meta {
  margin-top: 6px;
  font-size: 12px;
  color: $text-tertiary;
}

.template-empty {
  padding: 24px 0;
  text-align: center;
  color: $text-tertiary;
}

// 右侧结果
.result-panel {
  background: $bg-card-l1;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.result-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.3);
  background: rgba(14, 29, 56, 0.5);
  flex-shrink: 0;
}

.result-info { font-size: $font-size-sm; color: $text-secondary; .elapsed { color: $text-tertiary; } }
.toolbar-right { display: flex; gap: 8px; align-items: center; }
.sort-select { width: 130px !important; }

.result-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.result-item {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 14px 16px;
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; box-shadow: 0 2px 8px rgba(57, 144, 241, 0.15); }
}

.result-item-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.type-tag {
  flex-shrink: 0;
  &.document { background: rgba(57,144,241,0.15); border-color: rgba(57,144,241,0.4); color: #40acf8; }
  &.log { background: rgba(43,255,188,0.1); border-color: rgba(43,255,188,0.3); color: $primary-accent; }
  &.image { background: rgba(217,149,49,0.1); border-color: rgba(217,149,49,0.3); color: $primary-warm; }
  &.video { background: rgba(242,75,85,0.1); border-color: rgba(242,75,85,0.3); color: $color-critical; }
  &.structured { background: rgba(127,153,190,0.1); border-color: rgba(127,153,190,0.3); color: $text-secondary; }
}

.result-title { flex: 1; font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; }
.result-score { font-size: 12px; color: $primary-color; white-space: nowrap; }
.result-summary { font-size: $font-size-sm; color: $text-secondary; line-height: 1.6; margin-bottom: 8px; }

.result-meta {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 12px;
  color: $text-tertiary;
  flex-wrap: wrap;
  .el-icon { vertical-align: middle; margin-right: 3px; }
  .result-tags { display: flex; gap: 4px; margin-left: auto; }
}

.pagination-wrap {
  padding: 10px 12px;
  display: flex;
  justify-content: center;
  border-top: 1px solid rgba(32, 64, 130, 0.2);
  background: rgba(14, 29, 56, 0.3);
  flex-shrink: 0;
}

.search-guide {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 60px 40px;
  text-align: center;
}

.guide-icon { color: rgba(57,144,241,0.3); }
.guide-title { font-size: $font-size-xl; color: $text-secondary; }
.guide-sub { font-size: $font-size-sm; color: $text-tertiary; max-width: 360px; }
.guide-tips { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.guide-chip {
  padding: 3px 10px;
  background: rgba(57,144,241,0.1);
  border: 1px solid rgba(57,144,241,0.25);
  border-radius: $radius-round;
  color: $primary-color;
  font-size: 12px;
}

.empty-result { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
.empty-icon { color: rgba(57,144,241,0.3); }
.empty-result p { color: $text-secondary; font-size: $font-size-base; }
.empty-sub { color: $text-tertiary !important; font-size: $font-size-sm !important; }

// 导出弹窗
.export-form { display: flex; flex-direction: column; gap: 16px; }
.export-row { display: flex; align-items: center; gap: 12px; font-size: $font-size-sm; color: $text-secondary; > span { width: 70px; flex-shrink: 0; } }
.fmt-btns { display: flex; flex-wrap: wrap; gap: 6px; flex: 1; }
.fmt-btn {
  padding: 5px 12px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $btn-text;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; color: $primary-color; }
  &.active { border-color: $primary-color; background: rgba(57,144,241,0.18); color: $primary-color; }
}
.export-warn { display: flex; align-items: center; gap: 6px; font-size: $font-size-sm; color: $color-warning; }
</style>
