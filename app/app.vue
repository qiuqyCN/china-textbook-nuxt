<script setup lang="ts">
const { public: { umamiScriptUrl, umamiWebsiteId } } = useRuntimeConfig()

useHead({
  script: [
    {
      innerHTML: `(function(){try{var t=localStorage.getItem('textbook-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
    },
    ...(umamiScriptUrl && umamiWebsiteId
      ? [{
          src: umamiScriptUrl,
          defer: true,
          'data-website-id': umamiWebsiteId,
        }]
      : []),
  ],
})
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
