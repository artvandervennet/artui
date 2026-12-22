import { useState } from 'react';

import { ButtonGroup } from '@/components/ui/react/button';

export function TextAlignment() {
  const [align, setAlign] = useState<string | null>('left');

  return (
    <ButtonGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
      <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
      <ButtonGroup.Item value="right">Right</ButtonGroup.Item>
    </ButtonGroup>
  );
}
