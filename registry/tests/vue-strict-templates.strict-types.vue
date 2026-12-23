<!--
  Type-only test file, checked by the strictTemplates run of
  `pnpm typecheck:vue` only. Without strictTemplates vue-tsc lets an unknown
  attribute or listener through to the root element, as Vue does at runtime;
  React's types reject it. Every line marked @vue-expect-error MUST be an
  error under strictTemplates. Each differs from a valid use in one unknown
  prop only.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Accordion from '../components/accordion/vue/accordion.vue';
import Breadcrumb from '../components/breadcrumb/vue/breadcrumb.vue';
import Button from '../components/button/vue/button.vue';
import Card from '../components/card/vue/card.vue';
import CardLink from '../components/card/vue/card-link.vue';
import Combobox from '../components/combobox/vue/combobox.vue';
import Datepicker from '../components/datepicker/vue/datepicker.vue';
import Dialog from '../components/dialog/vue/dialog.vue';
import Disclosure from '../components/disclosure/vue/disclosure.vue';
import DropdownMenu from '../components/dropdown-menu/vue/dropdown-menu.vue';
import DropdownMenuBar from '../components/dropdown-menu/vue/dropdown-menu-bar.vue';
import ErrorSummary from '../components/error-summary/vue/error-summary.vue';
import Field from '../components/field/vue/field.vue';
import FileUpload from '../components/file-upload/vue/file-upload.vue';
import Image from '../components/image/vue/image.vue';
import Meter from '../components/meter/vue/meter.vue';
import Nav from '../components/nav/vue/nav.vue';
import NumberField from '../components/number-field/vue/number-field.vue';
import OptionGroup from '../components/option-group/vue/option-group.vue';
import Pagination from '../components/pagination/vue/pagination.vue';
import Password from '../components/password/vue/password.vue';
import Popover from '../components/popover/vue/popover.vue';
import Progress from '../components/progress/vue/progress.vue';
import Scheme from '../components/scheme/vue/scheme.vue';
import Select from '../components/select/vue/select.vue';
import SelectOption from '../components/select/vue/select-option.vue';
import Share from '../components/share/vue/share.vue';
import SkipLink from '../components/skip-link/vue/skip-link.vue';
import Slider from '../components/slider/vue/slider.vue';
import Switch from '../components/switch/vue/switch.vue';
import Table from '../components/table/vue/table.vue';
import TableColumnHeader from '../components/table/vue/table-column-header.vue';
import TableSelectCell from '../components/table/vue/table-select-cell.vue';
import Tabs from '../components/tabs/vue/tabs.vue';
import Toaster from '../components/toast/vue/toaster.vue';
import Tooltip from '../components/tooltip/vue/tooltip.vue';
import Tree from '../components/tree/vue/tree.vue';
import TreeItem from '../components/tree/vue/tree-item.vue';

const date = ref<Date | null>(null);
const open = ref(false);
</script>

<template>
  <!-- @vue-expect-error Accordion has no collapsible prop -->
  <Accordion :heading-level="3" collapsible />

  <!-- @vue-expect-error Breadcrumb has no separator prop: the separator token sets it -->
  <Breadcrumb aria-label="Breadcrumb" separator="›" />

  <!-- @vue-expect-error Button has no variant prop: style it with the tokens -->
  <Button label="Save" variant="primary" />

  <!-- @vue-expect-error Button has no href prop: a link is an <a> -->
  <Button label="New list" href="/lists/new" />

  <!-- @vue-expect-error Card has no href prop: the link carries it -->
  <Card href="/projects"><h3><CardLink href="/projects">Projects</CardLink></h3></Card>

  <!-- @vue-expect-error Combobox has no searchable prop -->
  <Combobox label="City" searchable />

  <!-- @vue-expect-error Datepicker has no format prop -->
  <Datepicker v-model="date" label="Date" format="dd/MM/yyyy" />

  <!-- @vue-expect-error Dialog has no modal prop: it is always modal -->
  <Dialog :open="open" title="Settings" modal @close="open = false" />

  <!-- @vue-expect-error an alert Dialog needs cancel-label: focus starts on the cancel button -->
  <Dialog alert :open="open" title="Delete project?" description="Its files are removed for good." @close="open = false" />

  <!-- @vue-expect-error Disclosure has no animated prop -->
  <Disclosure summary="Show filters" animated>Colour and size</Disclosure>

  <!-- @vue-expect-error DropdownMenu has no placement prop -->
  <DropdownMenu placement="bottom" />

  <!-- @vue-expect-error DropdownMenuBar has no orientation prop: a menubar is horizontal -->
  <DropdownMenuBar aria-label="Document" orientation="vertical" />

  <!-- @vue-expect-error ErrorSummary has no auto-focus prop: it always takes focus after a failed submit -->
  <ErrorSummary heading="There is a problem" auto-focus />

  <!-- @vue-expect-error Field has no required prop: the control carries it -->
  <Field label="Email" required><input type="email" autocomplete="email"></Field>

  <!-- @vue-expect-error FileUpload has no upload-url prop: it selects files, the app uploads them -->
  <FileUpload aria-labelledby="documents-label" upload-url="/upload" />

  <!-- @vue-expect-error FileUpload has no max-size-mb prop: max-size is in bytes -->
  <FileUpload aria-labelledby="documents-label" :max-size-mb="5" />

  <!-- @vue-expect-error Image has no caption prop -->
  <Image src="/x.jpg" alt="Team photo from May 2026" caption="The team" />

  <!-- @vue-expect-error Meter has no status prop: low, high and optimum set the range it is in -->
  <Meter label="Disk used" :value="80" :max="100" status="warning" />

  <!-- @vue-expect-error Nav has no sticky prop -->
  <Nav aria-label="Main" sticky />

  <!-- @vue-expect-error NumberField has no precision prop: step sets the decimals -->
  <NumberField aria-labelledby="price-label" :step="0.01" :precision="2" />

  <!-- @vue-expect-error NumberField has no format prop: the locale writes the number -->
  <NumberField aria-labelledby="price-label" locale="nl-BE" format="0,00" />

  <!-- @vue-expect-error OptionGroup has no columns prop -->
  <OptionGroup legend="Toppings" multiple :columns="2" />

  <!-- @vue-expect-error OptionGroup has no size prop -->
  <OptionGroup legend="Delivery" size="small" />

  <!-- @vue-expect-error Pagination has no total prop: page-count is the number of pages -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="(page) => `?page=${page}`" :total="120" />

  <!-- @vue-expect-error Pagination has no disabled prop: at the ends Previous and Next hold their place, dimmed -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="(page) => `?page=${page}`" disabled />

  <!-- @vue-expect-error Password has no strength prop -->
  <Password label="Password" autocomplete="current-password" strength />

  <!-- @vue-expect-error Popover has no modal prop -->
  <Popover id="delivery" modal>Delivered on Tuesday.</Popover>

  <!-- @vue-expect-error Progress has no indeterminate prop: leave value out -->
  <Progress label="Loading results" indeterminate />

  <!-- @vue-expect-error Scheme has no theme prop -->
  <Scheme theme="dark" />

  <!-- @vue-expect-error Select has no searchable prop -->
  <Select aria-label="Country" searchable><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error Share has no network prop -->
  <Share network="mastodon">Share</Share>

  <!-- @vue-expect-error SkipLink has no visible prop: it shows while it has focus -->
  <SkipLink href="#main" label="Skip to main content" visible />

  <!-- @vue-expect-error Slider has no marks prop -->
  <Slider aria-label="Volume" :marks="[0, 50, 100]" />

  <!-- @vue-expect-error Switch has no variant prop -->
  <Switch label="Notifications" variant="ios" />

  <!-- @vue-expect-error Table has no striped prop: the --artui-table-stripe-bg token sets it -->
  <Table caption="Planets" striped />

  <!-- @vue-expect-error Table has no rows prop: write the rows as TableRow children -->
  <Table caption="Planets" :rows="[]" />

  <!-- @vue-expect-error TableColumnHeader has no sort-direction prop: the sort of Table sets aria-sort -->
  <TableColumnHeader sort-direction="ascending">Moons</TableColumnHeader>

  <!-- @vue-expect-error TableSelectCell has no checked prop: the selected-rows of Table checks it -->
  <TableSelectCell row-key="mars" :checked="true" />

  <!-- @vue-expect-error Tabs has no variant prop -->
  <Tabs default-value="profile" variant="pills" />

  <!-- @vue-expect-error a toggle Button has no variant prop -->
  <Button :pressed="false" label="Like" variant="outline" />

  <!-- @vue-expect-error Toaster has no theme prop -->
  <Toaster theme="dark" />


  <!-- @vue-expect-error Tooltip has no placement prop: it sits above the control and flips below -->
  <Tooltip kind="label" text="Bold" placement="bottom"><button type="button" /></Tooltip>

  <!-- @vue-expect-error Tooltip has no delay prop -->
  <Tooltip kind="label" text="Bold" :delay="0"><button type="button" /></Tooltip>

  <!-- @vue-expect-error Tree has no lazy loading in this version -->
  <Tree aria-label="Files" :load-children="() => []" />

  <!-- @vue-expect-error TreeItem has no checkbox: select with selection-mode="multiple" -->
  <TreeItem value="a" checkbox>A</TreeItem>
</template>
