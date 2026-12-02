<script setup lang="ts">
import { t } from '@fesbuk/shared/i18n'
import { Icon } from '@iconify/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch, type ComponentPublicInstance } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { NARROW_QUERY, useMediaQuery, useMobile } from '@/composables/mobile'
import EventsTodayCard from '@/modules/events/components/EventsTodayCard.vue'
import SuggestedGroupsCard from '@/modules/groups/components/SuggestedGroupsCard.vue'
import BirthdaysCard from '@/modules/friends/components/BirthdaysCard.vue'
import PeopleYouMayKnow from '@/modules/friends/components/PeopleYouMayKnow.vue'
import ChatDock from '@/modules/chat/components/ChatDock.vue'
import ChatSidebar from '@/modules/chat/components/ChatSidebar.vue'
import SponsoredCard from '@/modules/feed/components/SponsoredCard.vue'
import TrendingCard from '@/modules/search/components/TrendingCard.vue'
import { useChatStore } from '@/modules/chat/stores'
import { belowNavbar, stickyBottom } from '@/helpers/stickyBottom'
import { disconnectRealtime } from '@/plugins/realtime'
import AppFooter from '@/components/AppFooter.vue'
import LeftMenu from '@/components/LeftMenu.vue'
import NavBar from '@/components/NavBar.vue'

const router = useRouter()
const route = useRoute()
const menuOpen = ref(false)
const isProfile = computed(() => route.meta.layout === 'profile')
const isMessages = computed(() => route.name === 'messages')
// Halaman form dan pengaturan: kolom kanan hanya berisi footer, tanpa kartu yang mengalihkan perhatian.
const isFocus = computed(() => route.meta.focus === true)

// Kolom samping menempel di bawah navbar dan ikut bergulir sampai dasarnya terlihat.
const stops: Array<() => void> = []
function sticky(el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) stops.push(stickyBottom(el, belowNavbar))
}

// Koneksi realtime hidup selama shell member tampil (logout atau pindah ke tamu memutusnya).
const chat = useChatStore()
onMounted(() => chat.start())
onBeforeUnmount(() => {
  stops.splice(0).forEach((stop) => stop())
  chat.stop()
  disconnectRealtime()
})

// Menu kiri di layar sempit berupa panel tarik; tutup saat pindah halaman atau menekan Escape.
router.afterEach(() => (menuOpen.value = false))
const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') menuOpen.value = false
}
// Layar melebar melewati 900 px: tombol hamburger hilang, jadi laci yang masih terbuka ditutup.
const narrow = useMediaQuery(NARROW_QUERY)
const mobile = useMobile()
const compactRight = useMediaQuery('(max-width: 1180px)')
watch(narrow, (isNarrow) => {
  if (!isNarrow) menuOpen.value = false
})
function setScrollLock(locked: boolean) {
  const value = locked ? 'hidden' : ''
  document.documentElement.style.overflow = value
  document.body.style.overflow = value
}

watch(menuOpen, (open) => {
  if (open) window.addEventListener('keydown', onKey)
  else window.removeEventListener('keydown', onKey)
  setScrollLock(open)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  setScrollLock(false)
})
</script>

<template>
  <div
    class="layout"
    :class="{ 'layout--profile': route.meta.layout === 'profile', 'layout--messages': isMessages }"
  >
    <a class="skip-link" href="#main-content">{{ t('nav.skip') }}</a>
    <NavBar
      :menu-open="menuOpen"
      :drawer="isProfile || isMessages"
      @toggle-menu="menuOpen = !menuOpen"
    />
    <div class="layout__body">
      <div class="layout__cols">
        <div
          v-if="menuOpen"
          class="layout__backdrop"
          aria-hidden="true"
          @click="menuOpen = false"
        />
        <!-- Messages tidak punya menu kiri di desktop; di ponsel laci tetap bisa dibuka dari navbar. -->
        <aside
          v-if="!isMessages || menuOpen"
          id="left-menu"
          :ref="sticky"
          class="layout__left"
          :class="{ 'layout__left--open': menuOpen }"
        >
          <div v-if="menuOpen" class="layout__drawer-head">
            <span class="layout__drawer-title">{{ t('nav.menu') }}</span>
            <button
              type="button"
              class="layout__drawer-close"
              :aria-label="t('lightbox.close')"
              @click="menuOpen = false"
            >
              <Icon icon="mdi:close" aria-hidden="true" />
            </button>
          </div>
          <LeftMenu />
          <div v-if="narrow && menuOpen" class="layout__drawer-widgets">
            <TrendingCard />
            <SuggestedGroupsCard v-if="route.name !== 'groups'" />
            <PeopleYouMayKnow />
          </div>
          <div
            v-else-if="compactRight && !mobile && !isProfile && !isMessages"
            class="layout__drawer-widgets layout__left-widgets"
          >
            <template v-if="!isFocus">
              <TrendingCard />
              <SponsoredCard />
              <EventsTodayCard />
              <BirthdaysCard />
              <SuggestedGroupsCard v-if="route.name !== 'groups'" />
              <PeopleYouMayKnow />
            </template>
            <AppFooter class="layout__footer" />
          </div>
          <!-- Daftar teman hanya dirender di satu tempat: di laci saat sempit, selain itu sebagai strip kanan. -->
          <ChatSidebar v-if="narrow && menuOpen" inline @picked="menuOpen = false" />
        </aside>
        <main id="main-content" class="layout__main" tabindex="-1"><RouterView /></main>
        <!-- Kartu di atas, info footer di dasar kolom. -->
        <!-- Profil: kolom kanan dikosongkan dulu (tanpa footer); lebar total tetap sama. -->
        <aside v-if="!compactRight && !isProfile && !isMessages" :ref="sticky" class="layout__right">
          <template v-if="!isFocus">
            <TrendingCard />
            <SponsoredCard />
            <EventsTodayCard />
            <BirthdaysCard />
            <SuggestedGroupsCard v-if="route.name !== 'groups'" />
            <PeopleYouMayKnow />
          </template>
          <AppFooter class="layout__footer" />
        </aside>
      </div>
    </div>
    <!-- Strip chat menempel di tepi kanan layar, di luar kolom (referensi profil Maret 2015). -->
    <ChatSidebar v-if="!narrow" />
    <ChatDock />
  </div>
</template>

<style scoped>
.layout__cols {
  display: grid;
  grid-template-columns: var(--w-left) minmax(0, var(--w-feed)) minmax(0, 1fr);
  gap: var(--sp-3);
  max-width: var(--w-content);
  margin: 0 auto;
  padding: var(--sp-3);
}
/* Profil: tanpa menu kiri, lebar total tetap sama dengan halaman lain. */
.layout--profile .layout__cols {
  grid-template-columns: minmax(0, 1fr);
}
/* Messages: satu kolom selebar dan sepusat halaman profil, tanpa menu kiri; tinggi pas layar (kolom kanan chat tetap disisakan .layout__body). */
.layout--messages .layout__cols {
  grid-template-columns: minmax(0, 1fr);
  box-sizing: border-box;
  height: calc(100vh - var(--h-navbar));
  height: calc(100dvh - var(--h-navbar));
  min-height: 0;
  overflow: hidden;
}
.layout--messages .layout__main {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.layout--profile .layout__left {
  display: none;
}
.layout__footer {
  flex-direction: column;
  align-items: flex-start;
  padding: var(--sp-2) 0;
  text-align: left;
}
/* Strip chat tetap di kanan: sisakan ruangnya supaya konten tidak tertutup. */
@media (min-width: 901px) {
  .layout__body {
    padding-right: var(--w-chat);
  }
}
/* Kolom kiri dan kanan menempel mengikuti scroll window; --sticky-top diisi helpers/stickyBottom. */
.layout__left,
.layout__right {
  position: sticky;
  top: var(--sticky-top, calc(var(--h-navbar) + var(--sp-3)));
  align-self: start;
}
/* Sembunyikan kolom kanan di ≤1180 px agar tidak terjepit di tablet/iPad (901–1180 px) saat chat kanan aktif. */
@media (max-width: 1180px) {
  .layout__cols {
    grid-template-columns: var(--w-left) minmax(0, 1fr);
  }
  .layout__right {
    display: none;
  }
}
.layout__drawer-head {
  display: none;
}
.layout__drawer-widgets {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  max-width: 100%;
}
.layout__drawer-widgets :deep(.pcard) {
  margin: 0;
  padding: var(--sp-3) 0 var(--sp-2);
  background: transparent;
  border: 0;
  border-top: var(--card-border);
  border-radius: 0;
}
.layout__drawer-widgets :deep(.pcard__head) {
  padding: 0 var(--sp-2) var(--sp-1);
}
.layout__drawer-widgets :deep(.pcard__title) {
  color: var(--c-text-muted);
  font-size: var(--fs-small);
  font-weight: bold;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}
.layout__drawer-widgets :deep(.item) {
  padding-inline: var(--sp-2);
}
.layout__left-widgets {
  margin-top: var(--sp-2);
}
.layout__left-widgets :deep(.layout__footer) {
  padding: var(--sp-3) var(--sp-2) var(--sp-2);
  border-top: var(--card-border);
}
/* Laci menu: menu kiri yang dibuka lewat tombol hamburger menjadi panel tetap (fixed). */
.layout__backdrop {
  display: none;
}
@media (max-width: 900px) {
  .layout .layout__left--open {
    display: flex;
    flex-direction: column;
    position: fixed;
    top: var(--h-navbar);
    bottom: 0;
    left: 0;
    z-index: 9;
    align-self: stretch;
    width: min(280px, 85vw);
    box-sizing: border-box;
    padding: 0 var(--sp-2);
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    touch-action: pan-y;
    background: var(--c-card);
    border-right: var(--card-border);
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.2);
  }
  .layout__left--open > :deep(.menu) {
    display: contents;
  }
  .layout__drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: sticky;
    top: 0;
    z-index: 3;
    margin: 0 calc(-1 * var(--sp-2));
    padding: var(--sp-3);
    background: var(--c-card);
    border-bottom: 1px solid var(--c-border-soft);
  }
  .layout__drawer-title {
    font-size: var(--fs-title);
    font-weight: 700;
    color: var(--c-text);
  }
  .layout__drawer-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: 50%;
    background: var(--c-hover-bg);
    color: var(--c-text);
    font-size: 20px;
    cursor: pointer;
  }
  .layout__drawer-close:hover {
    background: var(--c-border-soft);
  }
  .layout__left--open :deep(.menu__me) {
    margin: var(--sp-2) 0;
    padding: 0 var(--sp-2) var(--sp-2);
    border-bottom: var(--card-border);
  }
  .layout__left--open :deep(.menu__list) {
    margin-bottom: var(--sp-2);
  }
  .layout__left--open :deep(.menu__section) {
    margin: 0 0 var(--sp-1);
    padding: var(--sp-3) var(--sp-2) 0;
    border-top: var(--card-border);
  }
  .layout__drawer-widgets {
    display: flex;
    flex-direction: column;
    gap: 0;
  }
  .layout__drawer-widgets :deep(.pcard) {
    margin: 0;
    padding: var(--sp-3) 0 var(--sp-2);
    background: transparent;
    border: 0;
    border-top: var(--card-border);
    border-radius: 0;
  }
  .layout__drawer-widgets :deep(.pcard__head) {
    padding: 0 var(--sp-2) var(--sp-1);
  }
  .layout__drawer-widgets :deep(.pcard__title) {
    color: var(--c-text-muted);
    font-size: var(--fs-small);
    font-weight: bold;
    letter-spacing: 0.4px;
    text-transform: uppercase;
  }
  .layout__drawer-widgets :deep(.item) {
    padding-inline: var(--sp-2);
  }
  .layout__backdrop {
    display: block;
    position: fixed;
    inset: var(--h-navbar) 0 0;
    z-index: 8;
    background: rgba(0, 0, 0, 0.35);
  }
}
@media (max-width: 640px) {
  .layout__cols {
    grid-template-columns: minmax(0, 1fr);
  }
  .layout__left {
    display: none;
  }
  /* Ponsel: drawer modern di sisi kanan penuh tinggi layar, dengan header judul Menu + tombol tutup. */
  .layout .layout__left--open {
    top: 0;
    bottom: 0;
    left: auto;
    right: 0;
    z-index: 30;
    width: min(320px, 86vw);
    padding: 0 var(--sp-3);
    border-right: 0;
    border-left: var(--card-border);
    box-shadow: -8px 0 28px rgba(0, 0, 0, 0.22);
  }
  .layout__drawer-head {
    margin: 0 calc(-1 * var(--sp-3));
  }
  .layout__backdrop {
    display: block;
    inset: 0;
    z-index: 29;
    background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(2px);
    touch-action: none;
  }
  .layout__left--open > :deep(.menu .menu__row) {
    min-height: 40px;
  }
}
</style>
