<template>
  <div class="templates-page">
    <!-- 顶部操作栏 -->
    <div class="tp-topbar">
      <div class="tp-title"><el-icon><DocumentCopy /></el-icon> 检索模板管理</div>
      <div class="tp-actions">
        <input v-model="searchKw" class="tpl-search" placeholder="搜索模板..." />
        <select v-model="filterCategory" class="tpl-select">
          <option value="">全部分类</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <button class="create-btn" @click="openCreate"><el-icon><Plus /></el-icon> 新建模板</button>
      </div>
    </div>

    <!-- 统计 -->
    <div class="tp-stats">
      <span>共 <b>{{ filteredTemplates.length }}</b> 个模板</span>
      <span v-for="cat in categoryStats" :key="cat.name" class="cat-stat">
        {{ cat.name }}: {{ cat.count }}
      </span>
    </div>

    <!-- 模板卡片网格 -->
    <el-scrollbar class="tp-body">
      <div class="tpl-grid">
        <div v-for="tpl in filteredTemplates" :key="tpl.id" class="tpl-card" @click="applyTemplate(tpl)">
          <div class="tc-header">
            <span class="tc-cat" :style="{ background: catColor(tpl.category) + '22', color: catColor(tpl.category) }">
              {{ tpl.category }}
            </span>
            <div class="tc-actions" @click.stop>
              <button class="tc-btn" title="编辑" @click="openEdit(tpl)"><el-icon><Edit /></el-icon></button>
              <button class="tc-btn" title="复制" @click="duplicateTemplate(tpl)"><el-icon><CopyDocument /></el-icon></button>
              <button class="tc-btn danger" title="删除" @click="deleteTemplate(tpl.id)"><el-icon><Delete /></el-icon></button>
            </div>
          </div>
          <div class="tc-icon">
            <el-icon size="24" :color="catColor(tpl.category)"><component :is="tpl.icon" /></el-icon>
          </div>
          <div class="tc-name">{{ tpl.name }}</div>
          <div class="tc-desc">{{ tpl.description }}</div>
          <div class="tc-footer">
            <span class="tc-use-count"><el-icon><TrendCharts /></el-icon> 使用 {{ tpl.useCount }} 次</span>
            <span class="tc-date">{{ tpl.updatedAt }}</span>
          </div>
          <div class="tc-overlay">
            <el-icon size="20"><Promotion /></el-icon>
            <span>应用此模板</span>
          </div>
        </div>

        <!-- 新建模板卡片 -->
        <div class="tpl-card create-card" @click="openCreate">
          <el-icon size="32" color="rgba(57,144,241,0.4)"><Plus /></el-icon>
          <span>新建模板</span>
        </div>
      </div>

      <div v-if="!filteredTemplates.length" class="empty-state">
        <el-icon size="40" color="rgba(64,107,159,0.4)"><DocumentCopy /></el-icon>
        <p>暂无匹配模板</p>
      </div>
    </el-scrollbar>

    <!-- 新建/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editTarget ? '编辑模板' : '新建检索模板'" width="520px" class="dark-dialog">
      <div class="tpl-form">
        <div class="tf-row">
          <label>模板名称</label>
          <input v-model="form.name" class="tpl-input" placeholder="输入模板名称" />
        </div>
        <div class="tf-row">
          <label>分类</label>
          <div class="tf-input-row">
            <select v-model="form.category" class="tpl-select">
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
            </select>
            <input v-model="newCategory" class="tpl-input" placeholder="或输入新分类" style="flex:1" />
          </div>
        </div>
        <div class="tf-row">
          <label>描述</label>
          <input v-model="form.description" class="tpl-input" placeholder="简短描述用途" />
        </div>
        <div class="tf-row">
          <label>关键词</label>
          <input v-model="form.keywords" class="tpl-input" placeholder="多个关键词用空格分隔" />
        </div>
        <div class="tf-row">
          <label>检索条件</label>
          <textarea v-model="form.query" class="tpl-textarea" rows="4" placeholder="JSON 格式的检索条件，例：&#10;{&quot;type&quot;:&quot;doc&quot;,&quot;depth&quot;:&quot;deep&quot;}"></textarea>
        </div>
        <div class="tf-row">
          <label>匹配模式</label>
          <select v-model="form.matchMode" class="tpl-select" style="width:auto">
            <option value="fuzzy">模糊</option>
            <option value="exact">精确</option>
            <option value="bool">布尔</option>
          </select>
        </div>
      </div>
      <template #footer>
        <button class="dlg-cancel" @click="dialogVisible = false">取消</button>
        <button class="dlg-confirm" @click="saveTemplate">保存模板</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { templateApi } from '@/api'

const router = useRouter()
const searchKw = ref('')
const filterCategory = ref('')
const dialogVisible = ref(false)
const editTarget = ref<any>(null)
const newCategory = ref('')

const form = ref({ name: '', category: '', description: '', keywords: '', query: '', matchMode: 'fuzzy' })

const templates = ref<any[]>([])
const categories = ['文档检索', '日志分析', '安全审计', '运维巡检', '知识查询', '综合报告']

const catColors: Record<string, string> = {
  '文档检索': '#3990f1', '日志分析': '#2bffbc', '安全审计': '#f24b55',
  '运维巡检': '#d99531', '知识查询': '#a05adc', '综合报告': '#40acf8',
}

function catColor(cat: string) { return catColors[cat] || '#3990f1' }

function normalizeTemplate(t: any) {
  return {
    id: t.id,
    name: t.name || '',
    category: t.category || categories[0],
    description: t.description || t.desc || '',
    keywords: t.keywords || '',
    query: typeof t.query === 'string' ? safeParseQuery(t.query) : (t.query || {}),
    matchMode: t.matchMode || 'fuzzy',
    icon: t.icon || 'Document',
    useCount: Number(t.useCount || 0),
    updatedAt: t.updatedAt || '今天',
    status: t.status || 'active',
  }
}

function safeParseQuery(query: string) {
  try {
    return JSON.parse(query)
  } catch {
    return {}
  }
}

const filteredTemplates = computed(() =>
  templates.value.filter(t =>
    (!searchKw.value || t.name.includes(searchKw.value) || t.description.includes(searchKw.value)) &&
    (!filterCategory.value || t.category === filterCategory.value)
  )
)

const categoryStats = computed(() => {
  const cnt: Record<string, number> = {}
  templates.value.forEach(t => { cnt[t.category] = (cnt[t.category] || 0) + 1 })
  return categories.filter(c => cnt[c]).map(c => ({ name: c, count: cnt[c] }))
})

function openCreate() {
  editTarget.value = null
  form.value = { name: '', category: categories[0], description: '', keywords: '', query: '', matchMode: 'fuzzy' }
  newCategory.value = ''
  dialogVisible.value = true
}

function openEdit(tpl: any) {
  editTarget.value = tpl
  form.value = {
    name: tpl.name,
    category: tpl.category,
    description: tpl.description,
    keywords: tpl.keywords,
    query: JSON.stringify(tpl.query || {}, null, 2),
    matchMode: tpl.matchMode || 'fuzzy'
  }
  dialogVisible.value = true
}

async function saveTemplate() {
  if (!form.value.name.trim()) { ElMessage.warning('请输入模板名称'); return }
  const cat = newCategory.value || form.value.category
  const data = {
    ...form.value,
    category: cat,
    query: safeParseQuery(form.value.query || '{}')
  }
  try {
    if (editTarget.value) {
      const res = await templateApi.update(editTarget.value.id, data)
      const idx = templates.value.findIndex(t => t.id === editTarget.value.id)
      if (idx >= 0) templates.value[idx] = normalizeTemplate(res.data || { ...templates.value[idx], ...data, updatedAt: '今天' })
      ElMessage.success('模板已更新')
    } else {
      const res = await templateApi.create(data)
      templates.value.unshift(normalizeTemplate(res.data || { ...data, id: Date.now().toString(), updatedAt: '今天' }))
      ElMessage.success('模板已创建')
    }
    if (cat && !categories.includes(cat)) categories.push(cat)
    dialogVisible.value = false
  } catch {
    ElMessage.error('保存失败，请重试')
  }
}

async function deleteTemplate(id: string) {
  try {
    await ElMessageBox.confirm('确认删除此模板？', '删除确认', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    await templateApi.delete(id)
    templates.value = templates.value.filter(t => t.id !== id)
    ElMessage.success('已删除')
  } catch {}
}

async function duplicateTemplate(tpl: any) {
  const payload = {
    name: tpl.name + ' (副本)',
    category: tpl.category,
    description: tpl.description,
    keywords: tpl.keywords,
    query: tpl.query,
    matchMode: tpl.matchMode,
    icon: tpl.icon,
    status: tpl.status || 'active'
  }
  try {
    const res = await templateApi.create(payload)
    templates.value.unshift(normalizeTemplate(res.data || payload))
    ElMessage.success('模板已复制')
  } catch {
    ElMessage.error('复制失败，请重试')
  }
}

async function applyTemplate(tpl: any) {
  try {
    const nextCount = Number(tpl.useCount || 0) + 1
    await templateApi.update(tpl.id, { useCount: nextCount })
    tpl.useCount = nextCount
  } catch {}
  router.push({ path: '/search', query: { template: tpl.id } })
}

async function loadTemplates() {
  try {
    const res = await templateApi.list()
    const items = res.data?.list || res.data?.items || []
    templates.value = items.map(normalizeTemplate)
  } catch {
    templates.value = mockTemplates().map(normalizeTemplate)
  }
}

function mockTemplates() {
  return [
    { id: '1', name: '操作规程查询', category: '文档检索', description: '快速定位操作规程相关文档', icon: 'Document', keywords: '操作规程 安全', query: { type: 'doc', depth: 'deep' }, matchMode: 'fuzzy', useCount: 42, updatedAt: '2024-06-10' },
    { id: '2', name: '错误日志分析', category: '日志分析', description: '检索系统错误日志，用于故障排查', icon: 'Tickets', keywords: 'ERROR WARN', query: { type: 'log', level: 'ERROR' }, matchMode: 'bool', useCount: 38, updatedAt: '2024-06-08' },
    { id: '3', name: '安全审计报告', category: '安全审计', description: '用户操作行为安全审计', icon: 'Shield', keywords: '用户 登录 权限', query: { type: 'log', logType: 'access' }, matchMode: 'exact', useCount: 15, updatedAt: '2024-06-05' },
    { id: '4', name: '设备巡检记录', category: '运维巡检', description: '设备定期巡检记录检索', icon: 'Tools', keywords: '巡检 设备 维护', query: { type: 'doc', source: '运维' }, matchMode: 'fuzzy', useCount: 27, updatedAt: '2024-06-03' },
    { id: '5', name: '知识图谱查询', category: '知识查询', description: '基于知识图谱的语义检索', icon: 'Connection', keywords: '知识 语义 关联', query: { semantic: true }, matchMode: 'fuzzy', useCount: 19, updatedAt: '2024-05-28' },
    { id: '6', name: '月度综合报告', category: '综合报告', description: '生成月度检索统计综合报告', icon: 'DataAnalysis', keywords: '月度 统计 报告', query: { type: 'all', export: true }, matchMode: 'fuzzy', useCount: 8, updatedAt: '2024-05-20' },
  ]
}

onMounted(loadTemplates)
</script>

<style lang="scss" scoped>
.templates-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: $bg-base;
  overflow: hidden;
}

.tp-topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: $bg-card-l1;
  border-bottom: 1px solid rgba(32,64,130,0.3);
  flex-shrink: 0;
}

.tp-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: $font-size-lg;
  font-weight: $font-weight-title;
  color: $text-primary;
  white-space: nowrap;
}

.tp-actions { display: flex; align-items: center; gap: 8px; flex: 1; justify-content: flex-end; }

.tpl-search {
  height: 30px;
  width: 180px;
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

.tpl-select {
  height: 30px;
  border: 1px solid $input-border;
  background: $input-bg;
  color: $text-primary;
  border-radius: $radius-sm;
  padding: 0 8px;
  font-size: $font-size-sm;
  outline: none;
  cursor: pointer;
  font-family: $font-family;
  &:focus { border-color: $primary-color; }
  option { background: $bg-card-l1; }
}

.create-btn {
  display: flex; align-items: center; gap: 4px;
  padding: 5px 12px;
  border: 1px solid $primary-color;
  background: rgba(57,144,241,0.15);
  color: $primary-color;
  border-radius: $radius-sm;
  cursor: pointer;
  font-size: $font-size-sm;
  font-family: $font-family;
  transition: all $transition-fast;
  &:hover { background: rgba(57,144,241,0.25); }
}

.tp-stats {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 16px;
  background: rgba(14,29,56,0.2);
  border-bottom: 1px solid rgba(32,64,130,0.2);
  font-size: $font-size-sm;
  color: $text-secondary;
  flex-shrink: 0;
  b { color: $primary-color; }
}

.cat-stat { font-size: 12px; color: $text-tertiary; }

.tp-body { flex: 1; }

.tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
  padding: 16px;
}

.tpl-card {
  background: $bg-card-l2;
  border: 1px solid $bg-card-l2-border;
  border-radius: $radius-md;
  padding: 14px;
  cursor: pointer;
  transition: all $transition-fast;
  position: relative;
  overflow: hidden;
  &:hover {
    border-color: rgba(57,144,241,0.4);
    box-shadow: 0 2px 16px rgba(57,144,241,0.12);
    .tc-overlay { opacity: 1; }
  }
}

.tc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.tc-cat {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: $radius-round;
}

.tc-actions { display: flex; gap: 4px; }

.tc-btn {
  width: 22px; height: 22px;
  border: 1px solid $btn-border;
  background: $btn-fill;
  color: $text-tertiary;
  border-radius: $radius-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all $transition-fast;
  &:hover { color: $text-primary; border-color: $primary-color; }
  &.danger:hover { color: $color-critical; border-color: $color-critical; }
}

.tc-icon { margin-bottom: 8px; }

.tc-name {
  font-size: $font-size-base;
  font-weight: $font-weight-title;
  color: $text-primary;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tc-desc { font-size: $font-size-sm; color: $text-secondary; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 10px; }

.tc-footer {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: $text-tertiary;
}

.tc-use-count { display: flex; align-items: center; gap: 3px; }

.tc-overlay {
  position: absolute;
  inset: 0;
  background: rgba(57,144,241,0.12);
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: $primary-color;
  font-size: $font-size-sm;
  font-weight: 600;
  opacity: 0;
  transition: opacity $transition-fast;
  backdrop-filter: blur(1px);
}

.create-card {
  min-height: 140px;
  background: rgba(57,144,241,0.04);
  border: 1.5px dashed rgba(57,144,241,0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: $text-tertiary;
  font-size: $font-size-sm;
  transition: all $transition-fast;
  &:hover { border-color: $primary-color; color: $primary-color; background: rgba(57,144,241,0.08); }
}

.empty-state { padding: 60px; text-align: center; color: $text-tertiary; display: flex; flex-direction: column; align-items: center; gap: 10px; font-size: $font-size-sm; }

.tpl-form { display: flex; flex-direction: column; gap: 12px; padding: 0 0 8px; }

.tf-row { display: flex; flex-direction: column; gap: 5px; label { font-size: $font-size-sm; color: $table-header-text; } }
.tf-input-row { display: flex; gap: 8px; }

.tpl-input {
  height: 32px;
  border: 1px solid $input-border;
  background: $input-bg;
  color: $text-primary;
  border-radius: $radius-sm;
  padding: 0 10px;
  font-size: $font-size-sm;
  outline: none;
  font-family: $font-family;
  width: 100%;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.tpl-textarea {
  border: 1px solid $input-border;
  background: $input-bg;
  color: $text-primary;
  border-radius: $radius-sm;
  padding: 8px 10px;
  font-size: 12px;
  outline: none;
  resize: vertical;
  font-family: monospace;
  width: 100%;
  line-height: 1.5;
  &::placeholder { color: $input-text-placeholder; }
  &:focus { border-color: $primary-color; }
}

.dlg-cancel, .dlg-confirm { padding: 7px 18px; border-radius: $radius-sm; border: none; cursor: pointer; font-size: $font-size-sm; font-family: $font-family; }
.dlg-cancel { background: $btn-fill; border: 1px solid $btn-border; color: $text-secondary; margin-right: 8px; &:hover { color: $text-primary; } }
.dlg-confirm { background: $primary-color; color: #fff; &:hover { background: #5ba7f5; } }
</style>
