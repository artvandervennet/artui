<script lang="ts">
/**
 * Multi mode: the field's name, placeholder and buttons. `<Select multiple>`
 * reads these props and the slot from its direct child, so this never
 * renders on its own.
 *
 * The slot is a visible `<label>` for the field; for a field without one,
 * pass `aria-label` or `aria-labelledby` instead, never both.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type ControlNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type ControlOwnProps = {
  /** Placeholder shown inside the field when nothing is selected. */
  placeholder?: string;
  /** Customise each chip's remove-button accessible name. Defaults to `Remove ${label}`. */
  removeLabel?: (label: string) => string;
  /** Render a "Clear all" button when true and at least one option is selected. */
  showClearAll?: boolean;
  /** Accessible name for the clear-all button. Defaults to "Clear all selections". */
  clearAllLabel?: string;
};

export type SelectControlProps = ControlOwnProps & ControlNameProps;
</script>

<script setup lang="ts">
defineProps<SelectControlProps>();
defineSlots<{ default?: () => unknown }>();

throw new Error('[artui] <SelectControl> must be a direct child of <Select multiple>.');
</script>
