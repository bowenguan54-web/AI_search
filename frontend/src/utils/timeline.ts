/**
 * 时间线工具函数
 * 用于生成和处理时间线数据
 */

export type TimelineGranularity = 'year' | 'month' | 'week' | 'day'
export type DataType = 'doc' | 'log' | 'image'

/**
 * 时间线桶数据接口
 */
export interface TimelineBucket {
  label: string
  shortLabel: string
  count: number
  doc: number
  log: number
  img: number
  items: TimelineEvent[]
}

/**
 * 时间线事件接口
 */
export interface TimelineEvent {
  id: string
  type: DataType
  title: string
  date: string
  source: string
  size?: string
}

/**
 * 根据粒度生成时间标签
 */
function generateDateLabels(
  granularity: TimelineGranularity
): Array<{ label: string; short: string; date: string }> {
  const now = new Date()
  const labels: Array<{ label: string; short: string; date: string }> = []

  if (granularity === 'year') {
    for (let i = 5; i >= 0; i--) {
      const year = now.getFullYear() - i
      labels.push({
        label: `${year}年`,
        short: `${year}`,
        date: `${year}-01-01`,
      })
    }
  } else if (granularity === 'month') {
    const year = now.getFullYear()
    for (let i = 11; i >= 0; i--) {
      const month = i + 1
      labels.push({
        label: `${year}年${month}月`,
        short: `${month}月`,
        date: `${year}-${String(month).padStart(2, '0')}-01`,
      })
    }
  } else if (granularity === 'week') {
    // 生成过去16周的数据
    const today = new Date(now)
    for (let i = 15; i >= 0; i--) {
      const weekStart = new Date(today)
      weekStart.setDate(today.getDate() - today.getDay() - i * 7)
      const weekNum = Math.floor((today.getTime() - weekStart.getTime()) / (7 * 24 * 60 * 60 * 1000))
      labels.push({
        label: `第${weekNum}周`,
        short: `W${weekNum}`,
        date: weekStart.toISOString().split('T')[0],
      })
    }
  } else if (granularity === 'day') {
    // 生成过去30天的数据
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(now.getDate() - i)
      const month = date.getMonth() + 1
      const day = date.getDate()
      labels.push({
        label: `${month}月${day}日`,
        short: `${day}`,
        date: date.toISOString().split('T')[0],
      })
    }
  }

  return labels
}

/**
 * 生成模拟的时间线数据
 */
export function generateMockTimelineBuckets(
  granularity: TimelineGranularity = 'month',
  keyword: string = ''
): TimelineBucket[] {
  const labels = generateDateLabels(granularity)

  return labels.map(({ label, short }) => {
    const total = Math.floor(Math.random() * 80 + 10)
    const doc = Math.floor(total * 0.5)
    const log = Math.floor(total * 0.3)
    const img = total - doc - log

    return {
      label,
      shortLabel: short,
      count: total,
      doc,
      log,
      img,
      items: generateMockEvents(label, keyword, Math.min(total, 6)),
    }
  })
}

/**
 * 生成模拟的时间线事件
 */
export function generateMockEvents(
  timeLabel: string,
  keyword: string = '',
  count: number = 5
): TimelineEvent[] {
  const sources = ['内部文档库', '日志系统', '知识库']
  const types: DataType[] = ['doc', 'log', 'image']

  return Array.from({ length: count }, (_, i) => ({
    id: `${timeLabel}_${i}`,
    type: types[i % 3],
    title: `${timeLabel} ${keyword || '相关'}记录 #${i + 1}`,
    date: timeLabel,
    source: sources[i % 3],
    size: types[i % 3] === 'doc' ? `${Math.floor(Math.random() * 500 + 50)}KB` : undefined,
  }))
}

/**
 * 按粒度对事件进行分组
 */
export function groupEventsByGranularity(
  events: TimelineEvent[],
  granularity: TimelineGranularity
): Map<string, TimelineEvent[]> {
  const groups = new Map<string, TimelineEvent[]>()

  for (const event of events) {
    let key = event.date

    // 根据粒度提取关键字
    if (granularity === 'year') {
      key = key.split('-')[0] // 年
    } else if (granularity === 'month') {
      key = key.substring(0, 7) // 年-月
    } else if (granularity === 'week') {
      const date = new Date(key)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      key = weekStart.toISOString().split('T')[0]
    }
    // day: 保持原样

    if (!groups.has(key)) {
      groups.set(key, [])
    }
    groups.get(key)!.push(event)
  }

  return groups
}

/**
 * 计算日期范围
 */
export function calculateDateRange(
  granularity: TimelineGranularity,
  bucketIndex: number
): [Date, Date] {
  const now = new Date()
  const startDate = new Date()
  const endDate = new Date()

  if (granularity === 'year') {
    startDate.setFullYear(now.getFullYear() - (5 - bucketIndex))
    startDate.setMonth(0, 1)
    endDate.setFullYear(now.getFullYear() - (5 - bucketIndex))
    endDate.setMonth(11, 31)
  } else if (granularity === 'month') {
    startDate.setMonth(bucketIndex, 1)
    endDate.setMonth(bucketIndex + 1, 0)
  } else if (granularity === 'week') {
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - now.getDay() - bucketIndex * 7)
    startDate.setTime(weekStart.getTime())
    endDate.setTime(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000)
  } else if (granularity === 'day') {
    startDate.setDate(now.getDate() - (29 - bucketIndex))
    startDate.setHours(0, 0, 0, 0)
    endDate.setDate(now.getDate() - (29 - bucketIndex))
    endDate.setHours(23, 59, 59, 999)
  }

  return [startDate, endDate]
}

/**
 * 格式化日期为字符串
 */
export function formatDate(date: Date, format: string = 'YYYY-MM-DD'): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

/**
 * 获取时间线的统计信息
 */
export interface TimelineStats {
  totalEvents: number
  docCount: number
  logCount: number
  imageCount: number
  dateRange: [string, string]
}

export function getTimelineStats(buckets: TimelineBucket[]): TimelineStats {
  let totalEvents = 0
  let docCount = 0
  let logCount = 0
  let imageCount = 0

  for (const bucket of buckets) {
    totalEvents += bucket.count
    docCount += bucket.doc
    logCount += bucket.log
    imageCount += bucket.img
  }

  const dateRange: [string, string] = [
    buckets[0]?.label || '',
    buckets[buckets.length - 1]?.label || '',
  ]

  return {
    totalEvents,
    docCount,
    logCount,
    imageCount,
    dateRange,
  }
}

/**
 * 过滤时间线数据
 */
export function filterTimelineEvents(
  events: TimelineEvent[],
  type?: DataType,
  keyword?: string
): TimelineEvent[] {
  return events.filter((event) => {
    if (type && event.type !== type) {
      return false
    }
    if (keyword && !event.title.toLowerCase().includes(keyword.toLowerCase())) {
      return false
    }
    return true
  })
}

/**
 * 合并相邻的时间线桶
 */
export function mergeAdjacentBuckets(
  buckets: TimelineBucket[],
  mergeCount: number = 2
): TimelineBucket[] {
  const merged: TimelineBucket[] = []

  for (let i = 0; i < buckets.length; i += mergeCount) {
    const slice = buckets.slice(i, i + mergeCount)

    if (slice.length === 0) continue

    const merged_item: TimelineBucket = {
      label: `${slice[0].label} - ${slice[slice.length - 1].label}`,
      shortLabel: `${slice[0].shortLabel}-${slice[slice.length - 1].shortLabel}`,
      count: slice.reduce((sum, b) => sum + b.count, 0),
      doc: slice.reduce((sum, b) => sum + b.doc, 0),
      log: slice.reduce((sum, b) => sum + b.log, 0),
      img: slice.reduce((sum, b) => sum + b.img, 0),
      items: slice.flatMap((b) => b.items),
    }

    merged.push(merged_item)
  }

  return merged
}

/**
 * 检测时间线数据的异常值
 */
export function detectAnomalies(buckets: TimelineBucket[]): number[] {
  const counts = buckets.map((b) => b.count)
  const mean = counts.reduce((a, b) => a + b, 0) / counts.length
  const variance = counts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / counts.length
  const stdDev = Math.sqrt(variance)

  // 返回超过 2 倍标准差的索引
  return counts
    .map((count, i) => ({ count, i }))
    .filter(({ count }) => Math.abs(count - mean) > 2 * stdDev)
    .map(({ i }) => i)
}
