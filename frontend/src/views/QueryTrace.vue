<template>
  <div class="query-trace-page">
    <!-- 顶部控制栏 -->
    <div class="trace-topbar">
      <div class="trace-title"><el-icon><Share /></el-icon> 检索过程溯源</div>
      <div class="trace-toolbar">
        <input v-model="traceId" class="trace-input" placeholder="输入溯源ID..." @keyup.enter="loadTrace" />
        <button class="search-btn" @click="loadTrace"><el-icon><Search /></el-icon> 查询</button>
        <button class="action-btn" @click="loadDemo">加载示例</button>
        <button class="action-btn" @click="exportTrace"><el-icon><Download /></el-icon> 导出报告</button>
      </div>
    </div>

    <div class="trace-content">
      <!-- 左侧历史会话 -->
      <div class="trace-history">
        <div class="th-title">溯源历史</div>
        <div v-for="h in traceHistory" :key="h.id" class="th-item" :class="{ active: currentTrace?.id === h.id }" @click="selectTrace(h)">
          <div class="th-id">{{ h.id }}</div>
          <div class="th-desc">{{ h.desc }}</div>
          <div class="th-time">{{ h.time }}</div>
        </div>
      </div>

      <!-- 主内容区 -->
      <div class="trace-main" v-if="currentTrace">
        <!-- 步骤链 -->
        <div class="step-chain-title">检索步骤链</div>
        <div class="step-chain">
          <div
            v-for="(step, i) in currentTrace.steps"
            :key="i"
            class="step-node"
            :class="[step.status, { active: selectedStep === i }]"
            @click="selectStep(i)"
          >
            <div class="sn-num">{{ i + 1 }}</div>
            <div class="sn-body">
              <div class="sn-name">{{ step.name }}</div>
              <div class="sn-time">{{ step.duration }}ms</div>
            </div>
            <div class="sn-connector" v-if="i < currentTrace.steps.length - 1">
              <el-icon><Right /></el-icon>
            </div>
          </div>
        </div>

        <!-- 步骤详情 -->
        <div class="step-detail" v-if="selectedStepData">
          <div class="sd-title">步骤详情: {{ selectedStepData.name }}</div>
          <div class="sd-row"><span>状态</span><span class="status-badge" :class="selectedStepData.status">{{ stepStatusLabel(selectedStepData.status) }}</span></div>
          <div class="sd-row"><span>耗时</span><span style="color:#2bffbc">{{ selectedStepData.duration }}ms</span></div>
          <div class="sd-row"><span>说明</span><span>{{ selectedStepData.description }}</span></div>
          <div class="sd-row" v-if="selectedStepData.input">
            <span>输入</span>
            <pre class="sd-code">{{ selectedStepData.input }}</pre>
          </div>
          <div class="sd-row" v-if="selectedStepData.output">
            <span>输出</span>
            <pre class="sd-code">{{ selectedStepData.output }}</pre>
          </div>
        </div>

        <!-- 对话轮次历史 -->
        <div class="conv-section">
          <div class="conv-title"><el-icon><ChatDotRound /></el-icon> 检索对话历史</div>
          <div class="conv-rounds">
            <div v-for="(round, i) in currentTrace.conversations" :key="i" class="conv-round">
              <div class="cr-num">第 {{ i + 1 }} 轮</div>
              <div class="cr-query">
                <span class="cr-role user">用户</span>
                <span class="cr-text">{{ round.query }}</span>
              </div>
              <div class="cr-answer">
                <span class="cr-role ai">AI</span>
                <span class="cr-text">{{ round.answer }}</span>
              </div>
              <div class="cr-meta">命中 {{ round.hits }} 条  耗时 {{ round.time }}ms  置信度 {{ round.confidence }}%</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 无数据提示 -->
      <div v-else class="trace-empty">
        <el-icon size="48" color="rgba(57,144,241,0.2)"><Share /></el-icon>
        <p>输入溯源ID查看检索过程，或点击「加载示例」预览功能</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { traceApi } from '@/api'

const traceId = ref('')
const currentTrace = ref<any>(null)
const selectedStep = ref(0)
const traceHistory = ref([
  { id: 'TRC-2024001', desc: '操作规程查询溯源', time: '10:22:15' },
  { id: 'TRC-2024002', desc: '设备故障日志溯源', time: '09:55:00' },
])

const selectedStepData = computed(() =>
  currentTrace.value?.steps?.[selectedStep.value]
)

function selectStep(i: number) { selectedStep.value = i }

function stepStatusLabel(s: string) {
  return { success: '成功', failed: '失败', skipped: '跳过', running: '执行中' }[s] || s
}

async function loadTrace() {
  if (!traceId.value.trim()) { ElMessage.warning('请输入溯源ID'); return }
  try {
    const res = await traceApi.detail(traceId.value)
    currentTrace.value = res.data || demoTrace()
    selectedStep.value = 0
  } catch {
    currentTrace.value = demoTrace()
    selectedStep.value = 0
  }
}

function selectTrace(h: any) {
  traceId.value = h.id
  currentTrace.value = demoTrace()
  selectedStep.value = 0
}

function loadDemo() {
  traceId.value = 'TRC-2024001'
  currentTrace.value = demoTrace()
  selectedStep.value = 0
}

function demoTrace() {
  return {
    id: traceId.value || 'TRC-DEMO',
    steps: [
      { name: '意图分析', status: 'success', duration: 45, description: '使用NLP模型解析用户意图，识别检索实体与关系', input: '操作规程 AND 安全要求', output: '实体: [操作规程, 安全要求]\n意图: 文档检索\n扩展词: [规程, 安全规定, 操作手册]' },
      { name: '语义扩展', status: 'success', duration: 88, description: '基于知识图谱对关键词进行语义扩展', input: 'keywords: [操作规程]', output: '同义词: [规程, 操作手册, SOP]\n相关词: [维护规程, 安全规程]' },
      { name: '索引检索', status: 'success', duration: 156, description: '在Elasticsearch全文索引中执行检索', input: 'query: 操作规程 安全要求\nindex: docs,logs', output: 'hits: 318 条\ntop-score: 0.95\ntime: 156ms' },
      { name: '结果排序', status: 'success', duration: 32, description: '综合相关度、时效性等因子重新排序', input: 'raw_hits: 318 条', output: 'ranked_hits: 50 条返回\nalgorithm: BM25+时序权重' },
      { name: '答案生成', status: 'success', duration: 220, description: '基于检索结果生成自然语言回答', input: 'docs: 50 条相关文档片段', output: '综合回答(截取):\n操作规程第三章第2条规定...' },
    ],
    conversations: [
      { query: '操作规程中关于安全要求有哪些？', answer: '根据操作规程V2.0第三章，安全要求主要包括：1.必须佩戴个人防护装备；2.进入操作区前确认安全条件；3.紧急情况立即触发停机按钮...', hits: 22, time: 541, confidence: 92 },
      { query: '第3.2节应急处置的具体步骤？', answer: '根据3.2节：(1)按下紧急停机按钮；(2)立即通知相关负责人；(3)按应急预案执行；(4)事后填写事故报告...', hits: 8, time: 313, confidence: 96 },
    ],
  }
}

function exportTrace() {
  ElMessage.success('溯源报告导出中...')
}
</script>

<style lang="scss" scoped>
.query-trace-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: $bg-base;
  overflow: hidden;
}

.trace-topbar {
  height: 50px;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  flex-shrink: 0;
}

.trace-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
  white-space: nowrap;
}

.trace-toolbar { display: flex; align-items: center; gap: 8px; flex: 1; }

.trace-input {
  height: 30px;
  width: 200px;
  border: 1px solid $input-border;
  background: $input-bg;
  color: $text-primary;
  border-radius: $radius-sm;
  padding: 0 10px;
  font-size: $font-size-sm;
  outline: none;
  font-family: $font-family;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.search-btn {
  display: flex; align-items: center; gap: 4px;
  padding: 5px 12px;
  border: none;
  background: $primary-color;
  color: #fff;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  &:hover { background: #5ba7f5; }
}

.action-btn {
  display: flex; align-items: center; gap: 4px;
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
}

.trace-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.trace-history {
  width: 200px;
  min-width: 200px;
  background: $bg-card-l1;
  border-right: 1px solid rgba(32,64,130,0.3);
  padding: 10px 0;
  flex-shrink: 0;
  overflow-y: auto;
}

.th-title { font-size: $font-size-sm; color: $table-header-text; padding: 6px 12px; margin-bottom: 4px; }

.th-item {
  padding: 9px 12px;
  cursor: pointer;
  border-left: 2px solid transparent;
  transition: all $transition-fast;
  &:hover { background: $bg-card-l2; }
  &.active { background: rgba(57,144,241,0.1); border-left-color: $primary-color; }
}

.th-id { font-size: 12px; color: $primary-color; font-family: monospace; }
.th-desc { font-size: $font-size-sm; color: $text-secondary; margin-top: 2px; }
.th-time { font-size: 11px; color: $text-tertiary; margin-top: 2px; }

.trace-main {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  min-width: 0;
}

.step-chain-title {
  font-size: $font-size-base;
  font-weight: $font-weight-title;
  color: $text-primary;
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid $primary-color;
}

.step-chain {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  margin-bottom: 20px;
  align-items: center;
}

.step-node {
  display: flex;
  align-items: center;
  gap: 8px;
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-sm;
  padding: 8px 12px;
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; }
  &.active { border-color: $primary-color; background: rgba(57,144,241,0.12); }
  &.success .sn-num { background: rgba(43,255,188,0.2); color: $color-normal; border-color: rgba(43,255,188,0.4); }
  &.failed .sn-num { background: rgba(242,75,85,0.2); color: $color-critical; border-color: rgba(242,75,85,0.4); }
}

.sn-num {
  width: 24px; height: 24px;
  border: 1px solid rgba(32,64,130,0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: $text-secondary;
  flex-shrink: 0;
}

.sn-body { }
.sn-name { font-size: $font-size-sm; color: $text-primary; font-weight: 500; }
.sn-time { font-size: 11px; color: $text-tertiary; }

.sn-connector { color: $text-tertiary; margin: 0 4px; }

.step-detail {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 14px;
  margin-bottom: 20px;
}

.sd-title { font-size: $font-size-base; font-weight: $font-weight-title; color: $table-header-text; margin-bottom: 10px; }

.sd-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid rgba(32,64,130,0.2);
  font-size: $font-size-sm;
  span:first-child { color: $text-tertiary; width: 40px; flex-shrink: 0; }
  span:last-child { color: $text-secondary; word-break: break-all; }
}

.sd-code {
  flex: 1;
  background: rgba(3,20,45,0.5);
  border: 1px solid rgba(32,64,130,0.3);
  border-radius: $radius-sm;
  padding: 7px 10px;
  font-size: 12px;
  color: $text-secondary;
  font-family: monospace;
  white-space: pre-wrap;
  margin: 0;
}

.status-badge {
  font-size: 12px; padding: 2px 8px; border-radius: 3px;
  &.success { background: rgba(43,255,188,0.1); color: $color-normal; }
  &.failed { background: rgba(242,75,85,0.1); color: $color-critical; }
  &.skipped { background: rgba(127,153,190,0.1); color: $text-tertiary; }
}

.conv-section { }
.conv-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: $font-size-base;
  font-weight: $font-weight-title;
  color: $text-primary;
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid $primary-accent;
}

.conv-rounds { display: flex; flex-direction: column; gap: 10px; }

.conv-round {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 12px;
}

.cr-num { font-size: 12px; color: $text-tertiary; margin-bottom: 8px; }
.cr-query, .cr-answer { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 5px; }

.cr-role {
  font-size: 11px; padding: 1px 7px; border-radius: 3px; flex-shrink: 0; margin-top: 1px;
  &.user { background: rgba(57,144,241,0.15); color: $primary-color; }
  &.ai { background: rgba(43,255,188,0.1); color: $primary-accent; }
}

.cr-text { font-size: $font-size-sm; color: $text-secondary; line-height: 1.6; flex: 1; }
.cr-meta { font-size: 12px; color: $text-tertiary; margin-top: 6px; }

.trace-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: $text-tertiary;
  font-size: $font-size-sm;
  padding: 60px;
}
</style>
