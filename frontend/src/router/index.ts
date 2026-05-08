import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: AppLayout,
      redirect: '/unified-search',
      children: [
        {
          path: 'unified-search',
          name: 'UnifiedSearch',
          component: () => import('@/views/UnifiedSearch.vue'),
          meta: { title: '统一检索', icon: 'Search' }
        },
        {
          path: 'regular-search',
          name: 'RegularSearch',
          component: () => import('@/views/RegularSearch.vue'),
          meta: { title: '常规检索', icon: 'DocumentSearch' }
        },
        {
          path: 'ai-chat',
          name: 'AIChat',
          component: () => import('@/views/AIChat.vue'),
          meta: { title: '智能检索', icon: 'ChatDotRound' }
        },
        {
          path: 'search-results',
          name: 'SearchResults',
          component: () => import('@/views/SearchResults.vue'),
          meta: { title: '检索结果', icon: 'List' }
        },
        {
          path: 'doc-preview',
          name: 'DocPreview',
          component: () => import('@/views/DocPreview.vue'),
          meta: { title: '文档预览', icon: 'Document' }
        },
        {
          path: 'browse-search',
          name: 'BrowseSearch',
          component: () => import('@/views/BrowseSearch.vue'),
          meta: { title: '浏览检索', icon: 'FolderOpened' }
        },
        {
          path: 'templates',
          name: 'Templates',
          component: () => import('@/views/Templates.vue'),
          meta: { title: '模板管理', icon: 'Files' }
        },
        {
          path: 'log-search',
          name: 'LogSearch',
          component: () => import('@/views/LogSearch.vue'),
          meta: { title: '日志检索', icon: 'DataAnalysis' }
        },
        {
          path: 'query-trace',
          name: 'QueryTrace',
          component: () => import('@/views/QueryTrace.vue'),
          meta: { title: '查询追溯', icon: 'Connection' }
        },
        {
          path: 'monitor',
          name: 'Monitor',
          component: () => import('@/views/Monitor.vue'),
          meta: { title: '运维监控', icon: 'Monitor' }
        }
      ]
    }
  ]
})

export default router
