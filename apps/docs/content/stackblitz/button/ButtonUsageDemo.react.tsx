import { createContext, useContext, useState } from 'react';

import { Button } from '@/components/ui/react/button';

const BasketContext = createContext(() => {});

export function Shop() {
  const [count, setCount] = useState(0);

  return (
    <BasketContext value={() => setCount((value) => value + 1)}>
      <AddToBasket />
      <p>In basket: {count}</p>
    </BasketContext>
  );
}

export function AddToBasket() {
  const addToBasket = useContext(BasketContext);
  return <Button onClick={addToBasket}>Add to basket</Button>;
}
