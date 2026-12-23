/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Progress } from '../../../components/progress/react/progress';

import type { ReactNode } from 'react';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <Progress label="Uploading files" value={3} max={8} />
      <Progress aria-label="Loading results" />
      <Progress aria-labelledby="export-heading" value={0.4} />

      {/* indeterminate, the value text, the region and the message */}
      <Progress label="Uploading files" value={null} max={8} />
      <Progress label="Uploading files" value={3} max={8} valueText="3 of 8 files" />
      <Progress label="Loading results" region="results" completeMessage="{label}: klaar" />

      {/* progress attributes and a ref */}
      <Progress
        ref={createRef<HTMLProgressElement>()}
        id="upload"
        label="Uploading files"
        value={3}
        max={8}
        className="wide"
        aria-describedby="upload-hint"
      />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs label, aria-label or aria-labelledby */}
      <Progress value={3} max={8} />

      {/* @ts-expect-error label and aria-label are mutually exclusive */}
      <Progress label="Uploading files" aria-label="Uploading files" />

      {/* @ts-expect-error aria-label and aria-labelledby are mutually exclusive */}
      <Progress aria-label="Uploading files" aria-labelledby="upload-heading" />

      {/* @ts-expect-error aria-valuetext comes from valueText */}
      <Progress label="Uploading files" value={3} max={8} aria-valuetext="3 of 8 files" />

      {/* @ts-expect-error the browser reads the value from value */}
      <Progress label="Uploading files" value={3} max={8} aria-valuenow={3} />

      {/* @ts-expect-error value is a number, not a string */}
      <Progress label="Uploading files" value="3" max={8} />

      {/* @ts-expect-error the bar is the only child */}
      <Progress label="Uploading files">Loading…</Progress>
    </>
  );
}
