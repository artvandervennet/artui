<script lang="ts">
/**
 * Vue layer for `<artui-share>`. It renders the element and its button, with
 * every wording, so the server HTML is complete, and turns the naming rules
 * into vue-tsc errors where it can: wordings, aria-label and aria-labelledby
 * exclude each other, and wordings need "copy" and "copied".
 *
 *   <Share url="/lists/kerst" text="Here is my wishlist." :wordings="{ share: 'Share', copy: 'Copy link', copied: 'Copied' }" />
 *
 * The default slot is the button's text where it never changes. The `icon`
 * slot, and the `share-icon`, `copy-icon` and `copied-icon` slots inside each
 * wording, are decorative. `@share` runs after the link went out, with how.
 * `class` and other attributes go to the `<button>`. The component exposes
 * `share()` and `copy()`.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

/**
 * The button's words per state. `copy` also shows while the field to copy by
 * hand is open, and wherever a wording is missing.
 */
export type ShareWordings = {
  /** Where the browser has a share sheet. Leave it out with `copyOnly`. */
  share?: AccessibleText;
  copy: AccessibleText;
  /** For three seconds after copying. */
  copied: AccessibleText;
};

type ShareOwnProps = {
  /** The address to share; a path is on this site. Default: the canonical URL, else this page. */
  url?: string;
  /** Words that go with the link in the share sheet. */
  text?: string;
  /** A subject for the apps that have one, such as mail. */
  shareTitle?: string;
  /** Always copy, also where there is a share sheet. */
  copyOnly?: boolean;
  /** What screen readers hear after copying. Default "Link copied". */
  copiedLabel?: AccessibleText;
  /** The label of the field to copy by hand. Default "Copy this link". */
  manualLabel?: AccessibleText;
  wordings?: ShareWordings;
  // The layer owns the button's type.
  type?: never;
};

// The default slot names the button when none of these is given.
type ShareNameProps =
  | { wordings?: ShareWordings; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { wordings?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { wordings?: never; 'aria-label'?: never; 'aria-labelledby': string };

type ButtonAttributes = Omit<ButtonHTMLAttributes, keyof ShareOwnProps | 'aria-label' | 'aria-labelledby'>;

export type ShareProps = ShareOwnProps & ShareNameProps & ButtonAttributes;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import '../share-element';

import type { ArtuiShareElement, ShareDetail } from '../share-element';

defineOptions({ inheritAttrs: false });

// The name props and button attributes stay out of the runtime props, so they
// reach the <button> as attributes.
const props = defineProps<ShareOwnProps & /* @vue-ignore */ (ShareNameProps & ButtonAttributes)>();

const emit = defineEmits<{ share: [detail: ShareDetail] }>();

const host = useTemplateRef<ArtuiShareElement>('host');

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file.
const SHARE_WORDING = { 'data-artui-wording': 'share' };
const COPY_WORDING = { 'data-artui-wording': 'copy' };
const COPIED_WORDING = { 'data-artui-wording': 'copied' };

function handleShare(event: Event): void {
  emit('share', (event as CustomEvent<ShareDetail>).detail);
}

defineExpose({
  /** Opens the share sheet; resolves false where there is none. Never copies. */
  share: (): Promise<boolean> => host.value?.share() ?? Promise.resolve(false),
  /** Copies the link; resolves false when it could only show the field to copy by hand. */
  copy: (): Promise<boolean> => host.value?.copy() ?? Promise.resolve(false),
});
</script>

<template>
  <component
    :is="'artui-share'"
    ref="host"
    :url="props.url"
    :text="props.text"
    :share-title="props.shareTitle"
    :copy-only="props.copyOnly ? '' : undefined"
    :copied-label="props.copiedLabel"
    :manual-label="props.manualLabel"
    @artui-share="handleShare"
  >
    <button v-bind="$attrs" type="button" class="artui-share-button">
      <span v-if="$slots.icon" class="artui-share-icon" aria-hidden="true"><slot name="icon" /></span>
      <span v-if="props.wordings" class="artui-share-wordings">
        <span v-if="props.wordings.share" class="artui-share-wording" v-bind="SHARE_WORDING"><span v-if="$slots['share-icon']" class="artui-share-icon" aria-hidden="true"><slot name="share-icon" /></span>{{ props.wordings.share }}</span>
        <span class="artui-share-wording" v-bind="COPY_WORDING"><span v-if="$slots['copy-icon']" class="artui-share-icon" aria-hidden="true"><slot name="copy-icon" /></span>{{ props.wordings.copy }}</span>
        <span class="artui-share-wording" v-bind="COPIED_WORDING"><span v-if="$slots['copied-icon']" class="artui-share-icon" aria-hidden="true"><slot name="copied-icon" /></span>{{ props.wordings.copied }}</span>
      </span>
      <slot v-else />
    </button>
  </component>
</template>
