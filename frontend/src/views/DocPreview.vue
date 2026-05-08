<template>
  <div class="detail-preview-page" v-loading="loading">
    <div class="detail-topbar">
      <div class="detail-title-wrap">
        <span class="type-badge" :class="detail.type">{{ typeLabel(detail.type) }}</span>
        <div>
          <div class="detail-title">{{ detail.title || '内容详情' }}</div>
          <div class="detail-meta">
            <span>{{ detail.source }}</span>
            <span>{{ detail.author }}</span>
            <span>{{ detail.updatedAt }}</span>
            <span>{{ detail.fileType }}</span>
            <span v-if="detail.size">{{ detail.size }}</span>
          </div>
        </div>
      </div>
      <button class="back-btn" @click="router.back()">返回结果</button>
    </div>

    <div class="detail-tags" v-if="detail.tags?.length">
      <span v-for="tag in detail.tags" :key="tag" class="tag">{{ tag }}</span>
    </div>

    <div class="detail-layout" v-if="detail.type === 'doc'">
      <div class="toc-panel">
        <div class="panel-title">文档目录</div>
        <div
          v-for="(heading, idx) in detail.headings || []"
          :key="idx"
          class="toc-item"
        >
          {{ heading.text }}
        </div>
      </div>
      <div class="content-panel markdown-body" v-html="renderDoc(detail.content)"></div>
    </div>

    <div v-else-if="detail.type === 'log'" class="single-panel">
      <div class="panel-title">日志内容</div>
      <div class="log-meta">
        <span>级别：{{ detail.meta?.level }}</span>
        <span>模块：{{ detail.meta?.module }}</span>
        <span>IP：{{ detail.meta?.ip }}</span>
      </div>
      <pre class="log-block">{{ (detail.content || []).join('\n') }}</pre>
    </div>

    <div v-else-if="detail.type === 'image'" class="single-panel">
      <div class="panel-title">图片内容</div>
      <div class="image-wrap">
        <img class="preview-image" :src="detail.content?.imageUrl" :alt="detail.title" />
        <span
          v-for="item in detail.content?.annotations || []"
          :key="item.label"
          class="image-point"
          :style="{ left: item.x, top: item.y }"
        >
          {{ item.label }}
        </span>
      </div>
      <div class="desc-box">{{ detail.content?.description }}</div>
    </div>

    <div v-else-if="detail.type === 'video'" class="single-panel">
      <div class="panel-title">视频内容</div>
      <div class="video-card">
        <img class="video-poster" :src="detail.content?.poster" :alt="detail.title" />
        <div class="video-summary">
          <div>时长：{{ detail.meta?.duration }}</div>
          <div>讲解人：{{ detail.meta?.speaker }}</div>
          <p>{{ detail.content?.summary }}</p>
        </div>
      </div>
      <div class="timeline-list">
        <div v-for="node in detail.content?.timeline || []" :key="node.time" class="timeline-item">
          <span class="timeline-time">{{ node.time }}</span>
          <div>
            <div class="timeline-title">{{ node.title }}</div>
            <div class="timeline-desc">{{ node.desc }}</div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="detail.type === 'struct'" class="single-panel">
      <div class="panel-title">结构化数据</div>
      <div class="struct-meta">
        <span>表名：{{ detail.meta?.tableName }}</span>
        <span>总行数：{{ detail.meta?.rows }}</span>
        <span>字段数：{{ detail.meta?.columns }}</span>
      </div>
      <el-table :data="detail.content?.rows || []" stripe>
        <el-table-column
          v-for="col in detail.content?.columns || []"
          :key="col.prop"
          :prop="col.prop"
          :label="col.label"
          min-width="140"
        />
      </el-table>
    </div>

    <el-empty v-else description="未找到内容详情" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { docApi } from '@/api'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const detail = ref<any>({})
const searchKw = computed(() => (route.query.kw as string) || '')

function typeLabel(type: string) {
  return {
    doc: '文档',
    log: '日志',
    image: '图片',
    video: '视频',
    struct: '结构化',
  }[type] || type
}

function escapeHtml(text = '') {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function highlight(text = '') {
  const kw = searchKw.value.trim()
  if (!kw) return text
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(escaped, 'gi'), (m) => `<mark>${m}</mark>`)
}

function renderDoc(content = '') {
  return highlight(
    escapeHtml(content)
      .replace(/^# (.*)$/gm, '<h1>$1</h1>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^- (.*)$/gm, '<li>$1</li>')
      .replace(/^(\d+)\. (.*)$/gm, '<li>$2</li>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>')
      .replace(/<p><h/g, '<h')
      .replace(/<\/h1><\/p>/g, '</h1>')
      .replace(/<\/h2><\/p>/g, '</h2>')
      .replace(/<p><li>/g, '<ul><li>')
      .replace(/<\/li><\/p>/g, '</li></ul>')
      .replace(/<\/li><p><li>/g, '</li><li>')
  )
}

async function loadDetail() {
  const id = route.query.id as string
  if (!id) return
  loading.value = true
  try {
    const res = await docApi.content(id)
    detail.value = res.data || {}
  } catch {
    ElMessage.error('加载详情失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadDetail)
</script>

<style scoped lang="scss">
.detail-preview-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow: auto;
}

.detail-topbar, .single-panel, .toc-panel, .content-panel {
  background: $bg-card-l1;
  border: 1px solid rgba(32,64,130,0.3);
  border-radius: $radius-md;
}

.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
}

.detail-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.type-badge {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  &.doc { background: rgba(57,144,241,0.15); color: #3990f1; }
  &.log { background: rgba(43,255,188,0.1); color: #2bffbc; }
  &.image { background: rgba(217,149,49,0.15); color: #d99531; }
  &.video { background: rgba(160,90,220,0.15); color: #a05adc; }
  &.struct { background: rgba(0,255,180,0.08); color: #00ffb4; }
}

.detail-title { font-size: 20px; color: $text-primary; font-weight: 600; }
.detail-meta, .struct-meta, .log-meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: $text-tertiary; margin-top: 6px; }
.detail-tags { display: flex; gap: 8px; flex-wrap: wrap; }
.tag { background: rgba(57,144,241,0.15); color: $primary-color; border-radius: 999px; padding: 4px 10px; font-size: 12px; }
.back-btn { padding: 6px 12px; border: 1px solid $btn-border; background: $btn-fill; color: $text-secondary; border-radius: $radius-sm; cursor: pointer; }
.detail-layout { display: grid; grid-template-columns: 240px 1fr; gap: 12px; min-height: 0; }
.toc-panel, .content-panel, .single-panel { padding: 16px; }
.panel-title { font-size: 16px; color: $text-primary; font-weight: 600; margin-bottom: 12px; }
.toc-item { color: $text-secondary; padding: 8px 0; border-bottom: 1px solid rgba(32,64,130,0.18); }
.log-block { background: #08111f; color: #b8d7ff; padding: 16px; border-radius: 8px; overflow: auto; }
.image-wrap { position: relative; border-radius: 12px; overflow: hidden; }
.preview-image, .video-poster { width: 100%; display: block; border-radius: 12px; }
.image-point { position: absolute; transform: translate(-50%, -50%); background: rgba(57,144,241,0.9); color: #fff; font-size: 12px; padding: 4px 8px; border-radius: 999px; }
.desc-box, .video-summary { margin-top: 12px; color: $text-secondary; line-height: 1.8; }
.video-card { display: grid; grid-template-columns: minmax(320px, 1.2fr) 1fr; gap: 16px; }
.timeline-list { margin-top: 16px; display: flex; flex-direction: column; gap: 12px; }
.timeline-item { display: grid; grid-template-columns: 72px 1fr; gap: 12px; padding: 12px; background: rgba(11,22,41,0.7); border-radius: 10px; }
.timeline-time { color: $primary-color; font-weight: 600; }
.timeline-title { color: $text-primary; margin-bottom: 4px; }
.timeline-desc { color: $text-secondary; }
.markdown-body :deep(h1), .markdown-body :deep(h2) { color: $text-primary; }
.markdown-body :deep(p), .markdown-body :deep(li) { color: $text-secondary; line-height: 1.9; }
.markdown-body :deep(mark) { background: rgba(57,144,241,0.25); color: $primary-color; }
</style>
