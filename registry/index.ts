/**
 * Public entry point for `@artui/registry` when consumed inside the monorepo
 * (e.g. by the docs site). End users do NOT install this package; they
 * receive copy-pasted source files via `artui add`. This export only exists
 * so the documentation site can render real components in MDX.
 */

export { Image } from './components/image/react/image';
export type { ImageProps } from './components/image/react/image';

export { Datepicker } from './components/datepicker/react/datepicker';
export type { DatepickerProps } from './components/datepicker/react/datepicker';
export { WEEKDAY_NAMES } from './components/datepicker/datepicker-dates';
export type { WeekdayName } from './components/datepicker/datepicker-dates';

export { Dialog, DialogTrigger } from './components/dialog/react/dialog';
export type { DialogProps, DialogTriggerProps } from './components/dialog/react/dialog';

export { DropdownMenu } from './components/dropdown-menu/react/dropdown-menu';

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

export { Password } from './components/password/react/password';
export type { PasswordAutoComplete, PasswordProps } from './components/password/react/password';

export { Scheme } from './components/scheme/react/scheme';
export type { SchemeButtonLabel, SchemeChoiceProps, SchemeProps } from './components/scheme/react/scheme';
export { SCHEME_SCRIPT, SCHEMES, getSchemeScript } from './components/scheme/scheme-script';
export type { SchemeScriptOptions, SchemeValue } from './components/scheme/scheme-script';

export { Share } from './components/share/react/share';
export type { ShareProps, ShareWordingIcons, ShareWordings } from './components/share/react/share';
export type { ArtuiShareElement, ShareDetail, ShareState, ShareVia } from './components/share/share-element';

export { Disclosure } from './components/disclosure/react/disclosure';
export type { DisclosureProps, DisclosureSummary } from './components/disclosure/react/disclosure';
export type { DisclosureOpenChangeDetail, DisclosureState } from './components/disclosure/disclosure-element';

export { Switch } from './components/switch/react/switch';
export type { SwitchProps, SwitchStateText } from './components/switch/react/switch';

export { CheckboxGroup } from './components/checkbox-group/react/checkbox-group';
export type { CheckboxGroupOptionProps, CheckboxGroupProps } from './components/checkbox-group/react/checkbox-group';

export { RadioGroup } from './components/radio-group/react/radio-group';
export type { RadioGroupOptionProps, RadioGroupProps } from './components/radio-group/react/radio-group';
export type { ArtuiRadioGroupElement, RadioGroupChangeDetail } from './components/radio-group/radio-group-element';

export { Field } from './components/field/react/field';
export type { FieldControlProps, FieldProps } from './components/field/react/field';

export { Toggle, ToggleGroup, ToggleGroupItem } from './components/toggle/react/toggle';
export type { ToggleProps, ToggleGroupProps, ToggleGroupItemProps } from './components/toggle/react/toggle';
export type { ArtuiToggleElement, PressedChangeDetail } from './components/toggle/toggle-element';
export type { ArtuiToggleGroupElement, ValueChangeDetail } from './components/toggle/toggle-group-element';

export { Combobox } from './components/combobox/react/combobox';
export type { ComboboxGroupProps, ComboboxInputType, ComboboxOptionProps, ComboboxProps, ResultsMessage } from './components/combobox/react/combobox';
export type { ArtuiComboboxElement, QueryChangeDetail as ComboboxQueryChangeDetail, ValueChangeDetail as ComboboxValueChangeDetail } from './components/combobox/combobox-element';

export { Tabs } from './components/tabs/react/tabs';
export type { TabsListProps, TabsPanelProps, TabsProps, TabsTabProps } from './components/tabs/react/tabs';
export type { TabsActivation, TabsChangeDetail, TabsOrientation } from './components/tabs/tabs-element';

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
