<script lang="ts">
  import { onMount } from 'svelte'
  import { networkManager } from '../network/socket'

  const localPlayMode = import.meta.env.VITE_LOCAL_PLAY === '1'
  let lastSavedAt = $state<number | null>(null)

  function formatSavedAt(timestamp: number): string {
    return new Date(timestamp).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  onMount(() => networkManager.saveCompleted.on((savedAtMs) => {
    lastSavedAt = savedAtMs
  }))
</script>

{#if localPlayMode}
  <div class="local-save-indicator" aria-live="polite">
    {#if lastSavedAt === null}
      자동 저장 준비됨
    {:else}
      저장됨 {formatSavedAt(lastSavedAt)}
    {/if}
  </div>
{/if}

<style>
  .local-save-indicator {
    position: fixed;
    top: 52px;
    right: 12px;
    z-index: 1000;
    padding: 5px 8px;
    border: 1px solid rgba(192, 222, 170, 0.42);
    border-radius: 6px;
    background: rgba(12, 24, 20, 0.8);
    color: #d8f0c8;
    font-family: 'Noto Sans KR', sans-serif;
    font-size: 12px;
    pointer-events: none;
  }
</style>
