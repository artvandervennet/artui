/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Share } from '../../../components/share/react/share';

import type { ReactNode } from 'react';
import type { ArtuiShareElement } from '../../../components/share/share-element';

const icon = <svg aria-hidden="true" />;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* Text that never changes. */}
      <Share url="/lists/kerst">Share the list</Share>

      {/* Words per state; share is left out where the button only copies. */}
      <Share url="/lists/kerst" wordings={{ share: 'Share', copy: 'Copy link', copied: 'Copied' }} icon={icon} />
      <Share url="/lists/kerst" copyOnly wordings={{ copy: 'Copy link', copied: 'Copied' }} />
      <Share wordings={{ copy: 'Copy link', copied: 'Copied' }} wordingIcons={{ copy: icon, copied: icon }} />

      {/* onClick gets the native event, early enough for preventDefault() to stop the press. */}
      <Share onClick={(event: MouseEvent) => event.preventDefault()}>Share the list</Share>

      {/* An icon button named by aria-label or aria-labelledby. */}
      <Share aria-label="Share the list" icon={icon} />
      <Share aria-labelledby="share-label" icon={icon} />

      {/* Messages, the event, the element ref and button attributes. */}
      <Share
        ref={createRef<ArtuiShareElement>()}
        text="Here is my wishlist."
        shareTitle="Christmas list"
        copiedLabel="Link gekopieerd"
        manualLabel="Kopieer deze link"
        onShare={(detail) => detail.via}
        className="primary"
        aria-disabled="true"
      >
        Deel
      </Share>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the button needs a name */}
      <Share url="/lists/kerst" />

      {/* @ts-expect-error the button's name is text, not markup */}
      <Share url="/lists/kerst"><span>Share</span></Share>

      {/* @ts-expect-error text and aria-label together: aria-label hides the visible text */}
      <Share aria-label="Share the list">Share</Share>

      {/* @ts-expect-error text and wordings together: one name source */}
      <Share wordings={{ copy: 'Copy link', copied: 'Copied' }}>Share</Share>

      {/* @ts-expect-error aria-label and aria-labelledby together */}
      <Share aria-label="Share the list" aria-labelledby="share-label" icon={icon} />

      {/* @ts-expect-error an aria-label button needs an icon to show */}
      <Share aria-label="Share the list" />

      {/* @ts-expect-error wordings need a "copy" wording, which shows when nothing else fits */}
      <Share wordings={{ share: 'Share', copied: 'Copied' }} />

      {/* @ts-expect-error wordings need a "copied" wording */}
      <Share wordings={{ share: 'Share', copy: 'Copy link' }} />

      {/* @ts-expect-error there is no "done" state */}
      <Share wordings={{ copy: 'Copy link', copied: 'Copied', done: 'Done' }} />

      {/* @ts-expect-error wordingIcons go inside wordings, so they need wordings */}
      <Share wordingIcons={{ copied: icon }}>Share</Share>

      {/* @ts-expect-error the layer owns type */}
      <Share type="submit">Share</Share>
    </>
  );
}
