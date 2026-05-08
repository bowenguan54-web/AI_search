<template>
  <aside class="app-sidebar" :class="{ collapsed: appStore.sidebarCollapsed }">
    <!-- Logo区域 -->
    <div class="sidebar-logo">
      <div class="logo-icon">
        <el-icon size="20" color="#2bffbc"><DataAnalysis /></el-icon>
      </div>
      <span v-if="!appStore.sidebarCollapsed" class="logo-text">智能信息检索</span>
    </div>

    <!-- 菜单 -->
    <el-scrollbar class="sidebar-scroll">
      <div class="menu-list">
        <template v-for="group in menuGroups" :key="group.label">
          <!-- 分组标题 -->
          <div v-if="!appStore.sidebarCollapsed" class="group-label">{{ group.label }}</div>
          <div v-else class="group-divider"></div>

          <!-- 有子菜单的一级项 -->
          <template v-if="group.children">
            <div
              class="menu-item-l1"
              :class="{ active: isGroupActive(group), expanded: expandedGroups.includes(group.key) }"
              @click="toggleGroup(group.key)"
            >
              <div class="menu-item-l1-icon">
                <el-icon size="18"><component :is="group.icon" /></el-icon>
              </div>
              <span v-if="!appStore.sidebarCollapsed" class="menu-item-l1-text">{{ group.label }}</span>
              <el-icon v-if="!appStore.sidebarCollapsed" class="arrow" size="10">
                <component :is="expandedGroups.includes(group.key) ? 'ArrowUp' : 'ArrowDown'" />
              </el-icon>
            </div>
            <!-- 二级菜单 -->
            <div
              v-if="!appStore.sidebarCollapsed && expandedGroups.includes(group.key)"
              class="submenu"
            >
              <div
                v-for="child in group.children"
                :key="child.path"
                class="menu-item-l2"
                :class="{ active: activeMenu === child.path }"
                @click="handleNav(child.path)"
              >
                <span class="l2-dot"></span>
                <span class="l2-text">{{ child.title }}</span>
              </div>
            </div>
          </template>

          <!-- 无子菜单的一级项 -->
          <template v-else>
            <div
              v-for="item in group.items"
              :key="item.path"
              class="menu-item-l1"
              :class="{ active: activeMenu === item.path }"
              @click="handleNav(item.path)"
            >
              <div class="menu-item-l1-icon">
                <el-icon size="18"><component :is="item.icon" /></el-icon>
              </div>
              <span v-if="!appStore.sidebarCollapsed" class="menu-item-l1-text">{{ item.title }}</span>
            </div>
          </template>
        </template>
      </div>
    </el-scrollbar>

    <!-- 折叠按钮 -->
    <div class="sidebar-collapse-btn" @click="appStore.toggleSidebar">
      <el-icon size="16"><component :is="appStore.sidebarCollapsed ? 'Expand' : 'Fold'" /></el-icon>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const router = useRouter()
const route = useRoute()

const activeMenu = computed(() => '/' + route.path.split('/')[1])
const expandedGroups = ref<string[]>(['search', 'tools', 'ops'])

const menuGroups = [
  {
    key: 'search',
    label: '检索功能',
    icon: 'Search',
    children: [
      { path: '/unified-search', title: '统一检索' },
      { path: '/regular-search', title: '常规检索' },
      { path: '/ai-chat', title: '智能检索' },
      { path: '/browse-search', title: '浏览检索' },
    ]
  },
  {
    key: 'tools',
    label: '管理工具',
    icon: 'Tools',
    children: [
      { path: '/templates', title: '模板管理' },
      { path: '/log-search', title: '日志检索' },
      { path: '/query-trace', title: '查询追溯' },
    ]
  },
  {
    key: 'ops',
    label: '系统运维',
    icon: 'Monitor',
    items: [
      { path: '/monitor', title: '运维监控', icon: 'Monitor' },
    ]
  }
]

function isGroupActive(group: any) {
  const paths = group.children?.map((c: any) => c.path) || group.items?.map((i: any) => i.path) || []
  return paths.includes(activeMenu.value)
}

function toggleGroup(key: string) {
  const idx = expandedGroups.value.indexOf(key)
  if (idx >= 0) expandedGroups.value.splice(idx, 1)
  else expandedGroups.value.push(key)
}

function handleNav(path: string) {
  router.push(path)
}
</script>

<style lang="scss">
.app-sidebar {
  width: $sidebar-width;
  min-width: $sidebar-width;
  height: 100vh;
  background: $bg-sidebar;
  display: flex;
  flex-direction: column;
  transition: width $transition-base, min-width $transition-base;
  position: relative;
  z-index: 100;
  flex-shrink: 0;
  border-right: 1px solid rgba(32, 64, 130, 0.4);

  &.collapsed {
    width: $sidebar-collapsed-width;
    min-width: $sidebar-collapsed-width;
    .group-label { display: none; }
    .menu-item-l1-text, .arrow { display: none; }
  }
}

.sidebar-logo {
  height: $header-height;
  display: flex;
  align-items: center;
  padding: 0 18px;
  border-bottom: 1px solid rgba(32, 64, 130, 0.4);
  flex-shrink: 0;
  overflow: hidden;
  gap: 10px;
}

.logo-icon {
  width: 32px;
  height: 32px;
  background: rgba(43, 255, 188, 0.1);
  border: 1px solid rgba(43, 255, 188, 0.3);
  border-radius: $radius-sm;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 0 10px rgba(43, 255, 188, 0.2);
}

.logo-text {
  font-size: 15px;
  font-weight: $font-weight-title;
  color: $text-primary;
  white-space: nowrap;
  letter-spacing: 1px;
}

.sidebar-scroll {
  flex: 1;
  overflow: hidden;
  .el-scrollbar__wrap { overflow-x: hidden; }
}

.menu-list {
  padding: 8px 0;
}

.group-label {
  font-size: 11px;
  color: $text-tertiary;
  padding: 14px 26px 4px;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
}

.group-divider {
  height: 1px;
  background: rgba(32, 64, 130, 0.3);
  margin: 8px 12px;
}

// 一级菜单项
.menu-item-l1 {
  height: 40px;
  display: flex;
  align-items: center;
  margin: 2px 12px;
  padding: 0 0;
  border-radius: $radius-sm;
  cursor: pointer;
  position: relative;
  transition: background $transition-fast;
  border: 1px solid transparent;

  .menu-item-l1-icon {
    width: 40px;
    min-width: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-left: 2px;
    color: $text-secondary;
    transition: color $transition-fast;
  }

  .menu-item-l1-text {
    flex: 1;
    font-size: 15px;
    color: $text-primary;
    font-weight: $font-weight-normal;
    white-space: nowrap;
    overflow: hidden;
  }

  .arrow {
    padding-right: 10px;
    color: #8092c0;
    flex-shrink: 0;
  }

  &:hover {
    background: rgba(30, 92, 162, 0.2);
    .menu-item-l1-icon { color: $primary-color; }
  }

  &.active {
    background: $menu-active-fill;
    border-color: $menu-active-border;
    .menu-item-l1-icon { color: $primary-accent; }
    .menu-item-l1-text { color: $primary-accent; }
  }
}

// 二级菜单区域
.submenu {
  background: $bg-sidebar-l2;
  margin: 0 12px;
  border-radius: 0 0 $radius-sm $radius-sm;
  overflow: hidden;
  margin-bottom: 4px;
}

.menu-item-l2 {
  height: 36px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: $radius-sm;
  margin: 1px 0;
  transition: background $transition-fast;

  .l2-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #456484;
    flex-shrink: 0;
    margin-right: 12px;
    transition: background $transition-fast;
  }

  .l2-text {
    font-size: 14px;
    color: $text-primary;
    font-weight: $font-weight-normal;
  }

  &:hover {
    background: rgba(27, 48, 96, 0.6);
    border-color: $menu-l2-active-border;
    .l2-dot { background: $primary-accent; }
    .l2-text { color: $primary-accent; }
  }

  &.active {
    background: $menu-l2-active-fill;
    border-color: $menu-l2-active-border;
    .l2-dot { background: $primary-accent; }
    .l2-text { color: $primary-accent; }
  }
}

// 折叠按钮
.sidebar-collapse-btn {
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: $text-tertiary;
  border-top: 1px solid rgba(32, 64, 130, 0.4);
  flex-shrink: 0;
  transition: color $transition-fast;
  &:hover { color: $text-primary; background: rgba(30, 92, 162, 0.15); }
}
</style>
