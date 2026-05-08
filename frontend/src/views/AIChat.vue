<template>
  <div class="ai-chat-page">
    <!-- 左侧：会话列表 -->
    <div class="session-panel" :class="{ collapsed: sessionCollapsed }">
      <div class="session-hd">
        <span v-if="!sessionCollapsed">对话历史</span>
        <button class="new-session-btn" @click="newSession" :title="sessionCollapsed ? '新建对话' : ''">
          <el-icon><Plus /></el-icon>
          <span v-if="!sessionCollapsed"> 新建</span>
        </button>
        <button class="collapse-session-btn" @click="sessionCollapsed = !sessionCollapsed">
          <el-icon><component :is="sessionCollapsed ? 'ArrowRight' : 'ArrowLeft'" /></el-icon>
        </button>
      </div>

      <el-scrollbar class="session-list">
        <div
          v-for="s in sessions"
          :key="s.id"
          class="session-item"
          :class="{ active: currentSessionId === s.id }"
          @click="switchSession(s.id)"
        >
          <el-icon size="14" class="session-icon"><ChatDotRound /></el-icon>
          <div v-if="!sessionCollapsed" class="session-info">
            <div class="session-name">{{ s.name }}</div>
            <div class="session-preview">{{ s.preview }}</div>
          </div>
          <button v-if="!sessionCollapsed" class="del-session-btn" @click.stop="deleteSession(s.id)"></button>
        </div>
      </el-scrollbar>
    </div>

    <!-- 中：对话主区 -->
    <div class="chat-main">
      <!-- 顶栏 -->
      <div class="chat-topbar">
        <div class="chat-title">
          <el-icon class="chat-title-icon"><ChatDotRound /></el-icon>
          智能对话检索
        </div>
        <div class="chat-tools">
          <el-tooltip content="上下文感知：系统记录检索历史，自动关联上下文" placement="bottom">
            <span class="context-badge"><el-icon><Reading /></el-icon> 上下文感知</span>
          </el-tooltip>
          <el-tooltip content="清空当前对话" placement="bottom">
            <button class="hd-tool-btn" @click="clearMessages"><el-icon><Delete /></el-icon></button>
          </el-tooltip>
        </div>
      </div>

      <!-- 对话区 -->
      <el-scrollbar ref="msgScrollRef" class="messages-area">
        <!-- 欢迎语 -->
        <div v-if="!messages.length" class="welcome-area">
          <div class="welcome-icon">
            <el-icon size="48"><ChatDotRound /></el-icon>
          </div>
          <div class="welcome-title">智能信息检索助手</div>
          <p class="welcome-desc">支持多轮自然语言对话，系统将自动理解您的意图，直接返回检索答案并提供文档来源。</p>
          <div class="quick-questions">
            <button v-for="q in quickQuestions" :key="q" class="quick-q" @click="sendText(q)">
              {{ q }}
            </button>
          </div>
        </div>

        <!-- 消息列表 -->
        <div v-for="msg in messages" :key="msg.id" class="message-wrap" :class="msg.role">
          <!-- 用户消息 -->
          <div v-if="msg.role === 'user'" class="msg-user">
            <div class="msg-bubble user-bubble">{{ msg.content }}</div>
            <div class="user-avatar">我</div>
          </div>

          <!-- AI回答 -->
          <div v-else-if="!msg.loading" class="msg-ai">
            <div class="ai-avatar">AI</div>
            <div class="msg-bubble ai-bubble">
              <div class="ai-content" v-html="formatAnswer(msg.content)"></div>

              <!-- 引用来源 -->
              <div v-if="msg.citations?.length" class="citations">
                <div class="citations-title" @click="msg.showCitations = !msg.showCitations">
                  <el-icon><Document /></el-icon>
                  引用来源 ({{ msg.citations.length }})
                  <el-icon class="toggle-icon" :class="{ rotated: msg.showCitations }"><ArrowDown /></el-icon>
                </div>
                <div v-if="msg.showCitations" class="citation-list">
                  <div v-for="(c, ci) in msg.citations" :key="ci" class="citation-item">
                    <span class="cit-num">[{{ ci + 1 }}]</span>
                    <div class="cit-info">
                      <span class="cit-title" @click="openDoc(c)">{{ c.title }}</span>
                      <span class="cit-meta">{{ c.source }}  第{{ c.page }}页  相关度{{ (c.relevance * 100).toFixed(0) }}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 追问建议 -->
              <div v-if="msg.followUp?.length" class="followup">
                <span class="followup-label">继续追问：</span>
                <button v-for="f in msg.followUp" :key="f" class="followup-btn" @click="sendText(f)">
                  {{ f }}
                </button>
              </div>
            </div>
          </div>

          <!-- 加载中 -->
          <div v-else class="msg-ai">
            <div class="ai-avatar">AI</div>
            <div class="msg-bubble ai-bubble loading-bubble">
              <span class="dot-anim"><span></span><span></span><span></span></span>
            </div>
          </div>
        </div>
      </el-scrollbar>

      <!-- 输入区 -->
      <div class="input-area">
        <div class="input-features">
          <button class="feat-btn" :class="{ on: semanticEnabled }" @click="semanticEnabled = !semanticEnabled"
            :title="semanticEnabled ? '关闭语义检索' : '开启语义检索（知识图谱扩展）'">
            <el-icon><Connection /></el-icon> 语义检索
          </button>
          <button class="feat-btn" :class="{ on: isVoice }" @click="toggleVoice">
            <el-icon><Microphone /></el-icon> 语音输入
          </button>
          <span class="input-hint">Shift+Enter 换行 | Enter 发送</span>
        </div>
        <div class="input-row">
          <textarea
            ref="inputRef"
            v-model="inputText"
            class="msg-input"
            :disabled="loading"
            placeholder="输入您的问题，支持自然语言、疑问句等多种语言形式..."
            @keydown.enter.exact.prevent="sendMessage"
            @keydown.enter.shift.exact.prevent="inputText += '\n'"
            rows="2"
          ></textarea>
          <button class="send-btn" :disabled="!inputText.trim() || loading" @click="sendMessage">
            <el-icon v-if="!loading"><Promotion /></el-icon>
            <el-icon v-else class="spin"><Loading /></el-icon>
          </button>
        </div>
      </div>
    </div>

    <!-- 右侧：知识面板 -->
    <div class="knowledge-panel" :class="{ hidden: !showKnowledge }">
      <div class="kp-header">
        <span>知识面板</span>
        <button class="kp-toggle-btn" @click="showKnowledge = !showKnowledge">
          <el-icon><component :is="showKnowledge ? 'ArrowRight' : 'ArrowLeft'" /></el-icon>
        </button>
      </div>
      <el-scrollbar class="kp-body" v-if="showKnowledge">
        <div class="kp-section">
          <div class="kp-title"><el-icon><TrendCharts /></el-icon> 相关推荐</div>
          <div v-for="r in relatedDocs" :key="r.id" class="kp-doc-item">
            <el-icon size="12"><Document /></el-icon>
            <span>{{ r.title }}</span>
          </div>
        </div>
        <div class="kp-section">
          <div class="kp-title"><el-icon><Reading /></el-icon> 检索历史</div>
          <div v-for="h in appStore.searchHistory.slice(0, 5)" :key="h" class="kp-history-item" @click="sendText(h)">
            <el-icon size="12"><Clock /></el-icon>
            {{ h }}
          </div>
        </div>
      </el-scrollbar>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { chatApi } from '@/api'
import { ElMessage } from 'element-plus'

interface Message {
  id: string; role: 'user' | 'assistant'
  content: string; loading?: boolean
  citations?: any[]; showCitations?: boolean
  followUp?: string[]
}

const router = useRouter()
const appStore = useAppStore()
const messages = ref<Message[]>([])
const inputText = ref('')
const loading = ref(false)
const isVoice = ref(false)
const sessionCollapsed = ref(false)
const showKnowledge = ref(true)
const semanticEnabled = ref(true)
const currentSessionId = ref<string | null>(null)
const msgScrollRef = ref<any>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)

const sessions = ref([
  { id: 's1', name: '操作规程查询', preview: '请问操作规程第三章...' },
  { id: 's2', name: '设备故障分析', preview: '如何排查设备故障...' },
])

const quickQuestions = [
  '最近操作规程有哪些更新？',
  '如何查询设备维修记录？',
  '系统最近有什么异常告警？',
  '安全检查报告的检索模板在哪里？',
]

const relatedDocs = ref([
  { id: '1', title: '操作规程V2.0' },
  { id: '2', title: '设备维修标准手册' },
  { id: '3', title: '安全管理规程' },
  { id: '4', title: '系统使用手册' },
])

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || loading.value) return
  inputText.value = ''

  messages.value.push({ id: Date.now().toString(), role: 'user', content: text })
  appStore.addSearchHistory(text)
  scrollToBottom()

  const loadingMsg: Message = { id: 'loading', role: 'assistant', content: '', loading: true }
  messages.value.push(loadingMsg)
  loading.value = true
  scrollToBottom()

  try {
    const res = await chatApi.ask({ question: text, sessionId: currentSessionId.value, semantic: semanticEnabled.value })
    const data = res.data
    const idx = messages.value.findIndex(m => m.id === 'loading')
    if (idx >= 0) {
      messages.value.splice(idx, 1, {
        id: Date.now().toString(),
        role: 'assistant',
        content: data.answer,
        citations: data.citations || [],
        showCitations: true,
        followUp: data.followUp || [],
      })
    }
    scrollToBottom()
  } catch {
    const idx = messages.value.findIndex(m => m.id === 'loading')
    if (idx >= 0) {
      messages.value.splice(idx, 1, {
        id: Date.now().toString(),
        role: 'assistant',
        content: '抱歉，检索服务暂时不可用，请稍后重试。'
      })
    }
  } finally {
    loading.value = false
  }
}

function sendText(text: string) {
  inputText.value = text
  sendMessage()
}

function formatAnswer(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#dee5f2">$1</strong>')
    .replace(/\n/g, '<br/>')
    .replace(/^(\d+\.\s)/gm, (m) => `<span style="color:#3990f1">${m}</span>`)
}

async function scrollToBottom() {
  await nextTick()
  const el = msgScrollRef.value?.$el?.querySelector('.el-scrollbar__wrap') as HTMLElement | null
  if (el) el.scrollTop = el.scrollHeight
}

function newSession() {
  messages.value = []
  currentSessionId.value = null
}

function switchSession(id: string) {
  currentSessionId.value = id
  messages.value = []
}

async function deleteSession(id: string) {
  sessions.value = sessions.value.filter(s => s.id !== id)
  if (currentSessionId.value === id) { messages.value = []; currentSessionId.value = null }
}

function clearMessages() {
  messages.value = []
}

function toggleVoice() {
  isVoice.value = !isVoice.value
  ElMessage({ message: isVoice.value ? '语音输入已开启，请说话...' : '语音输入已关闭', type: isVoice.value ? 'success' : 'info' })
}

function openDoc(c: any) {
  router.push({ path: '/doc-preview', query: { id: c.docId } })
}
</script>

<style lang="scss" scoped>
.ai-chat-page {
  display: flex;
  height: 100%;
  gap: 0;
  background: $bg-base;
  overflow: hidden;
}

// 会话面板
.session-panel {
  width: 220px;
  min-width: 220px;
  background: $bg-card-l1;
  border-right: 1px solid rgba(32, 64, 130, 0.4);
  display: flex;
  flex-direction: column;
  transition: width $transition-base, min-width $transition-base;
  flex-shrink: 0;
  &.collapsed { width: 48px; min-width: 48px; }
}

.session-hd {
  height: 48px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.3);
  font-size: $font-size-sm;
  font-weight: $font-weight-title;
  color: $text-primary;
}

.new-session-btn {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $primary-color;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: 12px;
  flex-shrink: 0;
  &:hover { border-color: $primary-color; }
}

.collapse-session-btn {
  margin-left: auto;
  width: 22px;
  height: 22px;
  border: none;
  background: transparent;
  color: $text-tertiary;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-sm;
  &:hover { background: rgba(32, 64, 130, 0.3); color: $text-primary; }
}

.session-list { flex: 1; }

.session-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  cursor: pointer;
  transition: background $transition-fast;
  position: relative;
  .session-icon { flex-shrink: 0; color: $text-tertiary; margin-top: 1px; }
  &:hover { background: $bg-card-l2; .del-session-btn { opacity: 1; } }
  &.active { background: rgba(57, 144, 241, 0.12); border-right: 2px solid $primary-color; .session-icon { color: $primary-color; } }
}

.session-info { flex: 1; min-width: 0; }
.session-name { font-size: $font-size-sm; color: $text-primary; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.session-preview { font-size: 11px; color: $text-tertiary; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }

.del-session-btn {
  opacity: 0;
  width: 18px;
  height: 18px;
  border: none;
  background: rgba(242,75,85,0.1);
  color: $color-critical;
  border-radius: 3px;
  cursor: pointer;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: opacity $transition-fast;
  &:hover { background: rgba(242,75,85,0.25); }
}

// 主聊天区
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.chat-topbar {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.3);
  background: rgba(14, 29, 56, 0.4);
  flex-shrink: 0;
}

.chat-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
}

.chat-title-icon { color: $primary-accent; filter: drop-shadow(0 0 6px #{$primary-accent}); }

.chat-tools { display: flex; align-items: center; gap: 8px; }

.context-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: $primary-accent;
  background: rgba(43, 255, 188, 0.1);
  border: 1px solid rgba(43, 255, 188, 0.25);
  padding: 3px 8px;
  border-radius: $radius-round;
}

.hd-tool-btn {
  width: 28px; height: 28px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all $transition-fast;
  &:hover { color: $color-critical; border-color: $color-critical; }
}

.messages-area { flex: 1; }

.welcome-area {
  padding: 60px 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.welcome-icon { color: rgba(43, 255, 188, 0.4); filter: drop-shadow(0 0 12px #{$primary-accent}); }
.welcome-title { font-size: 22px; font-weight: $font-weight-title; color: $text-primary; }
.welcome-desc { font-size: $font-size-sm; color: $text-secondary; max-width: 360px; line-height: 1.7; }

.quick-questions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 8px;
}

.quick-q {
  padding: 6px 14px;
  border: 1px solid $bg-card-l2-border;
  background: $bg-card-l2;
  border-radius: $radius-round;
  cursor: pointer;
  font-size: $font-size-sm;
  color: $text-secondary;
  transition: all $transition-fast;
  font-family: $font-family;
  &:hover { border-color: $primary-color; color: $primary-color; background: rgba(57, 144, 241, 0.1); }
}

.message-wrap {
  padding: 12px 16px;
}

.msg-user {
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 10px;
}

.user-avatar {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, $primary-color, #1a5ca0);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  flex-shrink: 0;
}

.ai-avatar {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(43, 255, 188, 0.3), rgba(57, 144, 241, 0.3));
  border: 1px solid rgba(43, 255, 188, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  color: $primary-accent;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.msg-bubble {
  max-width: 75%;
  padding: 10px 14px;
  border-radius: $radius-md;
  font-size: $font-size-base;
  line-height: 1.7;
}

.user-bubble {
  background: rgba(57, 144, 241, 0.2);
  border: 1px solid rgba(57, 144, 241, 0.35);
  color: $text-primary;
  border-radius: $radius-md $radius-sm $radius-md $radius-md;
}

.msg-ai {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.ai-bubble {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  color: $text-primary;
  border-radius: $radius-sm $radius-md $radius-md $radius-md;
  max-width: 85%;
}

.loading-bubble {
  padding: 14px 18px;
}

.dot-anim {
  display: flex;
  gap: 5px;
  align-items: center;
  span {
    width: 7px; height: 7px;
    background: $primary-color;
    border-radius: 50%;
    display: inline-block;
    animation: dotBounce 1.2s infinite;
    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
}

@keyframes dotBounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1.1); opacity: 1; }
}

.citations {
  margin-top: 12px;
  border-top: 1px solid rgba(32, 64, 130, 0.3);
  padding-top: 8px;
}

.citations-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: $font-size-sm;
  color: $table-header-text;
  cursor: pointer;
  user-select: none;
  .toggle-icon { margin-left: auto; transition: transform $transition-fast; color: $text-tertiary; &.rotated { transform: rotate(180deg); } }
}

.citation-list { margin-top: 6px; display: flex; flex-direction: column; gap: 5px; }

.citation-item {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
}

.cit-num { color: $primary-color; font-weight: 700; flex-shrink: 0; min-width: 20px; }
.cit-info { display: flex; flex-direction: column; gap: 1px; }
.cit-title { color: $primary-color; cursor: pointer; &:hover { color: $primary-accent; text-decoration: underline; } }
.cit-meta { color: $text-tertiary; }

.followup {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.followup-label { font-size: 12px; color: $text-tertiary; }

.followup-btn {
  padding: 3px 10px;
  border: 1px solid rgba(57, 144, 241, 0.25);
  background: rgba(57, 144, 241, 0.08);
  color: $primary-color;
  border-radius: $radius-round;
  font-size: 12px;
  cursor: pointer;
  font-family: $font-family;
  transition: all $transition-fast;
  &:hover { background: rgba(57, 144, 241, 0.18); }
}

// 输入区
.input-area {
  border-top: 1px solid rgba(32, 64, 130, 0.3);
  padding: 10px 14px;
  background: rgba(14, 29, 56, 0.3);
  flex-shrink: 0;
}

.input-features {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.feat-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-secondary;
  border-radius: $radius-round;
  cursor: pointer;
  font-size: 12px;
  transition: all $transition-fast;
  font-family: $font-family;
  &:hover { color: $text-primary; border-color: $primary-color; }
  &.on { border-color: $primary-accent; background: rgba(43, 255, 188, 0.1); color: $primary-accent; }
}

.input-hint { margin-left: auto; font-size: 11px; color: $text-tertiary; }

.input-row { display: flex; gap: 8px; align-items: flex-end; }

.msg-input {
  flex: 1;
  background: $input-bg;
  border: 1px solid $input-border;
  border-radius: $radius-sm;
  padding: 8px 12px;
  color: $text-primary;
  font-size: $font-size-base;
  font-family: $font-family;
  outline: none;
  resize: none;
  line-height: 1.5;
  transition: border-color $transition-fast;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
  &:disabled { opacity: 0.5; }
}

.send-btn {
  width: 40px; height: 40px;
  border: 1px solid $primary-color;
  background: rgba(57, 144, 241, 0.2);
  color: $primary-color;
  border-radius: $radius-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all $transition-fast;
  flex-shrink: 0;
  &:hover { background: rgba(57, 144, 241, 0.4); box-shadow: 0 0 8px rgba(57, 144, 241, 0.3); }
  &:disabled { opacity: 0.4; cursor: not-allowed; }
}

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

// 知识面板
.knowledge-panel {
  width: 200px;
  min-width: 200px;
  background: $bg-card-l1;
  border-left: 1px solid rgba(32, 64, 130, 0.4);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width $transition-base, min-width $transition-base;
  &.hidden { width: 32px; min-width: 32px; }
}

.kp-header {
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.3);
  font-size: $font-size-sm;
  font-weight: $font-weight-title;
  color: $text-primary;
  gap: 6px;
}

.kp-toggle-btn {
  margin-left: auto;
  width: 22px; height: 22px;
  border: none;
  background: transparent;
  color: $text-tertiary;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-sm;
  &:hover { background: rgba(32, 64, 130, 0.3); color: $text-primary; }
}

.kp-body { flex: 1; padding: 10px 0; }

.kp-section { margin-bottom: 16px; padding: 0 10px; }

.kp-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: $table-header-text;
  margin-bottom: 8px;
  font-weight: $font-weight-title;
}

.kp-doc-item, .kp-history-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 6px;
  font-size: 12px;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  transition: background $transition-fast;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  &:hover { background: $bg-card-l2; color: $text-primary; }
}
</style>
