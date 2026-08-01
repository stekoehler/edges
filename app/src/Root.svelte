<script lang="ts">
  import App from './App.svelte'
  import AppErrorBoundary from './lib/components/studio/AppErrorBoundary.svelte'
  import NarrowViewportNotice from './lib/components/studio/NarrowViewportNotice.svelte'
</script>

<AppErrorBoundary>
  <App />
</AppErrorBoundary>
<NarrowViewportNotice />
