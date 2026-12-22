import { Breadcrumb } from '@/components/ui/react/breadcrumb';

const SEPARATOR_STYLE = `
artui-breadcrumb {
  --artui-breadcrumb-separator: "›";
}
`;

export function PageTrail() {
  return (
    <>
      <style>{SEPARATOR_STYLE}</style>
      <Breadcrumb aria-label="Breadcrumb">
        <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
        <Breadcrumb.Item href="/docs">Docs</Breadcrumb.Item>
        <Breadcrumb.Item href="/docs/components/breadcrumb" current>Breadcrumb</Breadcrumb.Item>
      </Breadcrumb>
    </>
  );
}
