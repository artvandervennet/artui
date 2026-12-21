import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { AccordionPlayground } from '@/components/accordion-playground';
import { BreadcrumbPlayground } from '@/components/breadcrumb-playground';
import { ButtonPlayground } from '@/components/button-playground';
import { CardPlayground } from '@/components/card-playground';
import { ComboboxPlayground } from '@/components/combobox-playground';
import { DatepickerPlayground } from '@/components/datepicker-playground';
import {
  AccordionControlledDemo,
  AccordionDisabledItemDemo,
  AccordionMultiExpandDemo,
  AccordionUsageDemo,
} from '@/components/demos/accordion-demos';
import {
  BreadcrumbCollapsedDemo,
  BreadcrumbSeparatorDemo,
  BreadcrumbUsageDemo,
} from '@/components/demos/breadcrumb-demos';
import {
  ButtonDisabledDemo,
  ButtonIconDemo,
  ButtonPendingDemo,
  ButtonUsageDemo,
} from '@/components/demos/button-demos';
import {
  CardLinkOutsideHeadingDemo,
  CardUsageDemo,
  CardWithControlsDemo,
} from '@/components/demos/card-demos';
import {
  ComboboxAsyncDemo,
  ComboboxFreeTextDemo,
  ComboboxGroupsDemo,
  ComboboxTranslatedDemo,
  ComboboxUsageDemo,
} from '@/components/demos/combobox-demos';
import {
  DatepickerDisableDatesDemo,
  DatepickerExternalErrorDemo,
  DatepickerLocaleDemo,
  DatepickerMinMaxDemo,
  DatepickerUsageDemo,
  DatepickerWeekStartDemo,
} from '@/components/demos/datepicker-demos';
import {
  DialogAlertDemo,
  DialogDescriptionDemo,
  DialogExternalLabelDemo,
  DialogInitialFocusDemo,
  DialogNoBackdropDismissDemo,
  DialogUsageDemo,
} from '@/components/demos/dialog-demos';
import {
  DisclosureControlledDemo,
  DisclosureGroupDemo,
  DisclosureHeadingDemo,
  DisclosureShowMoreDemo,
  DisclosureUsageDemo,
} from '@/components/demos/disclosure-demos';
import {
  DropdownMenuBarDemo,
  DropdownMenuContextDemo,
  DropdownMenuControlledDemo,
  DropdownMenuDisabledItemsDemo,
  DropdownMenuSubmenuDemo,
  DropdownMenuUsageDemo,
} from '@/components/demos/dropdown-menu-demos';
import {
  ErrorSummaryServerDemo,
  ErrorSummaryUsageDemo,
} from '@/components/demos/error-summary-demos';
import {
  FieldCounterDemo,
  FieldDisabledDemo,
  FieldPasswordDemo,
  FieldServerErrorDemo,
  FieldTranslatedDemo,
  FieldUsageDemo,
} from '@/components/demos/field-demos';
import {
  FileUploadDropAreaDemo,
  FileUploadFormDemo,
  FileUploadTranslatedDemo,
  FileUploadUsageDemo,
} from '@/components/demos/file-upload-demos';
import { ImageDecorativeDemo, ImageUsageDemo } from '@/components/demos/image-demos';
import { MeterStrengthDemo, MeterUsageDemo } from '@/components/demos/meter-demos';
import { NavFoldedDemo, NavSpyDemo, NavUsageDemo } from '@/components/demos/nav-demos';
import {
  NumberFieldControlledDemo,
  NumberFieldFormDemo,
  NumberFieldTranslatedDemo,
  NumberFieldUnitDemo,
  NumberFieldUsageDemo,
} from '@/components/demos/number-field-demos';
import {
  OptionGroupCardsDemo,
  OptionGroupErrorDemo,
  OptionGroupHorizontalDemo,
  OptionGroupLimitDemo,
  OptionGroupMultipleDemo,
  OptionGroupRequiredDemo,
  OptionGroupSelectAllDemo,
  OptionGroupTranslatedDemo,
  OptionGroupUsageDemo,
} from '@/components/demos/option-group-demos';
import {
  PaginationButtonsDemo,
  PaginationTranslatedDemo,
  PaginationUsageDemo,
} from '@/components/demos/pagination-demos';
import {
  PasswordDisabledDemo,
  PasswordNewPasswordDemo,
  PasswordTranslatedDemo,
  PasswordUsageDemo,
} from '@/components/demos/password-demos';
import {
  PopoverDialogDemo,
  PopoverGroupDemo,
  PopoverSharedDemo,
  PopoverUsageDemo,
} from '@/components/demos/popover-demos';
import { ProgressRegionDemo, ProgressUsageDemo } from '@/components/demos/progress-demos';
import {
  SchemeChoiceDemo,
  SchemeUsageDemo,
  SchemeWordingDemo,
} from '@/components/demos/scheme-demos';
import {
  SelectClearAllDemo,
  SelectGroupsDemo,
  SelectMultiDemo,
  SelectRemoveLabelDemo,
  SelectUsageDemo,
} from '@/components/demos/select-demos';
import { ShareCopyOnlyDemo, ShareIconDemo, ShareUsageDemo } from '@/components/demos/share-demos';
import { SkipLinkUsageDemo } from '@/components/demos/skip-link-demos';
import {
  SliderControlledDemo,
  SliderRangeDemo,
  SliderUsageDemo,
  SliderVerticalDemo,
} from '@/components/demos/slider-demos';
import {
  SwitchDisabledDemo,
  SwitchPendingDemo,
  SwitchStateTextDemo,
  SwitchUsageDemo,
} from '@/components/demos/switch-demos';
import {
  TableRowHeadersDemo,
  TableSortableDemo,
  TableSortRowsDemo,
  TableUsageDemo,
  TableWideDemo,
} from '@/components/demos/table-demos';
import {
  TabsControlledDemo,
  TabsDisabledDemo,
  TabsUsageDemo,
  TabsVerticalDemo,
} from '@/components/demos/tabs-demos';
import {
  ToastAwaitingDismissalDemo,
  ToastFullOptionsDemo,
  ToastUsageDemo,
} from '@/components/demos/toast-demos';
import {
  ToggleGroupDemo,
  ToggleGroupMultipleDemo,
  ToggleLikeDemo,
  TogglePendingDemo,
  ToggleUsageDemo,
} from '@/components/demos/toggle-demos';
import {
  ToolbarMenuDemo,
  ToolbarTogglesDemo,
  ToolbarUsageDemo,
  ToolbarVerticalDemo,
} from '@/components/demos/toolbar-demos';
import {
  TooltipDescriptionDemo,
  TooltipToggleDemo,
  TooltipUnavailableDemo,
  TooltipUsageDemo,
} from '@/components/demos/tooltip-demos';
import {
  TreeControlledDemo,
  TreeMultipleDemo,
  TreeSingleDemo,
  TreeUsageDemo,
} from '@/components/demos/tree-demos';
import { DialogPlayground } from '@/components/dialog-playground';
import { DisclosurePlayground } from '@/components/disclosure-playground';
import { CardLink } from '@/components/docs/card-link';
import { Do } from '@/components/docs/do';
import { Dont } from '@/components/docs/dont';
import { Example } from '@/components/docs/example';
import { FeatureGrid } from '@/components/docs/feature-grid';
import { FrameworkExamples, Only } from '@/components/docs/framework-examples';
import { KeyTable } from '@/components/docs/key-table';
import { MarkdownTable } from '@/components/docs/markdown-table';
import { PageTab, PageTabs } from '@/components/docs/page-tabs';
import { Reference } from '@/components/docs/reference';
import { RegistryAccessibility } from '@/components/docs/registry-accessibility';
import { RegistryApi } from '@/components/docs/registry-api';
import { WcagTable } from '@/components/docs/wcag-table';
import { DropdownMenuPlayground } from '@/components/dropdown-menu-playground';
import { ErrorSummaryPlayground } from '@/components/error-summary-playground';
import { FieldPlayground } from '@/components/field-playground';
import { FileUploadPlayground } from '@/components/file-upload-playground';
import { ImagePlayground } from '@/components/image-playground';
import { MeterPlayground } from '@/components/meter-playground';
import { NavPlayground } from '@/components/nav-playground';
import { NumberFieldPlayground } from '@/components/number-field-playground';
import { OptionGroupPlayground } from '@/components/option-group-playground';
import { PaginationPlayground } from '@/components/pagination-playground';
import { PasswordPlayground } from '@/components/password-playground';
import { PopoverPlayground } from '@/components/popover-playground';
import { ProgressPlayground } from '@/components/progress-playground';
import { SchemePlayground } from '@/components/scheme-playground';
import { SelectPlayground } from '@/components/select-playground';
import { SharePlayground } from '@/components/share-playground';
import { SkipLinkPlayground } from '@/components/skip-link-playground';
import { SliderPlayground } from '@/components/slider-playground';
import { SwitchPlayground } from '@/components/switch-playground';
import { TablePlayground } from '@/components/table-playground';
import { TabsPlayground } from '@/components/tabs-playground';
import { ToastPlayground } from '@/components/toast-playground';
import { TogglePlayground } from '@/components/toggle-playground';
import { ToolbarPlayground } from '@/components/toolbar-playground';
import { TooltipPlayground } from '@/components/tooltip-playground';
import { TreePlayground } from '@/components/tree-playground';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    table: MarkdownTable,
    AccordionControlledDemo,
    AccordionDisabledItemDemo,
    AccordionMultiExpandDemo,
    AccordionPlayground,
    AccordionUsageDemo,
    BreadcrumbCollapsedDemo,
    BreadcrumbPlayground,
    BreadcrumbSeparatorDemo,
    BreadcrumbUsageDemo,
    ButtonDisabledDemo,
    ButtonIconDemo,
    ButtonPendingDemo,
    ButtonPlayground,
    ButtonUsageDemo,
    PaginationButtonsDemo,
    PaginationPlayground,
    PaginationTranslatedDemo,
    PaginationUsageDemo,
    PasswordDisabledDemo,
    PasswordNewPasswordDemo,
    PasswordPlayground,
    PasswordTranslatedDemo,
    PasswordUsageDemo,
    CardLinkOutsideHeadingDemo,
    CardPlayground,
    CardUsageDemo,
    CardWithControlsDemo,
    SchemeChoiceDemo,
    SchemePlayground,
    SchemeUsageDemo,
    SchemeWordingDemo,
    ShareCopyOnlyDemo,
    ShareIconDemo,
    SharePlayground,
    ShareUsageDemo,
    SkipLinkPlayground,
    SkipLinkUsageDemo,
    NavFoldedDemo,
    NavPlayground,
    NavSpyDemo,
    NavUsageDemo,
    NumberFieldControlledDemo,
    NumberFieldFormDemo,
    NumberFieldPlayground,
    NumberFieldTranslatedDemo,
    NumberFieldUnitDemo,
    NumberFieldUsageDemo,
    DisclosureControlledDemo,
    DisclosureGroupDemo,
    DisclosureHeadingDemo,
    DisclosureShowMoreDemo,
    DisclosureUsageDemo,
    DisclosurePlayground,
    SwitchDisabledDemo,
    SwitchPendingDemo,
    SwitchStateTextDemo,
    SwitchUsageDemo,
    SwitchPlayground,
    TablePlayground,
    TableRowHeadersDemo,
    TableSortableDemo,
    TableSortRowsDemo,
    TableUsageDemo,
    TableWideDemo,
    MeterPlayground,
    MeterStrengthDemo,
    MeterUsageDemo,
    ProgressPlayground,
    ProgressRegionDemo,
    ProgressUsageDemo,
    OptionGroupCardsDemo,
    OptionGroupErrorDemo,
    OptionGroupHorizontalDemo,
    OptionGroupLimitDemo,
    OptionGroupMultipleDemo,
    OptionGroupRequiredDemo,
    OptionGroupSelectAllDemo,
    OptionGroupTranslatedDemo,
    OptionGroupUsageDemo,
    OptionGroupPlayground,
    FieldCounterDemo,
    FieldDisabledDemo,
    FieldPasswordDemo,
    FieldServerErrorDemo,
    FieldTranslatedDemo,
    FieldUsageDemo,
    FieldPlayground,
    FileUploadDropAreaDemo,
    FileUploadFormDemo,
    FileUploadPlayground,
    FileUploadTranslatedDemo,
    FileUploadUsageDemo,
    ToggleGroupDemo,
    ToggleGroupMultipleDemo,
    ToggleLikeDemo,
    TogglePendingDemo,
    ToggleUsageDemo,
    TogglePlayground,
    ToolbarMenuDemo,
    ToolbarTogglesDemo,
    ToolbarUsageDemo,
    ToolbarVerticalDemo,
    ToolbarPlayground,
    ComboboxAsyncDemo,
    ComboboxFreeTextDemo,
    ComboboxGroupsDemo,
    ComboboxTranslatedDemo,
    ComboboxUsageDemo,
    ComboboxPlayground,
    TabsControlledDemo,
    TabsDisabledDemo,
    TabsUsageDemo,
    TabsVerticalDemo,
    TabsPlayground,
    PopoverDialogDemo,
    PopoverGroupDemo,
    PopoverSharedDemo,
    PopoverUsageDemo,
    PopoverPlayground,
    CardLink,
    DatepickerDisableDatesDemo,
    DatepickerExternalErrorDemo,
    DatepickerLocaleDemo,
    DatepickerMinMaxDemo,
    DatepickerPlayground,
    DatepickerUsageDemo,
    DatepickerWeekStartDemo,
    DialogAlertDemo,
    DialogDescriptionDemo,
    DialogExternalLabelDemo,
    DialogInitialFocusDemo,
    DialogNoBackdropDismissDemo,
    DialogPlayground,
    DialogUsageDemo,
    Do,
    Dont,
    DropdownMenuBarDemo,
    DropdownMenuContextDemo,
    DropdownMenuControlledDemo,
    DropdownMenuDisabledItemsDemo,
    DropdownMenuPlayground,
    DropdownMenuSubmenuDemo,
    DropdownMenuUsageDemo,
    ErrorSummaryPlayground,
    ErrorSummaryServerDemo,
    ErrorSummaryUsageDemo,
    Example,
    FeatureGrid,
    FrameworkExamples,
    ImageDecorativeDemo,
    ImagePlayground,
    ImageUsageDemo,
    SelectClearAllDemo,
    SelectGroupsDemo,
    SelectMultiDemo,
    SelectPlayground,
    SelectRemoveLabelDemo,
    SelectUsageDemo,
    SliderControlledDemo,
    SliderPlayground,
    SliderRangeDemo,
    SliderUsageDemo,
    SliderVerticalDemo,
    ToastAwaitingDismissalDemo,
    ToastFullOptionsDemo,
    ToastPlayground,
    ToastUsageDemo,
    TooltipDescriptionDemo,
    TooltipPlayground,
    TooltipToggleDemo,
    TooltipUnavailableDemo,
    TooltipUsageDemo,
    TreeControlledDemo,
    TreeMultipleDemo,
    TreePlayground,
    TreeSingleDemo,
    TreeUsageDemo,
    KeyTable,
    Only,
    PageTab,
    PageTabs,
    Reference,
    RegistryAccessibility,
    RegistryApi,
    WcagTable,
    ...components,
  };
}
