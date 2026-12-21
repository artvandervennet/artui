/**
 * Public entry point for `@artui/registry` when consumed inside the monorepo
 * (e.g. by the docs site). End users do NOT install this package; they
 * receive copy-pasted source files via `artui add`. This export only exists
 * so the documentation site can render real components in MDX.
 */

export { Image } from './components/image/react/image';
export type { ImageProps } from './components/image/react/image';

export { Button } from './components/button/react/button';
export type { ButtonProps } from './components/button/react/button';
export type { ArtuiButtonElement, ButtonText } from './components/button/button-element';

export { Datepicker } from './components/datepicker/react/datepicker';
export type { DatepickerProps } from './components/datepicker/react/datepicker';
export { WEEKDAY_NAMES } from './components/datepicker/datepicker-dates';
export type { WeekdayName } from './components/datepicker/datepicker-dates';

export { Dialog, DialogTrigger } from './components/dialog/react/dialog';
export type { DialogProps, DialogTriggerProps } from './components/dialog/react/dialog';

export { DropdownMenu } from './components/dropdown-menu/react/dropdown-menu';

export { ErrorSummary } from './components/error-summary/react/error-summary';
export type { ErrorSummaryError, ErrorSummaryHeadingLevel, ErrorSummaryProps } from './components/error-summary/react/error-summary';
export type { ArtuiErrorSummaryElement } from './components/error-summary/error-summary-element';

export { Accordion } from './components/accordion/react/accordion';
export type { AccordionProps, AccordionItemProps, AccordionHeaderProps, AccordionTriggerProps, AccordionPanelProps } from './components/accordion/react/accordion';

export { Slider } from './components/slider/react/slider';
export type { SliderProps, SliderThumbDescriptor } from './components/slider/react/slider';

export { Select } from './components/select/react/select';

export { Card } from './components/card/react/card';
export type { CardLinkProps, CardProps } from './components/card/react/card';

export { Nav } from './components/nav/react/nav';
export type { NavItemProps, NavLabel, NavLinksProps, NavProps, NavToggleProps } from './components/nav/react/nav';
export type { NavCurrentChangeDetail, NavOpenChangeDetail } from './components/nav/nav-element';

export { Breadcrumb } from './components/breadcrumb/react/breadcrumb';
export type { BreadcrumbItemProps, BreadcrumbLabel, BreadcrumbProps } from './components/breadcrumb/react/breadcrumb';

export { NumberField } from './components/number-field/react/number-field';
export type { NumberFieldProps, NumberFieldStepButtons } from './components/number-field/react/number-field';
export type { ArtuiNumberFieldElement, NumberFieldChangeDetail, NumberFieldValidity } from './components/number-field/number-field-element';

export { FileUpload } from './components/file-upload/react/file-upload';
export type { FileUploadProps } from './components/file-upload/react/file-upload';
export type { ArtuiFileUploadElement, FileUploadChangeDetail, FileUploadMessage } from './components/file-upload/file-upload-element';

export { Pagination } from './components/pagination/react/pagination';
export type { PagePattern, PaginationLabel, PaginationProps } from './components/pagination/react/pagination';
export type { ArtuiPaginationElement, PaginationPageChangeDetail } from './components/pagination/pagination-element';
export { getPageItems } from './components/pagination/pagination-pages';
export type { PageItem, PageRange } from './components/pagination/pagination-pages';

export { Password } from './components/password/react/password';
export type { PasswordAutoComplete, PasswordProps } from './components/password/react/password';

export { Scheme } from './components/scheme/react/scheme';
export type { SchemeButtonLabel, SchemeChoiceProps, SchemeProps } from './components/scheme/react/scheme';
export { SCHEME_SCRIPT, SCHEMES, getSchemeScript } from './components/scheme/scheme-script';
export type { SchemeScriptOptions, SchemeValue } from './components/scheme/scheme-script';

export { Share } from './components/share/react/share';
export type { ShareProps, ShareWordingIcons, ShareWordings } from './components/share/react/share';
export type { ArtuiShareElement, ShareDetail, ShareState, ShareVia } from './components/share/share-element';

export { SkipLink } from './components/skip-link/react/skip-link';
export type { SkipLinkHref, SkipLinkProps, SkipLinkText } from './components/skip-link/react/skip-link';

export { Disclosure } from './components/disclosure/react/disclosure';
export type { DisclosureProps, DisclosureSummary } from './components/disclosure/react/disclosure';
export type { DisclosureOpenChangeDetail, DisclosureState } from './components/disclosure/disclosure-element';

export { Switch } from './components/switch/react/switch';
export type { SwitchProps, SwitchStateText } from './components/switch/react/switch';

export { Progress } from './components/progress/react/progress';
export type { ProgressProps } from './components/progress/react/progress';

export { Meter } from './components/meter/react/meter';
export type { MeterProps } from './components/meter/react/meter';

export { OptionGroup } from './components/option-group/react/option-group';
export type { OptionGroupOptionProps, OptionGroupProps } from './components/option-group/react/option-group';
export type { ArtuiOptionGroupElement, OptionGroupChangeDetail } from './components/option-group/option-group-element';

export { Field } from './components/field/react/field';
export type { FieldControlProps, FieldProps } from './components/field/react/field';

export { Toggle, ToggleGroup, ToggleGroupItem } from './components/toggle/react/toggle';
export type { ToggleProps, ToggleGroupProps, ToggleGroupItemProps } from './components/toggle/react/toggle';
export type { ArtuiToggleElement, PressedChangeDetail } from './components/toggle/toggle-element';
export type { ArtuiToggleGroupElement, ValueChangeDetail } from './components/toggle/toggle-group-element';

export { Toolbar } from './components/toolbar/react/toolbar';
export type { ToolbarGroupProps, ToolbarProps, ToolbarSeparatorProps } from './components/toolbar/react/toolbar';
export type { ArtuiToolbarElement, ToolbarOrientation } from './components/toolbar/toolbar-element';

export { Combobox } from './components/combobox/react/combobox';
export type { ComboboxGroupProps, ComboboxInputType, ComboboxOptionProps, ComboboxProps, ResultsMessage } from './components/combobox/react/combobox';
export type { ArtuiComboboxElement, QueryChangeDetail as ComboboxQueryChangeDetail, ValueChangeDetail as ComboboxValueChangeDetail } from './components/combobox/combobox-element';

export { Tabs } from './components/tabs/react/tabs';
export type { TabsListProps, TabsPanelProps, TabsProps, TabsTabProps } from './components/tabs/react/tabs';
export type { TabsActivation, TabsChangeDetail, TabsOrientation } from './components/tabs/tabs-element';

export { Table } from './components/table/react/table';
export type { SortPattern, TableCellProps, TableColumnHeaderProps, TableHeaderContent, TableProps, TableRowHeaderProps, TableRowProps, TableSectionProps } from './components/table/react/table';
export type { ArtuiTableElement, SortDirection, TableSortChangeDetail } from './components/table/table-element';

export { Popover, PopoverTrigger } from './components/popover/react/popover';
export type { PopoverProps, PopoverSemanticsProps, PopoverTriggerProps } from './components/popover/react/popover';
export type { ArtuiPopoverElement, PopoverOpenChangeDetail, PopoverPlacement } from './components/popover/popover-element';

export { ToastProvider, useToast } from './components/toast/react/toast';
export { toast } from './components/toast/toast-element';
export type {
  ToastAction,
  ToastApi,
  ToastHandle,
  ToastOptions,
  ToastPosition,
  ToastShortcutOptions,
  ToastType,
} from './components/toast/toast-element';
export type { ToastProviderProps } from './components/toast/react/toast';

export { Tooltip } from './components/tooltip/react/tooltip';
export type { TooltipProps } from './components/tooltip/react/tooltip';
export type { ArtuiTooltipElement, TooltipKind } from './components/tooltip/tooltip-element';

export { Tree } from './components/tree/react/tree';
export type { TreeItemProps, TreeProps } from './components/tree/react/tree';
export type {
  ArtuiTreeElement,
  TreeExpandedChangeDetail,
  TreeSelectionChangeDetail,
  TreeSelectionMode,
} from './components/tree/tree-element';
