<template>
  <div class="min-h-screen overflow-x-clip">
    <SiteNav />
    <slot />
    <footer data-mode="dark" class="space halo !bg-transparent border-t border-border px-[6vw] pb-28 pt-8 text-sm text-muted-foreground md:pb-8">
      © {{ new Date().getFullYear() }} Hardeep Kumar
    </footer>
  </div>
</template>
