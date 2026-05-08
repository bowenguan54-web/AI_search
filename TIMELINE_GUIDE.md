# 时间线浏览功能使用指南

## 功能概述

时间线浏览是一个强大的数据探索工具，专门为具有时间属性的数据（如任务文书、日志记录等）设计。用户可以通过直观的时间轴界面查看、过滤和分析不同时间段内的数据。

## 核心功能

### 1. **时间粒度切换**
支持四种时间粒度展示方式：
- **年（Year）**: 显示过去6年的数据
- **月（Month）**: 显示过去12个月的数据
- **周（Week）**: 显示过去16周的数据
- **日（Day）**: 显示过去30天的数据

用户可以通过顶部的粒度按钮快速切换，系统会自动刷新时间线数据。

### 2. **时间轴柱状图**
- **柱状图表示**: 每个时间段用一个柱子表示，柱子高度表示该时间段的数据量
- **颜色区分**: 使用不同颜色区分不同类型的数据
  - 绿色：文档
  - 黄色：日志
  - 红色：图片/视频
- **堆积显示**: 支持堆积柱状图，清晰展示数据类型的占比
- **交互功能**: 鼠标悬停显示数据量提示，点击可选中特定时间段

### 3. **时间范围选择**
- **滑块拖拽**: 在时间轴下方有一个范围选择滑块
- **左右把手**: 可以独立拖动左右把手调整开始和结束时间
- **实时反馈**: 选择范围时实时显示对应的时间标签
- **快速点击**: 点击柱状图可快速选中单个时间段

### 4. **Y轴刻度**
- 自动计算合适的刻度显示
- 显示最大值和中间值，便于估读

### 5. **图例展示**
清晰的图例说明各色柱子的含义，便于快速理解

### 6. **数据过滤**
- **类型过滤**: 通过顶部的标签按钮可以按数据类型过滤
  - 全部
  - 文档
  - 日志
  - 图片
- **关键词过滤**: 与搜索框配合，可以按关键词过滤记录

### 7. **事件列表**
在下方显示选中时间范围内的所有事件：
- 事件类型标签
- 事件标题（支持关键词高亮）
- 事件元数据（日期、来源）
- 点击可以查看详细信息或打开预览

## 组件结构

### TimelineViewer 组件

位置：`src/components/TimelineViewer.vue`

**Props:**
```typescript
interface Props {
  buckets?: Bucket[]           // 时间线数据桶
  keyword?: string             // 关键词（用于高亮）
  maxBarHeight?: number        // 柱子最大高度，默认120
}
```

**事件:**
```typescript
@granularity-change   // 时间粒度变化
@range-change         // 时间范围变化
@event-click          // 事件点击
```

### 时间线工具函数

位置：`src/utils/timeline.ts`

**主要函数:**

1. `generateMockTimelineBuckets(granularity, keyword)`
   - 生成模拟的时间线数据
   - 返回 TimelineBucket[] 数组

2. `generateMockEvents(timeLabel, keyword, count, date)`
   - 生成模拟的时间线事件
   - 返回 TimelineEvent[] 数组

3. `groupEventsByGranularity(events, granularity)`
   - 按粒度对事件进行分组
   - 返回 Map<string, TimelineEvent[]>

4. `calculateDateRange(granularity, bucketIndex)`
   - 计算日期范围
   - 返回 [Date, Date]

5. `getTimelineStats(buckets)`
   - 获取时间线统计信息
   - 返回统计数据对象

6. `filterTimelineEvents(events, type, keyword)`
   - 过滤时间线事件
   - 支持按类型和关键词过滤

7. `mergeAdjacentBuckets(buckets, mergeCount)`
   - 合并相邻的时间线桶
   - 用于合并时间粒度

8. `detectAnomalies(buckets)`
   - 检测时间线数据的异常值
   - 返回异常的桶索引数组

## 使用示例

### 在 Vue 组件中使用

```vue
<template>
  <timeline-viewer
    :buckets="timelineBuckets"
    :keyword="searchKeyword"
    @granularity-change="handleGranularityChange"
    @range-change="handleRangeChange"
    @event-click="handleEventClick"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import TimelineViewer from '@/components/TimelineViewer.vue'
import { generateMockTimelineBuckets } from '@/utils/timeline'

const searchKeyword = ref('任务')
const timelineBuckets = ref([])

// 初始化数据
const initTimeline = () => {
  timelineBuckets.value = generateMockTimelineBuckets('month', searchKeyword.value)
}

// 处理粒度变化
const handleGranularityChange = (granularity) => {
  console.log('粒度变化:', granularity)
  timelineBuckets.value = generateMockTimelineBuckets(granularity, searchKeyword.value)
}

// 处理范围变化
const handleRangeChange = (start, end) => {
  console.log(`选择范围: ${start} - ${end}`)
}

// 处理事件点击
const handleEventClick = (event) => {
  console.log('事件点击:', event)
  // 可以导航到详情页面
}

initTimeline()
</script>
```

### 数据格式

**TimelineBucket 接口:**
```typescript
interface TimelineBucket {
  label: string                    // 时间标签，如 "2024年1月"
  shortLabel: string               // 短标签，如 "1月"
  count: number                    // 总数据量
  doc: number                      // 文档数
  log: number                      // 日志数
  img: number                      // 图片数
  items: TimelineEvent[]          // 该时间段的事件列表
}
```

**TimelineEvent 接口:**
```typescript
interface TimelineEvent {
  id: string                       // 事件ID
  type: 'doc' | 'log' | 'image'   // 数据类型
  title: string                    // 事件标题
  date: string                     // 事件日期
  source: string                   // 数据来源
  size?: string                    // 文件大小（可选）
}
```

## 样式定制

TimelineViewer 使用 SCSS 变量进行样式定制，主要变量包括：

- `$primary-color`: 主颜色
- `$primary-accent`: 强调色
- `$bg-base`: 基础背景色
- `$bg-card-l1`: 卡片背景色
- `$text-primary`: 主文本色
- `$text-secondary`: 次要文本色
- `$text-tertiary`: 三级文本色

## 响应式设计

TimelineViewer 支持响应式设计：
- 在小屏幕上，Y轴会转为水平显示
- 柱状图会自动调整大小
- 图例会换行显示

## 性能优化

- **虚拟滚动**: 事件列表支持虚拟滚动（可选）
- **防抖处理**: 范围选择时进行防抖处理
- **数据缓存**: 建议在应用层面缓存已加载的时间线数据

## 集成到浏览检索模块

时间线功能已集成到 BrowseSearch.vue：

1. **模式切换**: 在页面顶部可以切换"目录浏览"和"时间线浏览"模式
2. **统一搜索**: 两种模式共享搜索关键词和数据类型过滤
3. **事件预览**: 点击时间线上的事件可以查看预览

## 最佳实践

1. **合理选择粒度**: 根据数据量选择合适的时间粒度
2. **渐进加载**: 大数据集应该使用异步加载
3. **用户反馈**: 提供加载状态提示
4. **缓存策略**: 实现智能缓存减少网络请求
5. **异常处理**: 始终处理数据加载失败的情况

## 故障排除

### 柱状图不显示
- 检查 `buckets` prop 是否正确传入
- 确保数据中 `count > 0`

### 事件列表为空
- 检查选择的时间范围是否包含数据
- 验证 `items` 数组是否有数据

### 样式显示异常
- 确保全局样式变量已正确导入
- 检查 SCSS 变量定义

## 相关文件

- 组件: `src/components/TimelineViewer.vue`
- 工具函数: `src/utils/timeline.ts`
- 浏览模块: `src/views/BrowseSearch.vue`
- 样式变量: `src/styles/variables.scss`

## 版本信息

- Vue: 3.5.0+
- Element Plus: 2.8.0+
- 创建日期: 2026年4月27日
