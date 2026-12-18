import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { AccordionPlayground } from '@/components/accordion-playground';
import { CardPlayground } from '@/components/card-playground';
import { DatepickerPlayground } from '@/components/datepicker-playground';
import {
  AccordionControlledDemo,
  AccordionDisabledItemDemo,
  AccordionMultiExpandDemo,
  AccordionUsageDemo,
} from '@/components/demos/accordion-demos';
import {
  CardLinkOutsideHeadingDemo,
  CardUsageDemo,
  CardWithControlsDemo,
} from '@/components/demos/card-demos';
import {
  DatepickerDisableDatesDemo,
  DatepickerExternalErrorDemo,
  DatepickerLocaleDemo,
  DatepickerMinMaxDemo,
  DatepickerUsageDemo,
  DatepickerWeekStartDemo,
} from '@/components/demos/datepicker-demos';
import {
  DialogDescriptionDemo,
  DialogExternalLabelDemo,
  DialogInitialFocusDemo,
  DialogNoBackdropDismissDemo,
  DialogUsageDemo,
} from '@/components/demos/dialog-demos';
import {
  DropdownMenuControlledDemo,
  DropdownMenuDisabledItemsDemo,
  DropdownMenuSubmenuDemo,
  DropdownMenuUsageDemo,
} from '@/components/demos/dropdown-menu-demos';
import { ImageDecorativeDemo, ImageUsageDemo } from '@/components/demos/image-demos';
import { NavFoldedDemo, NavSpyDemo, NavUsageDemo } from '@/components/demos/nav-demos';
import {
  PasswordDisabledDemo,
  PasswordNewPasswordDemo,
  PasswordTranslatedDemo,
  PasswordUsageDemo,
} from '@/components/demos/password-demos';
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
import {
  SliderControlledDemo,
  SliderRangeDemo,
  SliderUsageDemo,
  SliderVerticalDemo,
} from '@/components/demos/slider-demos';
import {
  ToastAwaitingDismissalDemo,
  ToastFullOptionsDemo,
  ToastUsageDemo,
} from '@/components/demos/toast-demos';
import { DialogPlayground } from '@/components/dialog-playground';
import { CardLink } from '@/components/docs/card-link';
import { Do } from '@/components/docs/do';
import { Dont } from '@/components/docs/dont';
import { Example } from '@/components/docs/example';
import { FeatureGrid } from '@/components/docs/feature-grid';
import { FrameworkExamples, Only } from '@/components/docs/framework-examples';
import { KeyTable } from '@/components/docs/key-table';
import { PageTab, PageTabs } from '@/components/docs/page-tabs';
import { PropsTable } from '@/components/docs/props-table';
import { Reference } from '@/components/docs/reference';
import { RegistryAccessibility } from '@/components/docs/registry-accessibility';
import { RegistryPropsTable } from '@/components/docs/registry-props-table';
import { WcagTable } from '@/components/docs/wcag-table';
import { DropdownMenuPlayground } from '@/components/dropdown-menu-playground';
import { ImagePlayground } from '@/components/image-playground';
import { NavPlayground } from '@/components/nav-playground';
import { PasswordPlayground } from '@/components/password-playground';
import { SchemePlayground } from '@/components/scheme-playground';
import { SelectPlayground } from '@/components/select-playground';
import { SharePlayground } from '@/components/share-playground';
import { SliderPlayground } from '@/components/slider-playground';
import { ToastPlayground } from '@/components/toast-playground';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    AccordionControlledDemo,
    AccordionDisabledItemDemo,
    AccordionMultiExpandDemo,
    AccordionPlayground,
    AccordionUsageDemo,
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
    NavFoldedDemo,
    NavPlayground,
    NavSpyDemo,
    NavUsageDemo,
    CardLink,
    DatepickerDisableDatesDemo,
    DatepickerExternalErrorDemo,
    DatepickerLocaleDemo,
    DatepickerMinMaxDemo,
    DatepickerPlayground,
    DatepickerUsageDemo,
    DatepickerWeekStartDemo,
    DialogDescriptionDemo,
    DialogExternalLabelDemo,
    DialogInitialFocusDemo,
    DialogNoBackdropDismissDemo,
    DialogPlayground,
    DialogUsageDemo,
    Do,
    Dont,
    DropdownMenuControlledDemo,
    DropdownMenuDisabledItemsDemo,
    DropdownMenuPlayground,
    DropdownMenuSubmenuDemo,
    DropdownMenuUsageDemo,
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
    KeyTable,
    Only,
    PageTab,
    PageTabs,
    PropsTable,
    Reference,
    RegistryAccessibility,
    RegistryPropsTable,
    WcagTable,
    ...components,
  };
}
