<template>
  <header class="site-header">
    <nav aria-label="Main">
      <RouterLink class="site-brand" to="/">DotnetSpa</RouterLink>
      <RouterLink to="/dashboard">Dashboard</RouterLink>
    </nav>
  </header>
  <main class="site-main">
    <RouterView />
  </main>
</template>

<style src="../../frontend/comparison.css"></style>
