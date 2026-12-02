<script setup lang="ts">
import { t } from '@fesbuk/shared/i18n'
import { computed, onBeforeUnmount, watch, type ComponentPublicInstance } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import Button from '@/components/Button.vue'
import { belowNavbar, stickyBottom } from '@/helpers/stickyBottom'
import FriendsGrid from '@/modules/friends/components/FriendsGrid.vue'
import ProfileNotes from '@/modules/profile/components/ProfileNotes.vue'
import LifeEvents from '@/modules/profile/components/LifeEvents.vue'
import InfoCards from '@/modules/profile/components/InfoCards.vue'
import ProfileHeader from '@/modules/profile/components/ProfileHeader.vue'
import ProfilePhotoPreview from '@/modules/profile/components/ProfilePhotoPreview.vue'
import ProfileTabs from '@/modules/profile/components/ProfileTabs.vue'
import { useProfileStore } from '@/modules/profile/stores'

const route = useRoute()
const store = useProfileStore()
const isTimeline = computed(() => route.name === 'profile')

function retry() {
  const name = String(route.params.username)
  store.reset()
  void store.load(name)
}

// Kolom info menempel di bawah navbar (hanya ≥901 px, lihat CSS) dan ikut bergulir sampai dasarnya
// terlihat bila lebih tinggi dari layar. Elemennya dibuat ulang tiap profil dimuat, jadi dipasang ulang.
let stopSticky: (() => void) | null = null
function sticky(el: Element | ComponentPublicInstance | null) {
  stopSticky?.()
  stopSticky = el instanceof HTMLElement ? stickyBottom(el, belowNavbar) : null
}
onBeforeUnmount(() => stopSticky?.())

// Memuat saat username di URL berubah (termasuk dari profil satu ke profil lain).
watch(
  () => route.params.username,
  (u) => typeof u === 'string' && void store.load(u),
  { immediate: true },
)
</script>

<template>
  <div class="profile">
    <p v-if="store.state === 'loading'" class="profile__note" role="status">
      {{ t('common.loading') }}
    </p>
    <div v-else-if="store.state === 'unavailable'" class="profile__note">
      <h1 class="profile__title">{{ t('profile.unavailable') }}</h1>
    </div>
    <div v-else-if="store.state === 'error'" class="profile__note" role="alert">
      {{ t('profile.error') }}
      <Button variant="default" @click="retry">{{ t('feed.retry') }}</Button>
    </div>

    <template v-else-if="store.profile">
      <ProfileHeader :profile="store.profile" class="profile__header" />
      <ProfileTabs :profile="store.profile" />
      <div class="profile__body" :class="{ 'profile__body--with-sidebar': isTimeline }">
        <aside v-if="isTimeline" :ref="sticky" class="profile__info">
          <InfoCards :profile="store.profile" />
          <FriendsGrid :profile="store.profile" :friends="store.friends.items" />
          <ProfilePhotoPreview />
          <LifeEvents />
          <ProfileNotes />
        </aside>
        <section class="profile__main"><RouterView /></section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.profile {
  display: flex;
  flex-direction: column;
}
.profile__header {
  margin-bottom: 0; /* tab langsung di bawah cover; foto profil menimpa baris tab */
}
.profile__note {
  padding: var(--sp-4);
  background: var(--c-card);
  border: var(--card-border);
  border-radius: var(--radius);
  color: var(--c-text-muted);
  text-align: center;
}
.profile__title {
  margin: 0;
  font-size: var(--fs-title);
  color: var(--c-text);
}
.profile__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--sp-4);
  margin-top: var(--sp-3);
}
.profile__body--with-sidebar {
  grid-template-columns: calc(var(--w-timeline) - var(--w-feed) - var(--sp-4)) minmax(0, 1fr);
}
.profile__info {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.profile__info,
.profile__main {
  min-width: 0;
}
/* Desktop: kolom info menempel mengikuti gulir; --sticky-top diisi helpers/stickyBottom. */
@media (min-width: 901px) {
  .profile__info {
    position: sticky;
    top: var(--sticky-top, calc(var(--h-navbar) + var(--sp-3)));
    align-self: start;
  }
}
@media (max-width: 900px) {
  .profile__body--with-sidebar {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
