import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Nav",
  description:
    "The <artui-nav> custom element enhances a <nav> of ordinary links. An optional toggle, written right before the links as <button commandfor command=\"--toggle\">, folds them away on narrow screens as a disclosure: CSS decides when, because the links are folded while the toggle is displayed. Folded and closed, the links are inert; a link, an action marked data-fold, Escape, a click outside, focus leaving the nav or the links unfolding close the menu. With spy, the link to the section in view gets aria-current=\"location\". Without script the links simply show. In React and Vue a nav without a name, or named \"Navigation\", is a compile error; in development the element reports a missing name, a toggle after its links and other broken markup in every framework.",
  status: "beta",
  files: ["nav-element.ts", "nav.css"],
  frameworks: {
    react: { files: ["react/nav.tsx"], registryDependencies: ["lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: ["vue/nav-item.vue", "vue/nav-links.vue", "vue/nav-toggle.vue", "vue/nav.vue"],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom-types.ts", "lib/dom.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "An optional Toggle, then Links.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the navigation landmark; not \"Navigation\".",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the landmark.",
    },
    {
      name: "spy",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Marks the link to the section in view with aria-current=\"location\".",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Called when the folded menu opens or closes.",
    },
    {
      name: "onCurrentChange",
      type: "(link: HTMLAnchorElement | null) => void",
      required: false,
      description: "Called when spy finds a new current link.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-nav>.",
    },
    {
      name: "Toggle.children",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Menu"',
      description: "Button text; leave it out with aria-label or aria-labelledby.",
    },
    {
      name: "Toggle.aria-label",
      type: "AccessibleText",
      required: false,
      description: "Name without visible text; not with aria-labelledby.",
    },
    {
      name: "Toggle.aria-labelledby",
      type: "string",
      required: false,
      description: "Id of the element that names the button.",
    },
    {
      name: "Toggle.className",
      type: "string",
      required: false,
      description: "Class on the <button>.",
    },
    {
      name: "Links.children",
      type: "ReactNode",
      required: true,
      description: "The items.",
    },
    {
      name: "Links.className",
      type: "string",
      required: false,
      description: "Class on the <ul>.",
    },
    {
      name: "Item.children",
      type: "ReactNode",
      required: true,
      description: "A link, or with fold an action such as a <button>.",
    },
    {
      name: "Item.fold",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "An action: at the row's end when wide, the menu's last line when folded.",
    },
    {
      name: "Item.className",
      type: "string",
      required: false,
      description: "Class on the <li>.",
    },
  ],
  parts: [
    { key: "Nav", react: "Nav", vue: "Nav" },
    {
      key: "Toggle",
      react: "Nav.Toggle",
      vue: "NavToggle",
      in: ["Nav"],
      description: "The <button> that folds the links on narrow screens. It sets type, command, commandfor and the aria-* state itself.",
    },
    { key: "Links", react: "Nav.Links", vue: "NavLinks", in: ["Nav"], description: "The <ul> the toggle opens." },
    { key: "Item", react: "Nav.Item", vue: "NavItem", in: ["Links"] },
  ],
  element: {
    tag: "artui-nav",
    attributes: [
      {
        name: "spy",
        type: "boolean",
        required: false,
        description: "Marks the link to the section in view with aria-current=\"location\".",
      },
    ],
    markup: [
      {
        element: "<nav>",
        placement: "direct child",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "The landmark; its name is not \"Navigation\".",
      },
      {
        element: "<a href>",
        placement: "in the <nav>",
        required: true,
        needs: ["text"],
        description: "The links, usually in a <ul>.",
      },
      {
        element: "<button>",
        placement: "in the <nav>, right before the links",
        required: false,
        needs: ['type="button"', "commandfor", 'command="--toggle"'],
        description: "The toggle that folds the links; commandfor is their id.",
      },
      {
        element: "data-fold",
        placement: "on an <li> among the links",
        required: false,
        description: "An action: at the row's end when wide, the menu's last line when folded; a press closes the menu.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "One <nav> landmark at every width, written by the author, so the links are in the page without script. The element reports a host without a <nav> or a <nav> without links.",
    },
    {
      wcag: "1.4.1",
      description: "The current link is bold and underlined, not only coloured.",
    },
    {
      wcag: "2.1.1",
      description:
        "The toggle is a <button>: Enter and Space open and close the menu. Escape closes it; the links stay in the Tab order, with no menu roles or arrow keys, as the APG disclosure navigation example does.",
    },
    {
      wcag: "2.4.3",
      description:
        "The toggle comes right before the links, so Tab moves from it into the opened menu; the element reports a toggle placed elsewhere. Opening leaves focus on the toggle, Escape returns focus to it when focus was in the menu, and so does pressing a data-fold action; when that action opens a dialog or popover, focus comes back to the toggle once it closes, not to the action now hidden in the closed menu.",
    },
    {
      wcag: "2.4.7",
      description: "Links and the toggle show the focus ring on keyboard focus.",
    },
    {
      wcag: "2.4.11",
      description: "Focus leaving the nav closes an open menu, so it never covers what Tab moved to.",
    },
    {
      wcag: "2.5.8",
      description: "Links and the toggle are at least 44px tall.",
    },
    {
      wcag: "4.1.2",
      description:
        "The toggle carries aria-expanded and aria-controls. Folded and closed, the links are inert, so neither Tab nor a screen reader reaches what is not shown. The current section's link gets aria-current=\"location\"; a link the app marked aria-current=\"page\" is left alone.",
    },
    {
      wcag: "4.1.2",
      description:
        "The landmark needs a name: React and Vue require aria-label or aria-labelledby and reject an empty name and \"Navigation\". The element reports a nameless nav and warns about two navs with the same name.",
    },
  ],
  examples: [
    {
      name: "Site navigation with a fold",
      description:
        "Nav.Toggle folds the links under a Menu button while CSS displays it (below 48rem by default). Nav.Item fold marks an action that folds into the menu as its last line.",
      code: `<Nav aria-label="Main" onOpenChange={setOpen}>
  <Nav.Toggle />
  <Nav.Links>
    <Nav.Item><a href="/" aria-current="page">Home</a></Nav.Item>
    <Nav.Item><a href="/work">Work</a></Nav.Item>
    <Nav.Item fold><button type="button" onClick={logOut}>Log out</button></Nav.Item>
  </Nav.Links>
</Nav>`,
    },
    {
      name: "Section links with spy",
      description:
        "spy gives the link to the section crossing the top quarter of the viewport aria-current=\"location\"; at the end of the page the last section in view, and a followed link at once. A long row scrolls the current link into view.",
      code: `<Nav aria-label="On this page" spy onCurrentChange={(link) => console.log(link?.hash)}>
  <Nav.Links>
    <Nav.Item><a href="#principles">Principles</a></Nav.Item>
    <Nav.Item><a href="#pigments">Pigments</a></Nav.Item>
  </Nav.Links>
</Nav>`,
    },
    {
      name: "Vue",
      description:
        "Import Nav, NavToggle, NavLinks and NavItem from their .vue files. vue-tsc rejects a Nav without aria-label or aria-labelledby, with both, or named \"Navigation\". Events are @open-change and @current-change.",
      code: `<script setup lang="ts">
import Nav from '@/components/ui/vue/nav.vue';
import NavItem from '@/components/ui/vue/nav-item.vue';
import NavLinks from '@/components/ui/vue/nav-links.vue';
import NavToggle from '@/components/ui/vue/nav-toggle.vue';
</script>

<template>
  <Nav aria-label="Main">
    <NavToggle />
    <NavLinks>
      <NavItem><a href="/">Home</a></NavItem>
      <NavItem><a href="/work">Work</a></NavItem>
    </NavLinks>
  </Nav>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the <nav> yourself and import nav-element.ts once. The same markup works in Svelte and Angular templates. The toggle is a <button type=\"button\" commandfor=\"<links id>\" command=\"--toggle\"> right before the element holding the links. Host attributes: spy. The element writes data-folded and data-open on the host, aria-expanded and aria-controls on the toggle and inert on the closed links, and fires artui-open-change and artui-current-change.",
      code: `<artui-nav spy>
  <nav aria-label="Main">
    <button type="button" commandfor="main-links" command="--toggle">Menu</button>
    <ul id="main-links">
      <li><a href="#about">About</a></li>
      <li><a href="#work">Work</a></li>
      <li data-fold><button type="button">Log out</button></li>
    </ul>
  </nav>
</artui-nav>`,
    },
  ],
  related: ["Accordion", "DropdownMenu"],
  donts: [
    {
      code: `<Nav>
  <Nav.Links>…</Nav.Links>
</Nav>`,
      reason:
        "A landmark without a name. A compile error in React and Vue; in HTML, Svelte and Angular the element reports it in development. Name every nav, and give two navs on one page different names.",
    },
    {
      code: `<artui-nav>
  <nav aria-label="Main">
    <ul id="main-links">…</ul>
    <button type="button" commandfor="main-links" command="--toggle">Menu</button>
  </nav>
</artui-nav>`,
      reason:
        "The toggle after the links: Tab from the open toggle leaves the nav instead of entering the menu (WCAG 2.4.3). Put the toggle right before the links; the element reports it in development.",
    },
    {
      code: `<DropdownMenu>…site links…</DropdownMenu>`,
      reason:
        "Site navigation is not an application menu: role=\"menu\" takes the links out of the Tab order and promises arrow-key behaviour. Use Nav, a disclosure of plain links.",
    },
  ],
};
