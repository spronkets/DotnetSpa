<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import '../../../frontend/comparison.css';

  const { children } = $props();
</script>

<svelte:head><title>DotnetSpa - Svelte</title></svelte:head>

<header class="site-header">
  <nav aria-label="Main">
    <a class="site-brand" href={resolve('/')}>DotnetSpa</a>
    <a
      href={resolve('/dashboard')}
      aria-current={page.route.id === '/dashboard' ? 'page' : undefined}
    >
      Dashboard
    </a>
  </nav>
</header>
<main class="site-main">{@render children()}</main>
