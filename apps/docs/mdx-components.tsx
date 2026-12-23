import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { AccordionPlayground } from '@/components/accordion-playground';
import { BreadcrumbPlayground } from '@/components/breadcrumb-playground';
import { ButtonPlayground } from '@/components/button-playground';
import { CardPlayground } from '@/components/card-playground';
import { ComboboxPlayground } from '@/components/combobox-playground';
import { DatepickerPlayground } from '@/components/datepicker-playground';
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
import { TooltipPlayground } from '@/components/tooltip-playground';
import { TreePlayground } from '@/components/tree-playground';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    table: MarkdownTable,
    AccordionPlayground,
    BreadcrumbPlayground,
    ButtonPlayground,
    PaginationPlayground,
    PasswordPlayground,
    CardPlayground,
    SchemePlayground,
    SharePlayground,
    SkipLinkPlayground,
    NavPlayground,
    NumberFieldPlayground,
    DisclosurePlayground,
    SwitchPlayground,
    TablePlayground,
    MeterPlayground,
    ProgressPlayground,
    OptionGroupPlayground,
    FieldPlayground,
    FileUploadPlayground,
    ComboboxPlayground,
    TabsPlayground,
    PopoverPlayground,
    CardLink,
    DatepickerPlayground,
    DialogPlayground,
    Do,
    Dont,
    DropdownMenuPlayground,
    ErrorSummaryPlayground,
    Example,
    FeatureGrid,
    FrameworkExamples,
    ImagePlayground,
    SelectPlayground,
    SliderPlayground,
    ToastPlayground,
    TooltipPlayground,
    TreePlayground,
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
