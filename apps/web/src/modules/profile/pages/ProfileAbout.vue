<script setup lang="ts">
import { t } from '@fesbuk/shared/i18n'
import { Icon } from '@iconify/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import PageCard from '@/components/PageCard.vue'
import { useProfileStore } from '@/modules/profile/stores'
import { formatBirthday } from '@/modules/profile/helpers/birthday'

const store = useProfileStore()
const p = computed(() => store.profile)
const isSelf = computed(() => p.value?.relationship === 'SELF')
const rows = computed(() => {
  const x = p.value
  if (!x) return []
  const out: { key: string; icon: string; text: string }[] = []
  if (x.school)
    out.push({
      key: 'school',
      icon: 'mdi:school-outline',
      text: t('profile.info.studied', { v: x.school }),
    })
  if (x.workplace)
    out.push({
      key: 'work',
      icon: 'mdi:briefcase-outline',
      text: t('profile.info.works', { v: x.workplace }),
    })
  if (x.currentCity)
    out.push({
      key: 'lives',
      icon: 'mdi:home-city-outline',
      text: t('profile.info.lives', { v: x.currentCity }),
    })
  if (x.hometown)
    out.push({
      key: 'from',
      icon: 'mdi:map-marker-outline',
      text: t('profile.info.from', { v: x.hometown }),
    })
  if (x.birthday)
    out.push({ key: 'born', icon: 'mdi:cake-variant-outline', text: formatBirthday(x.birthday) })
  return out
})
</script>

<template>
  <PageCard v-if="p" class="about" :title="t('profile.about.title')" heading="h2">
    <template v-if="isSelf" #actions>
      <RouterLink to="/me/edit">{{ t('profile.about.add') }}</RouterLink>
    </template>
    <p v-if="p.profileInfoVisible === false" class="about__empty">
      {{ t('profile.about.private') }}
    </p>
    <template v-else>
      <!-- Bio ditampilkan sebagai teks, tidak pernah HTML. -->
      <p v-if="p.bio" class="about__bio">{{ p.bio }}</p>
      <ul v-if="rows.length" class="about__list">
        <li v-for="r in rows" :key="r.key" class="about__row">
          <Icon :icon="r.icon" class="about__icon" aria-hidden="true" />
          <span>{{ r.text }}</span>
        </li>
      </ul>
      <p v-if="!p.bio && !rows.length" class="about__empty">{{ t('profile.about.empty') }}</p>
    </template>
  </PageCard>
</template>

<style scoped>
.about__bio {
  margin: 0 0 var(--sp-2);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.about__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.about__row {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  padding: var(--sp-1) 0;
  overflow-wrap: anywhere;
}
.about__icon {
  flex: none;
  margin-top: 1px;
  color: var(--c-text-muted);
  font-size: 16px;
}
.about__empty {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
