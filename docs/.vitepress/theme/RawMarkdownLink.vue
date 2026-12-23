<script setup lang="ts">
import {computed} from 'vue';
import {useData, withBase} from 'vitepress';

/**
 * Link to the unrendered Markdown source of the current page, for copy-pasting to a person or an agent.
 * `aside` shows in the right-hand column on wide screens; `inline` shows above the content where that column is hidden.
 */
defineProps<{placement: 'aside' | 'inline'}>();

const {page} = useData();

// `filePath` is the original source path, unaffected by the README -> index rewrite.
const href = computed(() => withBase(`/raw/${encodeURI(page.value.filePath)}`));
</script>

<template>
  <a class="raw-markdown-link" :class="placement" :href="href" target="_blank" rel="noopener">
    View raw Markdown
  </a>
</template>

<style scoped>
.raw-markdown-link {
  display: inline-block;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.25s;
}
.raw-markdown-link:hover {
  color: var(--vp-c-brand-1);
}
.raw-markdown-link.aside {
  margin-bottom: 12px;
}
.raw-markdown-link.inline {
  margin-bottom: 16px;
}
/* The aside column appears at 1280px; below that the inline copy takes over. */
@media (min-width: 1280px) {
  .raw-markdown-link.inline {
    display: none;
  }
}
</style>
