<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
</script>

<h1>{page.status === 404 ? 'Page not found' : 'Unexpected error'}</h1>
<a href={resolve('/dashboard')}>Back to dashboard</a>
