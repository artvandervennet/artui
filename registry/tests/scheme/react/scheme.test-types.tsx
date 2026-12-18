/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { Scheme } from '../../../components/scheme/react/scheme';

export function ValidUses(): ReactNode {
  return (
    <>
      <Scheme />
      <Scheme remember storageKey="site-scheme" attribute="data-mode" onSchemeChange={(scheme) => scheme} />
      <Scheme buttonLabel="Kleurschema: {scheme}. Kies {next}." autoLabel="Systeem" lightLabel="Licht" darkLabel="Donker" />
      <Scheme buttonLabel="Theme: {scheme}" />
      <Scheme.Choice legend="Colour scheme" />
      <Scheme.Choice legend="Kleurschema" autoLabel="Systeem" remember />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error buttonLabel must say which scheme is on: it needs {scheme} */}
      <Scheme buttonLabel="Switch theme" />

      {/* @ts-expect-error a scheme name cannot be empty */}
      <Scheme autoLabel="" />

      {/* @ts-expect-error the button draws its own content */}
      <Scheme>Theme</Scheme>

      {/* @ts-expect-error the radio group needs a legend */}
      <Scheme.Choice />

      {/* @ts-expect-error the legend cannot be empty */}
      <Scheme.Choice legend="" />

      {/* @ts-expect-error the legend cannot be a placeholder */}
      <Scheme.Choice legend="Icon" />

      {/* @ts-expect-error a scheme name cannot be empty */}
      <Scheme.Choice legend="Colour scheme" darkLabel=" " />

      {/* @ts-expect-error onSchemeChange receives a scheme, not an event */}
      <Scheme onSchemeChange={(event: Event) => event} />
    </>
  );
}
