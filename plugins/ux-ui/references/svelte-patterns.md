# SvelteKit Patterns

Detect the project's Svelte version first (`svelte` in `package.json`).
Never mix Svelte 4 and Svelte 5 idioms in one project.

## Version detection

```bash
# package.json
"svelte": "^5.0.0"   → Svelte 5 (runes)
"svelte": "^4.0.0"   → Svelte 4 (reactivity by assignment)
```

## Component skeleton — Svelte 5

```svelte
<script lang="ts">
  interface Props {
    title: string;
    onAction?: () => void;
    variant?: 'primary' | 'secondary';
  }

  let { title, onAction, variant = 'primary' }: Props = $props();
  let pending = $state(false);
  let label = $derived(pending ? 'Saving…' : title);
</script>

<button
  type="button"
  class="btn btn--{variant}"
  onclick={onAction}
  disabled={pending}
  aria-busy={pending}
>
  {label}
</button>
```

## Component skeleton — Svelte 4

```svelte
<script lang="ts">
  export let title: string;
  export let variant: 'primary' | 'secondary' = 'primary';

  let pending = false;
  $: label = pending ? 'Saving…' : title;
</script>

<button
  type="button"
  class="btn btn--{variant}"
  on:click
  disabled={pending}
  aria-busy={pending}
>
  {label}
</button>
```

## Form actions + `use:enhance`

```svelte
<!-- +page.server.ts -->
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const email = String(data.get('email') ?? '');
    if (!email.includes('@')) {
      return fail(400, { email, error: 'Enter a valid email' });
    }
    // ... persist
    return { success: true };
  }
} satisfies Actions;
```

```svelte
<!-- +page.svelte -->
<script lang="ts">
  import { enhance } from '$app/forms';
  import type { ActionData } from './$types';

  let { form }: { form: ActionData } = $props();
</script>

<form method="POST" use:enhance={({ formData, cancel }) => {
  // optional client-side validation
  return async ({ update, result }) => {
    await update({ reset: false });
  };
}}>
  <label for="email">Email</label>
  <input
    id="email"
    name="email"
    type="email"
    autocomplete="email"
    aria-invalid={form?.error ? 'true' : undefined}
    aria-describedby={form?.error ? 'email-error' : undefined}
  />
  {#if form?.error}
    <p id="email-error" role="alert">{form.error}</p>
  {/if}
  <button type="submit">Sign in</button>
</form>
```

## Loading / pending / error / empty — route level

```
src/routes/items/
├── +page.server.ts     ← load() + actions
├── +page.svelte        ← renders data, form
├── +page.ts            ← optional client-side load
├── loading.svelte      ← (Svelte 5) fallback during navigation
├── +error.svelte       ← custom error boundary
└── +layout.server.ts   ← shared layout data
```

```svelte
<!-- +page.svelte -->
<script lang="ts">
  import type { PageData } from './$types';
  let { data }: { data: PageData } = $props();
</script>

{#if data.items.length === 0}
  <section aria-labelledby="empty-title">
    <h2 id="empty-title">No items yet</h2>
    <p>Create your first item to get started.</p>
    <a class="btn btn--primary" href="/items/new">New item</a>
  </section>
{:else}
  <ul>
    {#each data.items as item (item.id)}
      <li>{item.name}</li>
    {/each}
  </ul>
{/if}
```

## Error boundaries

```svelte
<!-- +error.svelte -->
<script lang="ts">
  import { page } from '$app/state';
</script>

<svelte:head><title>Error — {page.status}</title></svelte:head>

<section aria-labelledby="err-title">
  <h1 id="err-title">{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
  <p>{page.error?.message ?? 'Try again or return home.'}</p>
  <a href="/">Go home</a>
</section>
```

## Async data with `aria-live`

```svelte
<script lang="ts">
  let { search } = $props();
  let results = $state<Item[] | null>(null);
  let status = $state<'idle' | 'loading' | 'error'>('idle');

  $effect(() => {
    status = 'loading';
    fetchResults(search)
      .then(r => { results = r; status = 'idle'; })
      .catch(() => { status = 'error'; });
  });
</script>

<div aria-live="polite" aria-atomic="true">
  {#if status === 'loading'}
    Loading results…
  {:else if status === 'error'}
    Could not load results. <button onclick={() => location.reload()}>Retry</button>
  {:else if results?.length === 0}
    No results for "{search}".
  {:else if results}
    {results.length} results
  {/if}
</div>

<ul>
  {#each results ?? [] as r (r.id)}
    <li>{r.name}</li>
  {/each}
</ul>
```

## Dialog (native)

```svelte
<script lang="ts">
  let dialog: HTMLDialogElement;
</script>

<button type="button" onclick={() => dialog.showModal()}>Open</button>

<dialog bind:this={dialog} aria-labelledby="dlg-title">
  <h2 id="dlg-title">Confirm deletion</h2>
  <p>This cannot be undone.</p>
  <form method="dialog">
    <button type="submit" value="cancel">Cancel</button>
    <button type="submit" value="confirm" class="btn--danger">Delete</button>
  </form>
</dialog>
```

Native `<dialog>` handles: focus trap, Escape to close, focus return, backdrop.
Do not reimplement.

## Navigation — always `<a href>`

```svelte
<!-- ✅ SvelteKit handles prefetch and history -->
<a href="/items/{item.id}">{item.name}</a>

<!-- ❌ Never -->
<div onclick={() => goto(`/items/${item.id}`)}>{item.name}</div>
```

Use `goto()` only for programmatic redirects (e.g., after auth check).

## Do NOT add without approval

- UI kit (Skeleton, Flowbite, shadcn-svelte, DaisyUI)
- Icon pack (lucide, heroicons, phosphor) — use inline SVG until approved
- Font (Inter, Geist, Satoshi) — use system stack until approved
- Animation library (GSAP, Motion One)
- CSS framework change (Tailwind ↔ vanilla)