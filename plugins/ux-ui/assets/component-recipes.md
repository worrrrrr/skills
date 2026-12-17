# Component Recipes — Copy-Paste Ready

All recipes use tokens from `assets/app.css`. Assumes Svelte 5 (runes).
Svelte 4 equivalent noted where different.

## 1. Primary button

```svelte
<script lang="ts">
  interface Props {
    onclick?: () => void;
    pending?: boolean;
    disabled?: boolean;
  }
  let { onclick, pending = false, disabled = false }: Props = $props();
</script>

<button
  type="button"
  class="btn"
  {onclick}
  disabled={disabled || pending}
  aria-busy={pending}
>
  {#if pending}<span class="spinner" aria-hidden="true"></span>{/if}
  {pending ? 'Saving…' : 'Save'}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 44px;
    padding: 0 var(--space-4);
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: var(--weight-semibold);
    cursor: pointer;
    transition: background-color var(--duration-fast) var(--ease-out),
                transform var(--duration-fast) var(--ease-out);
  }
  .btn:hover:not(:disabled) { background: var(--color-accent-hover); }
  .btn:active:not(:disabled) { background: var(--color-accent-pressed); }
  .btn:disabled { opacity: 0.6; cursor: not-allowed; }

  .spinner {
    width: 1em;
    height: 1em;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: var(--radius-full);
    animation: spin 0.6s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media (prefers-reduced-motion: reduce) {
    .spinner { animation: none; border-right-color: currentColor; }
  }
</style>
```

## 2. Text field with label + error

```svelte
<script lang="ts">
  interface Props {
    id: string;
    label: string;
    value?: string;
    error?: string;
    type?: string;
    autocomplete?: string;
  }
  let {
    id, label, value = '', error, type = 'text', autocomplete
  }: Props = $props();
</script>

<div class="field">
  <label for={id}>{label}</label>
  <input
    {id}
    {type}
    {autocomplete}
    bind:value
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={error ? `${id}-error` : undefined}
  />
  {#if error}
    <p id="{id}-error" class="error" role="alert">{error}</p>
  {/if}
</div>

<style>
  .field { display: grid; gap: var(--space-1); }
  label { font-size: var(--text-sm); font-weight: var(--weight-medium); }
  input {
    min-height: 44px;
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-raised);
    transition: border-color var(--duration-fast) var(--ease-out);
  }
  input:hover { border-color: var(--color-border-strong); }
  input[aria-invalid="true"] { border-color: var(--color-danger); }
  .error { color: var(--color-danger); font-size: var(--text-sm); }
</style>
```

## 3. Card with proper elevation

```svelte
<article class="card">
  <header>
    <h3>Invoice #1234</h3>
    <span class="status">Paid</span>
  </header>
  <p>Due Jan 15, 2026</p>
  <footer>
    <a href="/invoices/1234">View</a>
    <button type="button">Download</button>
  </footer>
</article>

<style>
  .card {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-6);
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    transition: border-color var(--duration-fast) var(--ease-out);
  }
  .card:hover { border-color: var(--color-border-strong); }
  .card header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-3);
  }
  .card header h3 { font-size: var(--text-lg); }
  .status {
    font-size: var(--text-sm);
    color: var(--color-success);
    font-weight: var(--weight-semibold);
  }
  .card footer {
    display: flex;
    gap: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }
</style>
```

## 4. Empty state

```svelte
<section class="empty" aria-labelledby="empty-title">
  <svg width="48" height="48" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M4 7h16v13H4z M4 7l2-4h12l2 4" />
  </svg>
  <h2 id="empty-title">No invoices yet</h2>
  <p>Create your first invoice to get paid.</p>
  <a class="btn btn--primary" href="/invoices/new">New invoice</a>
</section>

<style>
  .empty {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    padding: var(--space-16) var(--space-6);
    text-align: center;
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-lg);
  }
  .empty svg { color: var(--color-text-subtle); }
  .empty h2 { font-size: var(--text-xl); }
  .empty p { color: var(--color-text-muted); max-width: 40ch; }
</style>
```

## 5. Error boundary content

```svelte
<section class="error" role="alert" aria-labelledby="err-title">
  <h2 id="err-title">Couldn't load invoices</h2>
  <p>Check your connection and try again.</p>
  <div class="actions">
    <button type="button" class="btn" onclick={() => location.reload()}>Retry</button>
    <a href="/">Go home</a>
  </div>
</section>
```

## 6. Skeleton (matches final dimensions)

```svelte
<div class="skeleton-row" aria-hidden="true">
  <div class="skeleton" style="width: 60%; height: 1.25rem;"></div>
  <div class="skeleton" style="width: 40%; height: 1rem;"></div>
</div>

<style>
  .skeleton {
    background: var(--color-surface-sunken);
    border-radius: var(--radius-sm);
  }
  @media (prefers-reduced-motion: no-preference) {
    .skeleton {
      background: linear-gradient(
        90deg,
        var(--color-surface-sunken) 0%,
        var(--color-border) 50%,
        var(--color-surface-sunken) 100%
      );
      background-size: 200% 100%;
      animation: shimmer 1.4s linear infinite;
    }
    @keyframes shimmer { to { background-position: -200% 0; } }
  }
</style>
```

## 7. Site header with skip link

```svelte
<!-- +layout.svelte -->
<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header">
  <div class="container">
    <a href="/" class="brand">App</a>
    <nav aria-label="Primary">
      <ul>
        <li><a href="/invoices">Invoices</a></li>
        <li><a href="/clients">Clients</a></li>
        <li><a href="/settings">Settings</a></li>
      </ul>
    </nav>
  </div>
</header>

<main id="main" tabindex="-1">
  {@render children()}
</main>

<style>
  .site-header {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
  }
  .site-header .container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 64px;
    gap: var(--space-6);
  }
  .brand {
    font-weight: var(--weight-bold);
    color: var(--color-text);
    text-decoration: none;
  }
  nav ul {
    display: flex;
    gap: var(--space-4);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  nav a {
    color: var(--color-text-muted);
    text-decoration: none;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    transition: color var(--duration-fast) var(--ease-out);
  }
  nav a:hover { color: var(--color-text); }
</style>
```

## 8. Native dialog (confirm delete)

```svelte
<script lang="ts">
  let dialog: HTMLDialogElement;
</script>

<button type="button" class="btn btn--danger" onclick={() => dialog.showModal()}>
  Delete
</button>

<dialog bind:this={dialog} aria-labelledby="confirm-title">
  <h2 id="confirm-title">Delete invoice?</h2>
  <p>This cannot be undone. The invoice and its line items will be removed.</p>
  <form method="dialog">
    <button type="submit" value="cancel" class="btn">Cancel</button>
    <button type="submit" value="confirm" class="btn btn--danger">Delete</button>
  </form>
</dialog>
```

## 9. Responsive grid

```svelte
<ul class="grid">
  {#each items as item (item.id)}
    <li>{/* card */}</li>
  {/each}
</ul>

<style>
  .grid {
    display: grid;
    gap: var(--space-6);
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    list-style: none;
    padding: 0;
    margin: 0;
  }
</style>
```

## 10. Status banner (async feedback)

```svelte
{#if message}
  <div class="banner" role="status" aria-live="polite">
    {message}
  </div>
{/if}

<style>
  .banner {
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-raised);
    font-size: var(--text-sm);
  }
</style>
```

## 11. Table (accessible)

```svelte
<table>
  <caption>Invoices — last 30 days</caption>
  <thead>
    <tr>
      <th scope="col">Invoice</th>
      <th scope="col">Client</th>
      <th scope="col" style="text-align: end;">Amount</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    {#each invoices as inv (inv.id)}
      <tr>
        <th scope="row">{inv.number}</th>
        <td>{inv.client}</td>
        <td style="text-align: end;">{inv.amount}</td>
        <td>{inv.status}</td>
      </tr>
    {/each}
  </tbody>
</table>
```

## 12. Two-column form (progressive)

```svelte
<form method="POST" use:enhance>
  <fieldset>
    <legend>Client details</legend>
    <div class="grid-2">
      <Field id="name" label="Name" autocomplete="name" />
      <Field id="email" label="Email" type="email" autocomplete="email" />
    </div>
  </fieldset>
  <button type="submit" class="btn">Save client</button>
</form>

<style>
  fieldset {
    border: 0;
    padding: 0;
    margin: 0 0 var(--space-6);
    display: grid;
    gap: var(--space-4);
  }
  legend {
    padding: 0;
    font-weight: var(--weight-semibold);
    margin-bottom: var(--space-3);
  }
  .grid-2 {
    display: grid;
    gap: var(--space-4);
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  }
</style>
```