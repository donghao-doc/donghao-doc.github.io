# Sass/SCSS

<div>
  <a
    class="no-icon"
    :class="$style.linkCard"
    href="https://www.yuque.com/barrydong/sass"
    target="_blank"
    rel="noopener noreferrer"
  >
    <span :class="$style.linkIcon" aria-hidden="true">S</span>
    <span :class="$style.linkContent">
      <span :class="$style.linkTitle">语雀 Sass/SCSS</span>
      <span :class="$style.linkDescription">语雀原文 · 新窗口打开</span>
    </span>
    <span :class="$style.linkArrow" aria-hidden="true">↗</span>
  </a>
</div>

<style module>
:global(.vp-doc) .linkCard {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  max-width: 480px;
  margin: 24px 0;
  padding: 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: border-color 0.2s, background-color 0.2s;
}

:global(.vp-doc) .linkCard:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

:global(.vp-doc) .linkCard:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 4px;
}

.linkIcon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-family: var(--vp-font-family-mono);
  font-size: 24px;
  font-weight: 600;
}

.linkContent {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.linkTitle {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.linkDescription {
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
}

.linkArrow {
  flex-shrink: 0;
  color: var(--vp-c-brand-1);
  font-size: 22px;
  line-height: 1;
}

@media (prefers-reduced-motion: reduce) {
  :global(.vp-doc) .linkCard {
    transition: none;
  }
}
</style>
