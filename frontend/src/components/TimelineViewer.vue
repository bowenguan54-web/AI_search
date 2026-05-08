<template>
  <div class="timeline-viewer">
    <div class="timeline-header">
      <div class="tl-granularity">
        <span class="tl-label">时间粒度:</span>
        <div class="gran-buttons">
          <button
            v-for="opt in granOptions"
            :key="opt.key"
            class="gran-btn"
            :class="{ active: granularity === opt.key }"
            @click="setGranularity(opt.key as 'year' | 'month' | 'week' | 'day')"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
      <div class="tl-info">
        <span class="tl-range" v-if="tlRangeStart">
          {{ tlRangeStart }} 至 {{ tlRangeEnd }}
        </span>
        <span class="tl-count">共 {{ filteredTlEvents.length }} 条记录</span>
      </div>
    </div>

    <div class="timeline-chart-wrapper">
      <div class="tl-y-axis">
        <div v-for="tick in yTicks" :key="`tick-${tick}`" class="y-tick">
          <span>{{ tick }}</span>
        </div>
      </div>

      <div class="timeline-container">
        <div class="timeline-bars" ref="chartBarsRef">
          <div
            v-for="(bucket, i) in buckets"
            :key="`bucket-${i}`"
            class="bar-group"
            :class="{ selected: i >= tlSelStart && i <= tlSelEnd }"
            @click="quickSelectBucket(i)"
          >
            <div class="bar-wrapper">
              <div class="bar total-bar" :style="{ height: totalBarHeight(bucket.count) + 'px' }">
                <span class="bar-count">{{ bucket.count }}</span>
              </div>

              <div class="bars-stacked" :style="{ height: totalBarHeight(bucket.count) + 'px' }">
                <div
                  v-if="bucket.doc > 0"
                  class="bar doc-bar"
                  :style="{ height: subBarHeight(bucket.doc) + 'px' }"
                  :title="`文档: ${bucket.doc}`"
                />
                <div
                  v-if="bucket.log > 0"
                  class="bar log-bar"
                  :style="{ height: subBarHeight(bucket.log) + 'px' }"
                  :title="`日志: ${bucket.log}`"
                />
                <div
                  v-if="bucket.img > 0"
                  class="bar img-bar"
                  :style="{ height: subBarHeight(bucket.img) + 'px' }"
                  :title="`图片: ${bucket.img}`"
                />
              </div>
            </div>
            <span class="bar-label">{{ bucket.shortLabel }}</span>
          </div>
        </div>

        <div
          class="slider-track"
          ref="sliderTrackRef"
          @mousedown="onSliderMouseDown"
          @touchstart="onSliderTouchStart"
        >
          <div class="selection" :style="tlSelStyle" @mousedown.stop="onSelectionDragStart" @touchstart.stop="onSelectionTouchStart"></div>

          <div
            class="slider-handle left"
            :style="{ left: tlHandleLeftPct + '%' }"
            @mousedown.stop="onHandleDrag('left', $event)"
            @touchstart.stop="onHandleTouchDrag('left', $event)"
            title="拖动左边界"
          >
            <div class="handle-tooltip">{{ tlRangeStart }}</div>
          </div>

          <div
            class="slider-handle right"
            :style="{ left: tlHandleRightPct + '%' }"
            @mousedown.stop="onHandleDrag('right', $event)"
            @touchstart.stop="onHandleTouchDrag('right', $event)"
            title="拖动右边界"
          >
            <div class="handle-tooltip">{{ tlRangeEnd }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="timeline-legend">
      <div class="legend-item">
        <span class="legend-color doc-color"></span>
        <span class="legend-label">文档</span>
      </div>
      <div class="legend-item">
        <span class="legend-color log-color"></span>
        <span class="legend-label">日志</span>
      </div>
      <div class="legend-item">
        <span class="legend-color img-color"></span>
        <span class="legend-label">图片/视频</span>
      </div>
    </div>

    <div class="timeline-events-wrapper">
      <div class="events-header">
        <div class="events-title">
          <el-icon><Clock /></el-icon>
          <span>时间段内的记录</span>
        </div>
        <div class="events-filter">
          <button
            v-for="t in eventTypeTabs"
            :key="t.key"
            class="event-filter-btn"
            :class="{ active: bucketType === t.key }"
            @click="bucketType = t.key"
          >
            {{ t.label }}
          </button>
        </div>
      </div>

      <div class="events-list">
        <div v-if="filteredTlEvents.length === 0" class="events-empty">
          <el-icon><DocumentCopy /></el-icon>
          <p>该时间段内暂无记录</p>
        </div>

        <div
          v-for="event in filteredTlEvents.slice(0, 50)"
          :key="event.id"
          class="event-item"
          @click="handleEventClick(event)"
        >
          <span class="event-type" :class="event.type">{{ typeLabel(event.type) }}</span>
          <div class="event-content">
            <div class="event-title" v-html="hlKw(event.title)"></div>
            <div class="event-meta">
              <span class="event-date">{{ event.date }}</span>
              <span class="event-source">{{ event.source }}</span>
            </div>
          </div>
          <el-icon class="event-arrow"><ArrowRight /></el-icon>
        </div>

        <div v-if="filteredTlEvents.length > 50" class="events-more">
          还有 {{ filteredTlEvents.length - 50 }} 条记录，请调整时间范围
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineProps, defineEmits, withDefaults, watch } from 'vue'
import { Clock, DocumentCopy, ArrowRight } from '@element-plus/icons-vue'

interface Bucket {
  label: string
  shortLabel: string
  count: number
  doc: number
  log: number
  img: number
  items: TimelineEvent[]
}

interface TimelineEvent {
  id: string
  type: 'doc' | 'log' | 'image'
  title: string
  date: string
  source: string
}

interface Props {
  buckets?: Bucket[]
  keyword?: string
  maxBarHeight?: number
}

interface Emits {
  (e: 'granularity-change', g: 'year' | 'month' | 'week' | 'day'): void
  (e: 'range-change', start: number, end: number): void
  (e: 'event-click', event: TimelineEvent): void
}

const props = withDefaults(defineProps<Props>(), {
  keyword: '',
  maxBarHeight: 120,
})

const emit = defineEmits<Emits>()

const granOptions = [
  { key: 'year', label: '年' },
  { key: 'month', label: '月' },
  { key: 'week', label: '周' },
  { key: 'day', label: '日' },
]

const eventTypeTabs = [
  { key: 'all', label: '全部' },
  { key: 'doc', label: '文档' },
  { key: 'log', label: '日志' },
  { key: 'image', label: '图片' },
]

const granularity = ref<'year' | 'month' | 'week' | 'day'>('month')
const buckets = ref<Bucket[]>([])
const tlSelStart = ref(0)
const tlSelEnd = ref(0)
const bucketType = ref('all')

const sliderTrackRef = ref<HTMLElement | null>(null)
const chartBarsRef = ref<HTMLElement | null>(null)

let draggingHandle: 'left' | 'right' | 'range' | null = null
let dragRangeWidth = 0
let dragRangeOffset = 0

const maxTotal = computed(() => Math.max(...buckets.value.map((b) => b.count), 1))

const tlRangeStart = computed(() => buckets.value[tlSelStart.value]?.label || '')
const tlRangeEnd = computed(() => buckets.value[tlSelEnd.value]?.label || '')

const tlHandleLeftPct = computed(() => {
  const total = buckets.value.length
  if (!total) return 0
  return (tlSelStart.value / total) * 100
})

const tlHandleRightPct = computed(() => {
  const total = buckets.value.length
  if (!total) return 100
  return ((tlSelEnd.value + 1) / total) * 100
})

const tlSelStyle = computed(() => ({
  left: tlHandleLeftPct.value + '%',
  width: tlHandleRightPct.value - tlHandleLeftPct.value + '%',
}))

const yTicks = computed(() => {
  const max = maxTotal.value
  const step = Math.max(1, Math.ceil(max / 4))
  return [max, max - step, max - step * 2, max - step * 3, 0].map((v) => Math.max(0, Math.min(max, v)))
})

const tlEvents = computed(() => {
  const out: TimelineEvent[] = []
  for (let i = tlSelStart.value; i <= Math.min(tlSelEnd.value, buckets.value.length - 1); i++) {
    out.push(...(buckets.value[i]?.items || []))
  }
  return out
})

const filteredTlEvents = computed(() =>
  tlEvents.value.filter((it) => bucketType.value === 'all' || it.type === bucketType.value)
)

function setGranularity(g: 'year' | 'month' | 'week' | 'day') {
  granularity.value = g
  emit('granularity-change', g)
}

function pctToIdx(pct: number): number {
  const total = buckets.value.length
  if (!total) return 0
  return Math.max(0, Math.min(total - 1, Math.floor(pct * total)))
}

function getTrackPct(clientX: number): number {
  const track = sliderTrackRef.value
  if (!track) return 0
  const rect = track.getBoundingClientRect()
  return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
}

function getTrackRect() {
  return sliderTrackRef.value?.getBoundingClientRect() ?? null
}

function syncRangeChange() {
  emit('range-change', tlSelStart.value, tlSelEnd.value)
}

function onHandleDrag(side: 'left' | 'right', e: MouseEvent) {
  draggingHandle = side
  e.preventDefault()
}

function onHandleTouchDrag(side: 'left' | 'right', e: TouchEvent) {
  draggingHandle = side
  e.preventDefault()
}

function onSelectionDragStart(e: MouseEvent) {
  const rect = getTrackRect()
  if (!rect || !buckets.value.length) return
  draggingHandle = 'range'
  dragRangeWidth = tlSelEnd.value - tlSelStart.value
  dragRangeOffset = (e.clientX - rect.left) / rect.width - tlSelStart.value / buckets.value.length
  e.preventDefault()
}

function onSelectionTouchStart(e: TouchEvent) {
  const rect = getTrackRect()
  if (!rect || !buckets.value.length) return
  draggingHandle = 'range'
  dragRangeWidth = tlSelEnd.value - tlSelStart.value
  dragRangeOffset = (e.touches[0].clientX - rect.left) / rect.width - tlSelStart.value / buckets.value.length
  e.preventDefault()
}

function onSliderMouseDown(e: MouseEvent) {
  if (!buckets.value.length) return
  const pct = getTrackPct(e.clientX)
  const idx = pctToIdx(pct)
  const distToLeft = Math.abs(idx - tlSelStart.value)
  const distToRight = Math.abs(idx - tlSelEnd.value)

  if (idx >= tlSelStart.value && idx <= tlSelEnd.value) {
    draggingHandle = 'range'
    dragRangeWidth = tlSelEnd.value - tlSelStart.value
    dragRangeOffset = pct - tlSelStart.value / buckets.value.length
  } else if (distToLeft <= distToRight) {
    tlSelStart.value = Math.min(idx, tlSelEnd.value)
    draggingHandle = 'left'
  } else {
    tlSelEnd.value = Math.max(idx, tlSelStart.value)
    draggingHandle = 'right'
  }

  syncRangeChange()
}

function onSliderTouchStart(e: TouchEvent) {
  if (!buckets.value.length) return
  const pct = getTrackPct(e.touches[0].clientX)
  const idx = pctToIdx(pct)
  const distToLeft = Math.abs(idx - tlSelStart.value)
  const distToRight = Math.abs(idx - tlSelEnd.value)

  if (idx >= tlSelStart.value && idx <= tlSelEnd.value) {
    draggingHandle = 'range'
    dragRangeWidth = tlSelEnd.value - tlSelStart.value
    dragRangeOffset = pct - tlSelStart.value / buckets.value.length
  } else if (distToLeft <= distToRight) {
    tlSelStart.value = Math.min(idx, tlSelEnd.value)
    draggingHandle = 'left'
  } else {
    tlSelEnd.value = Math.max(idx, tlSelStart.value)
    draggingHandle = 'right'
  }

  syncRangeChange()
}

function updateRangeByPct(pct: number) {
  const idx = pctToIdx(pct)

  if (draggingHandle === 'left') {
    tlSelStart.value = Math.min(idx, tlSelEnd.value)
  } else if (draggingHandle === 'right') {
    tlSelEnd.value = Math.max(idx, tlSelStart.value)
  } else if (draggingHandle === 'range') {
    const total = buckets.value.length
    const startIdx = pctToIdx(pct - dragRangeOffset)
    const maxStart = Math.max(0, total - dragRangeWidth - 1)
    const clampedStart = Math.max(0, Math.min(startIdx, maxStart))
    tlSelStart.value = clampedStart
    tlSelEnd.value = clampedStart + dragRangeWidth
  }

  syncRangeChange()
}

function onGlobalMouseMove(e: MouseEvent) {
  if (!draggingHandle || !buckets.value.length) return
  updateRangeByPct(getTrackPct(e.clientX))
}

function onGlobalTouchMove(e: TouchEvent) {
  if (!draggingHandle || !buckets.value.length) return
  updateRangeByPct(getTrackPct(e.touches[0].clientX))
  e.preventDefault()
}

function onGlobalMouseUp() {
  draggingHandle = null
}

function quickSelectBucket(i: number) {
  tlSelStart.value = i
  tlSelEnd.value = i
  syncRangeChange()
}

function totalBarHeight(total: number) {
  if (!maxTotal.value) return 0
  return Math.max(20, Math.round((total / maxTotal.value) * props.maxBarHeight))
}

function subBarHeight(value: number) {
  if (!maxTotal.value) return 0
  return Math.max(0, Math.round((value / maxTotal.value) * props.maxBarHeight))
}

function typeLabel(t: string): string {
  return { doc: '文档', log: '日志', image: '图片/视频' }[t] || t
}

function hlKw(text: string): string {
  if (!props.keyword) return text
  const esc = props.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(esc, 'gi'), (m) => `<mark class="hl">${m}</mark>`)
}

function handleEventClick(event: TimelineEvent) {
  emit('event-click', event)
}

onMounted(() => {
  if (props.buckets) {
    buckets.value = props.buckets
    tlSelEnd.value = Math.max(0, buckets.value.length - 1)
  }

  window.addEventListener('mousemove', onGlobalMouseMove)
  window.addEventListener('mouseup', onGlobalMouseUp)
  window.addEventListener('touchmove', onGlobalTouchMove, { passive: false })
  window.addEventListener('touchend', onGlobalMouseUp)
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onGlobalMouseMove)
  window.removeEventListener('mouseup', onGlobalMouseUp)
  window.removeEventListener('touchmove', onGlobalTouchMove)
  window.removeEventListener('touchend', onGlobalMouseUp)
})

watch(
  () => props.buckets,
  (newBuckets) => {
    if (newBuckets) {
      buckets.value = newBuckets
      tlSelStart.value = 0
      tlSelEnd.value = Math.max(0, newBuckets.length - 1)
    }
  },
  { deep: true }
)
</script>

<style lang="scss" scoped>

.timeline-viewer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  background: $bg-base;
}

.timeline-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: $bg-card-l1;
  border: 1px solid rgba(32, 64, 130, 0.2);
  border-radius: $radius-md;
  flex-wrap: wrap;
  gap: 12px;
}

.tl-granularity {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tl-label {
  font-size: $font-size-sm;
  font-weight: $font-weight-title;
  color: $text-primary;
  white-space: nowrap;
}

.gran-buttons {
  display: flex;
  gap: 4px;
}

.gran-btn {
  padding: 4px 12px;
  border: 1px solid rgba(32, 64, 130, 0.3);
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

.tl-info {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: $font-size-sm;
}

.tl-range {
  color: $primary-color;
  font-weight: 500;
}

.tl-count {
  color: $text-tertiary;
}

.timeline-chart-wrapper {
  display: flex;
  gap: 12px;
  background: $bg-card-l1;
  border: 1px solid rgba(32, 64, 130, 0.2);
  border-radius: $radius-md;
  padding: 12px;
  flex: 1;
  min-height: 240px;
}

.tl-y-axis {
  width: 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: right;
  padding: 0 8px 12px 0;
  border-right: 1px solid rgba(32, 64, 130, 0.15);
}

.y-tick {
  font-size: 11px;
  color: $text-tertiary;
  line-height: 1;
}

.timeline-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.timeline-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: 4px;
  flex: 1;
  min-height: 140px;
  padding-top: 8px;
}

.bar-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: transform $transition-fast;

  &:hover {
    transform: scale(1.05);
  }

  &.selected {
    .bar-label {
      color: $primary-color;
      font-weight: 600;
    }

    .total-bar {
      box-shadow: 0 0 8px rgba(57, 144, 241, 0.5);
    }
  }
}

.bar-wrapper {
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: center;
  gap: 6px;
  flex: 1;
  min-height: 0;
}

.bar {
  border-radius: 2px 2px 0 0;
  transition: all $transition-fast;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: #fff;
  font-weight: 600;
  overflow: hidden;
  position: relative;

  &.total-bar {
    width: 18px;
    min-height: 20px;
    background: linear-gradient(180deg, rgba(57, 144, 241, 0.8), rgba(57, 144, 241, 0.6));
    border: 1px solid rgba(57, 144, 241, 0.9);
    flex-shrink: 0;
  }
}

.bars-stacked {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-start;
  width: 18px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 2px 2px 0 0;
}

.doc-bar {
  background: linear-gradient(180deg, rgba(76, 175, 80, 0.8), rgba(76, 175, 80, 0.6));
  border: 1px solid rgba(76, 175, 80, 0.9);
}

.log-bar {
  background: linear-gradient(180deg, rgba(255, 193, 7, 0.8), rgba(255, 193, 7, 0.6));
  border: 1px solid rgba(255, 193, 7, 0.9);
}

.img-bar {
  background: linear-gradient(180deg, rgba(244, 67, 54, 0.8), rgba(244, 67, 54, 0.6));
  border: 1px solid rgba(244, 67, 54, 0.9);
}

.bar-count {
  pointer-events: none;
  position: relative;
  z-index: 1;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  padding: 0 2px;
}

.bar-label {
  font-size: 11px;
  color: $text-secondary;
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color $transition-fast;
}

.slider-track {
  height: 36px;
  background: rgba(32, 64, 130, 0.15);
  border: 1px solid rgba(32, 64, 130, 0.3);
  border-radius: $radius-sm;
  position: relative;
  cursor: pointer;
  user-select: none;
  touch-action: none;
  margin-top: 4px;
}

.selection {
  position: absolute;
  top: 0;
  height: 100%;
  background: rgba(57, 144, 241, 0.2);
  border: 2px solid $primary-color;
  border-radius: $radius-sm;
  z-index: 5;
  cursor: grab;
}

.slider-handle {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 28px;
  background: $primary-color;
  border-radius: 3px;
  cursor: grab;
  z-index: 20;
  transition: box-shadow $transition-fast, transform $transition-fast;
  touch-action: none;
  user-select: none;

  &:hover {
    box-shadow: 0 2px 8px rgba(57, 144, 241, 0.6);
  }

  &:active {
    cursor: grabbing;
    box-shadow: 0 2px 12px rgba(57, 144, 241, 0.8);
  }

  .handle-tooltip {
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: $primary-color;
    color: #fff;
    padding: 4px 8px;
    border-radius: 2px;
    font-size: 11px;
    white-space: nowrap;
    margin-bottom: 4px;
    opacity: 0;
    pointer-events: none;
    transition: opacity $transition-fast;

    &::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      width: 0;
      height: 0;
      border-left: 4px solid transparent;
      border-right: 4px solid transparent;
      border-top: 4px solid $primary-color;
    }
  }

  &:hover .handle-tooltip {
    opacity: 1;
  }
}

.timeline-legend {
  display: flex;
  gap: 16px;
  padding: 8px 16px;
  background: $bg-card-l1;
  border-radius: $radius-md;
  border: 1px solid rgba(32, 64, 130, 0.2);
  justify-content: center;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: $font-size-sm;
  color: $text-secondary;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;

  &.doc-color {
    background: rgba(76, 175, 80, 0.8);
  }

  &.log-color {
    background: rgba(255, 193, 7, 0.8);
  }

  &.img-color {
    background: rgba(244, 67, 54, 0.8);
  }
}

.legend-label {
  font-size: $font-size-sm;
}

.timeline-events-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: $bg-card-l1;
  border: 1px solid rgba(32, 64, 130, 0.2);
  border-radius: $radius-md;
  padding: 12px 16px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.events-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  flex-shrink: 0;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.15);
}

.events-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: $font-size-md;
  font-weight: $font-weight-title;
  color: $text-primary;
}

.events-filter {
  display: flex;
  gap: 4px;
}

.event-filter-btn {
  padding: 4px 12px;
  border: 1px solid rgba(32, 64, 130, 0.3);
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

.events-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(32, 64, 130, 0.3);
    border-radius: 3px;
  }
}
</style>
