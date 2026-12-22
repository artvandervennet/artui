import { Breadcrumb } from '@/components/ui/react/breadcrumb';

export function PageTrail() {
  return (
    <Breadcrumb aria-label="Breadcrumb" collapse>
      <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="/docs">Docs</Breadcrumb.Item>
      <Breadcrumb.Item href="/docs/components/breadcrumb" current>Breadcrumb</Breadcrumb.Item>
    </Breadcrumb>
  );
}
