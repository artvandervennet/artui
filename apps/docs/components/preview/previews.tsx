import type { ComponentType } from 'react';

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
  ButtonGroupDemo,
  ButtonIconDemo,
  ButtonPendingDemo,
  ButtonToggleDemo,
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
  DialogDrawerDemo,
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
  SwitchPendingDemo,
  SwitchStatesDemo,
  SwitchStateTextDemo,
  SwitchUsageDemo,
} from '@/components/demos/switch-demos';
import {
  TableActionsDemo,
  TableFilterDemo,
  TableSelectionDemo,
  TableServerDemo,
  TableSortableDemo,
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
  ToastTypesDemo,
  ToastUsageDemo,
} from '@/components/demos/toast-demos';
import {
  TooltipDescriptionDemo,
  TooltipToggleDemo,
  TooltipUnavailableDemo,
  TooltipUsageDemo,
} from '@/components/demos/tooltip-demos';
import {
  TreeControlledDemo,
  TreeSelectionDemo,
  TreeUsageDemo,
} from '@/components/demos/tree-demos';
import { DialogPlayground } from '@/components/dialog-playground';
import { DisclosurePlayground } from '@/components/disclosure-playground';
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
import { TooltipPlayground } from '@/components/tooltip-playground';
import { TreePlayground } from '@/components/tree-playground';

/**
 * Every demo and playground by name: what `/preview/<name>` renders inside a frame, where the
 * site's own CSS cannot reach it.
 */
export const PREVIEWS: Record<string, ComponentType> = {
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
  ButtonGroupDemo,
  ButtonIconDemo,
  ButtonPendingDemo,
  ButtonPlayground,
  ButtonToggleDemo,
  ButtonUsageDemo,
  CardLinkOutsideHeadingDemo,
  CardPlayground,
  CardUsageDemo,
  CardWithControlsDemo,
  ComboboxAsyncDemo,
  ComboboxFreeTextDemo,
  ComboboxGroupsDemo,
  ComboboxPlayground,
  ComboboxTranslatedDemo,
  ComboboxUsageDemo,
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
  DialogDrawerDemo,
  DialogNoBackdropDismissDemo,
  DialogPlayground,
  DialogUsageDemo,
  DisclosureControlledDemo,
  DisclosureGroupDemo,
  DisclosureHeadingDemo,
  DisclosurePlayground,
  DisclosureShowMoreDemo,
  DisclosureUsageDemo,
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
  FieldCounterDemo,
  FieldDisabledDemo,
  FieldPasswordDemo,
  FieldPlayground,
  FieldServerErrorDemo,
  FieldTranslatedDemo,
  FieldUsageDemo,
  FileUploadDropAreaDemo,
  FileUploadFormDemo,
  FileUploadPlayground,
  FileUploadTranslatedDemo,
  FileUploadUsageDemo,
  ImageDecorativeDemo,
  ImagePlayground,
  ImageUsageDemo,
  MeterPlayground,
  MeterStrengthDemo,
  MeterUsageDemo,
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
  OptionGroupCardsDemo,
  OptionGroupErrorDemo,
  OptionGroupHorizontalDemo,
  OptionGroupLimitDemo,
  OptionGroupMultipleDemo,
  OptionGroupPlayground,
  OptionGroupRequiredDemo,
  OptionGroupSelectAllDemo,
  OptionGroupTranslatedDemo,
  OptionGroupUsageDemo,
  PaginationButtonsDemo,
  PaginationPlayground,
  PaginationTranslatedDemo,
  PaginationUsageDemo,
  PasswordDisabledDemo,
  PasswordNewPasswordDemo,
  PasswordPlayground,
  PasswordTranslatedDemo,
  PasswordUsageDemo,
  PopoverDialogDemo,
  PopoverGroupDemo,
  PopoverPlayground,
  PopoverSharedDemo,
  PopoverUsageDemo,
  ProgressPlayground,
  ProgressRegionDemo,
  ProgressUsageDemo,
  SchemeChoiceDemo,
  SchemePlayground,
  SchemeUsageDemo,
  SchemeWordingDemo,
  SelectClearAllDemo,
  SelectGroupsDemo,
  SelectMultiDemo,
  SelectPlayground,
  SelectRemoveLabelDemo,
  SelectUsageDemo,
  ShareCopyOnlyDemo,
  ShareIconDemo,
  SharePlayground,
  ShareUsageDemo,
  SkipLinkPlayground,
  SkipLinkUsageDemo,
  SliderControlledDemo,
  SliderPlayground,
  SliderRangeDemo,
  SliderUsageDemo,
  SliderVerticalDemo,
  SwitchPendingDemo,
  SwitchPlayground,
  SwitchStateTextDemo,
  SwitchStatesDemo,
  SwitchUsageDemo,
  TableActionsDemo,
  TableFilterDemo,
  TablePlayground,
  TableSelectionDemo,
  TableServerDemo,
  TableSortableDemo,
  TableUsageDemo,
  TableWideDemo,
  TabsControlledDemo,
  TabsDisabledDemo,
  TabsPlayground,
  TabsUsageDemo,
  TabsVerticalDemo,
  ToastAwaitingDismissalDemo,
  ToastFullOptionsDemo,
  ToastPlayground,
  ToastTypesDemo,
  ToastUsageDemo,
  TooltipDescriptionDemo,
  TooltipPlayground,
  TooltipToggleDemo,
  TooltipUnavailableDemo,
  TooltipUsageDemo,
  TreeControlledDemo,
  TreeSelectionDemo,
  TreePlayground,
  TreeUsageDemo,
};
