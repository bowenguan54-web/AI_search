<template>
  <div class="unified-search-page">
    <!-- 搜索主区 -->
    <div class="search-hero">
      <div class="hero-title">
        <el-icon size="24" class="hero-icon"><Search /></el-icon>
        <span>智能信息检索系统</span>
      </div>
      <p class="hero-sub">支持全文检索  语义理解  多轮对话  语音检索</p>

      <!-- 搜索模式切换 -->
      <div class="mode-tabs">
        <button
          v-for="m in modes"
          :key="m.value"
          class="mode-tab"
          :class="{ active: mode === m.value }"
          @click="mode = m.value"
        >
          <el-icon><component :is="m.icon" /></el-icon>
          {{ m.label }}
        </button>
      </div>

      <!-- 搜索框主体 -->
      <div class="search-box-wrap">
        <!-- 数据范围 -->
        <el-select v-model="scope" class="scope-select" placeholder="全部范围">
          <el-option label="全部范围" value="all" />
          <el-option label="文档中心" value="docs" />
          <el-option label="操作日志" value="logs" />
          <el-option label="知识库" value="kb" />
          <el-option label="业务数据" value="biz" />
        </el-select>

        <div class="main-search" :class="{ focused: focused }">
          <input
            ref="mainInputRef"
            v-model="keyword"
            class="main-input"
            :placeholder="modePlaceholder"
            @focus="focused = true; fetchSuggestions(keyword)"
            @blur="onBlur"
            @input="fetchSuggestions(keyword)"
            @keydown.enter="doSearch"
            @keydown.up.prevent="moveIdx(-1)"
            @keydown.down.prevent="moveIdx(1)"
          />
          <!-- 语音按钮 -->
          <button class="voice-btn" :class="{ on: isVoice }" @click="toggleVoice"
            :title="isVoice ? '停止语音输入' : '语音输入'">
            <el-icon size="16"><Microphone /></el-icon>
          </button>
        </div>

        <button class="search-btn" :disabled="searching" @click="doSearch">
          <el-icon v-if="!searching"><Search /></el-icon>
          <el-icon v-else class="spin"><Loading /></el-icon>
          {{ searching ? '检索中...' : '检索' }}
        </button>

        <!-- 自动补全建议 -->
        <div v-if="showSuggest && suggests.length" class="suggest-dropdown">
          <div
            v-for="(s, i) in suggests"
            :key="i"
            class="suggest-row"
            :class="{ active: i === suggestIdx }"
            @mousedown.prevent="acceptSuggest(s.text)"
          >
            <el-icon size="12" class="sug-icon"><component :is="s.icon" /></el-icon>
            <span class="sug-text">{{ s.text }}</span>
            <span class="sug-tag">{{ s.tag }}</span>
          </div>
        </div>
      </div>

      <!-- 深度/浅度检索 -->
      <div class="depth-row">
        <span class="depth-label">检索深度：</span>
        <button class="depth-btn" :class="{ active: depth === 'shallow' }" @click="depth = 'shallow'">浅度检索</button>
        <button class="depth-btn" :class="{ active: depth === 'deep' }" @click="depth = 'deep'">深度检索</button>
        <el-tooltip content="浅度：仅搜索标题/段落首句；深度：全文逐字检索" placement="right">
          <el-icon class="depth-hint"><QuestionFilled /></el-icon>
        </el-tooltip>
      </div>
    </div>

    <!-- 下方内容区 -->
    <div class="below-hero">
      <!-- 左：热词 + 历史 -->
      <div class="left-panel">
        <div class="panel-card">
          <div class="panel-title">
            <el-icon class="glowing-icon"><TrendCharts /></el-icon>热门检索词
          </div>
          <div class="hotwords">
            <button
              v-for="w in hotwords"
              :key="w.word"
              class="hotword-btn"
              @click="keyword = w.word; doSearch()"
            >
              {{ w.word }}
              <span class="hw-count">{{ w.count }}</span>
            </button>
          </div>
        </div>

        <div class="panel-card" v-if="appStore.searchHistory.length">
          <div class="panel-title">
            <el-icon class="glowing-icon"><Clock /></el-icon>最近检索
            <button class="clear-btn" @click="appStore.clearHistory()">清空</button>
          </div>
          <div class="history-list">
            <div
              v-for="h in appStore.searchHistory.slice(0, 8)"
              :key="h"
              class="history-item"
              @click="keyword = h; doSearch()"
            >
              <el-icon size="12"><Search /></el-icon>
              {{ h }}
            </div>
          </div>
        </div>
      </div>

      <!-- 中：模板快捷方式 + AI引导 -->
      <div class="center-panel">
        <div class="panel-card">
          <div class="panel-title">
            <el-icon class="glowing-icon"><Files /></el-icon>常用模板
            <router-link to="/templates" class="more-link">查看全部</router-link>
          </div>
          <div class="template-grid">
            <div
              v-for="t in quickTemplates"
              :key="t.id"
              class="tpl-card"
              @click="applyTemplate(t)"
            >
              <el-icon size="20" class="tpl-icon" :style="{ color: t.color }"><component :is="t.icon" /></el-icon>
              <span class="tpl-name">{{ t.name }}</span>
              <span class="tpl-count">使用{{ t.useCount }}次</span>
            </div>
          </div>
        </div>

        <div class="panel-card ai-card" @click="goAiChat">
          <div class="ai-glow"></div>
          <div class="ai-content">
            <el-icon size="28" class="ai-icon"><ChatDotRound /></el-icon>
            <div>
              <div class="ai-title">智能对话检索</div>
              <p class="ai-desc">通过自然语言多轮对话，直接获取检索答案，支持语义理解与概念扩展</p>
            </div>
          </div>
          <div class="ai-chips">
            <span v-for="c in aiChips" :key="c" class="ai-chip">{{ c }}</span>
          </div>
        </div>
      </div>

      <!-- 右：统计 -->
      <div class="right-panel">
        <div class="panel-card">
          <div class="panel-title">
            <el-icon class="glowing-icon"><DataAnalysis /></el-icon>数据概览
          </div>
          <div class="stats-list">
            <div v-for="s in stats" :key="s.label" class="stat-row">
              <span class="stat-label">{{ s.label }}</span>
              <span class="stat-val" :style="{ color: s.color }">{{ s.value }}</span>
            </div>
          </div>
        </div>
        <div class="panel-card">
          <div class="panel-title">
            <el-icon class="glowing-icon"><Monitor /></el-icon>系统状态
          </div>
          <div class="sys-status-list">
            <div v-for="s in sysStatus" :key="s.name" class="sys-row">
              <span class="sys-dot" :style="{ background: s.color }"></span>
              <span class="sys-name">{{ s.name }}</span>
              <span class="sys-state" :style="{ color: s.color }">{{ s.state }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { searchApi } from '@/api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const appStore = useAppStore()
const keyword = ref('')
const scope = ref('all')
const mode = ref('regular')
const depth = ref('deep')
const focused = ref(false)
const isVoice = ref(false)
const searching = ref(false)
const showSuggest = ref(false)
const suggestIdx = ref(-1)
const suggests = ref<any[]>([])

const modes = [
  { value: 'regular', label: '常规检索', icon: 'Document' },
  { value: 'ai', label: '智能检索', icon: 'ChatDotRound' },
]

const modePlaceholder = computed(() => ({
  unified: '输入关键词，支持中英文、特殊字符，多词用空格分隔...',
  regular: '输入精确/模糊/通配符关键词，或使用布尔运算符（AND OR NOT）...',
  ai: '用自然语言描述您的问题，例如：最近一个月有哪些设备故障记录？',
})[mode.value] || '')

const hotwords = ref([
  { word: '操作规程', count: 1289 }, { word: '设备故障', count: 956 },
  { word: '安全检查', count: 834 }, { word: '设备维修记录', count: 723 },
  { word: '日志分析', count: 612 }, { word: '用户权限', count: 534 },
  { word: '数据备份', count: 445 }, { word: '性能优化', count: 321 },
])

const quickTemplates = ref([
  { id: 't1', name: '操作规程全文', icon: 'Document', color: '#3990f1', useCount: 148 },
  { id: 't2', name: '安全检查报告', icon: 'Shield', color: '#2bffbc', useCount: 89 },
  { id: 't3', name: '设备维修日志', icon: 'Tools', color: '#d99531', useCount: 76 },
  { id: 't4', name: '系统错误日志', icon: 'Warning', color: '#f24b55', useCount: 64 },
  { id: 't5', name: '月度统计报表', icon: 'DataAnalysis', color: '#a4ffe6', useCount: 52 },
  { id: 't6', name: '用户操作审计', icon: 'User', color: '#7f99be', useCount: 38 },
])

const aiChips = ['多轮对话', '语义理解', '概念扩展', '引用溯源']

const stats = ref([
  { label: '文档总数', value: '12,847', color: '#3990f1' },
  { label: '日志条数', value: '1,246,891', color: '#2bffbc' },
  { label: '今日检索', value: '2,341', color: '#d99531' },
  { label: '检索成功率', value: '98.7%', color: '#00ffb4' },
])

const sysStatus = ref([
  { name: '检索引擎', state: '运行中', color: '#00ffb4' },
  { name: 'AI 服务', state: '运行中', color: '#00ffb4' },
  { name: '日志采集', state: '运行中', color: '#00ffb4' },
  { name: '数据库', state: '运行中', color: '#00ffb4' },
])

async function fetchSuggestions(val: string) {
  suggestIdx.value = -1
  if (!val.trim()) {
    suggests.value = [
      ...appStore.searchHistory.slice(0, 3).map(h => ({ text: h, tag: '历史', icon: 'Clock' })),
      ...hotwords.value.slice(0, 3).map(h => ({ text: h.word, tag: '热门', icon: 'TrendCharts' })),
    ]
    showSuggest.value = true
    return
  }
  try {
    const res = await searchApi.suggest(val)
    suggests.value = (res.data || []).map((s: any) => ({ text: s.text, tag: s.type, icon: 'Search' }))
    if (!suggests.value.length) {
      suggests.value = hotwords.value.filter(h => h.word.includes(val)).slice(0, 5).map(h => ({ text: h.word, tag: '热门', icon: 'TrendCharts' }))
    }
    showSuggest.value = true
  } catch {
    showSuggest.value = false
  }
}

function acceptSuggest(text: string) {
  keyword.value = text
  showSuggest.value = false
  doSearch()
}

function moveIdx(dir: number) {
  const len = suggests.value.length
  if (!len) return
  suggestIdx.value = (suggestIdx.value + dir + len + 1) % (len + 1) - 1
  if (suggestIdx.value >= 0) keyword.value = suggests.value[suggestIdx.value].text
}

function onBlur() {
  setTimeout(() => { focused.value = false; showSuggest.value = false }, 200)
}

async function doSearch() {
  if (!keyword.value.trim()) {
    ElMessage.warning('请输入检索关键词')
    return
  }
  if (mode.value === 'ai') {
    router.push('/ai-chat')
    return
  }
  searching.value = true
  showSuggest.value = false
  appStore.addSearchHistory(keyword.value)
  try {
    router.push({ path: '/search-results', query: { q: keyword.value, scope: scope.value, depth: depth.value } })
  } finally {
    searching.value = false
  }
}

function toggleVoice() {
  isVoice.value = !isVoice.value
  ElMessage({ message: isVoice.value ? '语音输入已开启' : '语音输入已关闭', type: isVoice.value ? 'success' : 'info' })
}

function applyTemplate(t: any) {
  router.push({ path: '/regular-search', query: { template: t.id } })
}

function goAiChat() { router.push('/ai-chat') }

onMounted(() => {
  suggests.value = []
  showSuggest.value = false
})
</script>

<style lang="scss" scoped>
.unified-search-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

// 搜索英雄区
.search-hero {
  background: $bg-card-l1;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-lg;
  padding: 36px 40px 28px;
  text-align: center;
}

.hero-title {
  font-size: 26px;
  font-weight: $font-weight-title;
  color: $text-primary;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 8px;
}

.hero-icon {
  color: $primary-accent;
  filter: drop-shadow(0 0 8px #{$primary-accent});
}

.hero-sub {
  font-size: $font-size-sm;
  color: $text-secondary;
  margin-bottom: 24px;
  letter-spacing: 1px;
}

.mode-tabs {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: 20px;
}

.mode-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 18px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $btn-text;
  border-radius: $radius-round;
  cursor: pointer;
  font-size: $font-size-base;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; color: $primary-color; }
  &.active {
    border-color: $primary-color;
    background: rgba(57, 144, 241, 0.2);
    color: $primary-color;
    box-shadow: 0 0 8px rgba(57, 144, 241, 0.3);
  }
}

.search-box-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 780px;
  margin: 0 auto 16px;
  position: relative;
}

.scope-select {
  width: 120px;
  flex-shrink: 0;
}

.main-search {
  flex: 1;
  height: 44px;
  display: flex;
  align-items: center;
  background: $input-bg;
  border: 1px solid $input-border;
  border-radius: $radius-sm;
  padding: 0 12px;
  gap: 8px;
  transition: border-color $transition-fast;
  &.focused, &:hover { border-color: $primary-color; box-shadow: 0 0 0 2px rgba(57, 144, 241, 0.15); }
}

.main-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: $text-primary;
  font-size: 15px;
  font-family: $font-family;
  &::placeholder { color: $input-text-placeholder; }
}

.voice-btn {
  width: 28px;
  height: 28px;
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

.search-btn {
  height: 44px;
  padding: 0 28px;
  border: 1px solid $primary-color;
  background: rgba(57, 144, 241, 0.2);
  color: $primary-color;
  border-radius: $radius-sm;
  font-size: $font-size-base;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  transition: all $transition-fast;
  font-family: $font-family;
  &:hover { background: rgba(57, 144, 241, 0.4); box-shadow: 0 0 10px rgba(57, 144, 241, 0.3); }
  &:disabled { opacity: 0.6; cursor: not-allowed; }
}

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.suggest-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 120px + 8px;
  right: 0;
  background: rgba(6, 28, 51, 0.97);
  border: 1px solid $primary-color;
  border-radius: $radius-md;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  z-index: 100;
}

.suggest-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  cursor: pointer;
  transition: background $transition-fast;
  .sug-icon { color: $text-tertiary; flex-shrink: 0; }
  .sug-text { flex: 1; color: $text-primary; font-size: $font-size-base; }
  .sug-tag { font-size: 11px; color: $text-tertiary; background: rgba(57, 144, 241, 0.12); padding: 1px 6px; border-radius: 3px; }
  &:hover, &.active { background: $bg-card-l2; .sug-text { color: $primary-color; } }
}

.depth-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: $font-size-sm;
}

.depth-label { color: $text-secondary; }

.depth-btn {
  padding: 3px 14px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-round;
  cursor: pointer;
  font-size: $font-size-sm;
  transition: all $transition-fast;
  &.active { border-color: $primary-color; color: $primary-color; background: rgba(57, 144, 241, 0.15); }
  &:hover { color: $text-primary; }
}

.depth-hint { color: $text-tertiary; cursor: help; }

// 下方三列
.below-hero {
  display: grid;
  grid-template-columns: 1fr 1.6fr 1fr;
  gap: 16px;
  flex: 1;
}

.left-panel, .center-panel, .right-panel { display: flex; flex-direction: column; gap: 16px; }

.panel-card {
  background: $bg-card-l1;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 16px;
  flex: 1;
}

.panel-title {
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  .more-link { margin-left: auto; font-size: $font-size-sm; color: $primary-color; text-decoration: none; &:hover { color: $primary-accent; } }
}

.glowing-icon {
  color: $primary-accent;
  filter: drop-shadow(0 0 6px #{$primary-accent});
}

.clear-btn {
  margin-left: auto;
  font-size: 11px;
  color: $text-tertiary;
  background: none;
  border: none;
  cursor: pointer;
  &:hover { color: $color-critical; }
}

.hotwords {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hotword-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-round;
  color: $text-primary;
  font-size: $font-size-sm;
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; color: $primary-color; background: rgba(57, 144, 241, 0.1); }
}

.hw-count {
  font-size: 10px;
  color: $text-tertiary;
  background: rgba(57, 144, 241, 0.1);
  padding: 0 4px;
  border-radius: 3px;
}

.history-list { display: flex; flex-direction: column; gap: 4px; }

.history-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: $radius-sm;
  color: $text-secondary;
  font-size: $font-size-sm;
  cursor: pointer;
  transition: all $transition-fast;
  .el-icon { color: $text-tertiary; flex-shrink: 0; }
  &:hover { background: $bg-card-l2; color: $text-primary; }
}

// 模板网格
.template-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.tpl-card {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-sm;
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; background: rgba(57, 144, 241, 0.08); }
}

.tpl-icon { filter: drop-shadow(0 0 4px currentColor); }
.tpl-name { font-size: 12px; color: $text-primary; text-align: center; line-height: 1.2; }
.tpl-count { font-size: 10px; color: $text-tertiary; }

// AI引导卡
.ai-card {
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all $transition-base;
  &:hover { border-color: $primary-accent; box-shadow: 0 0 16px rgba(43, 255, 188, 0.15); }
}

.ai-glow {
  position: absolute;
  top: -20px;
  right: -20px;
  width: 80px;
  height: 80px;
  background: radial-gradient(circle, rgba(43, 255, 188, 0.15), transparent 70%);
  pointer-events: none;
}

.ai-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}

.ai-icon { color: $primary-accent; filter: drop-shadow(0 0 8px #{$primary-accent}); flex-shrink: 0; }
.ai-title { font-size: $font-size-xl; font-weight: $font-weight-title; color: $primary-accent; margin-bottom: 4px; }
.ai-desc { font-size: $font-size-sm; color: $text-secondary; line-height: 1.6; }

.ai-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ai-chip {
  padding: 3px 10px;
  background: rgba(43, 255, 188, 0.1);
  border: 1px solid rgba(43, 255, 188, 0.25);
  border-radius: $radius-round;
  color: $primary-accent;
  font-size: 12px;
}

// 统计列表
.stats-list { display: flex; flex-direction: column; gap: 10px; }
.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.2);
  &:last-child { border-bottom: none; padding-bottom: 0; }
}
.stat-label { font-size: $font-size-sm; color: $text-secondary; }
.stat-val { font-size: 18px; font-weight: $font-weight-title; }

.sys-status-list { display: flex; flex-direction: column; gap: 8px; }
.sys-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: $font-size-sm;
}
.sys-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.sys-name { flex: 1; color: $text-secondary; }
.sys-state { font-size: 12px; }
</style>
