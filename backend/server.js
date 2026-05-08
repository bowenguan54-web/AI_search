const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const { randomUUID: uuidv4 } = require('crypto')

const app = express()
const PORT = 3000

const sampleAssets = {
  imageFactory: (label) => `https://dummyimage.com/960x540/0f2747/9bd1ff&text=${encodeURIComponent(label)}`,
  videoPosterFactory: (label) => `https://dummyimage.com/960x540/1b1638/cab8ff&text=${encodeURIComponent(label)}`
}

const mockDataset = Array.from({ length: 50 }, (_, i) => makeDoc(i, ''))
const mockDetails = Object.fromEntries(mockDataset.map(item => [item.docId, buildDetail(item)]))

// ===== 中间件 =====
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5175', 'http://127.0.0.1:5175', 'http://localhost:5176', 'http://127.0.0.1:5176'] }))
app.use(express.json())
app.use(morgan('dev'))

// ===== Mock数据生成工具 =====
function mockDelay(min = 50, max = 300) {
  return new Promise(r => setTimeout(r, min + Math.random() * (max - min)))
}

function makeDoc(idx, keyword = '') {
  const types = ['doc', 'log', 'image', 'video', 'struct']
  const baseDate = `2026-0${(idx % 3) + 1}-${String((idx % 28) + 1).padStart(2, '0')}`
  const baseRelevance = +(0.98 - (idx % 10) * 0.03).toFixed(2)
  const type = types[idx % types.length]

  const factories = {
    doc: () => ({
      title: `${keyword || '操作规程'}相关文档 - 第${idx + 1}章节`,
      snippet: `文档摘要：围绕${keyword || '系统操作'}整理了标准流程、责任分工与风险控制要求，适用于日常作业与培训检索。`,
      author: `文档管理员${(idx % 4) + 1}`,
      source: ['文档中心', '知识库', '制度库'][idx % 3],
      fileType: ['PDF', 'Word', 'TXT'][idx % 3],
      size: `${Math.floor(Math.random() * 8 + 2)}.${idx % 10}MB`,
      docId: `doc_${idx}`,
      extra: { pageCount: 20 + (idx % 30), category: '制度文档' }
    }),
    log: () => ({
      title: `${keyword || '系统'}日志记录 - ${['错误', '告警', '访问', '操作'][idx % 4]}`,
      snippet: `日志内容：${baseDate} ${String((idx * 3) % 24).padStart(2, '0')}:15:20 检测到与${keyword || '系统'}相关的事件，级别为${['INFO', 'WARN', 'ERROR', 'DEBUG'][idx % 4]}。`,
      author: ['system', 'admin', 'operator01'][idx % 3],
      source: ['日志系统', '监控平台', '审计中心'][idx % 3],
      fileType: 'LOG',
      size: `${Math.floor(Math.random() * 900 + 100)}KB`,
      docId: `log_${idx}`,
      extra: {
        level: ['INFO', 'WARN', 'ERROR', 'DEBUG'][idx % 4],
        module: ['检索模块', '认证中心', '数据采集'][idx % 3],
        ip: `192.168.1.${(idx % 200) + 1}`
      }
    }),
    image: () => ({
      title: `${keyword || '现场'}图片资料 - 编号IMG-${1000 + idx}`,
      snippet: `图片说明：记录${keyword || '设备巡检'}现场状态，支持目标区域标注、时间水印与来源追溯。`,
      author: `巡检员${(idx % 5) + 1}`,
      source: ['图片库', '巡检终端', '知识库'][idx % 3],
      fileType: ['JPG', 'PNG', 'TIFF'][idx % 3],
      size: `${Math.floor(Math.random() * 12 + 3)}.${idx % 10}MB`,
      docId: `image_${idx}`,
      thumbnail: sampleAssets.imageFactory(`${keyword || '图片'} ${idx + 1}`),
      extra: { resolution: ['1920×1080', '2560×1440', '3840×2160'][idx % 3], location: ['一号车间', '南区机房', '装配区'][idx % 3] }
    }),
    video: () => ({
      title: `${keyword || '操作演示'}视频 - 第${(idx % 12) + 1}集`,
      snippet: `视频摘要：涵盖${keyword || '业务流程'}关键步骤演示，包含时间轴标记、语音说明和异常片段定位。`,
      author: `培训专员${(idx % 3) + 1}`,
      source: ['视频中心', '培训平台', '归档库'][idx % 3],
      fileType: ['MP4', 'AVI', 'MOV'][idx % 3],
      size: `${Math.floor(Math.random() * 400 + 80)}MB`,
      docId: `video_${idx}`,
      thumbnail: sampleAssets.videoPosterFactory(`${keyword || '视频'} ${idx + 1}`),
      extra: { duration: `${10 + (idx % 50)}分${(idx * 7) % 60}秒`, speaker: ['张工', '李工', '王工'][idx % 3] }
    }),
    struct: () => ({
      title: `${keyword || '业务'}结构化数据 - 数据表${(idx % 9) + 1}`,
      snippet: `结构化数据摘要：包含${keyword || '业务指标'}统计结果、字段映射及可追溯主键，可用于报表与进一步分析。`,
      author: `分析员${(idx % 4) + 1}`,
      source: ['业务数据仓', '统计平台', '主数据中心'][idx % 3],
      fileType: ['Excel', 'CSV', 'JSON'][idx % 3],
      size: `${Math.floor(Math.random() * 40 + 10)}MB`,
      docId: `struct_${idx}`,
      extra: { tableName: `ads_${keyword || 'metric'}_${(idx % 5) + 1}`, rows: 1000 + idx * 37, columns: 8 + (idx % 6) }
    })
  }

  return {
    id: uuidv4(),
    type,
    date: baseDate,
    relevance: baseRelevance,
    tags: ['规范', '重要', '有效'].slice(0, (idx % 3) + 1),
    ...factories[type](),
  }
}

function buildDetail(item) {
  const common = {
    id: item.docId,
    docId: item.docId,
    type: item.type,
    title: item.title,
    source: item.source,
    author: item.author,
    updatedAt: item.date,
    size: item.size,
    fileType: item.fileType,
    tags: item.tags,
    snippet: item.snippet,
    relevance: item.relevance,
  }

  if (item.type === 'doc') {
    return {
      ...common,
      format: 'markdown',
      content: `# ${item.title}\n\n## 文档概览\n\n${item.snippet}\n\n## 适用范围\n\n- 适用于生产作业、值班培训和流程复盘\n- 涉及责任人：${item.author}\n- 数据来源：${item.source}\n\n## 关键步骤\n\n1. 按章节核对操作前置条件\n2. 根据岗位职责完成双人复核\n3. 异常情况写入日志并同步责任班组\n\n## 风险控制\n\n- 高风险步骤必须保留截图或记录\n- 执行结束后完成归档\n`,
      headings: [
        { level: 1, text: '文档概览', anchor: 'overview' },
        { level: 1, text: '适用范围', anchor: 'scope' },
        { level: 1, text: '关键步骤', anchor: 'steps' },
        { level: 1, text: '风险控制', anchor: 'risk' },
      ],
      meta: { pages: item.extra.pageCount, category: item.extra.category }
    }
  }

  if (item.type === 'log') {
    return {
      ...common,
      format: 'log',
      meta: { level: item.extra.level, module: item.extra.module, ip: item.extra.ip },
      content: [
        `${item.date} 08:15:20 [${item.extra.level}] [${item.extra.module}] 建立检索任务，来源IP=${item.extra.ip}`,
        `${item.date} 08:15:21 [INFO] [索引服务] 命中关键词分片，任务ID=${item.docId}`,
        `${item.date} 08:15:25 [WARN] [${item.extra.module}] 检测到相关事件并写入审计队列`,
        `${item.date} 08:15:30 [INFO] [通知中心] 已完成状态回执，同步责任人=${item.author}`,
      ]
    }
  }

  if (item.type === 'image') {
    return {
      ...common,
      format: 'image',
      content: {
        imageUrl: item.thumbnail,
        description: item.snippet,
        annotations: [
          { label: '目标区域A', x: '24%', y: '28%' },
          { label: '异常热点', x: '61%', y: '42%' },
          { label: '状态铭牌', x: '73%', y: '70%' },
        ]
      },
      meta: { resolution: item.extra.resolution, location: item.extra.location }
    }
  }

  if (item.type === 'video') {
    return {
      ...common,
      format: 'video',
      content: {
        poster: item.thumbnail,
        summary: item.snippet,
        timeline: [
          { time: '00:00', title: '背景介绍', desc: '说明操作目标与场景' },
          { time: '01:35', title: '步骤演示', desc: '展示关键动作与注意项' },
          { time: '03:10', title: '异常片段', desc: '定位风险步骤并给出处置建议' },
          { time: '05:20', title: '总结回顾', desc: '归纳常见问题与检查清单' },
        ]
      },
      meta: { duration: item.extra.duration, speaker: item.extra.speaker }
    }
  }

  return {
    ...common,
    format: 'table',
    content: {
      columns: [
        { prop: 'bizDate', label: '业务日期' },
        { prop: 'dept', label: '责任部门' },
        { prop: 'metric', label: '指标名称' },
        { prop: 'value', label: '指标值' },
        { prop: 'status', label: '状态' },
      ],
      rows: Array.from({ length: 8 }, (_, idx) => ({
        bizDate: `2026-04-${String(idx + 10).padStart(2, '0')}`,
        dept: ['生产一部', '运维中心', '质检组'][idx % 3],
        metric: ['产线稼动率', '告警处置时长', '巡检完成率'][idx % 3],
        value: [98.3, '12分钟', '99.1%'][idx % 3],
        status: ['正常', '关注', '正常'][idx % 3],
      }))
    },
    meta: { tableName: item.extra.tableName, rows: item.extra.rows, columns: item.extra.columns }
  }
}

// ===== 路由模块 =====

// 检索接口
const searchRouter = express.Router()

searchRouter.post('/unified', async (req, res) => {
  await mockDelay(100, 400)
  const {
    keyword = '',
    type = 'all',
    page = 1,
    size = 10,
    sort = 'relevance',
    dateRange = null,
    sources = [],
    fileTypes = [],
    author = '',
    minRelevance = 0,
  } = req.body

  let filteredResults = mockDataset.map((item, i) => keyword ? makeDoc(i, keyword) : { ...item })

  if (type !== 'all') filteredResults = filteredResults.filter(item => item.type === type)

  if (Array.isArray(sources) && sources.length) {
    filteredResults = filteredResults.filter(item => sources.includes(item.source))
  }

  if (Array.isArray(fileTypes) && fileTypes.length) {
    filteredResults = filteredResults.filter(item => fileTypes.includes(item.fileType))
  }

  if (author.trim()) {
    filteredResults = filteredResults.filter(item => item.author.includes(author.trim()))
  }

  if (minRelevance > 0) {
    filteredResults = filteredResults.filter(item => item.relevance * 100 >= Number(minRelevance))
  }

  if (Array.isArray(dateRange) && dateRange.length === 2) {
    filteredResults = filteredResults.filter(item => item.date >= dateRange[0] && item.date <= dateRange[1])
  }

  if (sort === 'time_desc') filteredResults.sort((a, b) => b.date.localeCompare(a.date))
  if (sort === 'time_asc') filteredResults.sort((a, b) => a.date.localeCompare(b.date))
  if (sort === 'relevance') filteredResults.sort((a, b) => b.relevance - a.relevance)

  const counts = filteredResults.reduce((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1
    return acc
  }, { doc: 0, log: 0, image: 0, video: 0, struct: 0 })

  const start = (page - 1) * size
  const items = filteredResults.slice(start, start + size)

  res.json({
    code: 0,
    data: {
      total: filteredResults.length,
      page,
      size,
      items,
      keyword,
      elapsed: Math.floor((Math.random() * 0.3 + 0.1) * 1000),
      counts: {
        all: filteredResults.length,
        ...counts
      },
      filters: { sort, dateRange, sources, fileTypes, author, minRelevance }
    }
  })
})

searchRouter.post('/regular', async (req, res) => {
  await mockDelay(100, 400)
  const { keyword = '', matchMode = 'fuzzy', conditions = [], page = 1, pageSize = 10 } = req.body
  const results = Array.from({ length: pageSize }, (_, i) => makeDoc(i, keyword))
  res.json({ code: 0, data: { total: 247, page, pageSize, results, elapsed: '0.18', matchMode, conditions } })
})

searchRouter.get('/suggest', async (req, res) => {
  await mockDelay(50, 150)
  const { keyword = '' } = req.query
  const suggestions = ['操作规程', '安全检查', '设备维修', '系统日志', '权限管理', '故障报告']
    .filter(s => s.includes(String(keyword)))
    .map(text => ({ text, type: '文档', count: Math.floor(Math.random() * 100 + 10) }))
  res.json({ code: 0, data: suggestions })
})

searchRouter.get('/hotwords', async (req, res) => {
  await mockDelay(50)
  const hotwords = [
    { word: '操作规程', count: 1289 }, { word: '系统故障', count: 956 },
    { word: '安全检查报告', count: 834 }, { word: '设备维修记录', count: 723 },
    { word: '日志分析', count: 612 }, { word: '用户权限', count: 534 },
    { word: '数据备份', count: 445 }, { word: '网络配置', count: 398 },
    { word: '性能优化', count: 321 }, { word: '版本日志', count: 289 }
  ]
  res.json({ code: 0, data: hotwords })
})

// 对话接口
const chatRouter = express.Router()

chatRouter.get('/sessions', async (req, res) => {
  await mockDelay(50)
  const sessions = [
    { id: 's1', name: '操作规程查询', preview: '请问操作规程第三章...', createdAt: '2026-04-10 14:30', messageCount: 5 },
    { id: 's2', name: '设备故障分析', preview: '如何排查设备故障...', createdAt: '2026-04-10 10:15', messageCount: 8 },
    { id: 's3', name: '安全检查标准', preview: '年度安全检查的要求...', createdAt: '2026-04-09 16:20', messageCount: 3 },
  ]
  res.json({ code: 0, data: sessions })
})

chatRouter.post('/sessions', async (req, res) => {
  const session = { id: uuidv4(), name: '新会话', preview: '', createdAt: new Date().toISOString(), messageCount: 0 }
  res.json({ code: 0, data: session })
})

chatRouter.delete('/sessions/:id', async (req, res) => {
  res.json({ code: 0, message: '会话已删除' })
})

chatRouter.get('/sessions/:id/messages', async (req, res) => {
  await mockDelay(100)
  res.json({ code: 0, data: [] })
})

chatRouter.post('/ask', async (req, res) => {
  await mockDelay(800, 2000)
  const { question = '', sessionId } = req.body
  const docCitation = mockDataset.find(item => item.type === 'doc')
  const manualCitation = mockDataset.find(item => item.type === 'log')
  const answer = {
    id: uuidv4(),
    question,
    answer: `根据系统知识库检索，关于"${question}"的相关信息如下：\n\n1. 根据《操作规程V2.0》第三章规定，操作人员必须严格按标准流程执行，做好记录备案。\n\n2. 依据《安全管理手册》要求，每次操作前需进行风险评估，确保安全防护措施到位。`,
    citations: [
      { docId: docCitation?.docId, title: '操作规程V2.0', source: '文档中心', page: 25, paragraph: 3, relevance: 0.97 },
      { docId: manualCitation?.docId, title: '安全管理手册', source: '知识库', page: 8, paragraph: 1, relevance: 0.89 },
    ].filter(item => item.docId),
    followUp: ['具体操作流程是什么？', '有哪些注意事项？', '相关历史记录有哪些？'],
    createdAt: new Date().toISOString()
  }
  res.json({ code: 0, data: answer })
})

// 文档接口
function findDetailByIdOrTitle(idOrTitle) {
  if (mockDetails[idOrTitle]) return mockDetails[idOrTitle]

  const normalized = decodeURIComponent(String(idOrTitle || '')).trim().toLowerCase()
  if (!normalized) return null

  const directMatch = mockDataset.find(item =>
    item.docId.toLowerCase() === normalized ||
    item.id.toLowerCase() === normalized ||
    item.title.toLowerCase() === normalized
  )
  if (directMatch) return mockDetails[directMatch.docId] || buildDetail(directMatch)

  if (normalized.includes('操作规程v2.0') || normalized.includes('操作规程')) {
    const docItem = mockDataset.find(item => item.type === 'doc')
    if (docItem) return mockDetails[docItem.docId] || buildDetail(docItem)
  }

  if (normalized.includes('安全管理手册') || normalized.includes('安全管理')) {
    const logItem = mockDataset.find(item => item.type === 'log')
    if (logItem) return mockDetails[logItem.docId] || buildDetail(logItem)
  }

  return null
}

const docRouter = express.Router()

docRouter.get('/:id/content', async (req, res) => {
  await mockDelay(120)
  const detail = findDetailByIdOrTitle(req.params.id)
  if (!detail) return res.status(404).json({ code: 404, message: '内容不存在' })
  res.json({ code: 0, data: detail })
})

docRouter.get('/:id/preview', async (req, res) => {
  await mockDelay(100)
  const detail = findDetailByIdOrTitle(req.params.id)
  if (!detail) return res.status(404).json({ code: 404, message: '预览内容不存在' })
  res.json({
    code: 0,
    data: {
      id: detail.id,
      title: detail.title,
      type: detail.fileType,
      source: detail.source,
      size: detail.size,
      author: detail.author,
      createdAt: detail.updatedAt,
      updatedAt: detail.updatedAt,
      tags: detail.tags,
      meta: detail.meta,
      format: detail.format,
    }
  })
})

// 模板接口
const templateRouter = express.Router()
let templates = [
  { id: 't1', name: '操作规程全文检索', category: 'search', desc: '快速检索所有操作规程文档', status: 'active', useCount: 148, updatedAt: '2026-04-10' },
  { id: 't2', name: '月度安全检查报告', category: 'report', desc: '生成标准化安全检查报告', status: 'active', useCount: 36, updatedAt: '2026-04-08' },
  { id: 't3', name: '设备维修日志检索', category: 'search', desc: '精确检索设备维修记录', status: 'active', useCount: 89, updatedAt: '2026-04-07' },
]

templateRouter.get('/', async (req, res) => {
  await mockDelay(100)
  res.json({ code: 0, data: { total: templates.length, list: templates } })
})

templateRouter.post('/', async (req, res) => {
  const t = { id: uuidv4(), ...req.body, useCount: 0, updatedAt: new Date().toISOString().slice(0, 10) }
  templates.push(t)
  res.json({ code: 0, data: t })
})

templateRouter.put('/:id', async (req, res) => {
  const idx = templates.findIndex(t => t.id === req.params.id)
  if (idx >= 0) { templates[idx] = { ...templates[idx], ...req.body } }
  res.json({ code: 0, data: templates[idx] })
})

templateRouter.delete('/:id', async (req, res) => {
  templates = templates.filter(t => t.id !== req.params.id)
  res.json({ code: 0, message: '删除成功' })
})

templateRouter.patch('/:id/toggle', async (req, res) => {
  const t = templates.find(t => t.id === req.params.id)
  if (t) t.status = t.status === 'active' ? 'inactive' : 'active'
  res.json({ code: 0, data: t })
})

// 日志接口
const logRouter = express.Router()

logRouter.post('/search', async (req, res) => {
  await mockDelay(100, 300)
  const { keyword = '', logType = 'all', levels = [], page = 1, pageSize = 20 } = req.body
  const allLevels = ['INFO', 'WARN', 'ERROR', 'DEBUG']
  const types = ['操作日志', '报警日志', '错误日志', '访问日志', '检修日志']
  const messages = [
    '用户admin登录系统成功，来源IP: 192.168.1.100',
    '设备#2024-A出现温度过高告警，当前温度: 85℃',
    '数据库连接超时，重试第3次，目标: db-primary:5432',
    '文件上传完成: 操作规程V2.0.pdf (2.3MB)',
    '检索请求处理完成，关键词"操作规程"，耗时0.23s，结果156条',
  ]
  const logs = Array.from({ length: pageSize }, (_, i) => ({
    id: uuidv4(),
    time: `2026-04-10 ${String(i % 24).padStart(2, '0')}:${String((i * 3) % 60).padStart(2, '0')}:00`,
    level: allLevels[i % 4],
    type: types[i % 5],
    user: ['admin', 'operator01', 'system', 'operator02'][i % 4],
    module: ['检索系统', '用户管理', '设备监控', '文档中心'][i % 4],
    ip: `192.168.1.${(i % 200) + 1}`,
    message: messages[i % messages.length]
  }))
  res.json({ code: 0, data: { total: 1287, page, pageSize, logs } })
})

logRouter.get('/types', async (req, res) => {
  const types = ['操作日志', '错误日志', '访问日志', '报警日志', '检修日志'].map(n => ({
    name: n, count: Math.floor(Math.random() * 500 + 100)
  }))
  res.json({ code: 0, data: types })
})

// 监控接口
const monitorRouter = express.Router()

monitorRouter.get('/status', async (req, res) => {
  await mockDelay(50, 150)
  const services = [
    { name: '前端容器', status: 'running', statusText: '运行中', cpu: 12, mem: 38, uptime: '5天12小时' },
    { name: '后端API', status: 'running', statusText: '运行中', cpu: 28, mem: 55, uptime: '5天12小时' },
    { name: 'Elasticsearch', status: 'running', statusText: '运行中', cpu: 45, mem: 72, uptime: '30天6小时' },
    { name: '大模型服务', status: 'warning', statusText: '告警', cpu: 88, mem: 91, uptime: '2天8小时' },
    { name: '日志采集器', status: 'running', statusText: '运行中', cpu: 8, mem: 24, uptime: '5天12小时' },
  ]
  res.json({ code: 0, data: services })
})

monitorRouter.get('/metrics', async (req, res) => {
  await mockDelay(50)
  const metrics = {
    cpu: Array.from({ length: 12 }, () => Math.floor(Math.random() * 60 + 20)),
    memory: Array.from({ length: 12 }, () => Math.floor(Math.random() * 30 + 55)),
    requests: Array.from({ length: 12 }, () => Math.floor(Math.random() * 300 + 100)),
    errors: Array.from({ length: 12 }, () => Math.floor(Math.random() * 5)),
    timestamps: Array.from({ length: 12 }, (_, i) => `${String(8 + i).padStart(2, '0')}:00`)
  }
  res.json({ code: 0, data: metrics })
})

monitorRouter.get('/alerts', async (req, res) => {
  await mockDelay(50)
  const alerts = [
    { id: 1, level: 'critical', title: '大模型服务响应超时', desc: '平均响应时间超过5000ms', time: '5分钟前' },
    { id: 2, level: 'critical', title: '内存使用率过高', desc: 'llm-service容器内存占用91%', time: '12分钟前' },
    { id: 3, level: 'warning', title: 'ES CPU告警', desc: 'CPU持续85%以上超过10分钟', time: '28分钟前' },
  ]
  res.json({ code: 0, data: alerts })
})

// 追溯接口
const traceRouter = express.Router()

traceRouter.get('/queries', async (req, res) => {
  await mockDelay(100)
  const queries = Array.from({ length: 10 }, (_, i) => ({
    id: `q${i + 1}`,
    keyword: ['操作规程 AND 安全', '设备故障日志', '用户权限变更', '月度安全报告', '系统性能监控'][i % 5],
    status: i % 4 === 2 ? 'failed' : 'success',
    statusLabel: i % 4 === 2 ? '失败' : '成功',
    resultCount: i % 4 === 2 ? 0 : Math.floor(Math.random() * 200 + 10),
    elapsed: Math.floor(Math.random() * 400 + 100),
    time: `2026-04-10 ${String(9 + i).padStart(2, '0')}:${String(i * 6 % 60).padStart(2, '0')}:00`
  }))
  res.json({ code: 0, data: { total: queries.length, list: queries } })
})

traceRouter.get('/queries/:id', async (req, res) => {
  await mockDelay(100)
  res.json({
    code: 0, data: {
      id: req.params.id,
      steps: [
        { name: '关键词解析', status: 'success', elapsed: 12, input: '原始查询', output: '分词结果' },
        { name: '语义扩展', status: 'success', elapsed: 45, input: '原关键词', output: '扩展词列表' },
        { name: '索引检索', status: 'success', elapsed: 180, input: '扩展查询', output: '匹配文档列表' },
        { name: '结果排序', status: 'success', elapsed: 23, input: '原始结果', output: '排序后结果' },
      ]
    }
  })
})

// ===== 注册路由 =====
app.use('/api/search', searchRouter)
app.use('/api/chat', chatRouter)
app.use('/api/docs', docRouter)
app.use('/api/templates', templateRouter)
app.use('/api/logs', logRouter)
app.use('/api/monitor', monitorRouter)
app.use('/api/trace', traceRouter)

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 0, status: 'ok', time: new Date().toISOString(), version: '1.0.0' })
})

// 404
app.use((req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在' })
})

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ code: 500, message: '服务器内部错误' })
})

app.listen(PORT, () => {
  console.log(`✅ 智能信息检索后端服务已启动: http://localhost:${PORT}`)
  console.log(`   API健康检查: http://localhost:${PORT}/api/health`)
})

module.exports = app
