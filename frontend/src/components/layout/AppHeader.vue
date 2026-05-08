<template>
  <header class="app-header">
    <!-- 左侧：全局搜索 -->
    <div class="header-search-wrap">
      <div class="header-search" :class="{ focused: searchFocused }">
        <el-icon class="search-icon"><Search /></el-icon>
        <input
          ref="searchInputRef"
          v-model="globalKeyword"
          class="search-input"
          placeholder="全局搜索... (Ctrl+K)"
          @focus="searchFocused = true; handleSearchInput(globalKeyword)"
          @blur="onBlur"
          @input="handleSearchInput(($event.target as HTMLInputElement).value)"
          @keyup.enter="handleGlobalSearch"
          @keydown.up.prevent="moveSuggest(-1)"
          @keydown.down.prevent="moveSuggest(1)"
          @keydown.escape="showSuggest = false"
        />
        <span v-if="globalKeyword" class="search-clear" @mousedown.prevent="clearSearch">
          <el-icon><Close /></el-icon>
        </span>
        <span v-else class="search-shortcut">Ctrl+K</span>
      </div>

      <!-- 搜索建议下拉 -->
      <div v-if="showSuggest && suggestions.length" class="search-suggest">
        <div
          v-for="(s, i) in suggestions"
          :key="s.text"
          class="suggest-item"
          :class="{ active: i === suggestIdx }"
          @mousedown.prevent="selectSuggest(s.text)"
        >
          <el-icon size="12" class="suggest-icon"><component :is="s.icon" /></el-icon>
          <span class="suggest-text">{{ s.text }}</span>
          <span class="suggest-type">{{ s.type }}</span>
        </div>
        <div class="suggest-footer">
          <span>回车搜索全部结果</span>
        </div>
      </div>
    </div>

    <!-- 右侧工具栏 -->
    <div class="header-right">
      <!-- 语音输入 -->
      <el-tooltip content="语音输入" placement="bottom">
        <button class="hd-btn" :class="{ 'voice-active': isVoice }" @click="toggleVoice">
          <el-icon size="16"><Microphone /></el-icon>
          <span v-if="isVoice" class="voice-badge">
            <span class="voice-wave"></span><span class="voice-wave"></span><span class="voice-wave"></span>
          </span>
        </button>
      </el-tooltip>

      <!-- 消息通知 -->
      <el-tooltip content="消息通知" placement="bottom">
        <button class="hd-btn" @click="showNotifications">
          <el-icon size="16"><Bell /></el-icon>
          <span v-if="appStore.notifications" class="notify-dot">{{ appStore.notifications }}</span>
        </button>
      </el-tooltip>

      <div class="hd-divider"></div>

      <!-- 用户信息 -->
      <el-dropdown @command="handleUserCmd" trigger="click">
        <div class="user-info">
          <div class="user-avatar">管</div>
          <div class="user-meta">
            <span class="user-name">管理员</span>
            <span class="user-role">系统管理员</span>
          </div>
          <el-icon class="arrow-icon" size="10"><ArrowDown /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <el-icon><User /></el-icon> 个人设置
            </el-dropdown-item>
            <el-dropdown-item command="settings">
              <el-icon><Setting /></el-icon> 系统设置
            </el-dropdown-item>
            <el-dropdown-item command="logout" divided>
              <el-icon><SwitchButton /></el-icon> 退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { ElMessage } from 'element-plus'

interface Suggestion { text: string; type: string; icon: string }

const appStore = useAppStore()
const router = useRouter()
const searchInputRef = ref<HTMLInputElement | null>(null)
const globalKeyword = ref('')
const isVoice = ref(false)
const searchFocused = ref(false)
const showSuggest = ref(false)
const suggestIdx = ref(-1)
const suggestions = ref<Suggestion[]>([])

const suggestionPool: Suggestion[] = [
  { text: '操作规程', type: '热门', icon: 'TrendCharts' },
  { text: '设备维修记录', type: '文档', icon: 'Document' },
  { text: '安全检查报告', type: '文档', icon: 'Document' },
  { text: '系统错误日志', type: '日志', icon: 'Tickets' },
  { text: '用户权限管理', type: '热门', icon: 'TrendCharts' },
  { text: '月度性能报告', type: '文档', icon: 'Document' },
  { text: '故障报警日志', type: '日志', icon: 'Tickets' },
  { text: '数据备份记录', type: '文档', icon: 'Document' },
]

function handleSearchInput(val: string) {
  suggestIdx.value = -1
  if (val.trim().length >= 1) {
    suggestions.value = [
      ...suggestionPool.filter(s => s.text.includes(val)).slice(0, 4),
      ...appStore.searchHistory
        .filter(h => h.includes(val) && !suggestionPool.some(s => s.text === h))
        .slice(0, 2)
        .map(h => ({ text: h, type: '历史', icon: 'Clock' }))
    ]
    showSuggest.value = suggestions.value.length > 0
  } else if (val === '') {
    suggestions.value = [
      ...appStore.searchHistory.slice(0, 3).map(h => ({ text: h, type: '历史', icon: 'Clock' })),
      ...suggestionPool.filter(s => s.type === '热门').slice(0, 3)
    ]
    showSuggest.value = suggestions.value.length > 0
  } else {
    showSuggest.value = false
  }
}

function handleGlobalSearch() {
  const q = globalKeyword.value.trim()
  if (!q) return
  showSuggest.value = false
  appStore.addSearchHistory(q)
  router.push({ path: '/search-results', query: { q } })
}

function selectSuggest(text: string) {
  globalKeyword.value = text
  showSuggest.value = false
  handleGlobalSearch()
}

function moveSuggest(dir: number) {
  const len = suggestions.value.length
  if (!len) return
  suggestIdx.value = (suggestIdx.value + dir + len + 1) % (len + 1) - 1
  if (suggestIdx.value >= 0) globalKeyword.value = suggestions.value[suggestIdx.value].text
}

function clearSearch() {
  globalKeyword.value = ''
  showSuggest.value = false
  searchInputRef.value?.focus()
}

function onBlur() {
  setTimeout(() => { searchFocused.value = false; showSuggest.value = false }, 200)
}

function toggleVoice() {
  isVoice.value = !isVoice.value
  ElMessage({ message: isVoice.value ? '语音输入已开启，请说话...' : '语音输入已关闭', type: isVoice.value ? 'success' : 'info' })
}

function showNotifications() { ElMessage.info('暂无新消息') }
function handleUserCmd(cmd: string) { if (cmd === 'logout') ElMessage.success('已退出登录') }

function handleKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    searchInputRef.value?.focus()
    handleSearchInput('')
  }
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<style lang="scss">
.app-header {
  height: $header-height;
  background: $bg-sidebar;
  border-bottom: 1px solid rgba(32, 64, 130, 0.4);
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 16px;
  flex-shrink: 0;
  z-index: 99;
  box-shadow: 0 1px 8px rgba(0, 0, 0, 0.3);
}

.header-search-wrap {
  flex: 1;
  max-width: 480px;
  position: relative;
}

.header-search {
  height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  background: rgba(14, 29, 56, 0.35);
  border: 1px solid $input-border;
  border-radius: $radius-round;
  transition: border-color $transition-fast;

  .search-icon { color: $text-secondary; font-size: 14px; flex-shrink: 0; }

  &.focused, &:hover { border-color: $primary-color; }
}

.search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: $text-primary;
  font-size: $font-size-base;
  font-family: $font-family;
  min-width: 0;
  &::placeholder { color: $input-text-placeholder; }
}

.search-clear {
  cursor: pointer;
  color: $text-tertiary;
  display: flex;
  align-items: center;
  &:hover { color: $text-primary; }
}

.search-shortcut {
  font-size: 11px;
  color: $text-tertiary;
  background: rgba(32, 64, 130, 0.3);
  border: 1px solid rgba(32, 64, 130, 0.5);
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;
  flex-shrink: 0;
}

.search-suggest {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: rgba(6, 28, 51, 0.97);
  border: 1px solid $primary-color;
  border-radius: $radius-md;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5), 0 0 12px rgba(57, 144, 241, 0.15);
  z-index: 1000;
  overflow: hidden;
  animation: suggest-in 0.15s ease;
}

@keyframes suggest-in {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

.suggest-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  cursor: pointer;
  transition: background $transition-fast;

  .suggest-icon { color: $text-tertiary; flex-shrink: 0; }
  .suggest-text { flex: 1; color: $text-primary; font-size: $font-size-base; }
  .suggest-type { font-size: 11px; color: $text-tertiary; background: rgba(57,144,241,0.15); padding: 1px 6px; border-radius: 3px; }

  &:hover, &.active { background: $bg-card-l2; .suggest-text { color: $primary-color; } }
}

.suggest-footer {
  padding: 6px 14px;
  font-size: 11px;
  color: $text-tertiary;
  border-top: 1px solid rgba(32,64,130,0.3);
  text-align: center;
}

// 右侧
.header-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.hd-btn {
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
  position: relative;
  transition: all $transition-fast;

  &:hover { border-color: $btn-hover-border; background: $btn-hover-fill; color: $text-primary; }

  &.voice-active {
    border-color: $primary-accent;
    background: rgba(43, 255, 188, 0.1);
    color: $primary-accent;
    box-shadow: 0 0 8px rgba(43, 255, 188, 0.3);
  }
}

.notify-dot {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 16px;
  height: 16px;
  background: $color-critical;
  border-radius: 8px;
  font-size: 10px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 3px;
  font-weight: 600;
}

.voice-badge {
  position: absolute;
  bottom: 4px;
  right: 4px;
  display: flex;
  gap: 1px;
  align-items: flex-end;
}

.voice-wave {
  width: 2px;
  background: $primary-accent;
  border-radius: 1px;
  animation: wave 1s ease-in-out infinite;
  &:nth-child(1) { height: 4px; animation-delay: 0s; }
  &:nth-child(2) { height: 6px; animation-delay: 0.2s; }
  &:nth-child(3) { height: 4px; animation-delay: 0.4s; }
}

@keyframes wave {
  0%, 100% { transform: scaleY(0.5); }
  50% { transform: scaleY(1); }
}

.hd-divider {
  width: 1px;
  height: 20px;
  background: rgba(32, 64, 130, 0.5);
  margin: 0 4px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: $radius-sm;
  border: 1px solid transparent;
  transition: all $transition-fast;
  &:hover { background: $bg-card-l2; border-color: $btn-border; }
}

.user-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, $primary-color, #1a5ca0);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
  box-shadow: 0 0 8px rgba(57, 144, 241, 0.3);
}

.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.user-name {
  font-size: 13px;
  font-weight: $font-weight-normal;
  color: $text-primary;
}

.user-role {
  font-size: 11px;
  color: $text-tertiary;
}

.arrow-icon { color: #8092c0; }
</style>
