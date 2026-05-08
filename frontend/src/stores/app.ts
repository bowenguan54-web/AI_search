import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref(false)
  const searchHistory = ref<string[]>(
    JSON.parse(localStorage.getItem('search-history') || '["系统错误日志","设备维修记录","操作规程文档","安全检查报告"]')
  )
  const notifications = ref(3)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function addSearchHistory(keyword: string) {
    const k = keyword.trim()
    if (!k) return
    searchHistory.value = [k, ...searchHistory.value.filter(h => h !== k)].slice(0, 20)
    localStorage.setItem('search-history', JSON.stringify(searchHistory.value))
  }

  function clearHistory() {
    searchHistory.value = []
    localStorage.removeItem('search-history')
  }

  function init() {}

  return {
    sidebarCollapsed, searchHistory, notifications,
    toggleSidebar, addSearchHistory, clearHistory, init
  }
})
