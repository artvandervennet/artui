<script setup lang="ts">
/**
 * Multi mode: holds the options. `<Select multiple>` reads its slot like
 * SelectControl's, so this never renders on its own.
 */
defineSlots<{ default?: () => unknown }>();

throw new Error('[artui] <SelectContent> must be a direct child of <Select multiple>.');
</script>
