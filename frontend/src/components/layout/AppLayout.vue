<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': appStore.sidebarCollapsed }">
    <AppSidebar />
    <div class="layout-main">
      <AppHeader />
      <main class="layout-content">
        <router-view v-slot="{ Component }">
          <transition name="page-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
appStore.init()
</script>

<style lang="scss">
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: $bg-base;
}

.layout-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: margin-left $transition-base;
}

.layout-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  position: relative;
  background: $bg-base;
}

// 页面切换动画
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity $transition-fast, transform $transition-fast;
}
.page-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
