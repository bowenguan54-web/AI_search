<template>
  <div class="browse-search-page">
    <div class="browse-search-bar">
      <div class="bs-title"><el-icon><Compass /></el-icon> 浏览检索</div>
      <div class="bs-controls">
        <input v-model="keyword" class="bs-input" placeholder="关键词过滤..." @keyup.enter="onSearch" />
        <select v-model="dataType" class="gran-select" @change="onSearch">
          <option value="all">全部类型</option>
          <option value="doc">文档</option>
          <option value="log">日志</option>
          <option value="image">图片</option>
        </select>
        <button class="search-btn" @click="onSearch"><el-icon><Search /></el-icon> 检索</button>
      </div>
      <div class="browse-mode-toggle">
        <button class="mode-btn" :class="{ active: browseMode === 'directory' }" @click="browseMode = 'directory'">
          <el-icon><Grid /></el-icon> 目录浏览
        </button>
        <button class="mode-btn" :class="{ active: browseMode === 'timeline' }" @click="browseMode = 'timeline'">
          <el-icon><Clock /></el-icon> 时间线浏览
        </button>
      </div>
    </div>

    <div class="browse-content unified-layout" v-if="browseMode === 'directory'">
      <div class="dir-panel" :class="{ collapsed: dirCollapsed }">
        <div class="dp-header">
          <span v-if="!dirCollapsed" class="dp-title"><el-icon><Grid /></el-icon> 目录结构</span>
          <button class="dp-collapse-btn" @click="dirCollapsed = !dirCollapsed"
            :title="dirCollapsed ? '展开' : '收起'">
            <el-icon><component :is="dirCollapsed ? 'ArrowRight' : 'ArrowLeft'" /></el-icon>
          </button>
        </div>

        <template v-if="!dirCollapsed">
          <div class="dp-date-wrap">
            <div class="dp-date-row">
              <el-date-picker
                v-model="dirStartDate"
                type="date"
                size="small"
                placeholder="开始日期"
                value-format="YYYY-MM-DD"
                :disabled-date="disableStartDate"
                class="dp-date-picker"
              />
              <el-date-picker
                v-model="dirEndDate"
                type="date"
                size="small"
                placeholder="结束日期"
                value-format="YYYY-MM-DD"
                :disabled-date="disableEndDate"
                class="dp-date-picker"
              />
            </div>
            <button v-if="dirStartDate || dirEndDate" class="dp-date-clear" @click="clearDirDates">清空日期</button>
          </div>
          <div class="dp-search-wrap">
            <div class="dp-search-box" :class="{ focused: dirSearchFocused }">
              <el-icon class="dp-search-icon"><Search /></el-icon>
              <input
                ref="dirSearchInputRef"
                v-model="dirSearchKw"
                class="dp-search-input"
                placeholder="搜索目录节点..."
                @focus="dirSearchFocused = true"
                @blur="dirSearchFocused = false"
                @input="onDirSearch"
                @keydown.enter="jumpNextMatch"
                @keydown.escape="clearDirSearch"
              />
              <span v-if="dirSearchKw && matchCount > 0" class="dp-match-count">
                {{ currentMatchIdx + 1 }}/{{ matchCount }}
              </span>
              <button v-if="dirSearchKw" class="dp-search-clear" @click="clearDirSearch">
                <el-icon><Close /></el-icon>
              </button>
            </div>
            <div v-if="dirSearchKw && matchCount === 0" class="dp-no-match">未找到匹配节点</div>
            <div v-if="dirSearchKw && matchCount > 0" class="dp-nav-btns">
              <button class="dp-nav-btn" @click="jumpPrevMatch" title="上一个">
                <el-icon><ArrowUp /></el-icon>
              </button>
              <button class="dp-nav-btn" @click="jumpNextMatch" title="下一个">
                <el-icon><ArrowDown /></el-icon>
              </button>
              <span class="dp-nav-hint">Enter 跳转</span>
            </div>
          </div>

          <el-scrollbar ref="dirScrollRef" class="dp-tree-scroll">
            <div class="dp-tree">
              <dir-tree-node
                v-for="node in dirTree"
                :key="node.id"
                :node="node"
                :search-kw="dirSearchKw"
                :match-ids="matchNodeIds"
                :current-match-id="currentMatchId"
                :active-node-id="activeNodeId"
                :depth="0"
                @select="onNodeSelect"
                @toggle="onNodeToggle"
              />
            </div>
          </el-scrollbar>

          <div class="dp-footer">
            <button class="dp-foot-btn" @click="expandAll">全部展开</button>
            <button class="dp-foot-btn" @click="collapseAll">全部收起</button>
          </div>
        </template>

        <div v-else class="dir-collapsed-icons">
          <button v-for="cat in dirTree" :key="cat.id" class="collapsed-icon-btn"
            :title="cat.label" :class="{ active: activeNodeId === cat.id }"
            @click="onNodeSelect(cat)">
            <el-icon><component :is="cat.icon" /></el-icon>
          </button>
        </div>
      </div>

      <el-scrollbar class="browse-main merged-main">
        <div class="content-shell result-shell">
          <div class="content-top result-top">
            <div class="breadcrumb-bar" v-if="activePath.length">
              <el-icon class="bc-home" @click="clearActiveNode"><HomeFilled /></el-icon>
              <el-icon class="bc-sep"><ArrowRight /></el-icon>
              <template v-for="(seg, i) in activePath" :key="i">
                <span class="bc-seg" :class="{ last: i === activePath.length - 1 }"
                  @click="i < activePath.length - 1 && jumpToPathNode(i)">{{ seg }}</span>
                <el-icon v-if="i < activePath.length - 1" class="bc-sep"><ArrowRight /></el-icon>
              </template>
            </div>

            <div class="top-grid result-grid">
              <div class="dir-summary-card result-card">
                <div v-if="!activeNodeId" class="dir-empty compact-empty result-empty">
                  <el-icon class="dir-empty-icon"><Folder /></el-icon>
                  <div class="dir-empty-text">请在左侧选择目录节点查看内容</div>
                  <div class="dir-empty-hint">支持多级展开浏览，输入关键词可快速定位节点</div>
                </div>

                <div v-else class="dir-items-wrap compact-items result-items-wrap">
                  <div class="dir-items-header">
                    <span class="dih-label">{{ activeNodeLabel }}</span>
                    <span class="dih-count">共 {{ dirItems.length }} 条</span>
                    <div class="dih-types">
                      <button v-for="t in dataTypeTabs" :key="t.key" class="br-tab"
                        :class="{ active: dirItemType === t.key }" @click="dirItemType = t.key">
                        {{ t.label }}
                      </button>
                    </div>
                  </div>
                  <div class="dir-item-list result-list">
                    <div v-for="item in filteredDirItems" :key="item.id" class="dir-item" @click="openItem(item)">
                      <span class="di-type" :class="item.type">{{ typeLabel(item.type) }}</span>
                      <div class="di-info">
                        <div class="di-title" v-html="hlKw(item.title)"></div>
                        <div class="di-meta">
                          <span>{{ item.date }}</span>
                          <span>{{ item.source }}</span>
                          <span v-if="item.size">{{ item.size }}</span>
                        </div>
                      </div>
                      <el-icon class="di-arrow"><ArrowRight /></el-icon>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-scrollbar>
    </div>

    <!-- 时间线浏览模式 -->
    <div class="browse-content timeline-browse" v-if="browseMode === 'timeline'">
      <timeline-viewer
        :buckets="timelineBuckets"
        :keyword="keyword"
        @granularity-change="onTimelineGranularityChange"
        @range-change="onTimelineRangeChange"
        @event-click="handleTimelineEventClick"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, defineComponent, h, type VNode } from 'vue'
import { useRouter } from 'vue-router'
import { searchApi } from '@/api'
import TimelineViewer from '@/components/TimelineViewer.vue'
import type { TimelineBucket, TimelineEvent } from '@/utils/timeline'

interface DirNode {
  id: string
  label: string
  icon: string
  count: number
  expanded: boolean
  children?: DirNode[]
  parent?: DirNode
  path?: string[]
}

const DirTreeNode = defineComponent({
  name: 'DirTreeNode',
  props: {
    node: { type: Object as () => DirNode, required: true },
    searchKw: { type: String, default: '' },
    matchIds: { type: Set as unknown as () => Set<string>, default: () => new Set() },
    currentMatchId: { type: String, default: '' },
    activeNodeId: { type: String, default: '' },
    depth: { type: Number, default: 0 },
  },
  emits: ['select', 'toggle'],
  setup(props, { emit }) {
    function highlightLabel(text: string) {
      if (!props.searchKw) return text
      const esc = props.searchKw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return text.replace(new RegExp(esc, 'gi'), m => `<mark class="node-hl">${m}</mark>`)
    }
    return (): VNode => {
      const node = props.node
      const hasChildren = !!(node.children && node.children.length > 0)
      const isMatched = props.matchIds.has(node.id)
      const isCurrent = props.currentMatchId === node.id
      const isActive = props.activeNodeId === node.id

      const nodeEl = h('div', {
        class: ['tree-node', { matched: isMatched, 'current-match': isCurrent, active: isActive }],
        'data-node-id': node.id,
        style: { paddingLeft: `${props.depth * 16 + 10}px` },
        onClick: () => emit('select', node),
      }, [
        h('span', {
          class: ['tree-toggle', { invisible: !hasChildren }],
          onClick: (e: Event) => { e.stopPropagation(); if (hasChildren) emit('toggle', node) }
        }, [
          hasChildren
            ? h('svg', { width: 12, height: 12, viewBox: '0 0 12 12', style: `transform:rotate(${node.expanded ? 90 : 0}deg);transition:transform .2s` },
                [h('path', { d: 'M3 2l6 4-6 4z', fill: 'currentColor' })])
            : null
        ]),
        h('span', { class: 'tree-icon' }, [
          h('el-icon', {}, [h(hasChildren ? (node.expanded ? 'FolderOpened' : 'Folder') : 'Document')])
        ]),
        h('span', { class: 'tree-label', innerHTML: highlightLabel(node.label) }),
        node.count > 0 ? h('span', { class: 'tree-count' }, node.count) : null,
      ])

      const childrenEl: VNode | null = hasChildren && node.expanded
        ? h('div', { class: 'tree-children' },
            node.children!.map(child =>
              h(DirTreeNode, {
                key: child.id, node: child,
                searchKw: props.searchKw,
                matchIds: props.matchIds,
                currentMatchId: props.currentMatchId,
                activeNodeId: props.activeNodeId,
                depth: props.depth + 1,
                onSelect: (n: DirNode) => emit('select', n),
                onToggle: (n: DirNode) => emit('toggle', n),
              })
            ))
        : null

      return h('div', { class: 'tree-node-wrap' }, [nodeEl, childrenEl])
    }
  }
})

const router = useRouter()
const keyword = ref('')
const dataType = ref('all')
const browseMode = ref<'directory' | 'timeline'>('directory')
const timelineBuckets = ref<TimelineBucket[]>([])

const dataTypeTabs = [
  { key: 'all', label: '全部' },
  { key: 'doc', label: '文档' },
  { key: 'log', label: '日志' },
  { key: 'image', label: '图片' },
]

const dirCollapsed = ref(false)
const dirSearchKw = ref('')
const dirSearchFocused = ref(false)
const dirSearchInputRef = ref<HTMLInputElement | null>(null)
const dirStartDate = ref<string | null>(null)
const dirEndDate = ref<string | null>(null)

function disableStartDate(date: Date) {
  if (!dirEndDate.value) return false
  return date.getTime() >= new Date(`${dirEndDate.value}T00:00:00`).getTime()
}

function disableEndDate(date: Date) {
  if (!dirStartDate.value) return false
  return date.getTime() <= new Date(`${dirStartDate.value}T00:00:00`).getTime()
}

function clearDirDates() {
  dirStartDate.value = null
  dirEndDate.value = null
}
const dirScrollRef = ref<any>(null)
const activeNodeId = ref('')
const activePath = ref<string[]>([])
const dirItemType = ref('all')

const matchNodeIds = ref<Set<string>>(new Set())
const matchNodeOrder = ref<string[]>([])
const currentMatchIdx = ref(0)
const currentMatchId = computed(() => matchNodeOrder.value[currentMatchIdx.value] ?? '')
const matchCount = computed(() => matchNodeOrder.value.length)

const dirTree = ref<DirNode[]>([
  {
    id: 'cat-type', label: '按类型', icon: 'Grid', count: 0, expanded: true,
    children: [
      {
        id: 'type-doc', label: '文档', icon: 'Document', count: 156, expanded: false,
        children: [
          {
            id: 'doc-op', label: '操作规程', icon: 'Document', count: 42, expanded: false,
            children: [
              { id: 'doc-op-dev', label: '设备操作规程', icon: 'Document', count: 18, expanded: false },
              { id: 'doc-op-safe', label: '安全操作规程', icon: 'Document', count: 24, expanded: false },
            ]
          },
          { id: 'doc-maint', label: '维护手册', icon: 'Document', count: 37, expanded: false },
          { id: 'doc-report', label: '检修报告', icon: 'Document', count: 77, expanded: false },
        ]
      },
      {
        id: 'type-log', label: '日志', icon: 'Tickets', count: 892, expanded: false,
        children: [
          { id: 'log-op', label: '操作日志', icon: 'Tickets', count: 412, expanded: false },
          { id: 'log-err', label: '错误日志', icon: 'Tickets', count: 180, expanded: false },
          { id: 'log-access', label: '访问日志', icon: 'Tickets', count: 300, expanded: false },
        ]
      },
      {
        id: 'type-img', label: '图片/视频', icon: 'Picture', count: 64, expanded: false,
        children: [
          { id: 'img-photo', label: '现场照片', icon: 'Picture', count: 48, expanded: false },
          { id: 'img-video', label: '监控视频', icon: 'VideoPlay', count: 16, expanded: false },
        ]
      },
    ]
  },
  {
    id: 'cat-source', label: '按来源', icon: 'FolderOpened', count: 0, expanded: false,
    children: [
      {
        id: 'src-internal', label: '内部文档库', icon: 'Folder', count: 248, expanded: false,
        children: [
          { id: 'src-int-a', label: '生产部', icon: 'Folder', count: 98, expanded: false },
          { id: 'src-int-b', label: '设备部', icon: 'Folder', count: 82, expanded: false },
          { id: 'src-int-c', label: '安全部', icon: 'Folder', count: 68, expanded: false },
        ]
      },
      { id: 'src-log', label: '日志系统', icon: 'Folder', count: 892, expanded: false },
      { id: 'src-kb', label: '知识库', icon: 'Folder', count: 103, expanded: false },
    ]
  },
])


function initNodeMeta(nodes: DirNode[], parent?: DirNode, path: string[] = []) {
  for (const node of nodes) {
    node.parent = parent
    node.path = [...path, node.label]
    if (node.children) initNodeMeta(node.children, node, node.path)
  }
}
initNodeMeta(dirTree.value)

function collectAllNodes(nodes: DirNode[], out: DirNode[] = []): DirNode[] {
  for (const n of nodes) { out.push(n); if (n.children) collectAllNodes(n.children, out) }
  return out
}

function onDirSearch() {
  const kw = dirSearchKw.value.trim()
  matchNodeIds.value = new Set()
  matchNodeOrder.value = []
  currentMatchIdx.value = 0
  if (!kw) return
  const reg = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  const matched: string[] = []
  for (const node of collectAllNodes(dirTree.value)) {
    if (reg.test(node.label)) {
      matched.push(node.id)
      matchNodeIds.value.add(node.id)
      expandAncestors(node)
    }
  }
  matchNodeOrder.value = matched
  if (matched.length) { currentMatchIdx.value = 0; scrollToNode(matched[0]) }
}

function expandAncestors(node: DirNode) {
  let cur = node.parent
  while (cur) { cur.expanded = true; cur = cur.parent }
}

function scrollToNode(nodeId: string) {
  nextTick(() => {
    const wrap = dirScrollRef.value?.$el as HTMLElement | null
    if (!wrap) return
    const el = wrap.querySelector(`[data-node-id="${nodeId}"]`) as HTMLElement | null
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function jumpNextMatch() {
  if (!matchCount.value) return
  currentMatchIdx.value = (currentMatchIdx.value + 1) % matchCount.value
  scrollToNode(matchNodeOrder.value[currentMatchIdx.value])
}
function jumpPrevMatch() {
  if (!matchCount.value) return
  currentMatchIdx.value = (currentMatchIdx.value - 1 + matchCount.value) % matchCount.value
  scrollToNode(matchNodeOrder.value[currentMatchIdx.value])
}
function clearDirSearch() {
  dirSearchKw.value = ''
  matchNodeIds.value = new Set()
  matchNodeOrder.value = []
  currentMatchIdx.value = 0
  dirSearchInputRef.value?.focus()
}

const activeNodeLabel = computed(() => {
  if (!activeNodeId.value) return ''
  return collectAllNodes(dirTree.value).find(n => n.id === activeNodeId.value)?.label || ''
})

const dirItems = computed(() => {
  if (!activeNodeId.value) return []
  const node = collectAllNodes(dirTree.value).find(n => n.id === activeNodeId.value)
  if (!node) return []
  const types: Record<string, string> = {
    'type-doc': 'doc', 'doc-op': 'doc', 'doc-op-dev': 'doc', 'doc-op-safe': 'doc',
    'doc-maint': 'doc', 'doc-report': 'doc',
    'type-log': 'log', 'log-op': 'log', 'log-err': 'log', 'log-access': 'log',
    'type-img': 'image', 'img-photo': 'image', 'img-video': 'image',
  }
  const t = types[activeNodeId.value] || 'doc'
  const cnt = node.count || 12
  const items = Array.from({ length: Math.min(cnt, 20) }, (_, i) => ({
    id: `${activeNodeId.value}_${i}`,
    type: t,
    title: `[${node.label}] ${keyword.value || '相关'}记录 #${i + 1}`,
    date: `2024-${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`,
    source: ['内部文档库', '日志系统', '知识库'][i % 3],
    size: t === 'doc' ? `${Math.floor(Math.random() * 500 + 50)}KB` : undefined,
  }))

  return items.filter(item => {
    if (dirStartDate.value && item.date < dirStartDate.value) return false
    if (dirEndDate.value && item.date > dirEndDate.value) return false
    return true
  })
})

const filteredDirItems = computed(() =>
  dirItems.value.filter(it => dirItemType.value === 'all' || it.type === dirItemType.value)
)

function onNodeSelect(node: DirNode) {
  if (activeNodeId.value === node.id) { clearActiveNode(); return }
  activeNodeId.value = node.id
  activePath.value = node.path || [node.label]
  dirItemType.value = 'all'
}

function onNodeToggle(node: DirNode) { node.expanded = !node.expanded }
function clearActiveNode() { activeNodeId.value = ''; activePath.value = [] }

function jumpToPathNode(segIdx: number) {
  const target = activePath.value[segIdx]
  const node = collectAllNodes(dirTree.value).find(n => n.label === target)
  if (node) onNodeSelect(node)
}

function expandAll() { for (const n of collectAllNodes(dirTree.value)) n.expanded = true }
function collapseAll() {
  for (const n of collectAllNodes(dirTree.value)) n.expanded = false
  dirTree.value.forEach(n => { n.expanded = true })
}

const granularity = ref<'year' | 'month' | 'week' | 'day'>('month')
const dateRange = ref<[string, string] | null>(null)
const buckets = ref<TimelineBucket[]>([])

async function loadTimeline() {
  try {
    const res = await searchApi.unified({ kw: keyword.value, timeRange: dateRange.value, granularity: granularity.value })
    buckets.value = res.data?.buckets || mockBuckets()
    timelineBuckets.value = buckets.value
  } catch {
    buckets.value = mockBuckets()
    timelineBuckets.value = buckets.value
  }
}

function mockBuckets(): TimelineBucket[] {
  const labels: Record<string, { label: string; short: string }[]> = {
    year: Array.from({ length: 6 }, (_, i) => ({ label: `${2019 + i}年`, short: `${19 + i}` })),
    month: Array.from({ length: 12 }, (_, i) => ({ label: `2024年${i + 1}月`, short: `${i + 1}月` })),
    week: Array.from({ length: 16 }, (_, i) => ({ label: `第${i + 14}周`, short: `W${i + 14}` })),
    day: Array.from({ length: 30 }, (_, i) => ({ label: `6月${i + 1}日`, short: `${i + 1}` })),
  }
  return (labels[granularity.value] || labels.month).map(({ label, short }, i) => {
    const total = Math.floor(Math.random() * 80 + 10)
    const doc = Math.floor(total * 0.5)
    const log = Math.floor(total * 0.3)
    const img = total - doc - log
    return {
      label, shortLabel: short, count: total, doc, log, img,
      items: Array.from({ length: Math.min(total, 6) }, (_, j): TimelineEvent => ({
        id: `${i}_${j}`,
        type: (['doc', 'log', 'image'] as const)[j % 3],
        title: `${label} ${keyword.value || ''}记录 #${j + 1}`,
        date: label,
        source: ['内部文档库', '日志系统', '知识库'][j % 3],
      })),
    }
  })
}

function onSearch() { loadTimeline() }

function onTimelineGranularityChange(g: 'year' | 'month' | 'week' | 'day') {
  granularity.value = g
  loadTimeline()
}

function onTimelineRangeChange(_start: number, _end: number) {
}

function handleTimelineEventClick(event: TimelineEvent) {
  router.push({ path: '/doc-preview', query: { id: event.id, kw: keyword.value } })
}

function hlKw(text: string) {
  if (!keyword.value) return text
  const esc = keyword.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(esc, 'gi'), m => `<mark class="hl">${m}</mark>`)
}

function typeLabel(t: string) {
  return ({ doc: '文档', log: '日志', image: '图片', video: '视频' } as Record<string, string>)[t] || t
}

function openItem(item: any) {
  router.push({ path: '/doc-preview', query: { id: item.id, kw: keyword.value } })
}

onMounted(() => {
  loadTimeline()
})
</script>

<style lang="scss" scoped>
.browse-search-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: $bg-base;
  overflow: hidden;
}

.browse-search-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  flex-shrink: 0;
  flex-wrap: wrap;
}
.bs-title {
  display: flex; align-items: center; gap: 7px;
  font-size: $font-size-lg; font-weight: $font-weight-title; color: $text-primary; white-space: nowrap;
}
.bs-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.browse-mode-toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}
.mode-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid rgba(32,64,130,0.3);
  background: transparent;
  color: $text-secondary;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;

  &:hover {
    border-color: $primary-color;
    color: $text-primary;
  }

  &.active {
    background: $primary-color;
    color: #fff;
    border-color: $primary-color;
  }
}
.gran-select {
  height: 30px; border: 1px solid $input-border; background: $input-bg; color: $text-primary;
  border-radius: $radius-sm; padding: 0 8px; font-size: $font-size-sm; outline: none; cursor: pointer;
  font-family: $font-family;
  &:focus { border-color: $primary-color; }
  option { background: $bg-card-l1; }
}
.bs-input {
  height: 30px; border: 1px solid $input-border; background: $input-bg; color: $text-primary;
  border-radius: $radius-sm; padding: 0 10px; font-size: $font-size-sm; outline: none;
  width: 180px; font-family: $font-family;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}
.search-btn {
  display: flex; align-items: center; gap: 4px; padding: 5px 12px;
  border: none; background: $primary-color; color: #fff; border-radius: $radius-sm;
  cursor: pointer; font-size: $font-size-sm; font-family: $font-family;
  &:hover { background: #5ba7f5; }
}

.browse-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}
.timeline-browse {
  flex-direction: column;
  padding: 16px;
}
.unified-layout {
  min-height: 0;
}

.dir-panel {
  width: 220px; min-width: 220px;
  background: $bg-card-l1;
  border-right: 1px solid rgba(32,64,130,0.35);
  display: flex; flex-direction: column; flex-shrink: 0;
  transition: width $transition-base, min-width $transition-base;
  overflow: hidden;
  &.collapsed { width: 40px; min-width: 40px; }
}
.dp-header {
  height: 42px; display: flex; align-items: center; justify-content: space-between;
  padding: 0 10px; border-bottom: 1px solid rgba(32,64,130,0.25); flex-shrink: 0;
}
.dp-title {
  display: flex; align-items: center; gap: 5px;
  font-size: $font-size-sm; font-weight: $font-weight-title; color: $text-primary;
}
.dp-collapse-btn {
  width: 22px; height: 22px; border: none; background: transparent; color: $text-tertiary;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  border-radius: $radius-sm; flex-shrink: 0;
  &:hover { background: rgba(32,64,130,0.3); color: $text-primary; }
}
.dp-date-wrap {
  padding: 8px 8px 4px;
  border-bottom: 1px solid rgba(32,64,130,0.2);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-date-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-date-picker {
  width: 100%;
}
.dp-date-clear {
  align-self: flex-end;
  padding: 0;
  border: none;
  background: transparent;
  color: $primary-color;
  font-size: 12px;
  cursor: pointer;
  font-family: $font-family;
  &:hover { color: $primary-accent; }
}

.dp-search-wrap {
  padding: 8px 8px 4px; flex-shrink: 0; border-bottom: 1px solid rgba(32,64,130,0.2);
}
.dp-search-box {
  display: flex; align-items: center; gap: 5px; height: 28px;
  background: $input-bg; border: 1px solid $input-border; border-radius: $radius-sm;
  padding: 0 6px; transition: border-color $transition-fast;
  &.focused { border-color: $primary-color; }
}
.dp-search-icon { color: $text-tertiary; flex-shrink: 0; font-size: 13px; }
.dp-search-input {
  flex: 1; min-width: 0; border: none; background: transparent; color: $text-primary;
  font-size: $font-size-sm; outline: none; font-family: $font-family;
  &::placeholder { color: $input-text-placeholder; }
}
.dp-match-count { font-size: 11px; color: $primary-accent; white-space: nowrap; flex-shrink: 0; }
.dp-search-clear {
  border: none; background: transparent; color: $text-tertiary; cursor: pointer;
  display: flex; align-items: center; padding: 0;
  &:hover { color: $text-primary; }
}
.dp-no-match { font-size: 12px; color: $color-warning; padding: 3px 2px 0; }
.dp-nav-btns { display: flex; align-items: center; gap: 4px; margin-top: 4px; }
.dp-nav-btn {
  width: 20px; height: 20px; border: 1px solid rgba(32,64,130,0.4); background: $btn-fill;
  color: $text-secondary; border-radius: $radius-sm; cursor: pointer;
  display: flex; align-items: center; justify-content: center; font-size: 10px;
  &:hover { border-color: $primary-color; color: $primary-color; }
}
.dp-nav-hint { font-size: 11px; color: $text-tertiary; margin-left: 2px; }
.dp-tree-scroll { flex: 1; }
.dp-tree { padding: 6px 0; }
.dp-footer {
  display: flex; gap: 4px; padding: 6px 8px;
  border-top: 1px solid rgba(32,64,130,0.2); flex-shrink: 0;
}
.dp-foot-btn {
  flex: 1; padding: 4px 0; border: 1px solid rgba(32,64,130,0.3); background: transparent;
  color: $text-tertiary; border-radius: $radius-sm; cursor: pointer; font-size: 11px;
  font-family: $font-family;
  &:hover { color: $text-primary; border-color: $primary-color; }
}
.dir-collapsed-icons {
  display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 0;
}
.collapsed-icon-btn {
  width: 28px; height: 28px; border: 1px solid transparent; background: transparent;
  color: $text-tertiary; border-radius: $radius-sm; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: all $transition-fast;
  &:hover { background: rgba(32,64,130,0.3); color: $text-primary; }
  &.active { border-color: $primary-color; background: rgba(57,144,241,0.12); color: $primary-color; }
}

:deep(.tree-node) {
  display: flex; align-items: center; gap: 4px; height: 32px; cursor: pointer;
  border-left: 2px solid transparent; border-radius: 0 $radius-sm $radius-sm 0;
  margin-right: 6px; transition: background $transition-fast, border-color $transition-fast;
  &:hover { background: rgba(14,29,56,0.5); }
  &.active { background: rgba(57,144,241,0.12); border-left-color: $primary-color; }
  &.matched { background: rgba(43,255,188,0.05); }
  &.current-match { background: rgba(43,255,188,0.15); border-left-color: $primary-accent; }
}
:deep(.tree-toggle) {
  width: 14px; height: 14px; display: flex; align-items: center; justify-content: center;
  color: $text-tertiary; flex-shrink: 0;
  &.invisible { visibility: hidden; }
}
:deep(.tree-icon) { display: flex; align-items: center; color: $text-tertiary; font-size: 13px; flex-shrink: 0; }
:deep(.tree-label) {
  flex: 1; min-width: 0; font-size: $font-size-sm; color: $text-secondary;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
:deep(.tree-count) {
  font-size: 11px; background: rgba(32,64,130,0.25); color: $text-tertiary;
  padding: 0 5px; border-radius: 8px; margin-right: 6px; flex-shrink: 0;
}
:deep(.node-hl) {
  background: rgba(43,255,188,0.25); color: $primary-accent; border-radius: 2px;
  padding: 0 1px; font-style: normal;
}
:deep(.tree-node.active .tree-label) { color: $primary-color; font-weight: 500; }
:deep(.tree-node.active .tree-icon) { color: $primary-color; }
:deep(.tree-node.active .tree-count) { background: rgba(57,144,241,0.2); color: $primary-color; }
:deep(.tree-node.current-match .tree-label) { color: $primary-accent; }
:deep(.tree-node.current-match .tree-icon) { color: $primary-accent; }

.browse-main { flex: 1; min-width: 0; }
.merged-main { background: linear-gradient(180deg, rgba(6,24,45,0.25), rgba(6,24,45,0)); }
.content-shell {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}
.result-shell {
  height: 100%;
}
.content-top {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.result-top {
  flex: 1;
  min-height: 0;
}
.top-grid {
  display: grid;
  grid-template-columns: minmax(360px, 1fr) minmax(520px, 1.4fr);
  gap: 16px;
  align-items: start;
}
.result-grid {
  grid-template-columns: minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
.dir-summary-card,
.timeline-panel {
  background: $bg-card-l1;
  border: 1px solid rgba(32,64,130,0.28);
  border-radius: $radius-lg;
  overflow: hidden;
}
.result-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.breadcrumb-bar {
  display: flex; align-items: center; gap: 4px; padding: 10px 14px;
  background: rgba(14,29,56,0.35); border: 1px solid rgba(32,64,130,0.2);
  border-radius: $radius-md; font-size: 12px; flex-wrap: wrap;
}
.bc-home { color: $primary-color; cursor: pointer; &:hover { color: $primary-accent; } }
.bc-sep { color: $text-tertiary; font-size: 10px; }
.bc-seg {
  color: $text-secondary; cursor: pointer;
  &:hover { color: $primary-color; }
  &.last { color: $text-primary; font-weight: 500; cursor: default; }
}
.dir-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; padding: 60px 0; color: $text-tertiary;
}
.compact-empty { min-height: 420px; }
.result-empty {
  flex: 1;
  min-height: 0;
}
.dir-empty-icon { font-size: 48px; color: rgba(32,64,130,0.5); }
.dir-empty-text { font-size: $font-size-base; color: $text-secondary; }
.dir-empty-hint { font-size: 12px; }
.dir-items-wrap { padding: 12px 16px; }
.compact-items { min-height: 420px; }
.result-items-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.dir-items-header {
  display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap;
}
.dih-label { font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; }
.dih-count { font-size: 12px; color: $primary-color; }
.dih-types { display: flex; gap: 4px; margin-left: auto; }
.dir-item-list { display: flex; flex-direction: column; gap: 6px; max-height: 520px; overflow: auto; }
.result-list {
  flex: 1;
  max-height: none;
  min-height: 0;
}
.dir-item {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  background: rgba(14,29,56,0.35); border: 1px solid rgba(32,64,130,0.2);
  border-radius: $radius-md; cursor: pointer; transition: all $transition-fast;
  &:hover { background: $bg-card-l2; border-color: rgba(57,144,241,0.3); }
}
.di-type {
  font-size: 11px; padding: 2px 7px; border-radius: 3px; flex-shrink: 0;
  &.doc { background: rgba(57,144,241,0.15); color: $primary-color; }
  &.log { background: rgba(43,255,188,0.1); color: $primary-accent; }
  &.image { background: rgba(217,149,49,0.15); color: $primary-warm; }
}
.di-info { flex: 1; min-width: 0; }
.di-title { font-size: $font-size-sm; color: $text-primary; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.di-meta { display: flex; gap: 10px; font-size: 12px; color: $text-tertiary; margin-top: 2px; flex-wrap: wrap; }
.di-arrow { color: $text-tertiary; flex-shrink: 0; }


.panel-title { font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; }
.panel-subtitle { font-size: 12px; color: $text-tertiary; margin-top: 2px; }
.merged-controls {
  display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;
  padding: 14px 16px 10px; background: transparent; border-bottom: 1px solid rgba(32,64,130,0.2);
  flex-wrap: wrap;
}
.tl-filter-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tl-gran-group { display: flex; gap: 2px; }
.tl-gran-btn {
  padding: 4px 10px; border: 1px solid $btn-border; background: $btn-fill;
  color: $text-secondary; border-radius: $radius-sm; cursor: pointer;
  font-size: $font-size-sm; font-family: $font-family; transition: all $transition-fast;
  &.active { background: rgba(57,144,241,0.18); border-color: $primary-color; color: $primary-color; }
  &:hover { color: $text-primary; }
}
.merged-slider { padding: 14px 16px 6px; }
.tl-range-label {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 12px; color: $text-secondary; margin-bottom: 6px;
}
.tl-range-mid { color: $text-tertiary; font-size: 11px; }
.tl-slider-track {
  position: relative; height: 28px; cursor: crosshair;
  background: rgba(14,29,56,0.5); border: 1px solid rgba(32,64,130,0.3);
  border-radius: $radius-sm; overflow: visible;
  user-select: none;
}
.tl-tick-row {
  position: absolute; inset: 0; display: flex;
  .tl-tick {
    flex: 1; height: 100%; border-right: 1px solid rgba(32,64,130,0.15);
    transition: background $transition-fast;
    &.selected { background: rgba(57,144,241,0.12); }
    &:last-child { border-right: none; }
  }
}
.tl-selection {
  position: absolute; top: 0; bottom: 0;
  background: rgba(57,144,241,0.18);
  border: 1px solid rgba(57,144,241,0.5);
  border-radius: 2px; pointer-events: none;
}
.tl-handle {
  position: absolute; top: 50%; transform: translate(-50%, -50%);
  width: 12px; height: 24px;
  background: $primary-color;
  border-radius: 3px;
  cursor: ew-resize;
  z-index: 2;
  box-shadow: 0 0 6px rgba(57,144,241,0.5);
  &::after {
    content: '';
    position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
    width: 2px; height: 10px;
    background: rgba(255,255,255,0.5);
    border-radius: 1px;
  }
}
.merged-chart {
  display: flex; align-items: flex-end; gap: 8px; padding: 16px 16px 0; height: 180px;
}
.chart-y-axis {
  display: flex; flex-direction: column-reverse; justify-content: space-between;
  height: 120px; width: 36px; flex-shrink: 0;
  span { font-size: 11px; color: $text-tertiary; text-align: right; }
}
.chart-bars-wrap {
  display: flex; align-items: flex-end; gap: 3px; flex: 1; height: 120px;
  overflow-x: auto; padding-bottom: 20px;
}
.bar-col {
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  cursor: pointer; position: relative; min-width: 20px; flex: 0 0 auto;
  &:hover .bar-tooltip { display: flex; }
  &.active .bar-stack { outline: 1px solid $primary-color; }
  &.in-range .bar-stack { opacity: 1; }
  &:not(.in-range) .bar-stack { opacity: 0.4; }
}
.bar-tooltip {
  display: none; position: absolute; bottom: calc(100% + 4px); left: 50%;
  transform: translateX(-50%); background: rgba(6,28,51,0.95);
  border: 1px solid rgba(57,144,241,0.4); border-radius: $radius-sm;
  padding: 4px 8px; font-size: 11px; color: $text-primary; white-space: nowrap; z-index: 10;
}
.bar-stack {
  display: flex; flex-direction: column-reverse; align-items: center;
  width: 16px; border-radius: 2px 2px 0 0; overflow: hidden;
  background: rgba(32,64,130,0.1); transition: all $transition-fast;
}
.bar-piece {
  width: 100%; transition: height $transition-base;
  &.doc { background: $primary-color; }
  &.log { background: $primary-accent; }
  &.img { background: $primary-warm; }
}
.bar-label { font-size: 10px; color: $text-tertiary; white-space: nowrap; }
.merged-legend {
  display: flex; align-items: center; gap: 16px; padding: 8px 16px 14px; flex-wrap: wrap;
}
.legend-item {
  display: flex; align-items: center; gap: 5px; font-size: 12px; color: $text-secondary;
  .lg-dot { width: 10px; height: 10px; border-radius: 2px; }
  &.doc .lg-dot { background: $primary-color; }
  &.log .lg-dot { background: $primary-accent; }
  &.img .lg-dot { background: $primary-warm; }
}
.legend-hint { margin-left: auto; font-size: 12px; color: $text-tertiary; }

.merged-events {
  margin: 0;
  background: $bg-card-l1;
  border: 1px solid rgba(32,64,130,0.3);
  border-radius: $radius-lg;
  overflow: hidden;
}
.tl-events-header {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; border-bottom: 1px solid rgba(32,64,130,0.2); flex-wrap: wrap;
}
.tl-events-title { font-size: $font-size-base; font-weight: $font-weight-title; color: $text-primary; }
.tl-events-count { font-size: 12px; color: $primary-color; }
.tl-type-tabs { display: flex; gap: 4px; margin-left: auto; }
.tl-event-list { padding: 12px 14px; display: flex; flex-direction: column; gap: 0; }
.tl-event-item {
  display: flex; gap: 12px; cursor: pointer;
  &:hover .tl-event-card { background: $bg-card-l2; }
}
.tl-event-line {
  display: flex; flex-direction: column; align-items: center; flex-shrink: 0; width: 20px;
  padding-top: 4px;
}
.tl-dot {
  width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
  &.doc { background: $primary-color; box-shadow: 0 0 6px rgba(57,144,241,0.5); }
  &.log { background: $primary-accent; box-shadow: 0 0 6px rgba(43,255,188,0.4); }
  &.image { background: $primary-warm; box-shadow: 0 0 6px rgba(217,149,49,0.4); }
}
.tl-line-seg { flex: 1; width: 1px; background: rgba(32,64,130,0.3); min-height: 14px; }
.tl-event-card {
  flex: 1; padding: 8px 10px; margin-bottom: 4px;
  background: rgba(14,29,56,0.3); border-radius: $radius-sm; transition: background $transition-fast;
}
.tl-event-time { font-size: 11px; color: $text-tertiary; margin-bottom: 3px; }
.tl-event-title { font-size: $font-size-sm; color: $text-primary; margin-bottom: 4px; }
.tl-event-meta { display: flex; gap: 8px; font-size: 12px; color: $text-tertiary; flex-wrap: wrap; }
.tl-event-type {
  font-size: 11px; padding: 0 5px; border-radius: 3px;
  &.doc { background: rgba(57,144,241,0.15); color: $primary-color; }
  &.log { background: rgba(43,255,188,0.1); color: $primary-accent; }
  &.image { background: rgba(217,149,49,0.15); color: $primary-warm; }
}
.tl-empty {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 32px 0; color: $text-tertiary; font-size: $font-size-sm;
}
.br-tab {
  padding: 3px 10px; border: 1px solid $btn-border; background: $btn-fill;
  color: $text-secondary; border-radius: $radius-round; cursor: pointer;
  font-size: 12px; font-family: $font-family; transition: all $transition-fast;
  &.active { border-color: $primary-color; background: rgba(57,144,241,0.15); color: $primary-color; }
  &:hover { color: $text-primary; }
}
:deep(.hl) { background: rgba(57,144,241,0.25); color: $primary-color; border-radius: 2px; }

@media (max-width: 1400px) {
  .top-grid {
    grid-template-columns: 1fr;
  }
  .compact-empty,
  .compact-items {
    min-height: unset;
  }
}
</style>
