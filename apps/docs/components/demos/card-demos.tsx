'use client';

import { Card } from '@artui/registry';

// The stage centres its content in a flex row: the wrapper gives each card the width it has in
// a grid of cards. The links point at anchors on this page, so trying a demo keeps you here.

const ACTION_CLASS =
  'min-h-11 min-w-11 px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] text-sm cursor-pointer hover:bg-[var(--artui-hover-bg)]';

export function CardUsageDemo() {
  return (
    <div className="w-full max-w-sm">
      <Card>
        <h3 className="m-0 text-lg font-semibold">
          <Card.Link href="#solid-notes">Solid notes</Card.Link>
        </h3>
        <p className="mt-2 mb-0 text-sm">A notes app that keeps your data in your own pod.</p>
      </Card>
    </div>
  );
}

export function CardWithControlsDemo() {
  return (
    <div className="w-full max-w-sm">
      <Card>
        <h3 className="m-0 text-lg font-semibold">
          <Card.Link href="#solid-notes">Solid notes</Card.Link>
        </h3>
        <p className="mt-2 mb-0 text-sm">A notes app that keeps your data in your own pod.</p>
        <p className="mt-2 mb-0 text-sm">
          Made with{' '}
          <a href="#credits" className="underline">
            the Solid community
          </a>
        </p>
        <button
          type="button"
          className={`mt-3 ${ACTION_CLASS}`}
          onClick={() => navigator.clipboard?.writeText('Solid notes')}
        >
          Copy title
        </button>
      </Card>
    </div>
  );
}

export function CardLinkOutsideHeadingDemo() {
  return (
    <div className="w-full max-w-sm">
      <Card>
        <h3 id="poached-eggs-title" className="m-0 text-lg font-semibold">
          Poached eggs
        </h3>
        <p className="mt-2 mb-0 text-sm">Two poached eggs served on toasted sourdough.</p>
        <Card.Link href="#poached-eggs" className="mt-2 inline-block text-sm underline">
          Read more about poached eggs
        </Card.Link>
      </Card>
    </div>
  );
}
